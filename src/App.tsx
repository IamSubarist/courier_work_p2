import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence, MotionConfig } from 'framer-motion';
import { ConfigProvider, theme as antdTheme, Button, Dropdown, Select, type MenuProps } from 'antd';
import ruRU from 'antd/locale/ru_RU';
import dayjs from 'dayjs';
import 'dayjs/locale/ru';
import type { User } from '@supabase/supabase-js';
import {
  LayoutDashboard,
  Calculator,
  BarChart3,
  NotebookTabs,
  Car,
  SlidersHorizontal,
  Plus,
  Sun,
  Moon,
  Truck,
  CheckCircle2,
  LogOut,
  Cloud,
  HardDrive,
  ChevronDown,
  Menu,
} from 'lucide-react';
import seedData from './data/seedData.json';
import { supabase } from './lib/supabase';
import {
  clearSyncQueue,
  enqueueSyncOp,
  readCachedPeriods,
  readSyncQueue,
  writeCachedPeriods,
} from './lib/indexedDbCache';
import {
  createPeriodRemote,
  deletePeriodRemote,
  deleteShiftRemote,
  fetchUserPeriods,
  flushSyncQueue,
  resetToSeedRemote,
  updatePeriodRatesRemote,
  upsertShiftRemote,
} from './services/courierSync';
import type {
  BenchmarkTargets,
  ComputedShift,
  PeriodConfig,
  ShiftInput,
} from './types/courier';
import {
  buildDashboardData,
  createEmptyShift,
  DEFAULT_BENCHMARK_TARGETS,
} from './utils/calculations';
import { OverviewView } from './components/OverviewView';
import { AuthScreen } from './components/AuthScreen';

const AnalyticsView = lazy(() =>
  import('./components/AnalyticsView').then((m) => ({ default: m.AnalyticsView }))
);
const CalculatorView = lazy(() =>
  import('./components/CalculatorView').then((m) => ({ default: m.CalculatorView }))
);
const VehicleView = lazy(() =>
  import('./components/VehicleView').then((m) => ({ default: m.VehicleView }))
);
const JournalView = lazy(() =>
  import('./components/JournalView').then((m) => ({ default: m.JournalView }))
);
const SettingsView = lazy(() =>
  import('./components/SettingsView').then((m) => ({ default: m.SettingsView }))
);
const ShiftModal = lazy(() =>
  import('./components/ShiftModal').then((m) => ({ default: m.ShiftModal }))
);

dayjs.locale('ru');

type NavTab = 'overview' | 'calculator' | 'analytics' | 'journal' | 'vehicle' | 'settings';

const THEME_KEY = 'courier_pro_theme_v1';
const OFFLINE_KEY = 'courier_pro_offline_mode_v1';
const BENCHMARK_TARGETS_KEY = 'courier_pro_benchmark_targets_v1';

const NAV_ITEMS: { id: NavTab; label: string; shortLabel: string; icon: typeof LayoutDashboard }[] = [
  { id: 'overview', label: 'Обзор и KPI', shortLabel: 'Обзор', icon: LayoutDashboard },
  { id: 'calculator', label: 'Калькулятор минималки', shortLabel: 'Расчёт', icon: Calculator },
  { id: 'analytics', label: 'Дашборд аналитики', shortLabel: 'Графики', icon: BarChart3 },
  { id: 'journal', label: 'Журнал смен', shortLabel: 'Журнал', icon: NotebookTabs },
  { id: 'vehicle', label: 'Мой транспорт', shortLabel: 'Авто', icon: Car },
  { id: 'settings', label: 'Тарифы и данные', shortLabel: 'Тарифы', icon: SlidersHorizontal },
];

const getLatestPeriodId = (list: PeriodConfig[]): string | 'all' =>
  list[list.length - 1]?.id ?? 'all';

