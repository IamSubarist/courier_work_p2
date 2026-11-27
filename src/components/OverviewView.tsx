import { ArrowUpRight, CheckCircle2, AlertTriangle } from 'lucide-react';
import type { DashboardData } from '../types/courier';
import { formatNumber, formatRub } from '../utils/calculations';
import { AnimatedNumber } from './AnimatedNumber';

interface OverviewViewProps {
  data: DashboardData;
  onNavigate: (tab: 'overview' | 'analytics' | 'journal' | 'settings') => void;
  onSelectPeriod: (periodId: string | 'all') => void;
  onAddShift: () => void;
}

export function OverviewView({
  data,
  onNavigate,
  onSelectPeriod,
  onAddShift,
}: OverviewViewProps) {
  const { summary, benchmarks, periodSummaries, expenseProfit } = data;
  const passedCount = benchmarks.filter((b) => b.passed).length;

  return (
    <div className="space-y-6">
      {/* Clean Operate Header — no eyebrow pill, clear hierarchy */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-[-0.025em] text-[var(--ink-primary)] leading-[1.2]">
            Финансовый отчёт — {summary.name}
          </h1>
          <p className="text-sm text-[var(--ink-secondary)] mt-1">
            {summary.shiftsCount} смен, {formatNumber(summary.totalOrders)} заказов и{' '}
            {formatNumber(summary.totalKm)} км рабочего пробега
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('analytics')}
            className="btn-tactile inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-semibold border border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--ink-primary)] hover:bg-[var(--bg-hover)] cursor-pointer"
          >
            Аналитика
            <ArrowUpRight className="w-4 h-4 text-[var(--ink-muted)]" />
          </button>
          <button
            type="button"
            onClick={onAddShift}
            className="btn-tactile inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white cursor-pointer"
          >
            + Записать смену
          </button>
        </div>
      </div>

      {/* Unified Architectural Ledger Surface (replaces 6 identical AI cards) */}
      <section className="panel-surface rounded-2xl overflow-hidden">
        {/* Top Asymmetric Split: Cash On Hand (Focal) vs Earnings & Unit Economics */}
        <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-[var(--border-subtle)]">
          {/* Primary Balance Focal Column */}
          <div className="lg:col-span-7 p-5 sm:p-6 flex flex-col justify-between gap-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="text-xs font-semibold text-[var(--ink-secondary)]">
                  Деньги на руках (после АЗС и аренды)
                </div>
                <div className="text-3xl sm:text-4xl font-extrabold tracking-[-0.03em] text-[var(--ink-primary)] mt-1.5 leading-none">
                  <AnimatedNumber value={summary.moneyOnHand} decimals={2} suffix=" ₽" />
                </div>
              </div>
              <div className="text-left sm:text-right">
                <div className="text-xs font-medium text-[var(--ink-muted)]">
                  Валовый доход
                </div>
                <div className="text-lg font-bold tracking-[-0.02em] text-[var(--ink-primary)] mt-0.5">
                  <AnimatedNumber value={summary.totalIncome} decimals={0} suffix=" ₽" />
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

          {/* Right Column: Net Earnings & Unit Economics */}
          <div className="lg:col-span-5 divide-y divide-[var(--border-subtle)] flex flex-col justify-between">
            <div className="p-4 sm:px-6 flex items-center justify-between gap-3">
              <div>
                <div className="text-xs font-medium text-[var(--ink-secondary)]">
                  Чистый заработок (до АЗС)
                </div>
                <div className="text-xs text-[var(--ink-muted)] mt-0.5">
                  Выручка за вычетом аренды и депозита
                </div>
              </div>
              <div className="text-lg font-bold tracking-[-0.02em] text-[var(--ink-primary)]">
                <AnimatedNumber value={summary.netEarnings} decimals={0} suffix=" ₽" />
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
                  summary.incomePerKm >= 25 ? 'text-[var(--profit)]' : 'text-[var(--cost)]'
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
                  Бонусов за период: {formatRub(summary.totalBonuses)}
                </div>
              </div>
              <div
                className={`text-lg font-bold tracking-[-0.02em] ${
                  summary.netMarginPerKm >= 10 ? 'text-[var(--profit)]' : 'text-[var(--cost)]'
                }`}
              >
                <AnimatedNumber value={summary.netMarginPerKm} decimals={2} suffix=" ₽" />
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Hairline-Divided Operational Metrics Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 border-t border-[var(--border-subtle)] divide-y lg:divide-y-0 divide-x divide-[var(--border-subtle)] bg-[var(--bg-canvas)]/40">
          <div className="p-4 sm:px-6">
            <div className="text-xs font-medium text-[var(--ink-muted)]">Выполнено заказов</div>
            <div className="text-xl font-bold tracking-[-0.02em] text-[var(--ink-primary)] mt-1">
              <AnimatedNumber value={summary.totalOrders} decimals={0} suffix=" зак." />
            </div>
            <div className="text-xs text-[var(--ink-secondary)] mt-0.5 tabular-nums-clean">
              ~{summary.shiftsCount > 0 ? (summary.totalOrders / summary.shiftsCount).toFixed(1).replace('.', ',') : '0'} за смену
            </div>
          </div>

          <div className="p-4 sm:px-6">
            <div className="text-xs font-medium text-[var(--ink-muted)]">Рабочий пробег</div>
            <div className="text-xl font-bold tracking-[-0.02em] text-[var(--ink-primary)] mt-1">
              <AnimatedNumber value={summary.totalKm} decimals={0} suffix=" км" />
            </div>
            <div className="text-xs text-[var(--ink-secondary)] mt-0.5 tabular-nums-clean">
              Расход: {summary.avgConsumptionPer100.toFixed(2).replace('.', ',')} л/100 км
            </div>
          </div>

          <div className="p-4 sm:px-6">
            <div className="text-xs font-medium text-[var(--ink-muted)]">Средний доход / заказ</div>
            <div className="text-xl font-bold tracking-[-0.02em] text-[var(--ink-primary)] mt-1">
              <AnimatedNumber value={summary.avgIncomePerOrder} decimals={0} suffix=" ₽" />
            </div>
            <div className="text-xs text-[var(--ink-secondary)] mt-0.5 tabular-nums-clean">
              {summary.bonusShiftsCount} смен с бонусом
            </div>
          </div>

          <div className="p-4 sm:px-6">
            <div className="text-xs font-medium text-[var(--ink-muted)]">Пробег на 1 заказ</div>
            <div className="text-xl font-bold tracking-[-0.02em] text-[var(--ink-primary)] mt-1">
              <AnimatedNumber value={summary.avgKmPerOrder} decimals={2} suffix=" км" />
            </div>
            <div className="text-xs text-[var(--ink-secondary)] mt-0.5 tabular-nums-clean">
              Топливо: {formatNumber(summary.totalLiters, 1)} л
            </div>
          </div>
        </div>
      </section>

      {/* Benchmarks — Hairline-Divided List (no nested cards inside cards) */}
      <section className="panel-surface rounded-2xl overflow-hidden">
        <div className="px-5 sm:px-6 py-4 border-b border-[var(--border-subtle)] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold tracking-[-0.02em] text-[var(--ink-primary)]">
              Контрольные нормативы эффективности
            </h2>
            <p className="text-xs text-[var(--ink-secondary)] mt-0.5">
              Ключевые ориентиры рентабельности смен
            </p>
          </div>
          <span className="text-xs font-semibold text-[var(--profit)] tabular-nums-clean">
            Выполнено {passedCount} из {benchmarks.length}
          </span>
        </div>

        <div className="divide-y divide-[var(--border-subtle)]">
          {benchmarks.map((item) => (
            <div
              key={item.id}
              className="px-5 sm:px-6 py-3.5 grid grid-cols-1 md:grid-cols-12 gap-3 items-center hover:bg-[var(--bg-hover)] transition-colors"
            >
              <div className="md:col-span-5 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold text-[var(--ink-primary)]">
                    {item.label}
                  </span>
                  <span className="text-xs text-[var(--ink-muted)] tabular-nums-clean">
                    ({item.targetLabel})
                  </span>
                </div>
                <p className="text-xs text-[var(--ink-secondary)] mt-0.5">
                  {item.recommendation}
                </p>
              </div>

              <div className="md:col-span-4 flex items-center gap-3">
                <div className="h-1.5 flex-1 rounded-full bg-[var(--bg-recessed)] overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{
                      width: `${Math.max(6, Math.min(100, item.progressPct))}%`,
                      backgroundColor: item.passed ? 'var(--profit)' : 'var(--cost)',
                    }}
                  />
                </div>
              </div>

              <div className="md:col-span-3 flex items-center justify-between md:justify-end gap-3">
                <span className="tabular-nums-clean text-sm font-bold text-[var(--ink-primary)]">
                  {item.formattedActual}
                </span>
                <span
                  className={`inline-flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-md shrink-0 ${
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
            </div>
          ))}
        </div>
      </section>

      {/* Period Comparison Table */}
      <section className="panel-surface rounded-2xl overflow-hidden">
        <div className="px-5 sm:px-6 py-4 border-b border-[var(--border-subtle)] flex items-center justify-between gap-2">
          <h2 className="text-base font-bold tracking-[-0.02em] text-[var(--ink-primary)]">
            Сравнение периодов
          </h2>
          <button
            type="button"
            onClick={() => onNavigate('journal')}
            className="text-xs font-semibold text-[var(--accent)] hover:underline cursor-pointer"
          >
            Открыть журнал →
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[640px]">
            <thead>
              <tr className="border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)]/60 text-[11px] uppercase tracking-[0.05em] text-[var(--ink-muted)]">
                <th className="py-2.5 px-5 sm:px-6 font-semibold">Учетный период</th>
                <th className="py-2.5 px-3 font-semibold text-right">Смен</th>
                <th className="py-2.5 px-3 font-semibold text-right">Общий доход</th>
                <th className="py-2.5 px-3 font-semibold text-right">Заработок</th>
                <th className="py-2.5 px-3 font-semibold text-right">На руках</th>
                <th className="py-2.5 px-3 font-semibold text-right">Заказы</th>
                <th className="py-2.5 px-3 font-semibold text-right">Пробег</th>
                <th className="py-2.5 px-5 sm:px-6 font-semibold text-right">Доход / км</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)] text-sm">
              {periodSummaries.map((ps) => (
                <tr
                  key={ps.id}
                  onClick={() => {
                    onSelectPeriod(ps.id);
                    onNavigate('journal');
                  }}
                  className="hover:bg-[var(--bg-hover)] transition-colors cursor-pointer"
                >
                  <td className="py-3.5 px-5 sm:px-6 font-semibold text-[var(--ink-primary)]">
                    {ps.name}
                  </td>
                  <td className="py-3.5 px-3 text-right tabular-nums-clean text-[var(--ink-secondary)]">
                    {ps.shiftsCount}
                  </td>
                  <td className="py-3.5 px-3 text-right tabular-nums-clean font-semibold text-[var(--ink-primary)]">
                    {formatRub(ps.totalIncome)}
                  </td>
                  <td className="py-3.5 px-3 text-right tabular-nums-clean text-[var(--ink-primary)]">
                    {formatRub(ps.netEarnings)}
                  </td>
                  <td className="py-3.5 px-3 text-right tabular-nums-clean font-semibold text-[var(--profit)]">
                    {formatRub(ps.moneyOnHand)}
                  </td>
                  <td className="py-3.5 px-3 text-right tabular-nums-clean text-[var(--ink-secondary)]">
                    {formatNumber(ps.totalOrders)}
                  </td>
                  <td className="py-3.5 px-3 text-right tabular-nums-clean text-[var(--ink-secondary)]">
                    {formatNumber(ps.totalKm)} км
                  </td>
                  <td className="py-3.5 px-5 sm:px-6 text-right tabular-nums-clean font-semibold text-[var(--accent)]">
                    {ps.incomePerKm.toFixed(2).replace('.', ',')} ₽
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
