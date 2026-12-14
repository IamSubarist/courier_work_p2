import { useMemo, useState } from 'react';
import { Segmented } from 'antd';
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
  Cell,
} from 'recharts';
import { Trophy } from 'lucide-react';
import type { ComputedShift, DashboardData } from '../types/courier';
import {
  formatDateFull,
  formatDateShort,
  formatNumber,
  formatRub,
  pluralizeRu,
} from '../utils/calculations';

interface AnalyticsViewProps {
  data: DashboardData;
  onEditShift?: (shift: ComputedShift) => void;
}

type MainChartMode = 'net' | 'kmEfficiency' | 'orders';
type RangeMode = '14' | 'all';

export function AnalyticsView({ data, onEditShift }: AnalyticsViewProps) {
  const [chartMode, setChartMode] = useState<MainChartMode>('net');
  const [rangeMode, setRangeMode] = useState<RangeMode>('14');

  const { shifts, summary, expenseProfit, weekdayStats } = data;
  const fuelBasis =
    shifts.length === 0
      ? 'нет данных'
      : shifts.some((shift) => shift.fuelEstimateSource === 'Среднее по периоду')
      ? 'среднее по периоду'
      : shifts.some((shift) => shift.fuelEstimateSource === 'Среднее по всем периодам')
      ? 'среднее по всем периодам'
      : 'нет данных';

  const displayedShifts = useMemo(() => {
    const list = rangeMode === '14' && shifts.length > 14 ? shifts.slice(-14) : shifts;
    return list.map((s) => ({
      date: formatDateShort(s.date),
      fullDate: formatDateFull(s.date),
      weekday: s.weekdayShort,
      netProfitEst: Math.round(s.netProfitEst),
      totalIncome: Math.round(s.totalIncome),
      incomePerKm: Number(s.incomePerKm.toFixed(1)),
      costPerKm: Number(s.costPerKm.toFixed(1)),
      orders: s.orders,
      kmPerOrder: Number(s.kmPerOrder.toFixed(1)),
    }));
  }, [shifts, rangeMode]);

  const avgNetProfitEst = useMemo(() => {
    if (displayedShifts.length === 0) return 0;
    return Math.round(
      displayedShifts.reduce((acc, s) => acc + s.netProfitEst, 0) /
        displayedShifts.length
    );
  }, [displayedShifts]);

  const topShifts = useMemo(
    () => [...shifts].sort((a, b) => b.netProfitEst - a.netProfitEst).slice(0, 5),
    [shifts]
  );

  const chartSubtitle =
    chartMode === 'net'
      ? `Оценка остатка за смену после авто и среднего топлива (среднее ${formatRub(avgNetProfitEst)})`
      : chartMode === 'kmEfficiency'
      ? 'Сравнение выручки на 1 км пробега (синий) и себестоимости 1 км (коралл)'
      : 'Количество выполненных заказов за смену и средний пробег на 1 заказ';

  const chartTextAlternative = useMemo(() => {
    if (displayedShifts.length === 0) return 'Нет данных для графика.';
    if (chartMode === 'net') {
      return `График оценки остатка после среднего топлива. ${displayedShifts
        .map((s) => `${s.fullDate}: ${formatRub(s.netProfitEst)}`)
        .join('; ')}.`;
    }
    if (chartMode === 'kmEfficiency') {
      return `График эффективности пробега. ${displayedShifts
        .map(
          (s) =>
            `${s.fullDate}: выручка ${s.incomePerKm.toFixed(1).replace('.', ',')} ₽/км, себестоимость ${s.costPerKm.toFixed(1).replace('.', ',')} ₽/км`
        )
        .join('; ')}.`;
    }
    return `График заказов по сменам. ${displayedShifts
      .map((s) => `${s.fullDate}: ${s.orders} заказов, ${s.kmPerOrder.toFixed(1).replace('.', ',')} км на заказ`)
      .join('; ')}.`;
  }, [chartMode, displayedShifts]);

  const weekdayTextAlternative = weekdayStats
    .map(
      (day) =>
        `${day.dayFull}: ${day.shiftsCount} ${pluralizeRu(day.shiftsCount, ['смена', 'смены', 'смен'])}, средняя выручка ${formatRub(day.avgGross)}, после аренды ${formatRub(day.avgEarnings)}`
    )
    .join('; ');

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold tracking-[-0.025em] text-[var(--ink-primary)] leading-[1.2]">
          Аналитика смен — {summary.name}
        </h1>
        <p className="text-sm text-[var(--ink-secondary)] mt-1">
          Выручка, остаток после топлива, эффективность пробега и лучшие дни
        </p>
      </div>

      {/* Main Actionable Chart */}
      <section className="panel-surface rounded-2xl p-5 sm:p-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 mb-5">
          <div>
            <h2 className="text-base font-bold tracking-[-0.02em] text-[var(--ink-primary)]">
              {chartMode === 'net'
                ? 'Оценка остатка по сменам'
                : chartMode === 'kmEfficiency'
                ? 'Эффективность пробега (₽/км)'
                : 'Нагрузка и пробег на заказ'}
            </h2>
            <p className="text-xs text-[var(--ink-secondary)] mt-0.5">
              {chartSubtitle}
            </p>
            {chartMode === 'kmEfficiency' && (
              <div className="flex flex-wrap items-center gap-3 mt-2 text-xs text-[var(--ink-secondary)]">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#2563eb]" />
                  Выручка / км
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#e11d48]" />
                  Себестоимость / км
                </span>
              </div>
            )}
          </div>

          <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-2 w-full lg:w-auto">
            <Segmented<MainChartMode>
              size="large"
              value={chartMode}
              onChange={(val) => setChartMode(val)}
              className="segmented-mobile-block"
              options={[
                { label: 'Прибыль', value: 'net' },
                { label: '₽ / км', value: 'kmEfficiency' },
                { label: 'Заказы', value: 'orders' },
              ]}
            />
            {shifts.length > 14 && (
              <Segmented<RangeMode>
                size="large"
                value={rangeMode}
                onChange={(val) => setRangeMode(val)}
                className="segmented-mobile-block"
                options={[
                  { label: '14 смен', value: '14' },
                  { label: 'Все', value: 'all' },
                ]}
              />
            )}
          </div>
        </div>

        <div
          className="h-[260px] sm:h-[300px] w-full"
          role="img"
          aria-label={chartTextAlternative}
        >
          <ResponsiveContainer width="100%" height="100%">
            {chartMode === 'net' ? (
              <BarChart
                data={displayedShifts}
                margin={{ top: 10, right: 8, left: -10, bottom: 0 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="var(--border-subtle)"
                  vertical={false}
                />
                <XAxis
                  dataKey="date"
                  tick={{ fontSize: 12, fill: 'var(--ink-muted)' }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  domain={['auto', 'auto']}
                  padding={{ top: 12, bottom: 12 }}
                  tick={{ fontSize: 12, fill: 'var(--ink-muted)' }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => `${Math.round(v / 1000)}k`}
                />
                <ReferenceLine y={0} stroke="var(--border-strong)" />
                <ReferenceLine
                  y={avgNetProfitEst}
                  stroke="#2563eb"
                  strokeDasharray="4 4"
                />
                <Tooltip
                  separator=": "
                  contentStyle={{
                    backgroundColor: 'var(--bg-surface)',
                    borderColor: 'var(--border-strong)',
                    borderRadius: '12px',
                    fontSize: '12px',
                    boxShadow: 'var(--shadow-card)',
                  }}
                  labelFormatter={(_, payload) =>
                    payload?.[0]?.payload
                      ? `${payload[0].payload.fullDate} (${payload[0].payload.weekday})`
                      : ''
                  }
                  formatter={(val: unknown, name: unknown) => [
                    formatRub(Number(val)),
                    name === 'netProfitEst' ? 'Оценка после среднего топлива' : 'Выручка',
                  ]}
                />
                <Bar
                  dataKey="netProfitEst"
                  radius={[6, 6, 0, 0]}
                  maxBarSize={26}
                >
                  {displayedShifts.map((entry, idx) => (
                    <Cell
                      key={idx}
                      fill={entry.netProfitEst >= 0 ? '#059669' : '#e11d48'}
                    />
                  ))}
                </Bar>
              </BarChart>
            ) : chartMode === 'kmEfficiency' ? (
              <LineChart
                data={displayedShifts}
                margin={{ top: 10, right: 8, left: -12, bottom: 0 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="var(--border-subtle)"
                  vertical={false}
                />
                <XAxis
                  dataKey="date"
                  tick={{ fontSize: 12, fill: 'var(--ink-muted)' }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  domain={['auto', 'auto']}
                  tick={{ fontSize: 12, fill: 'var(--ink-muted)' }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => `${v}₽`}
                />
                <Tooltip
                  separator=": "
                  contentStyle={{
                    backgroundColor: 'var(--bg-surface)',
                    borderColor: 'var(--border-strong)',
                    borderRadius: '12px',
                    fontSize: '12px',
                    boxShadow: 'var(--shadow-card)',
                  }}
                  labelFormatter={(_, payload) =>
                    payload?.[0]?.payload
                      ? `${payload[0].payload.fullDate} (${payload[0].payload.weekday})`
                      : ''
                  }
                  formatter={(val: unknown, name: unknown) => [
                    `${Number(val).toFixed(1).replace('.', ',')} ₽/км`,
                    name === 'incomePerKm' ? 'Выручка / км' : 'Себестоимость / км',
                  ]}
                />
                <Line
                  type="monotone"
                  dataKey="incomePerKm"
                  stroke="#2563eb"
                  strokeWidth={2.5}
                  dot={{ r: 3, fill: '#2563eb' }}
                  activeDot={{ r: 5 }}
                />
                <Line
                  type="monotone"
                  dataKey="costPerKm"
                  stroke="#e11d48"
                  strokeWidth={2}
                  strokeDasharray="4 4"
                  dot={{ r: 2.5, fill: '#e11d48' }}
                />
              </LineChart>
            ) : (
              <BarChart
                data={displayedShifts}
                margin={{ top: 10, right: 8, left: -14, bottom: 0 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="var(--border-subtle)"
                  vertical={false}
                />
                <XAxis
                  dataKey="date"
                  tick={{ fontSize: 12, fill: 'var(--ink-muted)' }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fontSize: 12, fill: 'var(--ink-muted)' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  separator=": "
                  contentStyle={{
                    backgroundColor: 'var(--bg-surface)',
                    borderColor: 'var(--border-strong)',
                    borderRadius: '12px',
                    fontSize: '12px',
                    boxShadow: 'var(--shadow-card)',
                  }}
                  labelFormatter={(_, payload) =>
                    payload?.[0]?.payload
                      ? `${payload[0].payload.fullDate} (${payload[0].payload.weekday}) · ${payload[0].payload.kmPerOrder} км/зак.`
                      : ''
                  }
                  formatter={(val: unknown) => [`${val} зак.`, 'Выполнено']}
                />
                <Bar
                  dataKey="orders"
                  fill="#2563eb"
                  radius={[6, 6, 0, 0]}
                  maxBarSize={26}
                />
              </BarChart>
            )}
          </ResponsiveContainer>
        </div>
      </section>

      {/* Weekday Analysis + Top Shifts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <section className="lg:col-span-2 panel-surface rounded-2xl p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div>
              <h2 className="text-base font-bold tracking-[-0.02em] text-[var(--ink-primary)]">
                Лучшие дни недели
              </h2>
              <p className="text-xs text-[var(--ink-secondary)] mt-0.5">
                Средняя выручка и результат после аренды по дням недели
              </p>
            </div>
            <div className="flex items-center gap-3 text-xs text-[var(--ink-secondary)]">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-[#2563eb]" />
                Доход
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-[#059669]" />
                После аренды
              </span>
            </div>
          </div>

          <div
            className="h-[240px] w-full"
            role="img"
            aria-label={`График по дням недели. ${weekdayTextAlternative}`}
          >
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={weekdayStats}
                margin={{ top: 8, right: 8, left: -12, bottom: 0 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="var(--border-subtle)"
                  vertical={false}
                />
                <XAxis
                  dataKey="day"
                  tick={{ fontSize: 12, fill: 'var(--ink-secondary)', fontWeight: 600 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  domain={[0, 'auto']}
                  padding={{ top: 10, bottom: 0 }}
                  tick={{ fontSize: 12, fill: 'var(--ink-muted)' }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => `${Math.round(v / 1000)}k`}
                />
                <ReferenceLine y={0} stroke="var(--border-strong)" strokeDasharray="3 3" />
                <Tooltip
                  separator=": "
                  contentStyle={{
                    backgroundColor: 'var(--bg-surface)',
                    borderColor: 'var(--border-strong)',
                    borderRadius: '12px',
                    fontSize: '12px',
                  }}
                  formatter={(val: unknown, name: unknown) => [
                    formatRub(Number(val)),
                    name === 'avgGross' ? 'Средний доход' : 'После аренды',
                  ]}
                />
                <Bar dataKey="avgGross" fill="#2563eb" radius={[6, 6, 0, 0]} maxBarSize={24} />
                <Bar dataKey="avgEarnings" fill="#059669" radius={[6, 6, 0, 0]} maxBarSize={24} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* Top-5 Best Shifts */}
        <section className="panel-surface rounded-2xl p-5 sm:p-6 flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2 mb-3">
            <div>
              <h2 className="text-base font-bold tracking-[-0.02em] text-[var(--ink-primary)]">
                Топ-5 смен
              </h2>
              <p className="text-xs text-[var(--ink-secondary)] mt-0.5">
                По оценке остатка после среднего топлива
              </p>
            </div>
            <Trophy className="w-4 h-4 text-[var(--accent)] shrink-0" />
          </div>

          <div className="divide-y divide-[var(--border-subtle)] flex-1">
            {topShifts.map((s, idx) => (
              <button
                key={s.id}
                type="button"
                onClick={() => onEditShift?.(s)}
                className="w-full text-left py-2.5 px-1.5 -mx-1.5 rounded-lg flex items-center justify-between gap-2 hover:bg-[var(--bg-hover)] transition-colors cursor-pointer"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-bold text-[var(--ink-muted)] tabular-nums-clean">
                      #{idx + 1}
                    </span>
                    <span className="text-[13px] font-semibold text-[var(--ink-primary)] tabular-nums-clean">
                      {formatDateFull(s.date)}
                    </span>
                    <span className="text-xs text-[var(--ink-muted)]">
                      {s.weekdayShort}
                    </span>
                  </div>
                  <div className="text-xs text-[var(--ink-secondary)] tabular-nums-clean mt-0.5">
                    {s.orders} зак. · {formatNumber(s.km)} км · {s.incomePerKm.toFixed(1).replace('.', ',')} ₽/км
                  </div>
                </div>
                <div className="text-right shrink-0 tabular-nums-clean">
                  <div className="text-sm font-bold text-[var(--profit)]">
                    {formatRub(s.netProfitEst)}
                  </div>
                  <div className="text-xs text-[var(--ink-muted)] mt-0.5">
                    выручка {formatRub(s.totalIncome)}
                  </div>
                </div>
              </button>
            ))}
          </div>
        </section>
      </div>

      {/* Expense Breakdown + Fuel Telemetry */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <section className="panel-surface rounded-2xl p-5 sm:p-6 flex flex-col justify-between gap-4">
          <div>
            <h2 className="text-base font-bold tracking-[-0.02em] text-[var(--ink-primary)]">
              Куда уходит выручка
            </h2>
            <p className="text-xs text-[var(--ink-secondary)] mt-0.5">
              Соотношение остатка и обязательных затрат
            </p>
          </div>

          <div className="h-3 w-full rounded-full overflow-hidden flex bg-[var(--bg-recessed)]">
            {expenseProfit.map((slice) => (
              <div
                key={slice.name}
                style={{
                  width: `${(slice.share * 100).toFixed(1)}%`,
                  backgroundColor: slice.color,
                }}
                className="h-full"
              />
            ))}
          </div>

          <div className="divide-y divide-[var(--border-subtle)]">
            {expenseProfit.map((slice) => (
              <div key={slice.name} className="py-2.5 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: slice.color }}
                  />
                  <span className="text-sm font-medium text-[var(--ink-primary)] truncate">
                    {slice.name}
                  </span>
                </div>
                <div className="text-right shrink-0 tabular-nums-clean">
                  <span className="text-sm font-bold text-[var(--ink-primary)]">
                    {formatRub(slice.value)}
                  </span>
                  <span className="text-xs text-[var(--ink-muted)] ml-2">
                    {(slice.share * 100).toFixed(1).replace('.', ',')}%
                  </span>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="panel-surface rounded-2xl p-5 sm:p-6 flex flex-col justify-between">
          <div>
            <h2 className="text-base font-bold tracking-[-0.02em] text-[var(--ink-primary)]">
              Топливо и себестоимость
            </h2>
            <p className="text-xs text-[var(--ink-secondary)] mt-0.5">
              Расход топлива и стоимость километра
            </p>
            <p className="text-[11px] text-[var(--ink-muted)] mt-1">
              Источник расчёта: {fuelBasis}
            </p>
          </div>

          <div className="divide-y divide-[var(--border-subtle)] mt-3">
            <div className="py-3 flex items-center justify-between">
              <span className="text-xs font-medium text-[var(--ink-secondary)]">Средний расход</span>
              <span className="tabular-nums-clean text-sm font-bold text-[var(--ink-primary)]">
                {summary.avgConsumptionPer100.toFixed(2).replace('.', ',')} л/100 км
              </span>
            </div>
            <div className="py-3 flex items-center justify-between">
              <span className="text-xs font-medium text-[var(--ink-secondary)]">Средняя цена литра</span>
              <span className="tabular-nums-clean text-sm font-bold text-[var(--ink-primary)]">
                {summary.avgFuelPrice.toFixed(2).replace('.', ',')} ₽/л
              </span>
            </div>
            <div className="py-3 flex items-center justify-between">
              <span className="text-xs font-medium text-[var(--ink-secondary)]">Всего заправлено</span>
              <span className="tabular-nums-clean text-sm font-bold text-[var(--ink-primary)]">
                {formatNumber(summary.totalLiters, 1)} л
              </span>
            </div>
            <div className="py-3 flex items-center justify-between">
              <span className="text-xs font-medium text-[var(--ink-secondary)]">Себестоимость 1 км</span>
              <span className="tabular-nums-clean text-sm font-bold text-[var(--cost)]">
                {summary.costPerKm.toFixed(2).replace('.', ',')} ₽/км
              </span>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