export function App() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [offlineMode, setOfflineMode] = useState<boolean>(() => {
    try {
      return localStorage.getItem(OFFLINE_KEY) === 'true';
    } catch {
      return false;
    }
  });

  const [periods, setPeriods] = useState<PeriodConfig[]>(seedData as PeriodConfig[]);
  const [syncing, setSyncing] = useState(false);
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [pendingSyncCount, setPendingSyncCount] = useState(0);
  const flushingRef = useRef(false);

  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      return localStorage.getItem(THEME_KEY) === 'dark';
    } catch {
      return false;
    }
  });

  const [activeTab, setActiveTab] = useState<NavTab>('overview');
  const [selectedPeriodId, setSelectedPeriodId] = useState<string | 'all'>(() =>
    getLatestPeriodId(seedData as PeriodConfig[])
  );
  const hasManualPeriodSelectionRef = useRef(false);
  const handleSelectPeriod = useCallback((id: string | 'all') => {
    hasManualPeriodSelectionRef.current = true;
    setSelectedPeriodId(id);
  }, []);
  const [benchmarkTargets, setBenchmarkTargets] = useState<BenchmarkTargets>(() => {
    try {
      const raw = localStorage.getItem(BENCHMARK_TARGETS_KEY);
      if (raw) return { ...DEFAULT_BENCHMARK_TARGETS, ...JSON.parse(raw) };
    } catch {
      // ignore
    }
    return DEFAULT_BENCHMARK_TARGETS;
  });
  const [modalOpen, setModalOpen] = useState(false);
  const [editingShift, setEditingShift] = useState<ShiftInput | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  // Auth session listener
  useEffect(() => {
    let mounted = true;

    supabase.auth.getSession().then(({ data }) => {
      if (!mounted) return;
      setUser(data.session?.user ?? null);
      setAuthReady(true);
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!mounted) return;
      setUser(session?.user ?? null);
      if (session?.user) {
        setOfflineMode(false);
        try {
          localStorage.removeItem(OFFLINE_KEY);
        } catch {
          // ignore
        }
      }
      setAuthReady(true);
    });

    return () => {
      mounted = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 2600);
  }, []);

  const runFlushQueue = useCallback(
    async (userId: string, notifyIfProcessed = true) => {
      if (flushingRef.current) return;
      if (typeof navigator !== 'undefined' && !navigator.onLine) return;

      flushingRef.current = true;
      setSyncing(true);
      try {
        const res = await flushSyncQueue(userId);
        setPendingSyncCount(res.remaining);

        if (Object.keys(res.idReplacements).length > 0) {
          setPeriods((prev) =>
            prev.map((p) => ({
              ...p,
              shifts: p.shifts.map((s) => res.idReplacements[s.id] ?? s),
            }))
          );
        }

        if (notifyIfProcessed && res.processed > 0) {
          showToast(`Синхронизировано с облаком: ${res.processed}`);
        }
      } finally {
        flushingRef.current = false;
        setSyncing(false);
      }
    },
    [showToast]
  );

  // Track browser online/offline state and auto-flush pending queue
  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      if (user) {
        void runFlushQueue(user.id, true);
      }
    };
    const handleOffline = () => {
      setIsOnline(false);
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [user, runFlushQueue]);

  // Periodic background retry when there are pending items and network is online
  useEffect(() => {
    if (!user || pendingSyncCount === 0 || !isOnline) return;
    const timer = window.setInterval(() => {
      void runFlushQueue(user.id, true);
    }, 30000);
    return () => window.clearInterval(timer);
  }, [user, pendingSyncCount, isOnline, runFlushQueue]);

  // Load IndexedDB cache first, flush offline queue, then sync with Supabase
  useEffect(() => {
    if (!authReady) return;
    const cacheKey = user ? user.id : offlineMode ? 'offline-local' : null;
    if (!cacheKey) return;

    let cancelled = false;

    (async () => {
      const cached = await readCachedPeriods(cacheKey);
      if (!cancelled && cached && cached.length > 0) {
        setPeriods(cached);
        if (!hasManualPeriodSelectionRef.current) {
          setSelectedPeriodId(getLatestPeriodId(cached));
        }
      }

      if (user) {
        const queued = await readSyncQueue(user.id);
        if (!cancelled) setPendingSyncCount(queued.length);

        setSyncing(true);
        try {
          if (queued.length > 0 && navigator.onLine) {
            const flushRes = await flushSyncQueue(user.id);
            if (!cancelled) setPendingSyncCount(flushRes.remaining);
          }

          if (navigator.onLine) {
            const remote = await fetchUserPeriods(user.id);
            if (!cancelled) {
              setPeriods(remote);
              if (!hasManualPeriodSelectionRef.current) {
                setSelectedPeriodId(getLatestPeriodId(remote));
              }
              await writeCachedPeriods(user.id, remote);
            }
          }
        } catch (err) {
          console.error('Supabase sync error:', err);
        } finally {
          if (!cancelled) setSyncing(false);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [authReady, user, offlineMode]);

  // Persist to IndexedDB whenever periods change
  useEffect(() => {
    const cacheKey = user ? user.id : offlineMode ? 'offline-local' : null;
    if (!cacheKey) return;
    writeCachedPeriods(cacheKey, periods);
  }, [periods, user, offlineMode]);

  const toggleTheme = () => {
    const root = document.documentElement;
    root.classList.add('theme-switching');
    const nextDark = !darkMode;
    setDarkMode(nextDark);
    if (nextDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    void root.offsetHeight;
    requestAnimationFrame(() => {
      root.classList.remove('theme-switching');
    });
    try {
      localStorage.setItem(THEME_KEY, nextDark ? 'dark' : 'light');
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) root.classList.add('dark');
    else root.classList.remove('dark');

    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', darkMode ? '#151a25' : '#ffffff');
    }
  }, [darkMode]);

  const handleUpdateBenchmarkTargets = (patch: Partial<BenchmarkTargets>) => {
    setBenchmarkTargets((prev) => {
      const next = { ...prev, ...patch };
      try {
        localStorage.setItem(BENCHMARK_TARGETS_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const handleResetBenchmarkTargets = () => {
    setBenchmarkTargets(DEFAULT_BENCHMARK_TARGETS);
    try {
      localStorage.setItem(
        BENCHMARK_TARGETS_KEY,
        JSON.stringify(DEFAULT_BENCHMARK_TARGETS)
      );
    } catch {
      // ignore
    }
    showToast('Нормативы сброшены к стандартным');
  };

  const dashboardData = useMemo(
    () => buildDashboardData(periods, selectedPeriodId, benchmarkTargets),
    [periods, selectedPeriodId, benchmarkTargets]
  );

  const antdThemeConfig = useMemo(
    () => ({
      algorithm: darkMode ? antdTheme.darkAlgorithm : antdTheme.defaultAlgorithm,
      token: {
        colorPrimary: darkMode ? '#3b82f6' : '#2563eb',
        borderRadius: 12,
        borderRadiusLG: 14,
        fontFamily:
          "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
        fontSize: 14,
        fontSizeLG: 14,
        fontSizeSM: 12,
        controlHeight: 36,
        controlHeightLG: 42,
        colorBgContainer: darkMode ? '#151a25' : '#ffffff',
        colorBgElevated: darkMode ? '#1c2331' : '#ffffff',
        colorBorder: darkMode ? 'rgba(255, 255, 255, 0.12)' : 'rgba(15, 23, 42, 0.12)',
        colorText: darkMode ? '#f1f5f9' : '#0f172a',
        colorTextSecondary: darkMode ? '#94a3b8' : '#475569',
      },
    }),
    [darkMode]
  );

  const periodSelectOptions = useMemo(
    () => [
      { value: 'all', label: 'Все периоды' },
      ...periods.map((p) => ({
        value: p.id,
        label: p.name,
      })),
    ],
    [periods]
  );

  const handleContinueOffline = () => {
    setOfflineMode(true);
    try {
      localStorage.setItem(OFFLINE_KEY, 'true');
    } catch {
      // ignore
    }
  };

  const handleSignOut = async () => {
    if (user) {
      await supabase.auth.signOut();
    }
    setOfflineMode(false);
    try {
      localStorage.removeItem(OFFLINE_KEY);
    } catch {
      // ignore
    }
    setPeriods(seedData as PeriodConfig[]);
    setSelectedPeriodId('all');
  };

  const handleOpenNewShift = () => {
    const targetPeriod =
      selectedPeriodId === 'all'
        ? periods[periods.length - 1]?.id ?? ''
        : selectedPeriodId;
    setEditingShift(createEmptyShift(targetPeriod));
    setModalOpen(true);
  };

  const handleEditShift = (shift: ComputedShift) => {
    setEditingShift({
      id: shift.id,
      periodId: shift.periodId,
      date: shift.date,
      odometer: shift.odometer,
      km: shift.km,
      orders: shift.orders,
      basePay: shift.basePay,
      bonus1: shift.bonus1,
      bonus2: shift.bonus2,
      bonus3: Boolean(shift.bonus3),
      extraBonus: shift.extraBonus,
      extraBonusAmount: shift.extraBonusAmount,
      carCostOverride: shift.carCostOverride,
      fuelCost: shift.fuelCost,
      fuelLiters: shift.fuelLiters,
    });
    setModalOpen(true);
  };

  const handleSaveShift = async (saved: ShiftInput) => {
    // Optimistic local update
    setPeriods((prev) =>
      prev.map((p) => {
        const filtered = p.shifts.filter((s) => s.id !== saved.id);
        if (p.id === saved.periodId) {
          return { ...p, shifts: [...filtered, saved] };
        }
        return { ...p, shifts: filtered };
      })
    );

    if (user) {
      if (isOnline) {
        try {
          const synced = await upsertShiftRemote(user.id, saved);
          setPeriods((prev) =>
            prev.map((p) => {
              const filtered = p.shifts.filter(
                (s) => s.id !== saved.id && s.id !== synced.id
              );
              if (p.id === synced.periodId) {
                return { ...p, shifts: [...filtered, synced] };
              }
              return { ...p, shifts: filtered };
            })
          );
          showToast('Смена сохранена в облаке');
          return;
        } catch {
          // fall through to offline queue
        }
      }

      const count = await enqueueSyncOp({
        id: `op-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        userId: user.id,
        type: 'upsert_shift',
        shift: saved,
        createdAt: Date.now(),
      });
      setPendingSyncCount(count);
      showToast('Офлайн: смена в очереди синхронизации');
    } else {
      showToast('Смена сохранена в IndexedDB');
    }
  };

  const handleDeleteShift = async (shiftId: string, periodId: string) => {
    setPeriods((prev) =>
      prev.map((p) =>
        p.id === periodId
          ? { ...p, shifts: p.shifts.filter((s) => s.id !== shiftId) }
          : p
      )
    );

    if (user) {
      if (isOnline && !shiftId.startsWith('custom-')) {
        try {
          await deleteShiftRemote(user.id, shiftId);
          showToast('Смена удалена из журнала');
          return;
        } catch {
          // fall through to offline queue
        }
      }

      const count = await enqueueSyncOp({
        id: `op-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        userId: user.id,
        type: 'delete_shift',
        shiftId,
        periodId,
        createdAt: Date.now(),
      });
      setPendingSyncCount(count);
      showToast('Удаление добавлено в очередь синхронизации');
      return;
    }
    showToast('Смена удалена из журнала');
  };

  const handleUpdatePeriodRates = async (
    periodId: string,
    patch: Partial<Pick<PeriodConfig, 'name' | 'bonus1Rate' | 'bonus2Rate' | 'bonus3Rate' | 'depositPerDay'>>
  ) => {
    setPeriods((prev) =>
      prev.map((p) => (p.id === periodId ? { ...p, ...patch } : p))
    );
    if (user) {
      if (isOnline) {
        try {
          await updatePeriodRatesRemote(user.id, periodId, patch);
          return;
        } catch {
          // fall through to offline queue
        }
      }

      if (patch.name === undefined) {
        const count = await enqueueSyncOp({
          id: `op-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          userId: user.id,
          type: 'update_period_rates',
          periodId,
          patch,
          createdAt: Date.now(),
        });
        setPendingSyncCount(count);
      }
    }
  };

  const handleCreatePeriod = async (input: Omit<PeriodConfig, 'id' | 'shifts'>) => {
    const tempId = `period-${Date.now()}`;
    if (user && isOnline) {
      try {
        const created = await createPeriodRemote(user.id, { id: tempId, ...input });
        setPeriods((prev) => [...prev, created]);
        setSelectedPeriodId(created.id);
        showToast(`Период «${created.name}» создан`);
        return;
      } catch {
        showToast('Не удалось создать период в облаке');
        return;
      }
    }
    const localPeriod: PeriodConfig = { id: tempId, ...input, shifts: [] };
    setPeriods((prev) => [...prev, localPeriod]);
    setSelectedPeriodId(localPeriod.id);
    showToast(`Период «${localPeriod.name}» создан`);
  };

  const handleDeletePeriod = async (periodId: string) => {
    if (periods.length <= 1) {
      showToast('Должен остаться хотя бы один период');
      return;
    }
    if (user && isOnline) {
      try {
        await deletePeriodRemote(user.id, periodId);
      } catch {
        showToast('Не удалось удалить период в облаке');
        return;
      }
    }
    setPeriods((prev) => prev.filter((p) => p.id !== periodId));
    if (selectedPeriodId === periodId) {
      setSelectedPeriodId('all');
    }
    showToast('Период удалён');
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(periods, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `courier-pro-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Резервная копия выгружена');
  };

  const handleImportJson = async (file: File) => {
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const rawPeriods = Array.isArray(parsed) ? parsed : parsed?.periods;
      if (
        !Array.isArray(rawPeriods) ||
        rawPeriods.length === 0 ||
        !rawPeriods.every(
          (p: unknown) =>
            typeof p === 'object' &&
            p !== null &&
            'id' in p &&
            'name' in p &&
            Array.isArray((p as PeriodConfig).shifts)
        )
      ) {
        showToast('Неверный формат файла резервной копии');
        return;
      }
      setPeriods(rawPeriods as PeriodConfig[]);
      setSelectedPeriodId('all');
      showToast('Резервная копия восстановлена');
    } catch {
      showToast('Не удалось прочитать JSON-файл');
    }
  };

  const handleResetToSeed = async () => {
    if (user) {
      setSyncing(true);
      try {
        await clearSyncQueue(user.id);
        setPendingSyncCount(0);
        const fresh = await resetToSeedRemote(user.id);
        setPeriods(fresh);
        setSelectedPeriodId('all');
        showToast('Восстановлены данные из Google Таблицы');
      } catch {
        showToast('Не удалось сбросить облачные данные');
      } finally {
        setSyncing(false);
      }
    } else {
      setPeriods(seedData as PeriodConfig[]);
      setSelectedPeriodId('all');
      showToast('Восстановлены данные из Google Таблицы');
    }
  };

  if (!authReady) {
    return (
      <div className="min-h-dvh flex items-center justify-center bg-[var(--bg-canvas)] text-sm text-[var(--ink-secondary)]">
        Загрузка…
      </div>
    );
  }

  if (!user && !offlineMode) {
    return (
      <ConfigProvider locale={ruRU} theme={antdThemeConfig}>
        <MotionConfig reducedMotion="user">
          <AuthScreen onContinueOffline={handleContinueOffline} />
        </MotionConfig>
      </ConfigProvider>
    );
  }

  return (
    <ConfigProvider locale={ruRU} theme={antdThemeConfig}>
      <MotionConfig reducedMotion="user">
        <div className="min-h-dvh flex flex-col lg:flex-row bg-[var(--bg-canvas)] text-[var(--ink-primary)]">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 border-r border-[var(--border-subtle)] bg-[var(--bg-sidebar)] px-3.5 py-5 justify-between z-30">
          <div className="space-y-6">
            <div className="flex items-center gap-2.5 px-2.5">
              <div className="w-8 h-8 rounded-lg bg-[var(--accent)] text-white flex items-center justify-center shrink-0">
                <Truck className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="text-sm font-bold tracking-[-0.02em] leading-none">
                  КурьерПро
                </div>
                <div className="flex items-center gap-1 text-xs font-medium text-[var(--ink-muted)] mt-1">
                  {user ? (
                    <>
                      <Cloud
                        className={`w-3 h-3 shrink-0 ${
                          !isOnline || pendingSyncCount > 0
                            ? 'text-[var(--accent)]'
                            : 'text-[var(--profit)]'
                        }`}
                      />
                      <span
                        className="truncate cursor-pointer"
                        onClick={() => {
                          if (pendingSyncCount > 0 && isOnline) {
                            void runFlushQueue(user.id, true);
                          }
                        }}
                        title={
                          pendingSyncCount > 0
                            ? `Ожидает синхронизации: ${pendingSyncCount}`
                            : undefined
                        }
                      >
                        {syncing
                          ? 'Синхронизация…'
                          : !isOnline
                          ? `Офлайн${pendingSyncCount > 0 ? ` (${pendingSyncCount})` : ''}`
                          : pendingSyncCount > 0
                          ? `В очереди: ${pendingSyncCount}`
                          : user.email}
                      </span>
                    </>
                  ) : (
                    <>
                      <HardDrive className="w-3 h-3 text-[var(--accent)]" />
                      <span>Локально (IndexedDB)</span>
                    </>
                  )}
                </div>
              </div>
            </div>

            <nav className="space-y-0.5">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveTab(item.id)}
                    aria-current={isActive ? 'page' : undefined}
                    className={`relative w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-[13px] font-semibold transition-colors cursor-pointer ${
                      isActive
                        ? 'text-[var(--ink-primary)]'
                        : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:bg-[var(--bg-hover)]'
                    }`}
                  >
                    {isActive && (
                      <motion.div
                        layoutId="desktop-nav-pill"
                        transition={{ type: 'spring', duration: 0.38, bounce: 0 }}
                        className="absolute inset-0 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] shadow-2xs"
                      />
                    )}
                    <Icon
                      className={`w-4 h-4 relative z-10 ${
                        isActive ? 'text-[var(--accent)]' : ''
                      }`}
                    />
                    <span className="relative z-10">{item.label}</span>
                  </button>
                );
              })}
            </nav>

            <div className="pt-4 border-t border-[var(--border-subtle)] space-y-1.5">
              <div className="px-2.5 text-xs font-semibold uppercase tracking-[0.05em] text-[var(--ink-muted)]">
                Учетный период
              </div>
              <div className="space-y-0.5">
                <button
                  type="button"
                  onClick={() => handleSelectPeriod('all')}
                  className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                    selectedPeriodId === 'all'
                      ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
                      : 'text-[var(--ink-secondary)] hover:bg-[var(--bg-hover)]'
                  }`}
                >
                  Все периоды (накопительно)
                </button>
                {periods.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => handleSelectPeriod(p.id)}
                    className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                      selectedPeriodId === p.id
                        ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
                        : 'text-[var(--ink-secondary)] hover:bg-[var(--bg-hover)]'
                    }`}
                  >
                    <span>{p.name}</span>
                    <span className="tabular-nums-clean opacity-75">{p.shifts.length}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="space-y-2.5 pt-4 border-t border-[var(--border-subtle)]">
            <Button
              type="primary"
              size="large"
              block
              icon={<Plus className="w-4 h-4" />}
              onClick={handleOpenNewShift}
              className="!font-semibold !shadow-none"
            >
              Новая смена
            </Button>

            <div className="grid grid-cols-2 gap-1.5">
              <Button
                size="middle"
                onClick={toggleTheme}
                icon={
                  darkMode ? (
                    <Moon className="w-3.5 h-3.5 text-[var(--accent)]" />
                  ) : (
                    <Sun className="w-3.5 h-3.5 text-[var(--accent)]" />
                  )
                }
                className="!font-semibold"
              >
                {darkMode ? 'Ночь' : 'День'}
              </Button>

              <Button
                size="middle"
                onClick={handleSignOut}
                icon={<LogOut className="w-3.5 h-3.5" />}
                className="!font-semibold"
              >
                Выйти
              </Button>
            </div>
          </div>
        </aside>

        {/* Main Content Area */}
        <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
          {/* Mobile Top Bar */}
          <header className="lg:hidden sticky top-0 z-30 bg-[var(--bg-surface)]/95 backdrop-blur-md border-b border-[var(--border-subtle)] px-3 pt-[max(0.3rem,env(safe-area-inset-top))] pb-1.5 flex items-center justify-between gap-2 min-h-12">
            <div className="flex items-center gap-2 shrink-0">
              <div className="w-7 h-7 rounded-lg bg-[var(--accent)] text-white flex items-center justify-center shrink-0">
                <Truck className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <span className="block text-sm font-bold tracking-[-0.02em] leading-tight whitespace-nowrap">
                  КурьерПро
                </span>
                <button
                  type="button"
                  onClick={() => {
                    if (user && pendingSyncCount > 0 && isOnline) {
                      void runFlushQueue(user.id, true);
                    }
                  }}
                  aria-label="Состояние синхронизации"
                  className="block text-[11px] font-medium text-[var(--ink-muted)] leading-tight whitespace-nowrap text-left cursor-pointer"
                >
                  {user
                    ? syncing
                      ? 'Синхронизация…'
                      : !isOnline
                      ? `Офлайн${pendingSyncCount > 0 ? ` (${pendingSyncCount})` : ''}`
                      : pendingSyncCount > 0
                      ? `В очереди: ${pendingSyncCount}`
                      : 'Облако'
                    : 'Локально'}
                </button>
              </div>
            </div>

            <div className="flex items-center gap-1.5 min-w-0 flex-1 justify-end">
              <Select
                size="middle"
                variant="borderless"
                value={selectedPeriodId}
                onChange={(val) => handleSelectPeriod(val)}
                options={periodSelectOptions}
                popupMatchSelectWidth={false}
                suffix={<ChevronDown className="w-4 h-4 text-[var(--ink-secondary)]" />}
                aria-label="Выбор периода"
                className="header-period-select !bg-[var(--bg-recessed)]/80 !rounded-lg min-w-0 max-w-[155px] sm:max-w-[240px]"
              />

              <Dropdown
                trigger={['click']}
                placement="bottomRight"
                menu={{
                  items: [
                    {
                      key: 'vehicle',
                      icon: <Car className="w-4 h-4" />,
                      label: 'Мой транспорт',
                      onClick: () => setActiveTab('vehicle'),
                    },
                    {
                      key: 'settings',
                      icon: <SlidersHorizontal className="w-4 h-4" />,
                      label: 'Тарифы и данные',
                      onClick: () => setActiveTab('settings'),
                    },
                    { type: 'divider' },
                    {
                      key: 'theme',
                      icon: darkMode ? (
                        <Sun className="w-4 h-4" />
                      ) : (
                        <Moon className="w-4 h-4" />
                      ),
                      label: darkMode ? 'Светлая тема' : 'Тёмная тема',
                      onClick: toggleTheme,
                    },
                  ] satisfies MenuProps['items'],
                }}
              >
                <Button
                  size="middle"
                  type="text"
                  aria-label="Меню разделов и настроек"
                  icon={
                    <Menu
                      className={`w-[18px] h-[18px] ${
                        activeTab === 'vehicle' || activeTab === 'settings'
                          ? 'text-[var(--accent)]'
                          : ''
                      }`}
                    />
                  }
                  className="!px-0 !w-8 !h-8 shrink-0 !rounded-lg !bg-[var(--bg-recessed)]/60 !border-0"
                />
              </Dropdown>
            </div>
          </header>

          {/* Page Container */}
          <main className="flex-1 w-full max-w-[1220px] mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-7 pb-24 lg:pb-10">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={`${activeTab}-${selectedPeriodId}`}
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.15, ease: [0.2, 0, 0, 1] }}
              >
                <Suspense
                  fallback={
                    <div className="py-12 text-center text-sm text-[var(--ink-muted)]">
                      Загрузка раздела…
                    </div>
                  }
                >
                  {activeTab === 'overview' && (
                    <OverviewView
                      data={dashboardData}
                      benchmarkTargets={benchmarkTargets}
                      onUpdateBenchmarkTargets={handleUpdateBenchmarkTargets}
                      onResetBenchmarkTargets={handleResetBenchmarkTargets}
                      onNavigate={setActiveTab}
                      onSelectPeriod={handleSelectPeriod}
                      onAddShift={handleOpenNewShift}
                    />
                  )}
                  {activeTab === 'calculator' && (
                    <CalculatorView
                      periodOnHand={dashboardData.summary.moneyOnHand}
                      periodName={dashboardData.summary.name}
                    />
                  )}
                  {activeTab === 'analytics' && (
                    <AnalyticsView
                      data={dashboardData}
                      onEditShift={handleEditShift}
                    />
                  )}
                  {activeTab === 'journal' && (
                    <JournalView
                      shifts={dashboardData.shifts}
                      onEditShift={handleEditShift}
                      onDeleteShift={handleDeleteShift}
                      onAddShift={handleOpenNewShift}
                    />
                  )}
                  {activeTab === 'vehicle' && (
                    <VehicleView
                      summary={dashboardData.summary}
                      allSummary={dashboardData.allSummary}
                    />
                  )}
                  {activeTab === 'settings' && (
                    <SettingsView
                      periods={periods}
                      benchmarkTargets={benchmarkTargets}
                      onUpdateBenchmarkTargets={handleUpdateBenchmarkTargets}
                      onResetBenchmarkTargets={handleResetBenchmarkTargets}
                      onUpdatePeriodRates={handleUpdatePeriodRates}
                      onCreatePeriod={handleCreatePeriod}
                      onDeletePeriod={handleDeletePeriod}
                      onExportJson={handleExportJson}
                      onImportJson={handleImportJson}
                      onResetToSeed={handleResetToSeed}
                      onSignOut={handleSignOut}
                    />
                  )}
                </Suspense>
              </motion.div>
            </AnimatePresence>
          </main>
        </div>

        {/* Mobile Bottom Navigation */}
        <nav className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-[var(--bg-surface)] border-t border-[var(--border-subtle)] px-2 pt-2 pb-2 grid grid-cols-5 items-center justify-items-center">
          {[...NAV_ITEMS.slice(0, 2), null, ...NAV_ITEMS.slice(2, 4)].map((item) => {
            if (!item) {
              return (
                <Button
                  key="add-shift"
                  type="primary"
                  size="large"
                  onClick={handleOpenNewShift}
                  aria-label="Добавить смену"
                  icon={<Plus className="w-6 h-6" />}
                  className="!-mt-5 !w-13 !h-13 !rounded-2xl !flex !items-center !justify-center !shadow-lg"
                />
              );
            }
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <Button
                key={item.id}
                type="text"
                onClick={() => setActiveTab(item.id)}
                aria-current={isActive ? 'page' : undefined}
                aria-label={item.label}
                className={`!w-full !h-11 !px-1 !rounded-xl !bg-transparent hover:!bg-transparent focus:!bg-transparent active:!bg-transparent !flex !flex-col !items-center !justify-center !gap-0.5 ${
                  isActive ? '!text-[var(--accent)]' : '!text-[var(--ink-muted)]'
                }`}
              >
                <Icon className="w-[22px] h-[22px] shrink-0" />
                <span className="text-xs font-semibold leading-tight">{item.shortLabel}</span>
              </Button>
            );
          })}
        </nav>

        {/* Shift Add/Edit Modal */}
        <Suspense fallback={null}>
          <ShiftModal
            isOpen={modalOpen}
            initialShift={editingShift}
            lastShift={dashboardData.shifts[dashboardData.shifts.length - 1] ?? null}
            periods={periods}
            onClose={() => setModalOpen(false)}
            onSave={handleSaveShift}
            onDelete={handleDeleteShift}
          />
        </Suspense>

        {/* Toast Notification */}
        <AnimatePresence>
          {toast && (
            <motion.div
              initial={{ opacity: 0, y: 12, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.98 }}
              transition={{ duration: 0.2, ease: [0.2, 0, 0, 1] }}
              className="fixed bottom-20 lg:bottom-6 right-4 lg:right-6 z-50 flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[var(--ink-primary)] text-[var(--bg-surface)] text-xs font-semibold shadow-lg"
            >
              <CheckCircle2 className="w-4 h-4 text-[var(--profit)]" />
              {toast}
            </motion.div>
          )}
        </AnimatePresence>
        </div>
      </MotionConfig>
    </ConfigProvider>
  );
}

export default App;
