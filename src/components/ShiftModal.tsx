import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Button,
  DatePicker,
  Drawer,
  Grid,
  InputNumber,
  Modal,
  Select,
} from 'antd';
import dayjs from 'dayjs';
import {
  Award,
  Check,
  ChevronDown,
  Fuel,
  Minus,
  Plus,
  Trash2,
} from 'lucide-react';
import type { ComputedShift, PeriodConfig, ShiftInput } from '../types/courier';
import { formatNumber, formatRub, getDefaultCarCost } from '../utils/calculations';

interface ShiftModalProps {
  isOpen: boolean;
  initialShift: ShiftInput | null;
  lastShift?: ComputedShift | null;
  periods: PeriodConfig[];
  onClose: () => void;
  onSave: (shift: ShiftInput) => void;
  onDelete?: (shiftId: string, periodId: string) => void;
}

export function ShiftModal({
  isOpen,
  initialShift,
  lastShift,
  periods,
  onClose,
  onSave,
  onDelete,
}: ShiftModalProps) {
  const [form, setForm] = useState<ShiftInput | null>(initialShift);
  const [expensesOpen, setExpensesOpen] = useState(false);
  const screens = Grid.useBreakpoint();
  const isMobile = !screens.sm;

  useEffect(() => {
    const isNewShift = initialShift?.id.startsWith('custom-') ?? false;
    setForm(
      initialShift && isNewShift && lastShift
        ? { ...initialShift, carCostOverride: lastShift.carCost }
        : initialShift
    );
    setExpensesOpen(
      Boolean(
        initialShift &&
          (initialShift.fuelCost > 0 ||
            initialShift.fuelLiters > 0 ||
            initialShift.carCostOverride !== null)
      )
    );
  }, [initialShift, lastShift]);

  if (!form) return null;

  const activePeriod =
    periods.find((p) => p.id === form.periodId) ?? periods[0];

  const bonus1Val = form.bonus1 ? activePeriod.bonus1Rate : 0;
  const bonus2Val = form.bonus2 ? activePeriod.bonus2Rate : 0;
  const bonus3Rate = activePeriod.bonus3Rate ?? 1800;
  const bonus3Val = form.bonus3 ? bonus3Rate : 0;
  const extraVal = form.extraBonus ? form.extraBonusAmount : 0;
  const bonusTotal = bonus1Val + bonus2Val + bonus3Val + extraVal;
  const totalIncome = form.basePay + bonusTotal;
  const carCost =
    form.carCostOverride !== null
      ? form.carCostOverride
      : getDefaultCarCost(form.date, activePeriod.depositPerDay);
  const totalExpenses = carCost + form.fuelCost;
  const onHand = totalIncome - totalExpenses;
  const incomePerKm = form.km > 0 ? totalIncome / form.km : 0;
  const avgBaseOrder = form.orders > 0 ? form.basePay / form.orders : 0;
  const kmPerOrder = form.orders > 0 ? form.km / form.orders : 0;
  const liveFuelPrice =
    form.fuelCost > 0 && form.fuelLiters > 0
      ? form.fuelCost / form.fuelLiters
      : null;

  const barTotal = Math.max(1, form.basePay + bonusTotal + totalExpenses);
  const basePct = (form.basePay / barTotal) * 100;
  const bonusPct = (bonusTotal / barTotal) * 100;
  const expensePct = (totalExpenses / barTotal) * 100;

  const isEditing = Boolean(initialShift?.basePay || initialShift?.km);
  const canDelete = Boolean(
    onDelete && initialShift?.id && !initialShift.id.startsWith('custom-')
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(form);
    onClose();
  };

  const titleNode = (
    <div className="text-base sm:text-lg font-bold tracking-[-0.02em] text-[var(--ink-primary)]">
      {isEditing ? 'Редактировать смену' : 'Новая смена'}
    </div>
  );

  const formBody = (
    <form onSubmit={handleSubmit} className="space-y-3.5">
      {/* Compact Date & Period Bar */}
      <div className="grid grid-cols-2 gap-2">
        <DatePicker
          size="middle"
          allowClear={false}
          format="DD.MM.YYYY"
          className="!w-full !rounded-xl"
          value={form.date ? dayjs(form.date) : null}
          onChange={(val) => {
            if (val) {
              setForm({ ...form, date: val.format('YYYY-MM-DD') });
            }
          }}
        />
        <Select
          size="middle"
          className="!w-full"
          value={form.periodId}
          onChange={(val) => setForm({ ...form, periodId: val })}
          options={periods.map((p) => ({ value: p.id, label: p.name }))}
        />
      </div>

      {/* Hero Pay Spotlight + Live Breakdown */}
      <div className="rounded-2xl p-4 bg-gradient-to-b from-[var(--bg-recessed)]/90 to-[var(--bg-recessed)]/45 border border-[var(--border-strong)] space-y-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
            Базовая оплата
          </span>
          {form.orders > 0 && (
            <span className="tabular-nums-clean text-[11px] font-semibold px-2 py-0.5 rounded-full bg-[var(--bg-surface)]/80 border border-[var(--border-subtle)] text-[var(--ink-secondary)]">
              ~{formatRub(avgBaseOrder)} / заказ
            </span>
          )}
        </div>

        <div className="flex items-baseline gap-1.5">
          <InputNumber
            variant="borderless"
            min={0}
            step={100}
            controls={false}
            className="!w-full !p-0 tabular-nums-clean [&_.ant-input-number-input]:!p-0 [&_.ant-input-number-input]:!text-3xl [&_.ant-input-number-input]:!font-extrabold [&_.ant-input-number-input]:!tracking-[-0.03em] [&_.ant-input-number-input]:!text-[var(--ink-primary)]"
            value={form.basePay || null}
            onChange={(val) => setForm({ ...form, basePay: Number(val) || 0 })}
            placeholder="4 500"
          />
          <span className="text-2xl font-bold text-[var(--ink-muted)] shrink-0 select-none">
            ₽
          </span>
        </div>

        {/* Visual Composition Bar */}
        <div className="h-1.5 w-full rounded-full overflow-hidden flex gap-0.5 bg-[var(--bg-canvas)]/70">
          {basePct > 0 && (
            <div
              className="h-full bg-[var(--accent)] transition-all duration-300"
              style={{ width: `${basePct}%` }}
            />
          )}
          {bonusPct > 0 && (
            <div
              className="h-full bg-[var(--profit)] transition-all duration-300"
              style={{ width: `${bonusPct}%` }}
            />
          )}
          {expensePct > 0 && (
            <div
              className="h-full bg-[var(--cost)]/80 transition-all duration-300"
              style={{ width: `${expensePct}%` }}
            />
          )}
        </div>

        {/* Live Totals Row */}
        <div className="grid grid-cols-3 gap-2 pt-0.5">
          <div>
            <div className="text-[11px] text-[var(--ink-muted)]">На руках</div>
            <div
              className={`tabular-nums-clean text-sm font-extrabold mt-0.5 ${
                onHand >= 0 ? 'text-[var(--profit)]' : 'text-[var(--cost)]'
              }`}
            >
              {formatRub(onHand)}
            </div>
          </div>
          <div className="text-center">
            <div className="text-[11px] text-[var(--ink-muted)]">Всего доход</div>
            <div className="tabular-nums-clean text-sm font-bold text-[var(--ink-primary)] mt-0.5">
              {formatRub(totalIncome)}
            </div>
          </div>
          <div className="text-right">
            <div className="text-[11px] text-[var(--ink-muted)]">Выручка / км</div>
            <div className="tabular-nums-clean text-sm font-bold text-[var(--accent)] mt-0.5">
              {formatNumber(incomePerKm, 1)} ₽
            </div>
          </div>
        </div>
      </div>

      {/* Distance & Orders Stepper Cards */}
      <div className="grid grid-cols-2 gap-2.5">
        <div className="rounded-2xl p-3 bg-[var(--bg-recessed)]/50 border border-[var(--border-subtle)]">
          <div className="flex items-center justify-between gap-1 mb-1">
            <span className="text-[11px] font-semibold text-[var(--ink-muted)]">
              Пробег, км
            </span>
            {form.orders > 0 && form.km > 0 && (
              <span className="tabular-nums-clean text-[10px] font-semibold text-[var(--ink-secondary)]">
                {formatNumber(kmPerOrder, 1)} км/зак
              </span>
            )}
          </div>
          <InputNumber
            variant="borderless"
            min={0}
            step={1}
            controls={false}
            className="!w-full !p-0 tabular-nums-clean [&_.ant-input-number-input]:!p-0 [&_.ant-input-number-input]:!text-xl [&_.ant-input-number-input]:!font-bold [&_.ant-input-number-input]:!text-[var(--ink-primary)]"
            value={form.km || null}
            onChange={(val) => setForm({ ...form, km: Number(val) || 0 })}
            placeholder="150"
          />
        </div>

        <div className="rounded-2xl p-3 bg-[var(--bg-recessed)]/50 border border-[var(--border-subtle)]">
          <div className="flex items-center justify-between gap-1 mb-1">
            <span className="text-[11px] font-semibold text-[var(--ink-muted)]">
              Заказы, шт
            </span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() =>
                  setForm({ ...form, orders: Math.max(0, form.orders - 1) })
                }
                className="w-5 h-5 rounded-md bg-[var(--bg-surface)] border border-[var(--border-subtle)] flex items-center justify-center text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] active:scale-95 cursor-pointer"
                aria-label="Уменьшить заказы"
              >
                <Minus className="w-3 h-3" />
              </button>
              <button
                type="button"
                onClick={() => setForm({ ...form, orders: form.orders + 1 })}
                className="w-5 h-5 rounded-md bg-[var(--bg-surface)] border border-[var(--border-subtle)] flex items-center justify-center text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] active:scale-95 cursor-pointer"
                aria-label="Увеличить заказы"
              >
                <Plus className="w-3 h-3" />
              </button>
            </div>
          </div>
          <InputNumber
            variant="borderless"
            min={0}
            step={1}
            controls={false}
            className="!w-full !p-0 tabular-nums-clean [&_.ant-input-number-input]:!p-0 [&_.ant-input-number-input]:!text-xl [&_.ant-input-number-input]:!font-bold [&_.ant-input-number-input]:!text-[var(--ink-primary)]"
            value={form.orders || null}
            onChange={(val) => setForm({ ...form, orders: Number(val) || 0 })}
            placeholder="14"
          />
        </div>
      </div>

      {/* Bonuses */}
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2 px-0.5">
          <span className="flex items-center gap-1.5 text-xs font-semibold text-[var(--ink-secondary)]">
            <Award className="w-3.5 h-3.5 text-[var(--profit)]" />
            Бонусы
          </span>
          {bonusTotal > 0 && (
            <span className="tabular-nums-clean text-xs font-bold text-[var(--profit)]">
              +{formatRub(bonusTotal)}
            </span>
          )}
        </div>

        <div className="grid grid-cols-2 gap-2">
          {[
            {
              key: 'bonus1',
              active: Boolean(form.bonus1),
              title: `+${formatRub(activePeriod.bonus1Rate)}`,
              onClick: () => setForm({ ...form, bonus1: !form.bonus1 }),
            },
            {
              key: 'bonus2',
              active: Boolean(form.bonus2),
              title: `+${formatRub(activePeriod.bonus2Rate)}`,
              onClick: () => setForm({ ...form, bonus2: !form.bonus2 }),
            },
            {
              key: 'bonus3',
              active: Boolean(form.bonus3),
              title: `+${formatRub(bonus3Rate)}`,
              onClick: () => setForm({ ...form, bonus3: !form.bonus3 }),
            },
            {
              key: 'extraBonus',
              active: Boolean(form.extraBonus),
              title:
                form.extraBonus && form.extraBonusAmount > 0
                  ? `+${formatRub(form.extraBonusAmount)}`
                  : 'Прочий',
              onClick: () => setForm({ ...form, extraBonus: !form.extraBonus }),
            },
          ].map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={item.onClick}
              aria-pressed={item.active}
              className={`group flex items-center justify-between gap-2 rounded-xl px-3.5 py-2.5 text-left border transition-all duration-150 active:scale-[0.98] cursor-pointer ${
                item.active
                  ? 'bg-[var(--profit-soft)] border-[var(--profit)]/55 shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--profit)_18%,transparent)]'
                  : 'bg-[var(--bg-recessed)]/55 border-[var(--border-subtle)] hover:bg-[var(--bg-hover)]/70'
              }`}
            >
              <span
                className={`tabular-nums-clean text-[13px] font-bold leading-tight truncate ${
                  item.active ? 'text-[var(--profit)]' : 'text-[var(--ink-primary)]'
                }`}
              >
                {item.title}
              </span>

              <span
                className={`w-4 h-4 rounded-full flex items-center justify-center shrink-0 transition-colors ${
                  item.active
                    ? 'bg-[var(--profit)] text-white'
                    : 'border border-[var(--ink-muted)]/40 bg-transparent group-hover:border-[var(--ink-secondary)]/60'
                }`}
              >
                {item.active && <Check className="w-2.5 h-2.5 stroke-[3]" />}
              </span>
            </button>
          ))}
        </div>

        {form.extraBonus && (
          <InputNumber
            size="large"
            min={0}
            step={50}
            className="!w-full tabular-nums-clean"
            value={form.extraBonusAmount || null}
            onChange={(val) =>
              setForm({ ...form, extraBonusAmount: Number(val) || 0 })
            }
            placeholder="Сумма прочего бонуса, ₽"
          />
        )}
      </div>

      {/* Collapsible Fuel & Car Cost Accordion */}
      <div className="rounded-2xl bg-[var(--bg-recessed)]/45 border border-[var(--border-subtle)] overflow-hidden">
        <button
          type="button"
          onClick={() => setExpensesOpen((v) => !v)}
          className="w-full px-3.5 py-2.5 flex items-center justify-between gap-2 text-left hover:bg-[var(--bg-hover)]/50 transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-2 min-w-0">
            <Fuel className="w-3.5 h-3.5 text-[var(--cost)] shrink-0" />
            <span className="text-xs font-semibold text-[var(--ink-secondary)] truncate">
              Фактическое топливо и авто
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <span className="tabular-nums-clean text-xs font-semibold text-[var(--ink-muted)]">
              авто {formatRub(carCost)}
              {form.fuelCost > 0 ? ` · топливо −${formatRub(form.fuelCost)}` : ''}
            </span>
            <ChevronDown
              className={`w-4 h-4 text-[var(--ink-muted)] transition-transform duration-200 ${
                expensesOpen ? 'rotate-180' : ''
              }`}
            />
          </div>
        </button>

        <AnimatePresence initial={false}>
          {expensesOpen && (
            <motion.div
              key="expenses-body"
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              className="overflow-hidden"
            >
              <div className="px-3.5 pb-3.5 pt-2 border-t border-[var(--border-subtle)] space-y-2">
                {liveFuelPrice !== null && (
                  <div className="text-[11px] font-medium text-[var(--ink-muted)] text-right tabular-nums-clean">
                    Цена топлива: {formatNumber(liveFuelPrice, 2)} ₽/л
                  </div>
                )}
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="block text-[11px] text-[var(--ink-muted)] mb-1">
                      Заправка (₽)
                    </label>
                    <InputNumber
                      size="large"
                      min={0}
                      step={50}
                      className="!w-full tabular-nums-clean"
                      value={form.fuelCost || null}
                      onChange={(val) =>
                        setForm({ ...form, fuelCost: Number(val) || 0 })
                      }
                      placeholder="0"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-[var(--ink-muted)] mb-1">
                      Литры (л)
                    </label>
                    <InputNumber
                      size="large"
                      min={0}
                      step={0.1}
                      className="!w-full tabular-nums-clean"
                      value={form.fuelLiters || null}
                      onChange={(val) =>
                        setForm({ ...form, fuelLiters: Number(val) || 0 })
                      }
                      placeholder="0"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-[var(--ink-muted)] mb-1">
                      Авто (₽)
                    </label>
                    <InputNumber
                      size="large"
                      min={0}
                      step={50}
                      className="!w-full tabular-nums-clean"
                      value={
                        form.carCostOverride !== null
                          ? form.carCostOverride
                          : carCost
                      }
                      onChange={(val) =>
                        setForm({
                          ...form,
                          carCostOverride: val === null ? null : Number(val),
                        })
                      }
                    />
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Action Footer */}
      <div className="flex items-center gap-2 pt-2">
        {canDelete && (
          <Button
            size="large"
            danger
            icon={<Trash2 className="w-4 h-4" />}
            onClick={() => {
              onDelete?.(form.id, form.periodId);
              onClose();
            }}
            aria-label="Удалить смену"
            className="!shrink-0"
          />
        )}
        <Button size="large" onClick={onClose} className="!font-semibold">
          Отмена
        </Button>
        <Button
          type="primary"
          htmlType="submit"
          size="large"
          block
          className="!font-bold !shadow-none tabular-nums-clean"
        >
          Сохранить · {formatRub(onHand)}
        </Button>
      </div>
    </form>
  );

  if (isMobile) {
    return (
      <Drawer
        open={isOpen}
        onClose={onClose}
        placement="bottom"
        size="default"
        title={titleNode}
        styles={{
          wrapper: { height: 'auto', maxHeight: '92dvh' },
          body: { padding: '14px 16px 22px', maxHeight: '82dvh', overflowY: 'auto' },
        }}
        className="rounded-t-3xl overflow-hidden"
      >
        {formBody}
      </Drawer>
    );
  }

  return (
    <Modal
      open={isOpen}
      onCancel={onClose}
      footer={null}
      centered
      width={500}
      title={titleNode}
      destroyOnHidden
    >
      <div className="pt-2">{formBody}</div>
    </Modal>
  );
}
