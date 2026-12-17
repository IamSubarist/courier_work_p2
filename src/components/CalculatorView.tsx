import { useEffect, useMemo, useState } from 'react';
import { Button, Drawer, InputNumber, Segmented, Slider } from 'antd';
import { Calculator, ChevronUp, RotateCcw, Target, Wallet } from 'lucide-react';
import { formatRub } from '../utils/calculations';

const CALCULATOR_STORAGE_KEY = 'courier_pro_min_calc_v1';

type CalcMode = 'rate' | 'goal';

interface CalculatorSettings {
  mode: CalcMode;
  minRate: number;
  ordersCount: number;
  alreadyEarned: number;
  targetBalance: number;
  goalOrdersCount: number;
  serviceFeePct: number;
  vatFeePct: number;
  partnerFeePct: number;
  taxPct: number;
}

const DEFAULT_SETTINGS: CalculatorSettings = {
  mode: 'rate',
  minRate: 200,
  ordersCount: 15,
  alreadyEarned: 0,
  targetBalance: 5000,
  goalOrdersCount: 10,
  serviceFeePct: 9.83,
  vatFeePct: 2.2,
  partnerFeePct: 4,
  taxPct: 4,
};

const ORDER_PRESETS = [5, 10, 15, 20, 25];
const GOAL_BRANCH_PRESETS = [3, 5, 10, 15, 20, 25];
const TARGET_PRESETS = [3000, 5000, 7000, 10000];

interface CalculatorViewProps {
  periodOnHand: number;
  periodName: string;
}

