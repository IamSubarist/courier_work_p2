import { useState } from 'react';
import { Button, Dropdown, InputNumber, Modal, Table, Tooltip } from 'antd';
import type { MenuProps } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import {
  Activity,
  AlertTriangle,
  ArrowLeftRight,
  ArrowUpRight,
  CalendarClock,
  CalendarRange,
  CheckCircle2,
  ChevronRight,
  Clock3,
  Download,
  FileSpreadsheet,
  FileText,
  Fuel,
  Gauge,
  Info,
  Plus,
  RotateCcw,
  Route,
  SlidersHorizontal,
  TrendingDown,
  TrendingUp,
  Wallet,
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
              Смена: {formatRub(summary.avgIncomePerShift)}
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
              АЗС: {formatRub(summary.totalFuelCost)}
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

      {/* Pulse, Forecast & Period-over-Period Comparison */}
      <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3.5">
        {/* Latest Shift */}
        <div className="panel-surface rounded-2xl p-4 sm:p-5 flex flex-col justify-between gap-3.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <div
                className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
                  pulse.latestShift && pulse.latestShift.onHand < 0
                    ? 'bg-[var(--cost-soft)] text-[var(--cost)]'
                    : 'bg-[var(--profit-soft)] text-[var(--profit)]'
                }`}
              >
                <Clock3 className="w-3.5 h-3.5" />
              </div>
              <span className="text-[13px] font-bold text-[var(--ink-primary)] truncate">
                Последняя смена
              </span>
            </div>
            {pulse.latestShift && (
              <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-[var(--bg-recessed)] text-[var(--ink-secondary)] tabular-nums-clean shrink-0">
                {formatDateFull(pulse.latestShift.date)}
              </span>
            )}
          </div>

          {pulse.latestShift ? (
            <>
              <div>
                <div className="flex items-baseline gap-1.5 flex-wrap">
                  <span
                    className={`text-2xl font-extrabold tracking-[-0.025em] tabular-nums-clean leading-none ${
                      pulse.latestShift.onHand >= 0
                        ? 'text-[var(--profit)]'
                        : 'text-[var(--cost)]'
                    }`}
                  >
                    {formatRub(pulse.latestShift.onHand)}
                  </span>
                  <span className="text-xs font-medium text-[var(--ink-muted)]">
                    на руки
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-1.5">
                <div className="rounded-xl bg-[var(--bg-recessed)]/70 px-2.5 py-2 min-w-0">
                  <div className="text-[11px] font-medium text-[var(--ink-muted)] leading-tight">
                    Заказы
                  </div>
                  <div className="text-xs font-bold text-[var(--ink-primary)] tabular-nums-clean mt-0.5 truncate">
                    {pulse.latestShift.orders} шт.
                  </div>
                </div>
                <div className="rounded-xl bg-[var(--bg-recessed)]/70 px-2.5 py-2 min-w-0">
                  <div className="text-[11px] font-medium text-[var(--ink-muted)] leading-tight">
                    Пробег
                  </div>
                  <div className="text-xs font-bold text-[var(--ink-primary)] tabular-nums-clean mt-0.5 truncate">
                    {formatNumber(pulse.latestShift.km)} км
                  </div>
                </div>
                <div className="rounded-xl bg-[var(--bg-recessed)]/70 px-2.5 py-2 min-w-0">
                  <div className="text-[11px] font-medium text-[var(--ink-muted)] leading-tight truncate">
                    С расч. ГСМ
                  </div>
                  <div className="text-xs font-bold text-[var(--ink-primary)] tabular-nums-clean mt-0.5 truncate">
                    {formatRub(pulse.latestShift.netProfitEst)}
                  </div>
                </div>
              </div>
            </>
          ) : (
            <div className="py-4 text-sm text-[var(--ink-muted)]">Нет данных</div>
          )}
        </div>

        {/* 7-Day Rolling Pulse */}
        <div className="panel-surface rounded-2xl p-4 sm:p-5 flex flex-col justify-between gap-3.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-7 h-7 rounded-lg bg-[var(--accent-soft)] text-[var(--accent)] flex items-center justify-center shrink-0">
                <Activity className="w-3.5 h-3.5" />
              </div>
              <span className="text-[13px] font-bold text-[var(--ink-primary)] whitespace-nowrap">
                За 7 дней
              </span>
            </div>
            <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-[var(--bg-recessed)] text-[var(--ink-secondary)] tabular-nums-clean whitespace-nowrap shrink-0">
              {pulse.recentLabel}
            </span>
          </div>

          <div>
            <div className="flex items-baseline gap-1.5 flex-wrap">
              <span className="text-2xl font-extrabold tracking-[-0.025em] text-[var(--ink-primary)] tabular-nums-clean leading-none">
                {formatRub(pulse.recentOnHand)}
              </span>
            </div>
            <div className="text-xs font-medium text-[var(--ink-muted)] mt-1 tabular-nums-clean">
              {pulse.recentShiftsCount > 0
                ? `~${formatRub(pulse.recentOnHand / pulse.recentShiftsCount)} за смену`
                : 'Нет смен за период'}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-1.5">
            <div className="rounded-xl bg-[var(--bg-recessed)]/70 px-2.5 py-2 min-w-0">
              <div className="text-[11px] font-medium text-[var(--ink-muted)] leading-tight">
                {pluralizeRu(pulse.recentShiftsCount, ['Смена', 'Смены', 'Смен'])}
              </div>
              <div className="text-xs font-bold text-[var(--ink-primary)] tabular-nums-clean mt-0.5 truncate">
                {pulse.recentShiftsCount}
              </div>
            </div>
            <div className="rounded-xl bg-[var(--bg-recessed)]/70 px-2.5 py-2 min-w-0">
              <div className="text-[11px] font-medium text-[var(--ink-muted)] leading-tight">
                Заказы
              </div>
              <div className="text-xs font-bold text-[var(--ink-primary)] tabular-nums-clean mt-0.5 truncate">
                {formatNumber(pulse.recentOrders)}
              </div>
            </div>
            <div className="rounded-xl bg-[var(--bg-recessed)]/70 px-2.5 py-2 min-w-0">
              <div className="text-[11px] font-medium text-[var(--ink-muted)] leading-tight">
                Пробег
              </div>
              <div className="text-xs font-bold text-[var(--ink-primary)] tabular-nums-clean mt-0.5 truncate">
                {formatNumber(pulse.recentKm)} км
              </div>
            </div>
          </div>
        </div>

        {/* End-of-Period Forecast */}
        {forecast && (
          <div className="panel-surface rounded-2xl p-4 sm:p-5 flex flex-col justify-between gap-3.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <div className="w-7 h-7 rounded-lg bg-[var(--accent-soft)] text-[var(--accent)] flex items-center justify-center shrink-0">
                  <CalendarClock className="w-3.5 h-3.5" />
                </div>
                <span className="text-[13px] font-bold text-[var(--ink-primary)] truncate">
                  Прогноз
                </span>
              </div>
              <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-[var(--bg-recessed)] text-[var(--ink-secondary)] tabular-nums-clean whitespace-nowrap shrink-0">
                {forecast.periodName}
              </span>
            </div>

            <div>
              <div className="text-2xl font-extrabold tracking-[-0.025em] text-[var(--accent)] tabular-nums-clean leading-none">
                ~{formatRub(forecast.projectedOnHand)}
              </div>
              <div className="text-xs font-medium text-[var(--ink-muted)] mt-1 tabular-nums-clean">
                Темп: {formatRub(forecast.avgOnHandPerDay)}/день
              </div>
            </div>

            <div className="rounded-xl bg-[var(--bg-recessed)]/70 px-3 py-2.5 space-y-1.5">
              <div className="flex items-center justify-between gap-2 text-[11px] font-semibold tabular-nums-clean">
                <span className="text-[var(--ink-primary)]">
                  {forecast.daysElapsed} из {forecast.totalDays} дн.
                </span>
                <span className="text-[var(--ink-muted)]">
                  {forecast.daysRemaining > 0
                    ? `осталось ${forecast.daysRemaining} дн.`
                    : 'период завершён'}
                </span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-[var(--border-subtle)] overflow-hidden">
                <div
                  className="h-full rounded-full bg-[var(--accent)] transition-all duration-500"
                  style={{
                    width: `${
                      forecast.totalDays > 0
                        ? Math.min(100, Math.round((forecast.daysElapsed / forecast.totalDays) * 100))
                        : 0
                    }%`,
                  }}
                />
              </div>
            </div>
          </div>
        )}

        {/* Period-over-Period Comparison */}
        {comparison && (
          <div className="panel-surface rounded-2xl p-4 sm:p-5 flex flex-col justify-between gap-3.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <div className="w-7 h-7 rounded-lg bg-[var(--bg-recessed)] text-[var(--ink-secondary)] flex items-center justify-center shrink-0">
                  <ArrowLeftRight className="w-3.5 h-3.5" />
                </div>
                <span className="text-[13px] font-bold text-[var(--ink-primary)] truncate">
                  Темп за смену
                </span>
              </div>
              <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-[var(--bg-recessed)] text-[var(--ink-secondary)] tabular-nums-clean truncate max-w-[130px]">
                vs {comparison.previousName}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-1.5">
              {[
                { label: 'На руках', metric: comparison.moneyOnHand },
                { label: 'Доход', metric: comparison.totalIncome },
                { label: 'Доход/км', metric: comparison.incomePerKm },
                { label: 'Ср. чек', metric: comparison.avgIncomePerOrder },
              ].map(({ label, metric }) => {
                const pct = metric.deltaPct;
                const isUp = pct !== null && pct >= 0;
                return (
                  <div
                    key={label}
                    className="rounded-xl bg-[var(--bg-recessed)]/70 px-2.5 py-2 flex items-center justify-between gap-1.5"
                  >
                    <span className="text-[11px] font-medium text-[var(--ink-secondary)] truncate">
                      {label}
                    </span>
                    {pct !== null ? (
                      <span
                        className={`inline-flex items-center gap-0.5 text-xs font-bold tabular-nums-clean shrink-0 ${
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
                      <span className="text-xs font-semibold text-[var(--ink-muted)]">—</span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </section>

      {/* Efficiency Benchmarks */}
      <section className="panel-surface rounded-2xl overflow-hidden">
        {/* Header with Overall Ring */}
        <div className="px-5 sm:px-6 py-5 border-b border-[var(--border-subtle)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5 min-w-0">
            {/* Circular Summary Ring */}
            <div className="relative w-12 h-12 shrink-0 flex items-center justify-center">
              <svg className="w-12 h-12 -rotate-90" viewBox="0 0 48 48">
                <circle
                  cx="24"
                  cy="24"
                  r="19"
                  fill="none"
                  stroke="var(--bg-recessed)"
                  strokeWidth="4.5"
                />
                <circle
                  cx="24"
                  cy="24"
                  r="19"
                  fill="none"
                  stroke={passedCount === benchmarks.length ? 'var(--profit)' : 'var(--accent)'}
                  strokeWidth="4.5"
                  strokeLinecap="round"
                  strokeDasharray={2 * Math.PI * 19}
                  strokeDashoffset={
                    2 *
                    Math.PI *
                    19 *
                    (1 - (benchmarks.length > 0 ? passedCount / benchmarks.length : 0))
                  }
                  className="transition-all duration-500"
                />
              </svg>
              <span className="absolute text-xs font-extrabold tabular-nums-clean text-[var(--ink-primary)]">
                {passedCount}/{benchmarks.length}
              </span>
            </div>

            <div className="min-w-0">
              <h2 className="text-base sm:text-lg font-bold tracking-[-0.02em] text-[var(--ink-primary)] leading-snug">
                Контрольные нормативы эффективности
              </h2>
              <p className="text-xs sm:text-[13px] text-[var(--ink-secondary)] mt-0.5 leading-snug">
                {passedCount === benchmarks.length
                  ? 'Все ключевые показатели в целевой зоне'
                  : `В норме ${passedCount} из ${benchmarks.length} показателей`}
              </p>
            </div>
          </div>

          <Button
            size="middle"
            icon={<SlidersHorizontal className="w-3.5 h-3.5" />}
            onClick={() => setTargetsModalOpen(true)}
            className="!h-9 !px-3.5 !rounded-xl !text-xs !font-semibold self-start sm:self-center shrink-0"
          >
            Настроить пороги
          </Button>
        </div>

        {/* 2x2 Visual Arc Grid (flat dividers, no nested boxes) */}
        <div className="grid grid-cols-1 md:grid-cols-2">
          {benchmarks.map((item, idx) => {
            const isUpperLimit = item.id === 'cost-km' || item.id === 'km-order';
            const delta =
              item.id === 'income-km'
                ? item.actualValue - benchmarkTargets.minIncomePerKm
                : item.id === 'cost-km'
                ? benchmarkTargets.maxCostPerKm - item.actualValue
                : item.id === 'margin-km'
                ? item.actualValue - benchmarkTargets.minMarginPerKm
                : benchmarkTargets.maxKmPerOrder - item.actualValue;
            const unit = item.id === 'km-order' ? 'км' : '₽/км';
            const formattedDelta = Math.abs(delta).toFixed(2).replace('.', ',');
            const progress = Math.max(4, Math.min(100, item.progressPct));
            const arcRadius = 40;
            const arcLength = Math.PI * arcRadius;
            const arcOffset = arcLength * (1 - progress / 100);

            const ItemIcon =
              item.id === 'income-km'
                ? TrendingUp
                : item.id === 'cost-km'
                ? Fuel
                : item.id === 'margin-km'
                ? Wallet
                : Route;

            return (
              <div
                key={item.id}
                className={`relative p-5 sm:p-6 flex flex-col justify-between gap-4 border-[var(--border-subtle)] ${
                  idx < benchmarks.length - 1 ? 'border-b' : ''
                } ${idx < 2 ? 'md:border-b' : 'md:border-b-0'} ${
                  idx % 2 === 0 ? 'md:border-r' : ''
                }`}
              >
                {/* Top: Icon + Title + Status */}
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                        item.passed
                          ? 'bg-[var(--profit-soft)] text-[var(--profit)]'
                          : 'bg-[var(--cost-soft)] text-[var(--cost)]'
                      }`}
                    >
                      <ItemIcon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="text-sm font-bold text-[var(--ink-primary)] leading-snug">
                          {item.label}
                        </span>
                        <Tooltip title={`Формула: ${item.formula}`}>
                          <button
                            type="button"
                            aria-label={`Формула для ${item.label}`}
                            className="text-[var(--ink-muted)] hover:text-[var(--ink-primary)] transition-colors shrink-0 cursor-help"
                          >
                            <Info className="w-3.5 h-3.5" />
                          </button>
                        </Tooltip>
                      </div>
                      <div className="text-xs text-[var(--ink-muted)] tabular-nums-clean mt-0.5">
                        Целевой порог: {item.targetLabel}
                      </div>
                    </div>
                  </div>

                  <span
                    className={`inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-full shrink-0 ${
                      item.passed
                        ? 'bg-[var(--profit-soft)] text-[var(--profit)]'
                        : 'bg-[var(--cost-soft)] text-[var(--cost)]'
                    }`}
                  >
                    {item.passed ? (
                      <CheckCircle2 className="w-3 h-3" />
                    ) : (
                      <AlertTriangle className="w-3 h-3" />
                    )}
                    {item.passed
                      ? 'В норме'
                      : isUpperLimit
                      ? 'Выше порога'
                      : 'Ниже цели'}
                  </span>
                </div>

                {/* Middle: Hero Metric + Semi-Circle Arc Gauge */}
                <div className="flex items-end justify-between gap-4">
                  <div className="min-w-0 space-y-1.5">
                    <div className="tabular-nums-clean text-2xl sm:text-[28px] font-extrabold tracking-[-0.03em] text-[var(--ink-primary)] leading-none">
                      {item.formattedActual}
                    </div>
                    <div
                      className={`inline-flex items-center gap-1 text-xs font-bold tabular-nums-clean ${
                        item.passed ? 'text-[var(--profit)]' : 'text-[var(--cost)]'
                      }`}
                    >
                      <span>
                        {item.passed ? 'Запас' : isUpperLimit ? 'Превышение' : 'Отставание'}:
                      </span>
                      <span>
                        {item.passed ? `+${formattedDelta}` : `−${formattedDelta}`} {unit}
                      </span>
                    </div>
                  </div>

                  {/* Semi-Circular Arc Gauge */}
                  <div className="relative w-[104px] h-[58px] shrink-0 flex items-end justify-center">
                    <svg className="w-[104px] h-[58px] overflow-visible" viewBox="0 0 100 56">
                      <path
                        d="M 10 50 A 40 40 0 0 1 90 50"
                        fill="none"
                        stroke="var(--bg-recessed)"
                        strokeWidth="8"
                        strokeLinecap="round"
                      />
                      <path
                        d="M 10 50 A 40 40 0 0 1 90 50"
                        fill="none"
                        stroke={item.passed ? 'var(--profit)' : 'var(--cost)'}
                        strokeWidth="8"
                        strokeLinecap="round"
                        strokeDasharray={arcLength}
                        strokeDashoffset={arcOffset}
                        className="transition-all duration-500"
                      />
                    </svg>
                    <span
                      className={`absolute bottom-0.5 text-xs font-extrabold tabular-nums-clean ${
                        item.passed ? 'text-[var(--profit)]' : 'text-[var(--cost)]'
                      }`}
                    >
                      {Math.round(progress)}%
                    </span>
                  </div>
                </div>

                {/* Bottom: Calculation Breakdown */}
                <div className="pt-2.5 border-t border-[var(--border-subtle)]/70 flex items-center justify-between gap-2 text-xs text-[var(--ink-muted)] tabular-nums-clean">
                  <span className="truncate">{item.source}</span>
                  <span className="hidden sm:inline truncate text-[11px] opacity-80">
                    {item.formula}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Period Comparison Table (Ant Design Table with fixed left column & responsive scroll) */}
      <section className="panel-surface rounded-2xl overflow-hidden">
        <div className="px-4 sm:px-6 py-4 border-b border-[var(--border-subtle)] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-7 h-7 rounded-lg bg-[var(--accent-soft)] text-[var(--accent)] flex items-center justify-center shrink-0">
              <CalendarRange className="w-3.5 h-3.5" />
            </div>
            <h2 className="text-base font-bold tracking-[-0.02em] text-[var(--ink-primary)] truncate">
              Сравнение периодов
            </h2>
          </div>
        </div>

        {/* Mobile Period Rows (clean flat layout, no nested cards) */}
        <div className="md:hidden divide-y divide-[var(--border-subtle)]">
          {periodSummaries.map((ps) => {
            const avgOnHandPerShift = ps.shiftsCount > 0 ? ps.moneyOnHand / ps.shiftsCount : 0;
            return (
              <div
                key={ps.id}
                onClick={() => {
                  onSelectPeriod(ps.id);
                  onNavigate('journal');
                }}
                className="px-4 py-4 active:bg-[var(--bg-hover)] transition-colors cursor-pointer space-y-3"
              >
                {/* Row Header */}
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-sm font-bold text-[var(--ink-primary)] tabular-nums-clean truncate">
                      {ps.name}
                    </span>
                    <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-[var(--bg-recessed)] text-[var(--ink-secondary)] tabular-nums-clean shrink-0">
                      {ps.shiftsCount} {pluralizeRu(ps.shiftsCount, ['смена', 'смены', 'смен'])}
                    </span>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <span className="text-xs font-bold px-2 py-0.5 rounded-md bg-[var(--accent-soft)] text-[var(--accent)] tabular-nums-clean whitespace-nowrap">
                      {ps.incomePerKm.toFixed(2).replace('.', ',')} ₽/км
                    </span>
                    <ChevronRight className="w-4 h-4 text-[var(--ink-muted)]" />
                  </div>
                </div>

                {/* Primary Financials */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="min-w-0">
                    <div className="text-[11px] font-medium text-[var(--ink-muted)]">
                      На руках
                    </div>
                    <div className="text-lg font-extrabold tracking-[-0.02em] text-[var(--profit)] tabular-nums-clean mt-0.5 truncate">
                      {formatRub(ps.moneyOnHand)}
                    </div>
                    <div className="text-[11px] text-[var(--ink-secondary)] tabular-nums-clean truncate">
                      ~{formatRub(avgOnHandPerShift)}/смена
                    </div>
                  </div>

                  <div className="min-w-0">
                    <div className="text-[11px] font-medium text-[var(--ink-muted)]">
                      Общий доход
                    </div>
                    <div className="text-lg font-extrabold tracking-[-0.02em] text-[var(--ink-primary)] tabular-nums-clean mt-0.5 truncate">
                      {formatRub(ps.totalIncome)}
                    </div>
                    <div className="text-[11px] text-[var(--ink-secondary)] tabular-nums-clean truncate">
                      До АЗС: {formatRub(ps.netEarnings)}
                    </div>
                  </div>
                </div>

                {/* Operational Metrics */}
                <div className="grid grid-cols-3 gap-2 pt-2 border-t border-[var(--border-subtle)]/70 text-xs tabular-nums-clean">
                  <div className="min-w-0">
                    <span className="text-[11px] text-[var(--ink-muted)] block">Заказы</span>
                    <span className="font-semibold text-[var(--ink-primary)] truncate block">
                      {formatNumber(ps.totalOrders)} шт.
                    </span>
                  </div>
                  <div className="min-w-0">
                    <span className="text-[11px] text-[var(--ink-muted)] block">Пробег</span>
                    <span className="font-semibold text-[var(--ink-primary)] truncate block">
                      {formatNumber(ps.totalKm)} км
                    </span>
                  </div>
                  <div className="min-w-0 text-right">
                    <span className="text-[11px] text-[var(--ink-muted)] block">Ср. чек</span>
                    <span className="font-semibold text-[var(--ink-primary)] truncate block">
                      {formatRub(ps.avgIncomePerOrder)}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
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
