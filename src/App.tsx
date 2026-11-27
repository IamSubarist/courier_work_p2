import { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence, MotionConfig } from 'framer-motion';
import type { User } from '@supabase/supabase-js';
import {
  LayoutDashboard,
  BarChart3,
  NotebookTabs,
  SlidersHorizontal,
  Plus,
  Sun,
  Moon,
  Truck,
  CheckCircle2,
  LogOut,
  Cloud,
  HardDrive,
} from 'lucide-react';
import seedData from './data/seedData.json';
import { supabase } from './lib/supabase';
import { readCachedPeriods, writeCachedPeriods } from './lib/indexedDbCache';
import {
  deleteShiftRemote,
  fetchUserPeriods,
  resetToSeedRemote,
  updatePeriodRatesRemote,
  upsertShiftRemote,
} from './services/courierSync';
import type { ComputedShift, PeriodConfig, ShiftInput } from './types/courier';
import { buildDashboardData, createEmptyShift } from './utils/calculations';
import { OverviewView } from './components/OverviewView';
import { AnalyticsView } from './components/AnalyticsView';
import { JournalView } from './components/JournalView';
import { SettingsView } from './components/SettingsView';
import { ShiftModal } from './components/ShiftModal';
import { AuthScreen } from './components/AuthScreen';

type NavTab = 'overview' | 'analytics' | 'journal' | 'settings';

const THEME_KEY = 'courier_pro_theme_v1';
const OFFLINE_KEY = 'courier_pro_offline_mode_v1';

