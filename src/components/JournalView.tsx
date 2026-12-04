import { useMemo, useState } from 'react';
import { Button, Empty, Input, Segmented, Table } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import {
  Search,
  Fuel,
  Award,
  Pencil,
  Trash2,
  ArrowUpDown,
  Plus,
  FileSpreadsheet,
} from 'lucide-react';
import type { ComputedShift } from '../types/courier';
import { formatDateFull, formatNumber, formatRub } from '../utils/calculations';
import { exportShiftsToCsv } from '../utils/exportReport';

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

  const columns: ColumnsType<ComputedShift> = [
    {
      title: 'Дата',
      dataIndex: 'date',
      key: 'date',
      fixed: 'left',
      width: 118,
      sorter: (a, b) => a.date.localeCompare(b.date),
      render: (_: string, shift: ComputedShift) => (
        <div className="flex items-center gap-1.5 whitespace-nowrap">
          <span className="tabular-nums-clean font-semibold text-[var(--ink-primary)] text-[13px]">
            {formatDateFull(shift.date)}
          </span>
          <span className="text-xs font-semibold px-1.5 py-0.5 rounded bg-[var(--bg-recessed)] text-[var(--ink-secondary)]">
            {shift.weekdayShort}
          </span>
        </div>
      ),
    },
    {
      title: 'Пробег',
      dataIndex: 'km',
      key: 'km',
      align: 'right',
      width: 74,
      sorter: (a, b) => a.km - b.km,
      render: (val: number) => (
        <span className="tabular-nums-clean text-[var(--ink-secondary)] whitespace-nowrap text-[13px]">
          {formatNumber(val)} км
        </span>
      ),
    },
    {
      title: 'Зак.',
      dataIndex: 'orders',
      key: 'orders',
      align: 'right',
      width: 54,
      sorter: (a, b) => a.orders - b.orders,
      render: (val: number) => (
        <span className="tabular-nums-clean text-[var(--ink-secondary)] whitespace-nowrap text-[13px]">
          {val}
        </span>
      ),
    },
    {
      title: 'Оплата',
      dataIndex: 'basePay',
      key: 'basePay',
      align: 'right',
      width: 82,
      render: (val: number) => (
        <span className="tabular-nums-clean text-[var(--ink-primary)] whitespace-nowrap text-[13px]">
          {formatRub(val)}
        </span>
      ),
    },
    {
      title: 'Бонусы',
      dataIndex: 'totalBonuses',
      key: 'totalBonuses',
      align: 'right',
      width: 86,
      render: (val: number) =>
        val > 0 ? (
          <span className="inline-flex items-center px-1.5 py-0.5 rounded text-xs font-semibold bg-[var(--accent-soft)] text-[var(--accent)] tabular-nums-clean whitespace-nowrap">
            +{formatRub(val)}
          </span>
        ) : (
          <span className="text-[var(--ink-muted)] text-[13px]">—</span>
        ),
    },
    {
      title: 'Доход',
      dataIndex: 'totalIncome',
      key: 'totalIncome',
      align: 'right',
      width: 86,
      sorter: (a, b) => a.totalIncome - b.totalIncome,
      render: (val: number) => (
        <span className="tabular-nums-clean font-bold text-[var(--ink-primary)] whitespace-nowrap text-[13px]">
          {formatRub(val)}
        </span>
      ),
    },
    {
      title: 'Авто',
      dataIndex: 'carCost',
      key: 'carCost',
      align: 'right',
      width: 76,
      render: (val: number) => (
        <span className="tabular-nums-clean text-[var(--ink-muted)] whitespace-nowrap text-[13px]">
          {formatRub(val)}
        </span>
      ),
    },
    {
      title: 'АЗС',
      dataIndex: 'fuelCost',
      key: 'fuelCost',
      align: 'right',
      width: 78,
      render: (val: number) => (
        <span className="tabular-nums-clean text-[var(--cost)] whitespace-nowrap text-[13px]">
          {val > 0 ? `−${formatRub(val)}` : '—'}
        </span>
      ),
    },
    {
      title: 'На руках',
      dataIndex: 'onHand',
      key: 'onHand',
      align: 'right',
      width: 88,
      render: (val: number) => (
        <span
          className={`tabular-nums-clean font-bold whitespace-nowrap text-[13px] ${
            val >= 0 ? 'text-[var(--profit)]' : 'text-[var(--cost)]'
          }`}
        >
          {formatRub(val)}
        </span>
      ),
    },
    {
      title: 'Расч. ГСМ',
      dataIndex: 'estFuelCost',
      key: 'estFuelCost',
      align: 'right',
      width: 84,
      render: (val: number) => (
        <span className="tabular-nums-clean text-[var(--ink-secondary)] whitespace-nowrap text-[13px]">
          ~{formatRub(val)}
        </span>
      ),
    },
    {
      title: 'Чист. (с ГСМ)',
      dataIndex: 'netProfitEst',
      key: 'netProfitEst',
      align: 'right',
      width: 102,
      sorter: (a, b) => a.netProfitEst - b.netProfitEst,
      render: (val: number) => (
        <span
          className={`tabular-nums-clean font-bold whitespace-nowrap text-[13px] ${
            val >= 0 ? 'text-[var(--profit)]' : 'text-[var(--cost)]'
          }`}
        >
          {formatRub(val)}
        </span>
      ),
    },
    {
      title: '₽/км',
      dataIndex: 'incomePerKm',
      key: 'incomePerKm',
      align: 'right',
      width: 68,
      sorter: (a, b) => a.incomePerKm - b.incomePerKm,
      render: (val: number) => (
        <span className="tabular-nums-clean text-[13px] font-semibold text-[var(--ink-secondary)] whitespace-nowrap">
          {val.toFixed(1).replace('.', ',')} ₽
        </span>
      ),
    },
    {
      title: '',
      key: 'actions',
      fixed: 'right',
      align: 'right',
      width: 68,
      render: (_: unknown, shift: ComputedShift) => (
        <div className="inline-flex items-center gap-0.5 whitespace-nowrap">
          <Button
            type="text"
            size="small"
            onClick={() => onEditShift(shift)}
            title="Редактировать"
            icon={<Pencil className="w-3.5 h-3.5 text-[var(--ink-muted)]" />}
          />
          <Button
            type="text"
            size="small"
            danger
            onClick={() => onDeleteShift(shift.id, shift.periodId)}
            title="Удалить"
            icon={<Trash2 className="w-3.5 h-3.5" />}
          />
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-[-0.025em] text-[var(--ink-primary)] leading-[1.2]">
            Журнал смен
          </h1>
          <p className="text-sm text-[var(--ink-secondary)] mt-1">
            Ежедневный учет заказов, пробега, заправок и чистой прибыли с учетом расчетного топлива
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
              { label: 'С АЗС', value: 'fuel' },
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
                На руках ({filteredShifts.length} смен)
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
                    с расч. ГСМ: {formatRub(filteredTotals.netProfitEst)}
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
              <div className="text-[11px] font-medium text-[var(--ink-muted)]">АЗС</div>
              <div className="text-[13px] sm:text-sm font-bold text-[var(--cost)] tabular-nums-clean mt-0.5">
                {filteredTotals.fuelCost > 0
                  ? `−${formatRub(filteredTotals.fuelCost)}`
                  : '0 ₽'}
              </div>
            </div>
            <div className="px-3 sm:px-5 py-2.5">
              <div className="text-[11px] font-medium text-[var(--ink-muted)]">На руках / смена</div>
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
        <>
          {/* Mobile Day Cards */}
          <div className="md:hidden space-y-3">
            {filteredShifts.map((shift) => (
              <div
                key={shift.id}
                onClick={() => onEditShift(shift)}
                className="panel-surface rounded-2xl p-4 space-y-3 active:bg-[var(--bg-hover)] transition-colors cursor-pointer"
              >
                <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-[var(--border-subtle)]">
                  <div className="flex items-center gap-2">
                    <span className="tabular-nums-clean text-sm font-bold text-[var(--ink-primary)]">
                      {formatDateFull(shift.date)}
                    </span>
                    <span className="text-xs font-semibold px-1.5 py-0.5 rounded bg-[var(--bg-recessed)] text-[var(--ink-secondary)]">
                      {shift.weekdayShort}
                    </span>
                    <Pencil className="w-3.5 h-3.5 text-[var(--ink-muted)]" />
                  </div>

                  <div className="flex items-center gap-1.5 flex-wrap justify-end">
                    {shift.totalBonuses > 0 && (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-md bg-[var(--accent-soft)] text-[var(--accent)] tabular-nums-clean">
                        <Award className="w-3 h-3" />
                        +{formatRub(shift.totalBonuses)}
                      </span>
                    )}
                    {shift.fuelCost > 0 && (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-md bg-[var(--cost-soft)] text-[var(--cost)] tabular-nums-clean">
                        <Fuel className="w-3 h-3" />
                        −{formatRub(shift.fuelCost)}
                      </span>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-x-3 gap-y-2.5">
                  <div>
                    <div className="text-xs text-[var(--ink-muted)]">
                      Выручка{' '}
                      <span className="whitespace-nowrap">
                        ({shift.orders} зак. · {formatNumber(shift.km)} км)
                      </span>
                    </div>
                    <div className="tabular-nums-clean text-sm font-bold text-[var(--ink-primary)] mt-0.5">
                      {formatRub(shift.totalIncome)}
                    </div>
                  </div>

                  <div className="text-right">
                    <div className="text-xs text-[var(--ink-muted)]">
                      На руках (факт АЗС)
                    </div>
                    <div
                      className={`tabular-nums-clean text-sm font-bold mt-0.5 ${
                        shift.onHand >= 0 ? 'text-[var(--profit)]' : 'text-[var(--cost)]'
                      }`}
                    >
                      {formatRub(shift.onHand)}
                    </div>
                  </div>

                  <div>
                    <div className="text-xs text-[var(--ink-muted)]">
                      Расч. бензин (по ср.)
                    </div>
                    <div className="tabular-nums-clean text-xs font-semibold text-[var(--ink-secondary)] mt-0.5">
                      ~{formatRub(shift.estFuelCost)}
                    </div>
                  </div>

                  <div className="text-right">
                    <div className="text-xs text-[var(--ink-muted)]">
                      Чистыми (с расч. ГСМ)
                    </div>
                    <div
                      className={`tabular-nums-clean text-sm font-bold mt-0.5 ${
                        shift.netProfitEst >= 0
                          ? 'text-[var(--profit)]'
                          : 'text-[var(--cost)]'
                      }`}
                    >
                      {formatRub(shift.netProfitEst)}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Desktop Ant Design Table */}
          <div className="hidden md:block panel-surface rounded-2xl overflow-hidden">
            <Table<ComputedShift>
              dataSource={filteredShifts}
              columns={columns}
              rowKey="id"
              size="middle"
              pagination={{ pageSize: 20, hideOnSinglePage: true }}
              scroll={{ x: 'max-content' }}
            />
          </div>
        </>
      )}
    </div>
  );
}
