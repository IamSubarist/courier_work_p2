import { useState } from 'react';
import { Button, Dropdown, InputNumber, Modal, Progress, Table } from 'antd';
import type { MenuProps } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import {
  AlertTriangle,
  ArrowUpRight,
  CalendarClock,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  FileText,
  Plus,
  RotateCcw,
  SlidersHorizontal,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import type {
  BenchmarkTargets,
  DashboardData,
  PeriodSummary,
} from '../types/courier';
import { formatDateFull, formatNumber, formatRub, pluralizeRu } from '../utils/calculations';
import { exportShiftsToCsv, printPeriodReport } from '../utils/exportReport';
import { AnimatedNumber } from './AnimatedNumber';

interface OverviewViewProps {
  data: DashboardData;
  benchmarkTargets: BenchmarkTargets;
  onUpdateBenchmarkTargets: (patch: Partial<BenchmarkTargets>) => void;
  onResetBenchmarkTargets: () => void;
  onNavigate: (tab: 'overview' | 'analytics' | 'journal' | 'settings') => void;
  onSelectPeriod: (periodId: string | 'all') => void;
  onAddShift: () => void;
}

export function OverviewView({
  data,
  benchmarkTargets,
  onUpdateBenchmarkTargets,
  onResetBenchmarkTargets,
  onNavigate,
  onSelectPeriod,
  onAddShift,
}: OverviewViewProps) {
  const {
    summary,
    benchmarks,
    periodSummaries,
    expenseProfit,
    comparison,
    forecast,
    pulse,
    shifts,
  } = data;
  const passedCount = benchmarks.filter((b) => b.passed).length;
  const [targetsModalOpen, setTargetsModalOpen] = useState(false);

  const exportMenuItems: MenuProps['items'] = [
    {
      key: 'csv',
      label: 'Скачать CSV (Excel)',
      icon: <FileSpreadsheet className="w-4 h-4 text-[var(--profit)]" />,
      onClick: () => exportShiftsToCsv(shifts, summary.name),
    },
    {
      key: 'pdf',
      label: 'Печать / Отчёт PDF',
      icon: <FileText className="w-4 h-4 text-[var(--accent)]" />,
      onClick: () => printPeriodReport(data),
    },
  ];

  const periodColumns: ColumnsType<PeriodSummary> = [
    {
      title: 'Учетный период',
      dataIndex: 'name',
      key: 'name',
      fixed: 'left',
      width: 140,
      render: (name: string) => (
        <span className="text-[13px] font-semibold text-[var(--ink-primary)] whitespace-nowrap">
          {name}
        </span>
      ),
    },
    {
      title: 'Смен',
      dataIndex: 'shiftsCount',
      key: 'shiftsCount',
      align: 'right',
      width: 72,
      render: (val: number) => (
        <span className="text-[13px] tabular-nums-clean text-[var(--ink-secondary)] whitespace-nowrap">
          {val}
        </span>
      ),
    },
    {
      title: 'Общий доход',
      dataIndex: 'totalIncome',
      key: 'totalIncome',
      align: 'right',
      width: 124,
      render: (val: number) => (
        <span className="text-[13px] tabular-nums-clean font-semibold text-[var(--ink-primary)] whitespace-nowrap">
          {formatRub(val)}
        </span>
      ),
    },
    {
      title: 'До АЗС',
      dataIndex: 'netEarnings',
      key: 'netEarnings',
      align: 'right',
      width: 118,
      render: (val: number) => (
        <span className="text-[13px] tabular-nums-clean text-[var(--ink-primary)] whitespace-nowrap">
          {formatRub(val)}
        </span>
      ),
    },
    {
      title: 'На руках',
      dataIndex: 'moneyOnHand',
      key: 'moneyOnHand',
      align: 'right',
      width: 120,
      render: (val: number) => (
        <span className="text-[13px] tabular-nums-clean font-semibold text-[var(--profit)] whitespace-nowrap">
          {formatRub(val)}
        </span>
      ),
    },
    {
      title: 'Заказы',
      dataIndex: 'totalOrders',
      key: 'totalOrders',
      align: 'right',
      width: 86,
      render: (val: number) => (
        <span className="text-[13px] tabular-nums-clean text-[var(--ink-secondary)] whitespace-nowrap">
          {formatNumber(val)}
        </span>
      ),
    },
    {
      title: 'Пробег',
      dataIndex: 'totalKm',
      key: 'totalKm',
      align: 'right',
      width: 108,
      render: (val: number) => (
        <span className="text-[13px] tabular-nums-clean text-[var(--ink-secondary)] whitespace-nowrap">
          {formatNumber(val)} км
        </span>
      ),
    },
    {
      title: 'Доход / км',
      dataIndex: 'incomePerKm',
      key: 'incomePerKm',
      align: 'right',
      width: 110,
      render: (val: number) => (
        <span className="text-[13px] tabular-nums-clean font-semibold text-[var(--accent)] whitespace-nowrap">
          {val.toFixed(2).replace('.', ',')} ₽
        </span>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl sm:text-2xl font-bold tracking-[-0.025em] text-[var(--ink-primary)] leading-[1.2]">
              Финансовый отчёт
            </h1>
            <span className="hidden sm:inline-flex text-xs font-semibold px-2.5 py-0.5 rounded-lg bg-[var(--accent-soft)] text-[var(--accent)] tabular-nums-clean">
              {summary.name}
            </span>
          </div>
          <p className="text-xs sm:text-sm text-[var(--ink-secondary)] mt-1 tabular-nums-clean">
            {summary.shiftsCount} {pluralizeRu(summary.shiftsCount, ['смена', 'смены', 'смен'])} ·{' '}
            {formatNumber(summary.totalOrders)}{' '}
            {pluralizeRu(summary.totalOrders, ['заказ', 'заказа', 'заказов'])} ·{' '}
            {formatNumber(summary.totalKm)} км
          </p>
        </div>

        {/* Mobile: single clean Export button (Add & Analytics are in bottom tabbar) */}
        <div className="sm:hidden shrink-0">
          <Dropdown menu={{ items: exportMenuItems }} trigger={['click']}>
            <Button
              size="middle"
              icon={<Download className="w-4 h-4 text-[var(--ink-secondary)]" />}
              className="!font-semibold"
            >
              Отчёт
            </Button>
          </Dropdown>
        </div>

        {/* Desktop: full action bar */}
        <div className="hidden sm:flex items-center gap-2 shrink-0">
          <Dropdown menu={{ items: exportMenuItems }} trigger={['click']}>
            <Button
              size="large"
              icon={<Download className="w-4 h-4 text-[var(--ink-muted)]" />}
              className="!font-semibold"
            >
              Отчёт
            </Button>
          </Dropdown>
          <Button
            size="large"
            onClick={() => onNavigate('analytics')}
            icon={<ArrowUpRight className="w-4 h-4 text-[var(--ink-muted)]" />}
            iconPlacement="end"
            className="!font-semibold"
          >
            Аналитика
          </Button>
          <Button
            type="primary"
            size="large"
            onClick={onAddShift}
            icon={<Plus className="w-4 h-4" />}
            className="!font-semibold !shadow-none"
          >
            Новая смена
          </Button>
        </div>
      </div>

      {/* Top Financial Card + 6-Widget Grid */}
      <section className="panel-surface rounded-2xl overflow-hidden">
        <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-[var(--border-subtle)] bg-gradient-to-br from-[var(--accent-soft)]/35 via-[var(--bg-surface)] to-[var(--profit-soft)]/30">
          {/* Primary Comparison: Net Earnings (before fuel) vs Money On Hand (after fuel) */}
          <div className="lg:col-span-7 p-5 sm:p-6 flex flex-col justify-between gap-5">
            <div className="grid grid-cols-2 divide-x divide-[var(--border-subtle)]">
              <div className="pr-3 sm:pr-5">
                <div className="text-xs sm:text-sm font-semibold text-[var(--ink-secondary)] leading-snug">
                  На руках (после АЗС)
                </div>
                <div className="text-xl sm:text-3xl font-extrabold tracking-[-0.03em] text-[var(--profit)] mt-1.5 leading-none tabular-nums-clean">
                  <AnimatedNumber value={summary.moneyOnHand} decimals={0} suffix=" ₽" />
                </div>
                <div className="text-xs text-[var(--ink-muted)] mt-1.5 leading-snug">
                  Выручка − авто − АЗС
                </div>
              </div>

              <div className="pl-3 sm:pl-5">
                <div className="text-xs sm:text-sm font-semibold text-[var(--ink-secondary)] leading-snug">
                  Чистыми (до АЗС)
                </div>
                <div className="text-xl sm:text-3xl font-extrabold tracking-[-0.03em] text-[var(--ink-primary)] mt-1.5 leading-none tabular-nums-clean">
                  <AnimatedNumber value={summary.netEarnings} decimals={0} suffix=" ₽" />
                </div>
                <div className="text-xs text-[var(--ink-muted)] mt-1.5 leading-snug">
                  Доход {formatRub(summary.totalIncome)} − авто
                </div>
              </div>
            </div>

            {/* Cashflow Distribution Bar */}
            <div className="space-y-2">
              <div className="h-2.5 w-full rounded-full overflow-hidden flex bg-[var(--bg-recessed)]">
                {expenseProfit.map((slice) => (
                  <div
                    key={slice.name}
                    style={{
                      width: `${(slice.share * 100).toFixed(1)}%`,
                      backgroundColor: slice.color,
                    }}
                    title={`${slice.name}: ${formatRub(slice.value)}`}
                    className="h-full"
                  />
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs text-[var(--ink-secondary)]">
                {expenseProfit.map((slice) => (
                  <div key={slice.name} className="inline-flex items-center gap-1.5">
                    <span
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{ backgroundColor: slice.color }}
                    />
                    <span>{slice.name}:</span>
                    <span className="tabular-nums-clean font-semibold text-[var(--ink-primary)]">
                      {formatRub(slice.value)}
                    </span>
                    <span className="tabular-nums-clean text-[var(--ink-muted)]">
                      ({(slice.share * 100).toFixed(0)}%)
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Right Column: Unit Economics */}
          <div className="lg:col-span-5 divide-y divide-[var(--border-subtle)] flex flex-col justify-between">
            <div className="p-4 sm:px-6 flex items-center justify-between gap-3">
              <div>
                <div className="text-xs font-medium text-[var(--ink-secondary)]">
                  Валовый доход за период
                </div>
                <div className="text-xs text-[var(--ink-muted)] mt-0.5">
                  Бонусов за период: {formatRub(summary.totalBonuses)}
                </div>
              </div>
              <div className="text-lg font-bold tracking-[-0.02em] text-[var(--ink-primary)]">
                <AnimatedNumber value={summary.totalIncome} decimals={0} suffix=" ₽" />
              </div>
            </div>

            <div className="p-4 sm:px-6 flex items-center justify-between gap-3">
              <div>
                <div className="text-xs font-medium text-[var(--ink-secondary)]">
                  Доход на 1 км пробега
                </div>
                <div className="text-xs text-[var(--ink-muted)] mt-0.5">
                  Себестоимость: {summary.costPerKm.toFixed(2).replace('.', ',')} ₽/км
                </div>
              </div>
              <div
                className={`text-lg font-bold tracking-[-0.02em] ${
                  summary.incomePerKm >= benchmarkTargets.minIncomePerKm
                    ? 'text-[var(--profit)]'
                    : 'text-[var(--cost)]'
                }`}
              >
                <AnimatedNumber value={summary.incomePerKm} decimals={2} suffix=" ₽" />
              </div>
            </div>

            <div className="p-4 sm:px-6 flex items-center justify-between gap-3">
              <div>
                <div className="text-xs font-medium text-[var(--ink-secondary)]">
                  Чистая маржа на 1 км
                </div>
                <div className="text-xs text-[var(--ink-muted)] mt-0.5">
                  Цель: не ниже {benchmarkTargets.minMarginPerKm} ₽/км
                </div>
              </div>
              <div
                className={`text-lg font-bold tracking-[-0.02em] ${
                  summary.netMarginPerKm >= benchmarkTargets.minMarginPerKm
                    ? 'text-[var(--profit)]'
                    : 'text-[var(--cost)]'
                }`}
              >
                <AnimatedNumber value={summary.netMarginPerKm} decimals={2} suffix=" ₽" />
              </div>
            </div>
          </div>
        </div>

        {/* 6-Widget Operational Grid (2 cols mobile, 3 cols desktop) */}
        <div className="grid grid-cols-2 lg:grid-cols-3 border-t border-[var(--border-subtle)] bg-[var(--bg-canvas)]/40">
          <div className="p-4 sm:px-6 border-b border-r border-[var(--border-subtle)]">
            <div className="text-xs font-medium text-[var(--ink-muted)]">Выполнено заказов</div>
            <div className="text-xl font-bold tracking-[-0.02em] text-[var(--ink-primary)] mt-1">
              <AnimatedNumber value={summary.totalOrders} decimals={0} suffix=" зак." />
            </div>
            <div className="text-xs text-[var(--ink-secondary)] mt-0.5 tabular-nums-clean">
              ~{summary.shiftsCount > 0 ? (summary.totalOrders / summary.shiftsCount).toFixed(1).replace('.', ',') : '0'} за смену
            </div>
          </div>

          <div className="p-4 sm:px-6 border-b lg:border-r border-[var(--border-subtle)]">
            <div className="text-xs font-medium text-[var(--ink-muted)]">Рабочий пробег</div>
            <div className="text-xl font-bold tracking-[-0.02em] text-[var(--ink-primary)] mt-1">
              <AnimatedNumber value={summary.totalKm} decimals={0} suffix=" км" />
            </div>
            <div className="text-xs text-[var(--ink-secondary)] mt-0.5 tabular-nums-clean">
              Расход: {summary.avgConsumptionPer100.toFixed(2).replace('.', ',')} л/100 км
            </div>
          </div>

          <div className="p-4 sm:px-6 border-b border-r lg:border-r-0 border-[var(--border-subtle)]">
            <div className="text-xs font-medium text-[var(--ink-muted)]">Средний доход / заказ</div>
            <div className="text-xl font-bold tracking-[-0.02em] text-[var(--ink-primary)] mt-1">
              <AnimatedNumber value={summary.avgIncomePerOrder} decimals={0} suffix=" ₽" />
            </div>
            <div className="text-xs text-[var(--ink-secondary)] mt-0.5 tabular-nums-clean">
              <span className="whitespace-nowrap">Смена: {formatRub(summary.avgIncomePerShift)}</span> ·{' '}
              <span className="whitespace-nowrap">бонус {summary.bonusSharePct.toFixed(0)}%</span>
            </div>
          </div>

          <div className="p-4 sm:px-6 border-b lg:border-b-0 lg:border-r border-[var(--border-subtle)]">
            <div className="text-xs font-medium text-[var(--ink-muted)]">Пробег на 1 заказ</div>
            <div className="text-xl font-bold tracking-[-0.02em] text-[var(--ink-primary)] mt-1">
              <AnimatedNumber value={summary.avgKmPerOrder} decimals={2} suffix=" км" />
            </div>
            <div className="text-xs text-[var(--ink-secondary)] mt-0.5 tabular-nums-clean">
              Топливо: {summary.avgFuelPerOrder.toFixed(2).replace('.', ',')} л / заказ
            </div>
          </div>

          <div className="p-4 sm:px-6 border-r border-[var(--border-subtle)]">
            <div className="text-xs font-medium text-[var(--ink-muted)]">Потрачено топлива</div>
            <div className="text-xl font-bold tracking-[-0.02em] text-[var(--ink-primary)] mt-1">
              <AnimatedNumber value={summary.totalLiters} decimals={1} suffix=" л" />
            </div>
            <div className="text-xs text-[var(--ink-secondary)] mt-0.5 tabular-nums-clean">
              АЗС: {formatRub(summary.totalFuelCost)}{' '}
              <span className="whitespace-nowrap">
                (~{summary.avgFuelPrice.toFixed(2).replace('.', ',')} ₽/л)
              </span>
            </div>
          </div>

          <div className="p-4 sm:px-6">
            <div className="text-xs font-medium text-[var(--ink-muted)]">Аренда авто и депозит</div>
            <div className="text-xl font-bold tracking-[-0.02em] text-[var(--ink-primary)] mt-1">
              <AnimatedNumber value={summary.totalCarCost} decimals={0} suffix=" ₽" />
            </div>
            <div className="text-xs text-[var(--ink-secondary)] mt-0.5 tabular-nums-clean">
              ~{summary.shiftsCount > 0 ? formatRub(summary.totalCarCost / summary.shiftsCount) : '0 ₽'} за смену
            </div>
          </div>
        </div>
      </section>

      {/* Pulse, Forecast & Period-over-Period Comparison (calmer flat surface for hierarchy) */}
      <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3.5">
        {/* Latest Shift */}
        <div className="rounded-2xl p-4 sm:p-5 bg-[var(--bg-recessed)]/65 border border-[var(--border-subtle)] flex flex-col justify-between gap-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[var(--ink-muted)]">
              Последняя смена
            </span>
            {pulse.latestShift && (
              <span className="text-xs font-semibold px-2 py-0.5 rounded-md bg-[var(--bg-recessed)] text-[var(--ink-secondary)] tabular-nums-clean">
                {formatDateFull(pulse.latestShift.date)}
              </span>
            )}
          </div>
          {pulse.latestShift ? (
            <>
              <div
                className={`text-xl font-extrabold tracking-[-0.02em] tabular-nums-clean ${
                  pulse.latestShift.onHand >= 0
                    ? 'text-[var(--profit)]'
                    : 'text-[var(--cost)]'
                }`}
              >
                {formatRub(pulse.latestShift.onHand)}
              </div>
              <div className="text-xs text-[var(--ink-secondary)] tabular-nums-clean">
                {pulse.latestShift.orders} зак. · {formatNumber(pulse.latestShift.km)} км ·{' '}
                <span className="whitespace-nowrap">
                  с расч. ГСМ: {formatRub(pulse.latestShift.netProfitEst)}
                </span>
              </div>
            </>
          ) : (
            <div className="text-sm text-[var(--ink-muted)]">Нет данных</div>
          )}
        </div>

        {/* 7-Day Rolling Pulse */}
        <div className="rounded-2xl p-4 sm:p-5 bg-[var(--bg-recessed)]/65 border border-[var(--border-subtle)] flex flex-col justify-between gap-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[var(--ink-muted)] whitespace-nowrap">
              За 7 дней
            </span>
            <span className="text-xs font-semibold px-2 py-0.5 rounded-md bg-[var(--bg-recessed)] text-[var(--ink-secondary)] tabular-nums-clean whitespace-nowrap">
              {pulse.recentLabel}
            </span>
          </div>
          <div className="text-xl font-extrabold tracking-[-0.02em] text-[var(--ink-primary)] tabular-nums-clean">
            {formatRub(pulse.recentOnHand)}
          </div>
          <div className="text-xs text-[var(--ink-secondary)] tabular-nums-clean">
            {pulse.recentShiftsCount} смен · {formatNumber(pulse.recentOrders)} зак. · {formatNumber(pulse.recentKm)} км
          </div>
        </div>

        {/* End-of-Period Forecast */}
        {forecast && (
          <div className="rounded-2xl p-4 sm:p-5 bg-[var(--bg-recessed)]/65 border border-[var(--border-subtle)] flex flex-col justify-between gap-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[var(--ink-muted)] inline-flex items-center gap-1">
                <CalendarClock className="w-3.5 h-3.5 text-[var(--accent)]" />
                Прогноз ({forecast.periodName})
              </span>
              <span className="text-xs font-semibold text-[var(--accent)] tabular-nums-clean">
                {forecast.daysElapsed}/{forecast.totalDays} дн.
              </span>
            </div>
            <div className="text-xl font-extrabold tracking-[-0.02em] text-[var(--accent)] tabular-nums-clean">
              ~{formatRub(forecast.projectedOnHand)}
            </div>
            <div className="text-xs text-[var(--ink-secondary)] tabular-nums-clean">
              Темп: {formatRub(forecast.avgOnHandPerDay)}/день
              {forecast.daysRemaining > 0
                ? ` · осталось ${forecast.daysRemaining} дн.`
                : ' · период завершён'}
            </div>
          </div>
        )}

        {/* Period-over-Period Comparison */}
        {comparison && (
          <div className="rounded-2xl p-4 sm:p-5 bg-[var(--bg-recessed)]/65 border border-[var(--border-subtle)] flex flex-col justify-between gap-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[var(--ink-muted)]">
                Темп за смену vs
              </span>
              <span className="text-xs font-medium text-[var(--ink-muted)] truncate">
                {comparison.previousName}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-x-3 gap-y-1.5 text-xs">
              {[
                { label: 'На руках', metric: comparison.moneyOnHand },
                { label: 'Доход', metric: comparison.totalIncome },
                { label: 'Доход/км', metric: comparison.incomePerKm },
                { label: 'Ср. чек', metric: comparison.avgIncomePerOrder },
              ].map(({ label, metric }) => {
                const pct = metric.deltaPct;
                const isUp = pct !== null && pct >= 0;
                return (
                  <div key={label} className="flex items-center justify-between gap-1">
                    <span className="text-[var(--ink-secondary)] truncate">{label}</span>
                    {pct !== null ? (
                      <span
                        className={`inline-flex items-center gap-0.5 font-bold tabular-nums-clean ${
                          isUp ? 'text-[var(--profit)]' : 'text-[var(--cost)]'
                        }`}
                      >
                        {isUp ? (
                          <TrendingUp className="w-3 h-3" />
                        ) : (
                          <TrendingDown className="w-3 h-3" />
                        )}
                        {isUp ? '+' : ''}
                        {pct.toFixed(0)}%
                      </span>
                    ) : (
                      <span className="text-[var(--ink-muted)]">—</span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </section>

      {/* Redesigned Efficiency Benchmarks (4 transparent cards) */}
      <section className="panel-surface rounded-2xl overflow-hidden">
        <div className="px-5 sm:px-6 py-4 border-b border-[var(--border-subtle)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold tracking-[-0.02em] text-[var(--ink-primary)]">
              Контрольные нормативы эффективности
            </h2>
            <p className="text-xs text-[var(--ink-secondary)] mt-0.5">
              Прозрачный контроль рентабельности пробега и нагрузки на заказ
            </p>
          </div>
          <div className="flex items-center gap-2.5">
            <span
              className={`inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-semibold tabular-nums-clean ${
                passedCount === benchmarks.length
                  ? 'bg-[var(--profit-soft)] text-[var(--profit)]'
                  : 'bg-[var(--accent-soft)] text-[var(--accent)]'
              }`}
            >
              Выполнено {passedCount} из {benchmarks.length}
            </span>
            <Button
              size="middle"
              icon={<SlidersHorizontal className="w-3.5 h-3.5" />}
              onClick={() => setTargetsModalOpen(true)}
              className="!font-semibold"
            >
              Пороги
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2">
          {benchmarks.map((item, idx) => (
            <div
              key={item.id}
              className={`p-5 sm:p-6 flex flex-col justify-between gap-3 border-[var(--border-subtle)] ${
                idx < benchmarks.length - 1 ? 'border-b' : ''
              } ${idx < 2 ? 'md:border-b' : 'md:border-b-0'} ${
                idx % 2 === 0 ? 'md:border-r' : ''
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-sm font-bold text-[var(--ink-primary)] leading-snug">
                    {item.label}
                  </div>
                  <div className="text-xs text-[var(--ink-muted)] mt-0.5 tabular-nums-clean">
                    Целевой порог: {item.targetLabel}
                  </div>
                </div>
                <span
                  className={`inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-lg shrink-0 ${
                    item.passed
                      ? 'bg-[var(--profit-soft)] text-[var(--profit)]'
                      : 'bg-[var(--cost-soft)] text-[var(--cost)]'
                  }`}
                >
                  {item.passed ? (
                    <CheckCircle2 className="w-3.5 h-3.5" />
                  ) : (
                    <AlertTriangle className="w-3.5 h-3.5" />
                  )}
                  {item.passed ? 'В норме' : 'Ниже цели'}
                </span>
              </div>

              <div className="flex items-baseline justify-between gap-3">
                <span className="tabular-nums-clean text-xl font-extrabold tracking-[-0.02em] text-[var(--ink-primary)]">
                  {item.formattedActual}
                </span>
                <span
                  className={`text-xs font-semibold tabular-nums-clean ${
                    item.passed ? 'text-[var(--profit)]' : 'text-[var(--cost)]'
                  }`}
                >
                  {(() => {
                    const delta =
                      item.id === 'income-km'
                        ? item.actualValue - benchmarkTargets.minIncomePerKm
                        : item.id === 'cost-km'
                        ? benchmarkTargets.maxCostPerKm - item.actualValue
                        : item.id === 'margin-km'
                        ? item.actualValue - benchmarkTargets.minMarginPerKm
                        : benchmarkTargets.maxKmPerOrder - item.actualValue;
                    const unit = item.id === 'km-order' ? 'км' : '₽/км';
                    const sign = delta >= 0 ? '+' : '−';
                    const formatted = Math.abs(delta).toFixed(2).replace('.', ',');
                    return item.passed
                      ? `Запас: ${sign}${formatted} ${unit}`
                      : `Отставание: ${formatted} ${unit}`;
                  })()}
                </span>
              </div>

              <Progress
                percent={Math.round(Math.max(4, Math.min(100, item.progressPct)))}
                showInfo={false}
                size="small"
                strokeColor={item.passed ? '#059669' : '#e11d48'}
                railColor="var(--bg-recessed)"
              />

              <div className="pt-2 border-t border-[var(--border-subtle)] text-xs text-[var(--ink-secondary)] space-y-0.5">
                <div>
                  <span className="text-[var(--ink-muted)]">Формула:</span> {item.formula}
                </div>
                <div className="tabular-nums-clean">
                  <span className="text-[var(--ink-muted)]">Расчёт:</span> {item.source}
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Period Comparison Table (Ant Design Table with fixed left column & responsive scroll) */}
      <section className="panel-surface rounded-2xl overflow-hidden">
        <div className="px-5 sm:px-6 py-4 border-b border-[var(--border-subtle)] flex items-center justify-between gap-2">
          <h2 className="text-base font-bold tracking-[-0.02em] text-[var(--ink-primary)]">
            Сравнение периодов
          </h2>
          <Button
            type="link"
            size="small"
            onClick={() => onNavigate('journal')}
            className="!px-0 !font-semibold"
          >
            Открыть журнал →
          </Button>
        </div>

        {/* Mobile Period Cards (no horizontal scroll needed) */}
        <div className="md:hidden divide-y divide-[var(--border-subtle)]">
          {periodSummaries.map((ps) => (
            <div
              key={ps.id}
              onClick={() => {
                onSelectPeriod(ps.id);
                onNavigate('journal');
              }}
              className="p-4 space-y-2.5 active:bg-[var(--bg-hover)] transition-colors cursor-pointer"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold text-[var(--ink-primary)]">
                    {ps.name}
                  </span>
                  <span className="text-xs font-semibold px-2 py-0.5 rounded-md bg-[var(--bg-recessed)] text-[var(--ink-secondary)] tabular-nums-clean">
                    {ps.shiftsCount} смен
                  </span>
                </div>
                <span className="text-xs font-bold text-[var(--accent)] tabular-nums-clean whitespace-nowrap">
                  {ps.incomePerKm.toFixed(2).replace('.', ',')} ₽/км
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2 pt-0.5">
                <div>
                  <div className="text-xs text-[var(--ink-muted)]">Доход</div>
                  <div className="text-[13px] font-semibold text-[var(--ink-primary)] tabular-nums-clean">
                    {formatRub(ps.totalIncome)}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-[var(--ink-muted)]">На руках</div>
                  <div className="text-[13px] font-bold text-[var(--profit)] tabular-nums-clean">
                    {formatRub(ps.moneyOnHand)}
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-xs text-[var(--ink-muted)]">Заказы / км</div>
                  <div className="text-[13px] font-medium text-[var(--ink-secondary)] tabular-nums-clean">
                    {formatNumber(ps.totalOrders)} / {formatNumber(ps.totalKm)}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Desktop Table */}
        <div className="hidden md:block">
          <Table<PeriodSummary>
            dataSource={periodSummaries}
            columns={periodColumns}
            rowKey="id"
            pagination={false}
            size="middle"
            scroll={{ x: 'max-content' }}
            onRow={(record) => ({
              onClick: () => {
                onSelectPeriod(record.id);
                onNavigate('journal');
              },
              className: 'cursor-pointer',
            })}
          />
        </div>
      </section>

      {/* Quick Benchmark Thresholds Modal */}
      <Modal
        open={targetsModalOpen}
        onCancel={() => setTargetsModalOpen(false)}
        title="Настройка нормативов эффективности"
        footer={[
          <Button
            key="reset"
            icon={<RotateCcw className="w-3.5 h-3.5" />}
            onClick={onResetBenchmarkTargets}
          >
            Сбросить
          </Button>,
          <Button
            key="done"
            type="primary"
            size="large"
            onClick={() => setTargetsModalOpen(false)}
          >
            Готово
          </Button>,
        ]}
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 py-2">
          <div>
            <label className="block text-xs font-semibold text-[var(--ink-secondary)] mb-1.5">
              Мин. доход на 1 км (₽/км)
            </label>
            <InputNumber
              size="large"
              min={1}
              step={1}
              className="!w-full"
              value={benchmarkTargets.minIncomePerKm}
              onChange={(val) =>
                onUpdateBenchmarkTargets({ minIncomePerKm: Number(val) || 0 })
              }
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[var(--ink-secondary)] mb-1.5">
              Макс. себестоимость 1 км (₽/км)
            </label>
            <InputNumber
              size="large"
              min={1}
              step={1}
              className="!w-full"
              value={benchmarkTargets.maxCostPerKm}
              onChange={(val) =>
                onUpdateBenchmarkTargets({ maxCostPerKm: Number(val) || 0 })
              }
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[var(--ink-secondary)] mb-1.5">
              Мин. чистая маржа на 1 км (₽/км)
            </label>
            <InputNumber
              size="large"
              min={1}
              step={1}
              className="!w-full"
              value={benchmarkTargets.minMarginPerKm}
              onChange={(val) =>
                onUpdateBenchmarkTargets({ minMarginPerKm: Number(val) || 0 })
              }
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[var(--ink-secondary)] mb-1.5">
              Макс. пробег на заказ (км)
            </label>
            <InputNumber
              size="large"
              min={1}
              step={0.5}
              className="!w-full"
              value={benchmarkTargets.maxKmPerOrder}
              onChange={(val) =>
                onUpdateBenchmarkTargets({ maxKmPerOrder: Number(val) || 0 })
              }
            />
          </div>
        </div>
      </Modal>
    </div>
  );
}
