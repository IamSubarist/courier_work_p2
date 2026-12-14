import { useMemo, useState } from 'react';
import { Button, Empty, Input, Segmented } from 'antd';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Search,
  Fuel,
  Award,
  Pencil,
  ArrowUpDown,
  Plus,
  FileSpreadsheet,
  ChevronDown,
} from 'lucide-react';
import type { ComputedShift } from '../types/courier';
import { formatDateFull, formatNumber, formatRub } from '../utils/calculations';
import { exportShiftsToCsv } from '../utils/exportReport';

interface JournalViewProps {
  shifts: ComputedShift[];
  onEditShift: (shift: ComputedShift) => void;
  onDeleteShift?: (shiftId: string, periodId: string) => void;
  onAddShift: () => void;
}

type FilterMode = 'all' | 'bonus' | 'fuel';

export function JournalView({
  shifts,
  onEditShift,
  onAddShift,
}: JournalViewProps) {
  const [search, setSearch] = useState('');
  const [filterMode, setFilterMode] = useState<FilterMode>('all');
  const [sortDesc, setSortDesc] = useState(true);
  const [expandedShiftId, setExpandedShiftId] = useState<string | null>(null);

  const filteredShifts = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = shifts.filter((s) => {
      if (filterMode === 'bonus' && s.totalBonuses <= 0) return false;
      if (filterMode === 'fuel' && s.fuelCost <= 0) return false;
      if (q) {
        const dateFormatted = formatDateFull(s.date).toLowerCase();
        const weekday = s.weekdayShort.toLowerCase();
        if (
          !dateFormatted.includes(q) &&
          !weekday.includes(q) &&
          !s.date.includes(q)
        ) {
          return false;
        }
      }
      return true;
    });

    return sortDesc ? [...list].reverse() : list;
  }, [shifts, search, filterMode, sortDesc]);

  const filteredTotals = useMemo(
    () =>
      filteredShifts.reduce(
        (acc, s) => ({
          totalIncome: acc.totalIncome + s.totalIncome,
          onHand: acc.onHand + s.onHand,
          netProfitEst: acc.netProfitEst + s.netProfitEst,
          fuelCost: acc.fuelCost + s.fuelCost,
          km: acc.km + s.km,
          orders: acc.orders + s.orders,
        }),
        {
          totalIncome: 0,
          onHand: 0,
          netProfitEst: 0,
          fuelCost: 0,
          km: 0,
          orders: 0,
        }
      ),
    [filteredShifts]
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-[-0.025em] text-[var(--ink-primary)] leading-[1.2]">
            Журнал смен
          </h1>
          <p className="text-sm text-[var(--ink-secondary)] mt-1">
            Ежедневный учёт заказов, пробега, топлива и остатка: факт отдельно, оценка отдельно
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Button
            size="large"
            onClick={() => exportShiftsToCsv(filteredShifts, 'журнал')}
            icon={<FileSpreadsheet className="w-4 h-4 text-[var(--profit)]" />}
            className="!font-semibold"
          >
            CSV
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

      {/* Toolbar */}
      <div className="panel-surface rounded-2xl p-3 sm:p-3.5 flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
        <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 flex-1 min-w-0">
          <Input
            size="large"
            variant="filled"
            allowClear
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            prefix={<Search className="w-4 h-4 text-[var(--ink-muted)]" />}
            placeholder="Поиск по дате или дню…"
            className="w-full sm:max-w-[250px]"
          />

          <Segmented<FilterMode>
            size="large"
            block
            value={filterMode}
            onChange={(val) => setFilterMode(val)}
            className="w-full sm:w-auto sm:min-w-[280px]"
            options={[
              { label: 'Все', value: 'all' },
              { label: 'С бонусом', value: 'bonus' },
              { label: 'С топливом', value: 'fuel' },
            ]}
          />
        </div>

        <div className="flex items-center justify-between lg:justify-end gap-2.5 pt-1 sm:pt-0">
          <span className="text-xs font-medium text-[var(--ink-muted)] tabular-nums-clean px-1">
            Показано: {filteredShifts.length}
          </span>
          <Button
            size="large"
            type="text"
            onClick={() => setSortDesc((v) => !v)}
            icon={<ArrowUpDown className="w-3.5 h-3.5 text-[var(--ink-secondary)]" />}
            className="!font-semibold !bg-[var(--bg-recessed)] !border-0"
          >
            {sortDesc ? 'Сначала новые' : 'Сначала старые'}
          </Button>
        </div>
      </div>

      {/* Filtered Summary Card */}
      {filteredShifts.length > 0 && (
        <div className="panel-surface rounded-2xl overflow-hidden">
          <div className="px-4 sm:px-5 py-3.5 bg-gradient-to-r from-[var(--accent-soft)]/30 via-[var(--bg-surface)] to-[var(--profit-soft)]/25 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <div className="text-xs font-semibold text-[var(--ink-secondary)]">
                Осталось после топлива ({filteredShifts.length} смен)
              </div>
              <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5 mt-0.5">
                <span
                  className={`text-xl sm:text-2xl font-extrabold tracking-[-0.025em] tabular-nums-clean ${
                    filteredTotals.onHand >= 0
                      ? 'text-[var(--profit)]'
                      : 'text-[var(--cost)]'
                  }`}
                >
                  {formatRub(filteredTotals.onHand)}
                </span>
                {Math.abs(filteredTotals.netProfitEst - filteredTotals.onHand) >= 1 && (
                  <span className="text-xs text-[var(--ink-muted)] tabular-nums-clean">
                    оценка после среднего топлива: {formatRub(filteredTotals.netProfitEst)}
                  </span>
                )}
              </div>
            </div>

            <div className="inline-flex items-center self-start sm:self-auto px-2.5 py-1 rounded-lg bg-[var(--bg-recessed)]/80 border border-[var(--border-subtle)] text-xs font-semibold text-[var(--ink-secondary)] tabular-nums-clean whitespace-nowrap">
              {formatNumber(filteredTotals.orders)} зак. · {formatNumber(filteredTotals.km)} км
            </div>
          </div>

          <div className="grid grid-cols-3 border-t border-[var(--border-subtle)] bg-[var(--bg-recessed)]/30 divide-x divide-[var(--border-subtle)]">
            <div className="px-3 sm:px-5 py-2.5">
              <div className="text-[11px] font-medium text-[var(--ink-muted)]">Выручка</div>
              <div className="text-[13px] sm:text-sm font-bold text-[var(--ink-primary)] tabular-nums-clean mt-0.5">
                {formatRub(filteredTotals.totalIncome)}
              </div>
            </div>
            <div className="px-3 sm:px-5 py-2.5">
              <div className="text-[11px] font-medium text-[var(--ink-muted)]">Фактическое топливо</div>
              <div className="text-[13px] sm:text-sm font-bold text-[var(--fuel)] tabular-nums-clean mt-0.5">
                {filteredTotals.fuelCost > 0
                  ? `−${formatRub(filteredTotals.fuelCost)}`
                  : '0 ₽'}
              </div>
            </div>
            <div className="px-3 sm:px-5 py-2.5">
              <div className="text-[11px] font-medium text-[var(--ink-muted)]">Осталось / смена</div>
              <div className="text-[13px] sm:text-sm font-bold text-[var(--ink-primary)] tabular-nums-clean mt-0.5">
                {formatRub(filteredTotals.onHand / filteredShifts.length)}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Empty State */}
      {filteredShifts.length === 0 ? (
        <div className="panel-surface rounded-2xl p-10 text-center">
          <Empty
            description={
              <div className="space-y-1">
                <div className="text-base font-bold text-[var(--ink-primary)]">
                  Смены не найдены
                </div>
                <div className="text-sm text-[var(--ink-secondary)]">
                  Сбросьте фильтры или запишите новую смену.
                </div>
              </div>
            }
          />
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
          {filteredShifts.map((shift) => {
            const avgBaseOrder = shift.orders > 0 ? shift.basePay / shift.orders : 0;
            const netPerKm = shift.km > 0 ? shift.netProfitEst / shift.km : 0;
            const shiftMargin =
              shift.totalIncome > 0 ? (shift.netProfitEst / shift.totalIncome) * 100 : 0;

            return (
              <div
                key={shift.id}
                onClick={() => onEditShift(shift)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault();
                    onEditShift(shift);
                  }
                }}
                role="button"
                tabIndex={0}
                aria-label={`Открыть смену ${formatDateFull(shift.date)}`}
                className="panel-surface md:h-full rounded-2xl p-4 flex flex-col justify-between gap-3.5 hover:bg-[var(--bg-hover)]/45 active:bg-[var(--bg-hover)] transition-colors cursor-pointer focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2"
              >
                <div className="space-y-3.5">
                  {/* Card Header */}
                  <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-[var(--border-subtle)]">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="tabular-nums-clean text-sm font-bold text-[var(--ink-primary)] whitespace-nowrap">
                        {formatDateFull(shift.date)}
                      </span>
                      <span className="text-xs font-semibold px-1.5 py-0.5 rounded bg-[var(--bg-recessed)] text-[var(--ink-secondary)] shrink-0">
                        {shift.weekdayShort}
                      </span>
                      <Pencil className="w-3.5 h-3.5 text-[var(--ink-muted)] shrink-0" />
                    </div>

                    <div className="flex items-center gap-1.5 flex-wrap justify-end">
                      {shift.totalBonuses > 0 && (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-md bg-[var(--accent-soft)] text-[var(--accent)] tabular-nums-clean whitespace-nowrap">
                          <Award className="w-3 h-3" />
                          +{formatRub(shift.totalBonuses)}
                        </span>
                      )}
                      {shift.fuelCost > 0 && (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-md bg-[var(--cost-soft)] text-[var(--cost)] tabular-nums-clean whitespace-nowrap">
                          <Fuel className="w-3 h-3" />
                          −{formatRub(shift.fuelCost)}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Primary Financial Block */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-xs font-medium text-[var(--ink-muted)]">
                        Оценка после среднего топлива
                      </div>
                      <div
                        className={`tabular-nums-clean text-2xl font-extrabold tracking-[-0.025em] leading-tight mt-0.5 ${
                          shift.netProfitEst >= 0
                            ? 'text-[var(--profit)]'
                            : 'text-[var(--cost)]'
                        }`}
                      >
                        {formatRub(shift.netProfitEst)}
                      </div>
                      <div className="text-[11px] text-[var(--ink-secondary)] mt-1">
                        Фактически осталось: <span className={shift.onHand >= 0 ? 'text-[var(--profit)]' : 'text-[var(--cost)]'}>{formatRub(shift.onHand)}</span>
                      </div>
                      <div className="text-[11px] text-[var(--ink-muted)] mt-0.5">
                        {shift.fuelDataStatus === 'Факт смены'
                          ? `Факт смены · оценка: ${shift.fuelEstimateSource.toLowerCase()}`
                          : `Оценка: ${shift.fuelEstimateSource.toLowerCase()}`}
                      </div>
                    </div>

                    <div className="text-right shrink-0 space-y-1">
                      <div>
                        <span className="text-[11px] text-[var(--ink-muted)] mr-1.5">
                          Выручка
                        </span>
                        <span className="tabular-nums-clean text-xs font-bold text-[var(--ink-primary)]">
                          {formatRub(shift.totalIncome)}
                        </span>
                      </div>
                      <div>
                        <span className="text-[11px] text-[var(--ink-muted)] mr-1.5">
                          На руках
                        </span>
                        <span
                          className={`tabular-nums-clean text-xs font-bold ${
                            shift.onHand >= 0
                              ? 'text-[var(--profit)]'
                              : 'text-[var(--cost)]'
                          }`}
                        >
                          {formatRub(shift.onHand)}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Primary Metrics */}
                  <div className="grid grid-cols-2 gap-2">
                    <div className="rounded-xl bg-[var(--bg-recessed)]/65 px-3 py-2">
                      <div className="text-[11px] font-medium text-[var(--ink-muted)]">
                        Ср. заказ (база)
                      </div>
                      <div className="tabular-nums-clean text-[13px] font-bold text-[var(--ink-primary)] mt-0.5">
                        {formatRub(avgBaseOrder)}
                      </div>
                    </div>

                    <div className="rounded-xl bg-[var(--bg-recessed)]/65 px-3 py-2">
                      <div className="text-[11px] font-medium text-[var(--ink-muted)]">
                        Пробег / заказ
                      </div>
                      <div className="tabular-nums-clean text-[13px] font-bold text-[var(--ink-primary)] mt-0.5">
                        {formatNumber(shift.kmPerOrder, 1)} км
                      </div>
                    </div>

                  </div>
                  <div className="mt-2 rounded-xl bg-[var(--bg-recessed)]/45 px-3 py-2">
                    <button
                      type="button"
                      onClick={(event) => {
                        event.stopPropagation();
                        setExpandedShiftId((current) =>
                          current === shift.id ? null : shift.id
                        );
                      }}
                      onKeyDown={(event) => event.stopPropagation()}
                      aria-expanded={expandedShiftId === shift.id}
                      className="w-full flex items-center gap-1.5 text-left text-[11px] font-semibold text-[var(--ink-secondary)] focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
                    >
                      <ChevronDown
                        className={`w-3 h-3 transition-transform duration-200 ${
                          expandedShiftId === shift.id ? 'rotate-180' : ''
                        }`}
                      />
                      {expandedShiftId === shift.id
                        ? 'Скрыть эффективность смены'
                        : 'Показать эффективность смены'}
                    </button>
                    <AnimatePresence initial={false}>
                      {expandedShiftId === shift.id && (
                        <motion.div
                          initial={{ height: 0, opacity: 0, y: -4 }}
                          animate={{ height: 'auto', opacity: 1, y: 0 }}
                          exit={{ height: 0, opacity: 0, y: -4 }}
                          transition={{ duration: 0.22, ease: [0.2, 0, 0, 1] }}
                          className="overflow-hidden"
                        >
                          <div className="grid grid-cols-2 gap-2 pt-2">
                            <div>
                              <div className="text-[11px] font-medium text-[var(--ink-muted)]">Оценка / км</div>
                              <div className="tabular-nums-clean text-[13px] font-bold text-[var(--ink-primary)] mt-0.5">
                                {formatNumber(netPerKm, 1)} ₽
                                <span className="text-xs font-semibold text-[var(--ink-secondary)]"> · выручка {formatNumber(shift.incomePerKm, 1)} ₽</span>
                              </div>
                            </div>
                            <div>
                              <div className="text-[11px] font-medium text-[var(--ink-muted)]">Маржа смены</div>
                              <div className={`tabular-nums-clean text-[13px] font-bold mt-0.5 ${shiftMargin >= 0 ? 'text-[var(--profit)]' : 'text-[var(--cost)]'}`}>
                                {Math.round(shiftMargin)}%
                              </div>
                            </div>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                </div>

                {/* Footer Line */}
                <div className="pt-2.5 border-t border-[var(--border-subtle)] text-xs text-[var(--ink-secondary)] tabular-nums-clean space-y-1">
                  <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5">
                    <span className="font-semibold text-[var(--ink-primary)]">
                      {shift.orders} зак. · {formatNumber(shift.km)} км
                    </span>
                    <span className="text-[var(--ink-muted)]">
                      Оценка топлива ~{formatRub(shift.estFuelCost)} · авто {formatRub(shift.carCost)}
                    </span>
                  </div>

                  {shift.fuelCost > 0 && shift.fuelLiters > 0 ? (
                    <div className="text-[11px] leading-4 text-[var(--ink-muted)] flex items-center gap-x-2 whitespace-nowrap overflow-hidden md:h-4">
                      <span>Факт: {formatNumber(shift.fuelLiters, 1)} л</span>
                      {shift.fuelPricePerLiter !== null && (
                        <span>· {formatNumber(shift.fuelPricePerLiter, 2)} ₽/л</span>
                      )}
                      {shift.consumptionPer100 !== null && (
                        <span>· {formatNumber(shift.consumptionPer100, 1)} л/100</span>
                      )}
                    </div>
                  ) : (
                    <div className="hidden h-4 items-center text-[11px] leading-4 md:flex" aria-hidden="true">
                      &nbsp;
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
