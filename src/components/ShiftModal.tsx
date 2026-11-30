import { useEffect, useState } from 'react';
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
import { Award, Check, Copy, Fuel, Trash2 } from 'lucide-react';
import type { PeriodConfig, ShiftInput } from '../types/courier';
import { formatRub, getDefaultCarCost } from '../utils/calculations';

interface ShiftModalProps {
  isOpen: boolean;
  initialShift: ShiftInput | null;
  lastShift?: ShiftInput | null;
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
  const screens = Grid.useBreakpoint();
  const isMobile = !screens.sm;

  useEffect(() => {
    setForm(initialShift);
  }, [initialShift]);

  if (!form) return null;

  const activePeriod =
    periods.find((p) => p.id === form.periodId) ?? periods[0];

  const bonus1Val = form.bonus1 ? activePeriod.bonus1Rate : 0;
  const bonus2Val = form.bonus2 ? activePeriod.bonus2Rate : 0;
  const extraVal = form.extraBonus ? form.extraBonusAmount : 0;
  const totalIncome = form.basePay + bonus1Val + bonus2Val + extraVal;
  const carCost =
    form.carCostOverride !== null
      ? form.carCostOverride
      : getDefaultCarCost(form.date, activePeriod.depositPerDay);
  const onHand = totalIncome - carCost - form.fuelCost;
  const incomePerKm = form.km > 0 ? totalIncome / form.km : 0;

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
    <div>
      <div className="text-base sm:text-lg font-bold tracking-[-0.02em] text-[var(--ink-primary)]">
        {isEditing ? 'Редактировать смену' : 'Новая смена'}
      </div>
      <div className="text-xs font-normal text-[var(--ink-secondary)]">
        Мгновенный пересчет по формулам учета
      </div>
    </div>
  );

  const formBody = (
    <form onSubmit={handleSubmit} className="space-y-4">
      {/* Live Preview Strip */}
      <div className="grid grid-cols-3 gap-2 p-3 rounded-xl bg-[var(--bg-recessed)]/70 border border-[var(--border-subtle)]">
        <div>
          <div className="text-xs text-[var(--ink-muted)]">Общий доход</div>
          <div className="tabular-nums-clean text-sm font-bold text-[var(--ink-primary)]">
            {formatRub(totalIncome)}
          </div>
        </div>
        <div>
          <div className="text-xs text-[var(--ink-muted)]">На руках</div>
          <div
            className={`tabular-nums-clean text-sm font-bold ${
              onHand >= 0 ? 'text-[var(--profit)]' : 'text-[var(--cost)]'
            }`}
          >
            {formatRub(onHand)}
          </div>
        </div>
        <div className="text-right">
          <div className="text-xs text-[var(--ink-muted)]">Доход / км</div>
          <div className="tabular-nums-clean text-sm font-bold text-[var(--accent)]">
            {incomePerKm.toFixed(1).replace('.', ',')} ₽
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-semibold text-[var(--ink-secondary)] mb-1.5">
            Дата смены
          </label>
          <DatePicker
            size="large"
            allowClear={false}
            format="DD.MM.YYYY"
            className="!w-full"
            value={form.date ? dayjs(form.date) : null}
            onChange={(val) => {
              if (val) {
                setForm({ ...form, date: val.format('YYYY-MM-DD') });
              }
            }}
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-[var(--ink-secondary)] mb-1.5">
            Период журнала
          </label>
          <Select
            size="large"
            className="!w-full"
            value={form.periodId}
            onChange={(val) => setForm({ ...form, periodId: val })}
            options={periods.map((p) => ({ value: p.id, label: p.name }))}
          />
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
        <div>
          <label className="block text-xs font-semibold text-[var(--ink-secondary)] mb-1.5">
            Пробег (км)
          </label>
          <InputNumber
            size="large"
            min={0}
            step={1}
            className="!w-full tabular-nums-clean"
            value={form.km || null}
            onChange={(val) => setForm({ ...form, km: Number(val) || 0 })}
            placeholder="150"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-[var(--ink-secondary)] mb-1.5">
            Заказы (шт)
          </label>
          <InputNumber
            size="large"
            min={0}
            step={1}
            className="!w-full tabular-nums-clean"
            value={form.orders || null}
            onChange={(val) => setForm({ ...form, orders: Number(val) || 0 })}
            placeholder="14"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-[var(--ink-secondary)] mb-1.5">
            Оплата (₽)
          </label>
          <InputNumber
            size="large"
            min={0}
            step={50}
            className="!w-full tabular-nums-clean"
            value={form.basePay || null}
            onChange={(val) => setForm({ ...form, basePay: Number(val) || 0 })}
            placeholder="4500"
          />
        </div>
      </div>

      {/* Bonus Toggles */}
      <div>
        <div className="flex items-center justify-between gap-2 mb-2">
          <label className="flex items-center gap-1.5 text-xs font-semibold text-[var(--ink-secondary)]">
            <Award className="w-3.5 h-3.5 text-[var(--accent)]" />
            Бонусы за смену
          </label>
          {!canDelete && lastShift && (
            <button
              type="button"
              onClick={() =>
                setForm({
                  ...form,
                  km: lastShift.km,
                  orders: lastShift.orders,
                  basePay: lastShift.basePay,
                  bonus1: lastShift.bonus1,
                  bonus2: lastShift.bonus2,
                  extraBonus: lastShift.extraBonus,
                  extraBonusAmount: lastShift.extraBonusAmount,
                  carCostOverride: lastShift.carCostOverride,
                })
              }
              className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent)] hover:underline cursor-pointer"
            >
              <Copy className="w-3.5 h-3.5" />
              Повторить прошлую
            </button>
          )}
        </div>
        <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-2">
          <Button
            size="large"
            type={form.bonus1 ? 'primary' : 'default'}
            ghost={form.bonus1}
            icon={form.bonus1 ? <Check className="w-4 h-4" /> : undefined}
            onClick={() => setForm({ ...form, bonus1: !form.bonus1 })}
            className="!text-xs !font-semibold"
          >
            +{formatRub(activePeriod.bonus1Rate)} (Яндекс)
          </Button>

          <Button
            size="large"
            type={form.bonus2 ? 'primary' : 'default'}
            ghost={form.bonus2}
            icon={form.bonus2 ? <Check className="w-4 h-4" /> : undefined}
            onClick={() => setForm({ ...form, bonus2: !form.bonus2 })}
            className="!text-xs !font-semibold"
          >
            +{formatRub(activePeriod.bonus2Rate)} (Доп.)
          </Button>

          <Button
            size="large"
            type={form.extraBonus ? 'primary' : 'default'}
            ghost={form.extraBonus}
            icon={form.extraBonus ? <Check className="w-4 h-4" /> : undefined}
            onClick={() => setForm({ ...form, extraBonus: !form.extraBonus })}
            className="!text-xs !font-semibold col-span-2 sm:col-span-1"
          >
            Прочий бонус
          </Button>
        </div>

        {form.extraBonus && (
          <div className="mt-2.5">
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
          </div>
        )}
      </div>

      {/* Fuel & Car Cost */}
      <div className="p-3.5 rounded-xl bg-[var(--bg-canvas)]/60 border border-[var(--border-subtle)] space-y-3">
        <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--ink-secondary)]">
          <Fuel className="w-3.5 h-3.5 text-[var(--cost)]" />
          Заправка АЗС и аренда авто
        </div>
        <div className="grid grid-cols-3 gap-2.5">
          <div>
            <label className="block text-xs text-[var(--ink-muted)] mb-1">
              Заправка (₽)
            </label>
            <InputNumber
              size="large"
              min={0}
              step={50}
              className="!w-full tabular-nums-clean"
              value={form.fuelCost || null}
              onChange={(val) => setForm({ ...form, fuelCost: Number(val) || 0 })}
              placeholder="0"
            />
          </div>
          <div>
            <label className="block text-xs text-[var(--ink-muted)] mb-1">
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
            <label className="block text-xs text-[var(--ink-muted)] mb-1">
              Авто (₽)
            </label>
            <InputNumber
              size="large"
              min={0}
              step={50}
              className="!w-full tabular-nums-clean"
              value={
                form.carCostOverride !== null ? form.carCostOverride : carCost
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

      {/* Footer */}
      <div className="flex items-center justify-between gap-2.5 pt-3 pb-1">
        {canDelete ? (
          <Button
            size="large"
            danger
            icon={<Trash2 className="w-4 h-4" />}
            onClick={() => {
              onDelete?.(form.id, form.periodId);
              onClose();
            }}
            className="!font-semibold"
          >
            Удалить
          </Button>
        ) : (
          <div />
        )}

        <div className="flex items-center gap-2">
          <Button size="large" onClick={onClose} className="!font-semibold">
            Отмена
          </Button>
          <Button
            type="primary"
            htmlType="submit"
            size="large"
            className="!font-semibold !shadow-none"
          >
            Сохранить смену
          </Button>
        </div>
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
          body: { padding: '16px 16px 24px', maxHeight: '80dvh', overflowY: 'auto' },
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
      width={540}
      title={titleNode}
      destroyOnHidden
    >
      <div className="pt-2">{formBody}</div>
    </Modal>
  );
}
