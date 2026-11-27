import { useMemo, useState } from 'react';
import {
  Search,
  Fuel,
  Award,
  Pencil,
  Trash2,
  ArrowUpDown,
  Plus,
  Inbox,
} from 'lucide-react';
import type { ComputedShift } from '../types/courier';
import { formatDateFull, formatNumber, formatRub } from '../utils/calculations';

interface JournalViewProps {
  shifts: ComputedShift[];
  onEditShift: (shift: ComputedShift) => void;
  onDeleteShift: (shiftId: string, periodId: string) => void;
  onAddShift: () => void;
}

type FilterMode = 'all' | 'bonus' | 'fuel';

export function JournalView({
  shifts,
  onEditShift,
  onDeleteShift,
  onAddShift,
}: JournalViewProps) {
  const [search, setSearch] = useState('');
  const [filterMode, setFilterMode] = useState<FilterMode>('all');
  const [sortDesc, setSortDesc] = useState(true);

  const filteredShifts = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = shifts.filter((s) => {
      if (filterMode === 'bonus' && s.totalBonuses <= 0) return false;
      if (filterMode === 'fuel' && s.fuelCost <= 0) return false;
      if (q) {
        const dateFormatted = formatDateFull(s.date).toLowerCase();
        const weekday = s.weekdayShort.toLowerCase();
        if (!dateFormatted.includes(q) && !weekday.includes(q) && !s.date.includes(q)) {
          return false;
        }
      }
      return true;
    });

    return sortDesc ? [...list].reverse() : list;
  }, [shifts, search, filterMode, sortDesc]);

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-[-0.025em] text-[var(--ink-primary)] leading-[1.2]">
            Журнал смен
          </h1>
          <p className="text-sm text-[var(--ink-secondary)] mt-1">
            Ежедневный учет заказов, пробега, бонусов и заправок АЗС
          </p>
        </div>

        <button
          type="button"
          onClick={onAddShift}
          className="btn-tactile inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white cursor-pointer self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          Добавить смену
        </button>
      </div>

      {/* Toolbar */}
      <div className="panel-surface rounded-2xl p-3.5 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 min-w-[200px] sm:w-64">
            <Search className="w-4 h-4 text-[var(--ink-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Поиск по дате или дню…"
              className="w-full pl-9 pr-3 py-2 rounded-xl text-base sm:text-sm bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:outline-none focus:border-[var(--accent)] transition-colors"
            />
          </div>

          <div className="inline-flex p-1 rounded-xl bg-[var(--bg-recessed)]">
            {(
              [
                { id: 'all', label: 'Все' },
                { id: 'bonus', label: 'С бонусом' },
                { id: 'fuel', label: 'С АЗС' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilterMode(tab.id)}
                className={`btn-tactile px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                  filterMode === tab.id
                    ? 'bg-[var(--bg-surface)] text-[var(--ink-primary)] shadow-xs'
                    : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-between md:justify-end gap-2">
          <span className="text-xs text-[var(--ink-muted)] tabular-nums-clean">
            Показано: {filteredShifts.length}
          </span>
          <button
            type="button"
            onClick={() => setSortDesc((v) => !v)}
            className="btn-tactile inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] cursor-pointer"
          >
            <ArrowUpDown className="w-3.5 h-3.5" />
            {sortDesc ? 'Сначала новые' : 'Сначала старые'}
          </button>
        </div>
      </div>

      {/* Empty State */}
      {filteredShifts.length === 0 ? (
        <div className="panel-surface rounded-2xl p-10 text-center flex flex-col items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-[var(--bg-recessed)] text-[var(--ink-muted)] flex items-center justify-center">
            <Inbox className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-[var(--ink-primary)]">
              Смены не найдены
            </h3>
            <p className="text-sm text-[var(--ink-secondary)] mt-1">
              Сбросьте фильтры или запишите новую смену.
            </p>
          </div>
        </div>
      ) : (
        <>
          {/* Mobile Hairline List */}
          <div className="md:hidden panel-surface rounded-2xl divide-y divide-[var(--border-subtle)] overflow-hidden">
            {filteredShifts.map((shift) => (
              <div
                key={shift.id}
                onClick={() => onEditShift(shift)}
                className="p-4 space-y-2.5 active:bg-[var(--bg-hover)] transition-colors cursor-pointer"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="tabular-nums-clean text-sm font-bold text-[var(--ink-primary)]">
                      {formatDateFull(shift.date)}
                    </span>
                    <span className="text-[11px] font-semibold px-1.5 py-0.5 rounded bg-[var(--bg-recessed)] text-[var(--ink-secondary)]">
                      {shift.weekdayShort}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5">
                    {shift.totalBonuses > 0 && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-md bg-[var(--accent-soft)] text-[var(--accent)] tabular-nums-clean">
                        <Award className="w-3 h-3" />
                        +{formatRub(shift.totalBonuses)}
                      </span>
                    )}
                    {shift.fuelCost > 0 && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-md bg-[var(--cost-soft)] text-[var(--cost)] tabular-nums-clean">
                        <Fuel className="w-3 h-3" />
                        −{formatRub(shift.fuelCost)}
                      </span>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2 pt-1">
                  <div>
                    <div className="text-[11px] text-[var(--ink-muted)]">Выручка</div>
                    <div className="tabular-nums-clean text-sm font-bold text-[var(--ink-primary)]">
                      {formatRub(shift.totalIncome)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-[var(--ink-muted)]">На руках</div>
                    <div
                      className={`tabular-nums-clean text-sm font-bold ${
                        shift.onHand >= 0 ? 'text-[var(--profit)]' : 'text-[var(--cost)]'
                      }`}
                    >
                      {formatRub(shift.onHand)}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-[11px] text-[var(--ink-muted)]">Заказы / км</div>
                    <div className="tabular-nums-clean text-sm font-semibold text-[var(--ink-secondary)]">
                      {shift.orders} / {formatNumber(shift.km)}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Desktop Table */}
          <div className="hidden md:block panel-surface rounded-2xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)]/60 text-[11px] uppercase tracking-[0.05em] text-[var(--ink-muted)]">
                    <th className="py-3 px-4 font-semibold">Дата</th>
                    <th className="py-3 px-3 font-semibold text-right">Пробег</th>
                    <th className="py-3 px-3 font-semibold text-right">Заказы</th>
                    <th className="py-3 px-3 font-semibold text-right">Оплата</th>
                    <th className="py-3 px-3 font-semibold text-right">Бонусы</th>
                    <th className="py-3 px-3 font-semibold text-right">Общий доход</th>
                    <th className="py-3 px-3 font-semibold text-right">Авто</th>
                    <th className="py-3 px-3 font-semibold text-right">АЗС</th>
                    <th className="py-3 px-3 font-semibold text-right">На руках</th>
                    <th className="py-3 px-3 font-semibold text-right">Доход/км</th>
                    <th className="py-3 px-4 font-semibold text-right">Действия</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)] text-sm">
                  {filteredShifts.map((shift) => (
                    <tr
                      key={shift.id}
                      className="hover:bg-[var(--bg-hover)] transition-colors"
                    >
                      <td className="py-3 px-4 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <span className="tabular-nums-clean font-semibold text-[var(--ink-primary)]">
                            {formatDateFull(shift.date)}
                          </span>
                          <span className="text-[11px] font-semibold px-1.5 py-0.5 rounded bg-[var(--bg-recessed)] text-[var(--ink-secondary)]">
                            {shift.weekdayShort}
                          </span>
                        </div>
                      </td>
                      <td className="py-3 px-3 text-right tabular-nums-clean text-[var(--ink-secondary)]">
                        {formatNumber(shift.km)} км
                      </td>
                      <td className="py-3 px-3 text-right tabular-nums-clean text-[var(--ink-secondary)]">
                        {shift.orders}
                      </td>
                      <td className="py-3 px-3 text-right tabular-nums-clean text-[var(--ink-primary)]">
                        {formatRub(shift.basePay)}
                      </td>
                      <td className="py-3 px-3 text-right tabular-nums-clean">
                        {shift.totalBonuses > 0 ? (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-semibold bg-[var(--accent-soft)] text-[var(--accent)]">
                            +{formatRub(shift.totalBonuses)}
                          </span>
                        ) : (
                          <span className="text-[var(--ink-muted)]">—</span>
                        )}
                      </td>
                      <td className="py-3 px-3 text-right tabular-nums-clean font-bold text-[var(--ink-primary)]">
                        {formatRub(shift.totalIncome)}
                      </td>
                      <td className="py-3 px-3 text-right tabular-nums-clean text-[var(--ink-muted)]">
                        {formatRub(shift.carCost)}
                      </td>
                      <td className="py-3 px-3 text-right tabular-nums-clean text-[var(--cost)]">
                        {shift.fuelCost > 0 ? `−${formatRub(shift.fuelCost)}` : '—'}
                      </td>
                      <td
                        className={`py-3 px-3 text-right tabular-nums-clean font-bold ${
                          shift.onHand >= 0 ? 'text-[var(--profit)]' : 'text-[var(--cost)]'
                        }`}
                      >
                        {formatRub(shift.onHand)}
                      </td>
                      <td className="py-3 px-3 text-right tabular-nums-clean text-xs font-semibold text-[var(--ink-secondary)]">
                        {shift.incomePerKm.toFixed(1).replace('.', ',')} ₽
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => onEditShift(shift)}
                            title="Редактировать"
                            className="btn-tactile p-1.5 rounded-lg text-[var(--ink-muted)] hover:text-[var(--ink-primary)] hover:bg-[var(--bg-recessed)] cursor-pointer"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteShift(shift.id, shift.periodId)}
                            title="Удалить"
                            className="btn-tactile p-1.5 rounded-lg text-[var(--ink-muted)] hover:text-[var(--cost)] hover:bg-[var(--cost-soft)] cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