const NAV_ITEMS: { id: NavTab; label: string; shortLabel: string; icon: typeof LayoutDashboard }[] = [
  { id: 'overview', label: 'Обзор и KPI', shortLabel: 'Обзор', icon: LayoutDashboard },
  { id: 'analytics', label: 'Дашборд аналитики', shortLabel: 'Графики', icon: BarChart3 },
  { id: 'journal', label: 'Журнал смен', shortLabel: 'Журнал', icon: NotebookTabs },
  { id: 'settings', label: 'Тарифы и данные', shortLabel: 'Тарифы', icon: SlidersHorizontal },
];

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

  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      return localStorage.getItem(THEME_KEY) === 'dark';
    } catch {
      return false;
    }
  });

  const [activeTab, setActiveTab] = useState<NavTab>('overview');
  const [selectedPeriodId, setSelectedPeriodId] = useState<string | 'all'>('all');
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

  // Load IndexedDB cache first, then sync with Supabase
  useEffect(() => {
    if (!authReady) return;
    const cacheKey = user ? user.id : offlineMode ? 'offline-local' : null;
    if (!cacheKey) return;

    let cancelled = false;

    (async () => {
      const cached = await readCachedPeriods(cacheKey);
      if (!cancelled && cached && cached.length > 0) {
        setPeriods(cached);
      }

      if (user) {
        setSyncing(true);
        try {
          const remote = await fetchUserPeriods(user.id);
          if (!cancelled) {
            setPeriods(remote);
            await writeCachedPeriods(user.id, remote);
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
  }, [darkMode]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 2600);
  };

  const dashboardData = useMemo(
    () => buildDashboardData(periods, selectedPeriodId),
    [periods, selectedPeriodId]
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
      } catch {
        showToast('Сохранено локально (ошибка сети)');
      }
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
      try {
        await deleteShiftRemote(user.id, shiftId);
      } catch {
        // ignore
      }
    }
    showToast('Смена удалена из журнала');
  };

  const handleUpdatePeriodRates = async (
    periodId: string,
    patch: Partial<Pick<PeriodConfig, 'bonus1Rate' | 'bonus2Rate' | 'depositPerDay'>>
  ) => {
    setPeriods((prev) =>
      prev.map((p) => (p.id === periodId ? { ...p, ...patch } : p))
    );
    if (user) {
      try {
        await updatePeriodRatesRemote(user.id, periodId, patch);
      } catch {
        // ignore
      }
    }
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

  const handleResetToSeed = async () => {
    if (user) {
      setSyncing(true);
      try {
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
      <MotionConfig reducedMotion="user">
        <AuthScreen onContinueOffline={handleContinueOffline} />
      </MotionConfig>
    );
  }

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-dvh flex flex-col lg:flex-row bg-[var(--bg-canvas)] text-[var(--ink-primary)]">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 border-r border-[var(--border-subtle)] bg-[var(--bg-sidebar)] px-3.5 py-5 justify-between z-30">
          <div className="space-y-6">
            <div className="flex items-center gap-2.5 px-2.5">
              <div className="w-8 h-8 rounded-lg bg-[var(--accent)] text-white flex items-center justify-center">
                <Truck className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="text-sm font-bold tracking-[-0.02em] leading-none">
                  КурьерПро
                </div>
                <div className="flex items-center gap-1 text-[11px] font-medium text-[var(--ink-muted)] mt-1">
                  {user ? (
                    <>
                      <Cloud className="w-3 h-3 text-[var(--profit)]" />
                      <span className="truncate">{syncing ? 'Синхронизация…' : user.email}</span>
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
              <div className="px-2.5 text-[11px] font-semibold uppercase tracking-[0.05em] text-[var(--ink-muted)]">
                Учетный период
              </div>
              <div className="space-y-0.5">
                <button
                  type="button"
                  onClick={() => setSelectedPeriodId('all')}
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
                    onClick={() => setSelectedPeriodId(p.id)}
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

          <div className="space-y-2 pt-4 border-t border-[var(--border-subtle)]">
            <button
              type="button"
              onClick={handleOpenNewShift}
              className="btn-tactile w-full flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg text-xs font-semibold bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Новая смена
            </button>

            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={toggleTheme}
                className="btn-tactile flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg text-xs font-semibold border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] cursor-pointer"
              >
                {darkMode ? (
                  <Moon className="w-3.5 h-3.5 text-[var(--accent)]" />
                ) : (
                  <Sun className="w-3.5 h-3.5 text-[var(--accent)]" />
                )}
                <span>{darkMode ? 'Ночь' : 'День'}</span>
              </button>

              <button
                type="button"
                onClick={handleSignOut}
                className="btn-tactile flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg text-xs font-semibold border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--ink-secondary)] hover:text-[var(--cost)] cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Выйти</span>
              </button>
            </div>
          </div>
        </aside>

        {/* Main Content Area */}
        <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
          {/* Mobile Top Bar */}
          <header className="lg:hidden sticky top-0 z-30 bg-[var(--bg-surface)]/95 backdrop-blur-md border-b border-[var(--border-subtle)] px-4 py-2.5 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-[var(--accent)] text-white flex items-center justify-center">
                <Truck className="w-3.5 h-3.5" />
              </div>
              <span className="text-sm font-bold tracking-[-0.02em]">
                КурьерПро
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              <select
                value={selectedPeriodId}
                onChange={(e) => setSelectedPeriodId(e.target.value)}
                aria-label="Выбор периода"
                className="px-2 py-1.5 rounded-lg text-xs font-semibold bg-[var(--bg-recessed)] text-[var(--ink-primary)] border border-[var(--border-subtle)] focus:outline-none"
              >
                <option value="all">Все периоды</option>
                {periods.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={toggleTheme}
                aria-label="Переключить тему"
                className="btn-tactile p-1.5 rounded-lg bg-[var(--bg-recessed)] text-[var(--ink-primary)] cursor-pointer"
              >
                {darkMode ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
              </button>

              <button
                type="button"
                onClick={handleSignOut}
                aria-label="Выйти"
                className="btn-tactile p-1.5 rounded-lg bg-[var(--bg-recessed)] text-[var(--ink-secondary)] cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
              </button>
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
                {activeTab === 'overview' && (
                  <OverviewView
                    data={dashboardData}
                    onNavigate={setActiveTab}
                    onSelectPeriod={setSelectedPeriodId}
                    onAddShift={handleOpenNewShift}
                  />
                )}
                {activeTab === 'analytics' && <AnalyticsView data={dashboardData} />}
                {activeTab === 'journal' && (
                  <JournalView
                    shifts={dashboardData.shifts}
                    onEditShift={handleEditShift}
                    onDeleteShift={handleDeleteShift}
                    onAddShift={handleOpenNewShift}
                  />
                )}
                {activeTab === 'settings' && (
                  <SettingsView
                    periods={periods}
                    onUpdatePeriodRates={handleUpdatePeriodRates}
                    onExportJson={handleExportJson}
                    onResetToSeed={handleResetToSeed}
                  />
                )}
              </motion.div>
            </AnimatePresence>
          </main>
        </div>

        {/* Mobile Bottom Navigation */}
        <nav className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-[var(--bg-surface)]/95 backdrop-blur-md border-t border-[var(--border-subtle)] px-2 pt-1.5 pb-[max(0.45rem,env(safe-area-inset-bottom))] flex items-center justify-around">
          {NAV_ITEMS.slice(0, 2).map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`btn-tactile flex flex-col items-center gap-0.5 px-3 py-1 rounded-xl text-[11px] font-semibold cursor-pointer ${
                  isActive ? 'text-[var(--accent)]' : 'text-[var(--ink-muted)]'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span>{item.shortLabel}</span>
              </button>
            );
          })}

          <button
            type="button"
            onClick={handleOpenNewShift}
            aria-label="Добавить смену"
            className="btn-tactile -mt-5 w-12 h-12 rounded-2xl bg-[var(--accent)] text-white flex items-center justify-center shadow-lg cursor-pointer"
          >
            <Plus className="w-6 h-6" />
          </button>

          {NAV_ITEMS.slice(2).map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`btn-tactile flex flex-col items-center gap-0.5 px-3 py-1 rounded-xl text-[11px] font-semibold cursor-pointer ${
                  isActive ? 'text-[var(--accent)]' : 'text-[var(--ink-muted)]'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span>{item.shortLabel}</span>
              </button>
            );
          })}
        </nav>

        {/* Shift Add/Edit Modal */}
        <ShiftModal
          isOpen={modalOpen}
          initialShift={editingShift}
          periods={periods}
          onClose={() => setModalOpen(false)}
          onSave={handleSaveShift}
          onDelete={handleDeleteShift}
        />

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
  );
}

export default App;
