import { useState } from 'react';
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import type { DashboardData } from '../types/courier';
import { formatDateShort, formatNumber, formatRub } from '../utils/calculations';

interface AnalyticsViewProps {
  data: DashboardData;
}

export function AnalyticsView({ data }: AnalyticsViewProps) {
  const [chartMode, setChartMode] = useState<'balance' | 'daily'>('balance');

  const { shifts, summary, incomeSources, expenseProfit, weekdayStats } = data;

  const timelineData = shifts.map((s) => ({
    date: formatDateShort(s.date),
    totalIncome: Math.round(s.totalIncome),
    onHand: Math.round(s.onHand),
    cumulativeBalance: Math.round(s.cumulativeBalance),
  }));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold tracking-[-0.025em] text-[var(--ink-primary)] leading-[1.2]">
          Дашборд аналитики — {summary.name}
        </h1>
        <p className="text-sm text-[var(--ink-secondary)] mt-1">
          Динамика баланса, структура доходов и рентабельность по дням недели
        </p>
      </div>

      {/* Main Balance / Daily Income Chart */}
      <section className="panel-surface rounded-2xl p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
          <div>
            <h2 className="text-base font-bold tracking-[-0.02em] text-[var(--ink-primary)]">
              Динамика дохода и баланса
            </h2>
            <p className="text-xs text-[var(--ink-secondary)] mt-0.5">
              {chartMode === 'balance'
                ? 'Накопительный баланс денег на руках по сменам'
                : 'Валовый доход и остаток на руках за каждую смену'}
            </p>
          </div>

          <div className="inline-flex p-1 rounded-xl bg-[var(--bg-recessed)] self-start sm:self-auto">
            <button
              type="button"
              onClick={() => setChartMode('balance')}
              className={`btn-tactile px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                chartMode === 'balance'
                  ? 'bg-[var(--bg-surface)] text-[var(--ink-primary)] shadow-xs'
                  : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
              }`}
            >
              Накопительный баланс
            </button>
            <button
              type="button"
              onClick={() => setChartMode('daily')}
              className={`btn-tactile px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                chartMode === 'daily'
                  ? 'bg-[var(--bg-surface)] text-[var(--ink-primary)] shadow-xs'
                  : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
              }`}
            >
              По сменам
            </button>
          </div>
        </div>

        <div className="h-[260px] sm:h-[310px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            {chartMode === 'balance' ? (
              <AreaChart data={timelineData} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                <defs>
                  <linearGradient id="balanceGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0d7a55" stopOpacity={0.22} />
                    <stop offset="95%" stopColor="#0d7a55" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" vertical={false} />
                <XAxis
                  dataKey="date"
                  tick={{ fontSize: 11, fill: 'var(--ink-muted)' }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: 'var(--ink-muted)' }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => `${Math.round(v / 1000)}k`}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'var(--bg-surface)',
                    borderColor: 'var(--border-strong)',
                    borderRadius: '12px',
                    fontSize: '12px',
                    boxShadow: 'var(--shadow-card)',
                  }}
                  formatter={(val: unknown) => [formatRub(Number(val)), 'Накопительно']}
                />
                <Area
                  type="monotone"
                  dataKey="cumulativeBalance"
                  stroke="#0d7a55"
                  strokeWidth={2}
                  fill="url(#balanceGrad)"
                />
              </AreaChart>
            ) : (
              <BarChart data={timelineData} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" vertical={false} />
                <XAxis
                  dataKey="date"
                  tick={{ fontSize: 11, fill: 'var(--ink-muted)' }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: 'var(--ink-muted)' }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => `${Math.round(v / 1000)}k`}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'var(--bg-surface)',
                    borderColor: 'var(--border-strong)',
                    borderRadius: '12px',
                    fontSize: '12px',
                    boxShadow: 'var(--shadow-card)',
                  }}
                  formatter={(val: unknown, name: unknown) => [
                    formatRub(Number(val)),
                    name === 'totalIncome' ? 'Общий доход' : 'На руках (с АЗС)',
                  ]}
                />
                <Bar dataKey="totalIncome" fill="#e8590c" radius={[4, 4, 0, 0]} />
                <Bar dataKey="onHand" fill="#0d7a55" radius={[4, 4, 0, 0]} />
              </BarChart>
            )}
          </ResponsiveContainer>
        </div>
      </section>

      {/* Income & Expense Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <section className="panel-surface rounded-2xl p-5 sm:p-6 flex flex-col justify-between">
          <div className="mb-4">
            <h2 className="text-base font-bold tracking-[-0.02em] text-[var(--ink-primary)]">
              Структура доходов
            </h2>
            <p className="text-xs text-[var(--ink-secondary)] mt-0.5">
              Базовая оплата заказов и бонусные доплаты
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
            <div className="h-[180px]">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={incomeSources}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={76}
                    paddingAngle={2}
                  >
                    {incomeSources.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} stroke="none" />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'var(--bg-surface)',
                      borderColor: 'var(--border-strong)',
                      borderRadius: '12px',
                      fontSize: '12px',
                    }}
                    formatter={(val: unknown) => formatRub(Number(val))}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>

            <div className="divide-y divide-[var(--border-subtle)]">
              {incomeSources.map((item) => (
                <div key={item.name} className="py-2 flex items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{ backgroundColor: item.color }}
                    />
                    <span className="text-[var(--ink-secondary)] truncate">{item.name}</span>
                  </div>
                  <div className="text-right shrink-0 tabular-nums-clean">
                    <span className="font-semibold text-[var(--ink-primary)]">
                      {formatRub(item.value)}
                    </span>
                    <span className="text-[var(--ink-muted)] ml-1.5">
                      {(item.share * 100).toFixed(1)}%
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="panel-surface rounded-2xl p-5 sm:p-6 flex flex-col justify-between gap-4">
          <div>
            <h2 className="text-base font-bold tracking-[-0.02em] text-[var(--ink-primary)]">
              Распределение выручки
            </h2>
            <p className="text-xs text-[var(--ink-secondary)] mt-0.5">
              Соотношение чистой прибыли и обязательных затрат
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
                    {(slice.share * 100).toFixed(1)}%
                  </span>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Weekday Analysis + Fuel Telemetry */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <section className="lg:col-span-2 panel-surface rounded-2xl p-5 sm:p-6">
          <div className="mb-4">
            <h2 className="text-base font-bold tracking-[-0.02em] text-[var(--ink-primary)]">
              Анализ по дням недели
            </h2>
            <p className="text-xs text-[var(--ink-secondary)] mt-0.5">
              Средний валовый доход и заработок за смену (до АЗС)
            </p>
          </div>

          <div className="h-[240px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={weekdayStats} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" vertical={false} />
                <XAxis
                  dataKey="day"
                  tick={{ fontSize: 12, fill: 'var(--ink-secondary)', fontWeight: 600 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: 'var(--ink-muted)' }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => `${Math.round(v / 1000)}k`}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'var(--bg-surface)',
                    borderColor: 'var(--border-strong)',
                    borderRadius: '12px',
                    fontSize: '12px',
                  }}
                  formatter={(val: unknown, name: unknown) => [
                    formatRub(Number(val)),
                    name === 'avgGross' ? 'Средний доход' : 'Прибыль / смену',
                  ]}
                />
                <Bar dataKey="avgGross" fill="#e8590c" radius={[4, 4, 0, 0]} />
                <Bar dataKey="avgEarnings" fill="#0d7a55" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="panel-surface rounded-2xl p-5 sm:p-6 flex flex-col justify-between">
          <div>
            <h2 className="text-base font-bold tracking-[-0.02em] text-[var(--ink-primary)]">
              Телеметрия ГСМ
            </h2>
            <p className="text-xs text-[var(--ink-secondary)] mt-0.5">
              Расход топлива и себестоимость километра
            </p>
          </div>

          <div className="divide-y divide-[var(--border-subtle)] mt-4">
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