export function CalculatorView({ periodOnHand, periodName }: CalculatorViewProps) {
  const [settings, setSettings] = useState<CalculatorSettings>(() => {
    try {
      const raw = localStorage.getItem(CALCULATOR_STORAGE_KEY);
      if (raw) {
        const parsed = { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
        parsed.ordersCount = Math.min(25, Math.max(0, parsed.ordersCount));
        parsed.goalOrdersCount = Math.min(30, Math.max(1, parsed.goalOrdersCount || 10));
        parsed.targetBalance = Math.max(0, parsed.targetBalance ?? DEFAULT_SETTINGS.targetBalance);
        parsed.mode = parsed.mode === 'goal' ? 'goal' : 'rate';
        return parsed;
      }
    } catch {
      // ignore storage errors
    }
    return DEFAULT_SETTINGS;
  });

  const [detailsOpen, setDetailsOpen] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(CALCULATOR_STORAGE_KEY, JSON.stringify(settings));
    } catch {
      // ignore storage errors
    }
  }, [settings]);

  const update = (patch: Partial<CalculatorSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  };

  const resetRates = () => {
    update({
      serviceFeePct: DEFAULT_SETTINGS.serviceFeePct,
      vatFeePct: DEFAULT_SETTINGS.vatFeePct,
      partnerFeePct: DEFAULT_SETTINGS.partnerFeePct,
      taxPct: DEFAULT_SETTINGS.taxPct,
    });
  };

  const calc = useMemo(() => {
    const grossTotal = settings.minRate * settings.ordersCount;
    const totalPct =
      settings.serviceFeePct +
      settings.vatFeePct +
      settings.partnerFeePct +
      settings.taxPct;

    const netFactor = Math.max(0.01, 1 - totalPct / 100);
    const neededNet = Math.max(0, settings.targetBalance - settings.alreadyEarned);
    const neededGross = neededNet > 0 ? neededNet / netFactor : 0;
    const safeGoalOrders = Math.max(1, settings.goalOrdersCount);
    const goalGrossPerOrder = neededGross / safeGoalOrders;
    const goalNetPerOrder = neededNet / safeGoalOrders;

    const activeGross = settings.mode === 'goal' ? neededGross : grossTotal;

    const serviceFee = (activeGross * settings.serviceFeePct) / 100;
    const vatFee = (activeGross * settings.vatFeePct) / 100;
    const partnerFee = (activeGross * settings.partnerFeePct) / 100;
    const taxFee = (activeGross * settings.taxPct) / 100;
    const totalDeductions = serviceFee + vatFee + partnerFee + taxFee;

    const netForOrders = grossTotal * (1 - totalPct / 100);
    const netPerOrder =
      settings.ordersCount > 0
        ? netForOrders / settings.ordersCount
        : settings.minRate * (1 - totalPct / 100);
    const grandTotal = settings.alreadyEarned + netForOrders;

    return {
      grossTotal,
      totalPct,
      serviceFee,
      vatFee,
      partnerFee,
      taxFee,
      totalDeductions,
      netForOrders,
      netPerOrder,
      grandTotal,
      neededNet,
      neededGross,
      goalGrossPerOrder,
      goalNetPerOrder,
    };
  }, [settings]);

  const resultsBreakdownContent = (
    <>
      <div className="p-5 sm:p-6 bg-gradient-to-br from-[var(--accent-soft)]/35 via-[var(--bg-surface)] to-[var(--profit-soft)]/35 space-y-4">
        {settings.mode === 'goal' ? (
          <>
            <div>
              <div className="text-xs sm:text-sm font-semibold text-[var(--ink-secondary)]">
                Для баланса {formatRub(settings.targetBalance)} за {settings.goalOrdersCount} зак.
              </div>
              <div className="text-3xl sm:text-4xl font-extrabold tracking-[-0.03em] text-[var(--profit)] mt-1.5 tabular-nums-clean">
                {calc.neededNet > 0 ? `~${formatRub(calc.goalGrossPerOrder)}/зак.` : 'Цель достигнута!'}
              </div>
              <div className="text-xs text-[var(--ink-muted)] mt-1 tabular-nums-clean">
                {calc.neededNet > 0
                  ? `После удержаний: ~${formatRub(calc.goalNetPerOrder)}/зак. · до удержаний ${formatRub(calc.neededGross)}`
                  : `Уже заработано ${formatRub(settings.alreadyEarned)} при цели ${formatRub(settings.targetBalance)}`}
              </div>
            </div>

            <div className="pt-4 border-t border-[var(--border-subtle)]">
              <div className="text-xs sm:text-sm font-semibold text-[var(--ink-secondary)]">
                Осталось добрать чистыми
              </div>
              <div className="text-2xl sm:text-3xl font-extrabold tracking-[-0.03em] text-[var(--ink-primary)] mt-1 tabular-nums-clean">
                {formatRub(calc.neededNet)}
              </div>
              <div className="text-xs text-[var(--ink-secondary)] mt-1 tabular-nums-clean">
                {formatRub(settings.targetBalance)} (цель) − {formatRub(settings.alreadyEarned)} (уже есть) · удержания {formatRub(calc.totalDeductions)}
              </div>
            </div>
          </>
        ) : (
          <>
            <div>
              <div className="text-xs sm:text-sm font-semibold text-[var(--ink-secondary)]">
                После удержаний за {settings.ordersCount} зак. по {formatRub(settings.minRate)}
              </div>
              <div className="text-3xl sm:text-4xl font-extrabold tracking-[-0.03em] text-[var(--profit)] mt-1.5 tabular-nums-clean">
                {formatRub(calc.netForOrders)}
              </div>
              <div className="text-xs text-[var(--ink-muted)] mt-1 tabular-nums-clean">
                Грязными: {formatRub(calc.grossTotal)} · удержано {formatRub(calc.totalDeductions)}
              </div>
            </div>

            <div className="pt-4 border-t border-[var(--border-subtle)]">
              <div className="text-xs sm:text-sm font-semibold text-[var(--ink-secondary)]">
                Итого с уже заработанным
              </div>
              <div className="text-2xl sm:text-3xl font-extrabold tracking-[-0.03em] text-[var(--ink-primary)] mt-1 tabular-nums-clean">
                {formatRub(calc.grandTotal)}
              </div>
              <div className="text-xs text-[var(--ink-secondary)] mt-1 tabular-nums-clean">
                {formatRub(settings.alreadyEarned)} (уже есть) + {formatRub(calc.netForOrders)} (расчёт)
              </div>
            </div>
          </>
        )}
      </div>

      {/* Deduction Breakdown */}
      <div className="p-5 sm:px-6 border-t border-[var(--border-subtle)] space-y-2.5 text-sm">
        <div className="text-xs font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
          Детализация удержаний
        </div>

        <div className="flex items-center justify-between gap-2">
          <span className="text-[var(--ink-secondary)]">
            Комиссия сервиса ({settings.serviceFeePct.toString().replace('.', ',')}%)
          </span>
          <span className="tabular-nums-clean font-semibold text-[var(--cost)]">
            −{formatRub(calc.serviceFee)}
          </span>
        </div>

        <div className="flex items-center justify-between gap-2">
          <span className="text-[var(--ink-secondary)]">
            Комиссия сервиса, НДС ({settings.vatFeePct.toString().replace('.', ',')}%)
          </span>
          <span className="tabular-nums-clean font-semibold text-[var(--cost)]">
            −{formatRub(calc.vatFee)}
          </span>
        </div>

        <div className="flex items-center justify-between gap-2">
          <span className="text-[var(--ink-secondary)]">
            Комиссия партнёра ({settings.partnerFeePct.toString().replace('.', ',')}%)
          </span>
          <span className="tabular-nums-clean font-semibold text-[var(--cost)]">
            −{formatRub(calc.partnerFee)}
          </span>
        </div>

        <div className="flex items-center justify-between gap-2">
          <span className="text-[var(--ink-secondary)]">
            Налог самозанятого ({settings.taxPct.toString().replace('.', ',')}%)
          </span>
          <span className="tabular-nums-clean font-semibold text-[var(--cost)]">
            −{formatRub(calc.taxFee)}
          </span>
        </div>

        <div className="pt-2.5 border-t border-[var(--border-subtle)] flex items-center justify-between gap-2 font-bold">
          <span className="text-[var(--ink-primary)]">Итого удержано</span>
          <span className="tabular-nums-clean text-[var(--cost)]">
            −{formatRub(calc.totalDeductions)} ({calc.totalPct.toFixed(2).replace('.', ',')}%)
          </span>
        </div>
      </div>
    </>
  );

  const alreadyEarnedBlock = (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
        <label className="text-sm font-bold text-[var(--ink-primary)] inline-flex items-center gap-1.5">
          <Wallet className="w-4 h-4 text-[var(--profit)]" />
          Уже заработано чистыми (₽)
        </label>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() =>
              update({ alreadyEarned: Math.max(0, Math.round(periodOnHand)) })
            }
            className="text-xs font-semibold text-[var(--accent)] hover:underline cursor-pointer"
          >
            Из периода ({periodName})
          </button>
          {settings.alreadyEarned > 0 && (
            <button
              type="button"
              onClick={() => update({ alreadyEarned: 0 })}
              className="text-xs font-semibold text-[var(--ink-muted)] hover:text-[var(--ink-primary)] cursor-pointer"
            >
              Сброс
            </button>
          )}
        </div>
      </div>

      <InputNumber
        size="large"
        min={0}
        step={500}
        className="!w-full tabular-nums-clean"
        value={settings.alreadyEarned}
        onChange={(val) =>
          update({ alreadyEarned: Math.max(0, Number(val) || 0) })
        }
        suffix="₽"
      />
    </div>
  );

  return (
    <div className="space-y-6 pb-24 lg:pb-0">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-[-0.025em] text-[var(--ink-primary)] leading-[1.2]">
            Калькулятор минималки
          </h1>
          <p className="text-sm text-[var(--ink-secondary)] mt-1">
            {settings.mode === 'goal'
              ? 'Расчёт нужной цены заказа и количества заказов для выхода на желаемый баланс чистыми'
              : 'Быстрый расчёт чистого заработка за заказы по минимальному тарифу с учётом комиссий и налога'}
          </p>
        </div>

        <Segmented
          value={settings.mode}
          onChange={(val) => update({ mode: val as CalcMode })}
          options={[
            { label: 'По минималке', value: 'rate' },
            { label: 'К цели баланса', value: 'goal' },
          ]}
          size="large"
          className="self-start sm:self-auto"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left: Inputs */}
        <div className="lg:col-span-7 space-y-5">
          {/* Core Inputs */}
          <section className="panel-surface rounded-2xl p-5 sm:p-6 space-y-5">
            {settings.mode === 'goal' ? (
              <>
                {alreadyEarnedBlock}

                {/* Target Balance */}
                <div className="pt-4 border-t border-[var(--border-subtle)]">
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <label className="text-sm font-bold text-[var(--ink-primary)] inline-flex items-center gap-1.5 min-w-0">
                      <Target className="w-4 h-4 text-[var(--accent)]" />
                      <span>Чистыми на балансе</span>
                    </label>
                    <span className="text-xs text-[var(--ink-muted)] tabular-nums-clean whitespace-nowrap shrink-0">
                      Добрать: {formatRub(calc.neededNet)}
                    </span>
                  </div>

                  <InputNumber
                    size="large"
                    min={0}
                    step={500}
                    className="!w-full tabular-nums-clean"
                    value={settings.targetBalance}
                    onChange={(val) =>
                      update({ targetBalance: Math.max(0, Number(val) || 0) })
                    }
                    suffix="₽"
                  />

                  <div className="grid grid-cols-4 gap-1.5 mt-2">
                    {TARGET_PRESETS.map((amount) => {
                      const active = settings.targetBalance === amount;
                      return (
                        <button
                          key={amount}
                          type="button"
                          onClick={() => update({ targetBalance: amount })}
                          className={`px-2 py-1.5 rounded-lg text-xs font-semibold tabular-nums-clean text-center whitespace-nowrap transition-colors cursor-pointer ${
                            active
                              ? 'bg-[var(--accent)] text-white'
                              : 'bg-[var(--bg-recessed)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                          }`}
                        >
                          {formatRub(amount)}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Goal Orders Count Slider */}
                <div className="pt-4 border-t border-[var(--border-subtle)]">
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <label className="text-sm font-bold text-[var(--ink-primary)]">
                      За сколько заказов выполнить
                    </label>
                    <InputNumber
                      size="middle"
                      min={1}
                      max={30}
                      step={1}
                      className="!w-24 tabular-nums-clean"
                      value={settings.goalOrdersCount}
                      onChange={(val) =>
                        update({
                          goalOrdersCount: Math.min(
                            30,
                            Math.max(1, Math.round(Number(val) || 1))
                          ),
                        })
                      }
                    />
                  </div>

                  <Slider
                    min={1}
                    max={30}
                    step={1}
                    value={Math.min(30, Math.max(1, settings.goalOrdersCount))}
                    onChange={(val) => update({ goalOrdersCount: val })}
                    tooltip={{
                      formatter: (v) =>
                        `${v} зак. · ~${formatRub(calc.neededGross / Math.max(1, v ?? 1))}/зак.`,
                    }}
                  />

                  <div className="mt-2 p-3 rounded-xl bg-[var(--accent-soft)]/35 border border-[var(--accent)]/25 flex items-center justify-between gap-3">
                    <span className="text-xs sm:text-sm font-semibold text-[var(--ink-secondary)]">
                      Нужная цена за 1 заказ:
                    </span>
                    <span className="text-base sm:text-lg font-extrabold text-[var(--profit)] tabular-nums-clean">
                      {calc.neededNet > 0
                        ? `~${formatRub(calc.goalGrossPerOrder)}`
                        : '0 ₽'}
                    </span>
                  </div>

                  {/* Branch presets */}
                  <div className="mt-3">
                    <div className="text-xs font-semibold text-[var(--ink-muted)] mb-2">
                      Ветка вариантов (нажмите, чтобы выбрать):
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                      {GOAL_BRANCH_PRESETS.map((cnt) => {
                        const grossPerOrder = calc.neededGross / cnt;
                        const active = settings.goalOrdersCount === cnt;
                        return (
                          <button
                            key={cnt}
                            type="button"
                            onClick={() => update({ goalOrdersCount: cnt })}
                            className={`p-2.5 rounded-xl border text-left transition-colors cursor-pointer ${
                              active
                                ? 'border-[var(--accent)] bg-[var(--accent-soft)]/45'
                                : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)]/50 hover:bg-[var(--bg-hover)]'
                            }`}
                          >
                            <div className="text-xs text-[var(--ink-muted)] font-medium">
                              {cnt} зак.
                            </div>
                            <div className="text-sm font-bold text-[var(--ink-primary)] tabular-nums-clean mt-0.5">
                              по ~{formatRub(grossPerOrder)}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </>
            ) : (
              <>
                {/* Min Rate */}
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <label className="text-sm font-bold text-[var(--ink-primary)]">
                      Минималка за заказ (₽)
                    </label>
                    <span className="text-xs text-[var(--ink-muted)] tabular-nums-clean">
                      После удержаний: ~{formatRub(calc.netPerOrder)}/зак.
                    </span>
                  </div>

                  <InputNumber
                    size="large"
                    min={0}
                    step={10}
                    className="!w-full tabular-nums-clean"
                    value={settings.minRate}
                    onChange={(val) => update({ minRate: Math.max(0, Number(val) || 0) })}
                    suffix="₽"
                  />
                </div>

                {/* Orders Count */}
                <div className="pt-4 border-t border-[var(--border-subtle)]">
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <label className="text-sm font-bold text-[var(--ink-primary)]">
                      Сколько заказов откатать
                    </label>
                    <InputNumber
                      size="middle"
                      min={0}
                      max={25}
                      step={1}
                      className="!w-24 tabular-nums-clean"
                      value={settings.ordersCount}
                      onChange={(val) =>
                        update({ ordersCount: Math.min(25, Math.max(0, Math.round(Number(val) || 0))) })
                      }
                    />
                  </div>

                  <Slider
                    min={0}
                    max={25}
                    step={1}
                    value={Math.min(25, settings.ordersCount)}
                    onChange={(val) => update({ ordersCount: val })}
                    tooltip={{ formatter: (v) => `${v} зак.` }}
                  />

                  <div className="grid grid-cols-5 sm:flex sm:flex-wrap gap-1.5 mt-1">
                    {ORDER_PRESETS.map((count) => {
                      const active = settings.ordersCount === count;
                      return (
                        <button
                          key={count}
                          type="button"
                          onClick={() => update({ ordersCount: count })}
                          className={`px-1 py-2 sm:px-3 sm:py-1.5 rounded-lg text-xs font-semibold tabular-nums-clean text-center whitespace-nowrap transition-colors cursor-pointer ${
                            active
                              ? 'bg-[var(--accent)] text-white'
                              : 'bg-[var(--bg-recessed)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                          }`}
                        >
                          {count} зак.
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Already Earned */}
                <div className="pt-4 border-t border-[var(--border-subtle)]">
                  {alreadyEarnedBlock}
                </div>
              </>
            )}
          </section>

          {/* Commission & Tax Rates */}
          <section className="panel-surface rounded-2xl p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-bold tracking-[-0.02em] text-[var(--ink-primary)]">
                  Комиссии и налог <span className="whitespace-nowrap">({calc.totalPct.toFixed(2).replace('.', ',')}%)</span>
                </h2>
                <p className="text-xs text-[var(--ink-secondary)] mt-0.5 leading-snug">
                  Ставки сохраняются автоматически и вычитаются из каждого заказа
                </p>
              </div>
              <Button
                size="small"
                icon={<RotateCcw className="w-3.5 h-3.5" />}
                onClick={resetRates}
              >
                По умолч.
              </Button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[var(--ink-secondary)] mb-1.5">
                  Сервис (%)
                </label>
                <InputNumber
                  size="large"
                  min={0}
                  max={100}
                  step={0.1}
                  className="!w-full tabular-nums-clean"
                  value={settings.serviceFeePct}
                  onChange={(val) =>
                    update({ serviceFeePct: Math.max(0, Number(val) || 0) })
                  }
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[var(--ink-secondary)] mb-1.5">
                  НДС сервиса (%)
                </label>
                <InputNumber
                  size="large"
                  min={0}
                  max={100}
                  step={0.1}
                  className="!w-full tabular-nums-clean"
                  value={settings.vatFeePct}
                  onChange={(val) =>
                    update({ vatFeePct: Math.max(0, Number(val) || 0) })
                  }
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[var(--ink-secondary)] mb-1.5">
                  Партнёр / парк (%)
                </label>
                <InputNumber
                  size="large"
                  min={0}
                  max={100}
                  step={0.5}
                  className="!w-full tabular-nums-clean"
                  value={settings.partnerFeePct}
                  onChange={(val) =>
                    update({ partnerFeePct: Math.max(0, Number(val) || 0) })
                  }
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[var(--ink-secondary)] mb-1.5">
                  Налог СЗ (%)
                </label>
                <InputNumber
                  size="large"
                  min={0}
                  max={100}
                  step={0.5}
                  className="!w-full tabular-nums-clean"
                  value={settings.taxPct}
                  onChange={(val) => update({ taxPct: Math.max(0, Number(val) || 0) })}
                />
              </div>
            </div>
          </section>
        </div>

        {/* Right: Results & Breakdown */}
        <div className="lg:col-span-5 space-y-5 lg:sticky lg:top-6 lg:self-start">
          {/* Primary Result Card */}
          <section className="panel-surface rounded-2xl overflow-hidden">
            {resultsBreakdownContent}
          </section>

          {/* Quick Reference Grid (Rate mode) */}
          {settings.mode === 'rate' && (
            <section className="panel-surface rounded-2xl p-5 sm:p-6">
              <div className="flex items-center justify-between gap-2 mb-3">
                <h3 className="text-sm font-bold text-[var(--ink-primary)]">
                  Шпаргалка по минималке {formatRub(settings.minRate)}
                </h3>
                <Calculator className="w-4 h-4 text-[var(--accent)]" />
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {ORDER_PRESETS.map((cnt) => {
                  const net = cnt * calc.netPerOrder;
                  const isSelected = settings.ordersCount === cnt;
                  return (
                    <button
                      key={cnt}
                      type="button"
                      onClick={() => update({ ordersCount: cnt })}
                      className={`p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                        isSelected
                          ? 'border-[var(--accent)] bg-[var(--accent-soft)]/40'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)]/50 hover:bg-[var(--bg-hover)]'
                      }`}
                    >
                      <div className="text-xs text-[var(--ink-muted)] font-medium">
                        {cnt} заказов
                      </div>
                      <div className="text-sm font-bold text-[var(--profit)] tabular-nums-clean mt-0.5">
                        {formatRub(net)}
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>
          )}
        </div>
      </div>

      {/* Mobile Pinned Summary Bar */}
      <div className="lg:hidden fixed inset-x-3 bottom-[calc(5rem+env(safe-area-inset-bottom))] z-20">
        <button
          type="button"
          onClick={() => setDetailsOpen(true)}
          aria-label="Открыть подробный расчёт"
          className="w-full panel-surface bg-[var(--bg-surface)]/95 backdrop-blur-md border border-[var(--border-subtle)] rounded-2xl px-4 py-3 shadow-xl flex items-center justify-between gap-3 text-left cursor-pointer active:scale-[0.99] transition-transform"
        >
          {settings.mode === 'goal' ? (
            <>
              <div className="min-w-0">
                <div className="text-[11px] font-medium text-[var(--ink-muted)] leading-tight">
                  Цель · {settings.goalOrdersCount} зак.
                </div>
                <div className="text-lg font-extrabold tracking-[-0.02em] text-[var(--profit)] tabular-nums-clean leading-tight mt-0.5">
                  {calc.neededNet > 0 ? `~${formatRub(calc.goalGrossPerOrder)}/зак.` : 'Выполнено!'}
                </div>
              </div>

              <div className="flex items-center gap-3 shrink-0">
                <div className="text-right">
                  <div className="text-[11px] font-medium text-[var(--ink-muted)] leading-tight">
                    Добрать
                  </div>
                  <div className="text-base font-bold text-[var(--ink-primary)] tabular-nums-clean leading-tight mt-0.5">
                    {formatRub(calc.neededNet)}
                  </div>
                </div>

                <span className="w-8 h-8 rounded-xl bg-[var(--accent-soft)]/60 text-[var(--accent)] flex items-center justify-center shrink-0">
                  <ChevronUp className="w-4 h-4" />
                </span>
              </div>
            </>
          ) : (
            <>
              <div className="min-w-0">
                <div className="text-[11px] font-medium text-[var(--ink-muted)] leading-tight">
                  После удержаний · {settings.ordersCount} зак.
                </div>
                <div className="text-lg font-extrabold tracking-[-0.02em] text-[var(--profit)] tabular-nums-clean leading-tight mt-0.5">
                  {formatRub(calc.netForOrders)}
                </div>
              </div>

              <div className="flex items-center gap-3 shrink-0">
                <div className="text-right">
                  <div className="text-[11px] font-medium text-[var(--ink-muted)] leading-tight">
                    Итого
                  </div>
                  <div className="text-base font-bold text-[var(--ink-primary)] tabular-nums-clean leading-tight mt-0.5">
                    {formatRub(calc.grandTotal)}
                  </div>
                </div>

                <span className="w-8 h-8 rounded-xl bg-[var(--accent-soft)]/60 text-[var(--accent)] flex items-center justify-center shrink-0">
                  <ChevronUp className="w-4 h-4" />
                </span>
              </div>
            </>
          )}
        </button>
      </div>

      {/* Mobile Details Popup Drawer */}
      <Drawer
        open={detailsOpen}
        onClose={() => setDetailsOpen(false)}
        placement="bottom"
        size="default"
        title={
          <div className="flex items-center gap-2">
            <Calculator className="w-4 h-4 text-[var(--accent)]" />
            <span>Детали расчёта</span>
          </div>
        }
        styles={{
          wrapper: { height: 'auto', maxHeight: '88dvh' },
          body: { padding: 0, maxHeight: '78dvh', overflowY: 'auto' },
        }}
        className="rounded-t-3xl overflow-hidden"
      >
        {resultsBreakdownContent}
      </Drawer>
    </div>
  );
}
