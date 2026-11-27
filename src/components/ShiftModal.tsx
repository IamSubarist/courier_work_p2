import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Fuel, Award, Check } from 'lucide-react';
import type { PeriodConfig, ShiftInput } from '../types/courier';
import { formatRub, getDefaultCarCost } from '../utils/calculations';

interface ShiftModalProps {
  isOpen: boolean;
  initialShift: ShiftInput | null;
  periods: PeriodConfig[];
  onClose: () => void;
  onSave: (shift: ShiftInput) => void;
  onDelete?: (shiftId: string, periodId: string) => void;
}

export function ShiftModal({
  isOpen,
  initialShift,
  periods,
  onClose,
  onSave,
  onDelete,
}: ShiftModalProps) {
  const [form, setForm] = useState<ShiftInput | null>(initialShift);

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

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(form);
    onClose();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/50 backdrop-blur-[2px]"
          />

          <motion.div
            initial={{ opacity: 0, y: 28, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.99 }}
            transition={{ type: 'spring', duration: 0.4, bounce: 0 }}
            className="relative z-10 w-full sm:max-w-lg max-h-[92dvh] overflow-y-auto overscroll-contain rounded-t-3xl sm:rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-5 sm:p-6"
            style={{ boxShadow: 'var(--shadow-modal)' }}
          >
            <div className="flex items-center justify-between gap-2 pb-4 border-b border-[var(--border-subtle)]">
              <div>
                <h2 className="text-lg font-bold tracking-[-0.02em] text-[var(--ink-primary)]">
                  {initialShift?.basePay || initialShift?.km
                    ? 'Редактировать смену'
                    : 'Новая смена'}
                </h2>
                <p className="text-xs text-[var(--ink-secondary)]">
                  Мгновенный пересчет по формулам учета
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Закрыть"
                className="btn-tactile p-2 rounded-xl text-[var(--ink-muted)] hover:text-[var(--ink-primary)] hover:bg-[var(--bg-recessed)] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4 pt-4">
              {/* Live Preview Strip */}
              <div className="grid grid-cols-3 gap-2 p-3 rounded-xl bg-[var(--bg-recessed)]/70 border border-[var(--border-subtle)]">
                <div>
                  <div className="text-[11px] text-[var(--ink-muted)]">Общий доход</div>
                  <div className="tabular-nums-clean text-sm font-bold text-[var(--ink-primary)]">
                    {formatRub(totalIncome)}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-[var(--ink-muted)]">На руках</div>
                  <div
                    className={`tabular-nums-clean text-sm font-bold ${
                      onHand >= 0 ? 'text-[var(--profit)]' : 'text-[var(--cost)]'
                    }`}
                  >
                    {formatRub(onHand)}
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-[11px] text-[var(--ink-muted)]">Доход / км</div>
                  <div className="tabular-nums-clean text-sm font-bold text-[var(--accent)]">
                    {incomePerKm.toFixed(1).replace('.', ',')} ₽
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[var(--ink-secondary)] mb-1">
                    Дата смены
                  </label>
                  <input
                    type="date"
                    required
                    value={form.date}
                    onChange={(e) => setForm({ ...form, date: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl text-base sm:text-sm bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-[var(--ink-primary)] focus:outline-none focus:border-[var(--accent)]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[var(--ink-secondary)] mb-1">
                    Период журнала
                  </label>
                  <select
                    value={form.periodId}
                    onChange={(e) => setForm({ ...form, periodId: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl text-base sm:text-sm bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-[var(--ink-primary)] focus:outline-none focus:border-[var(--accent)]"
                  >
                    {periods.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[var(--ink-secondary)] mb-1">
                    Пробег (км)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={form.km || ''}
                    onChange={(e) =>
                      setForm({ ...form, km: Number(e.target.value) || 0 })
                    }
                    placeholder="150"
                    className="w-full px-3 py-2.5 rounded-xl text-base sm:text-sm tabular-nums-clean bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-[var(--ink-primary)] focus:outline-none focus:border-[var(--accent)]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[var(--ink-secondary)] mb-1">
                    Заказы (шт)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={form.orders || ''}
                    onChange={(e) =>
                      setForm({ ...form, orders: Number(e.target.value) || 0 })
                    }
                    placeholder="14"
                    className="w-full px-3 py-2.5 rounded-xl text-base sm:text-sm tabular-nums-clean bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-[var(--ink-primary)] focus:outline-none focus:border-[var(--accent)]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[var(--ink-secondary)] mb-1">
                    Оплата (₽)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    value={form.basePay || ''}
                    onChange={(e) =>
                      setForm({ ...form, basePay: Number(e.target.value) || 0 })
                    }
                    placeholder="4500"
                    className="w-full px-3 py-2.5 rounded-xl text-base sm:text-sm tabular-nums-clean bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-[var(--ink-primary)] focus:outline-none focus:border-[var(--accent)]"
                  />
                </div>
              </div>

              {/* Bonus Toggles */}
              <div>
                <label className="flex items-center gap-1.5 text-xs font-semibold text-[var(--ink-secondary)] mb-2">
                  <Award className="w-3.5 h-3.5 text-[var(--accent)]" />
                  Бонусы за смену
                </label>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setForm({ ...form, bonus1: !form.bonus1 })}
                    className={`btn-tactile inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border cursor-pointer ${
                      form.bonus1
                        ? 'bg-[var(--accent-soft)] border-[var(--accent)] text-[var(--accent)]'
                        : 'bg-[var(--bg-canvas)] border-[var(--border-subtle)] text-[var(--ink-secondary)]'
                    }`}
                  >
                    {form.bonus1 && <Check className="w-3.5 h-3.5" />}
                    +{formatRub(activePeriod.bonus1Rate)} (Яндекс)
                  </button>

                  <button
                    type="button"
                    onClick={() => setForm({ ...form, bonus2: !form.bonus2 })}
                    className={`btn-tactile inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border cursor-pointer ${
                      form.bonus2
                        ? 'bg-[var(--accent-soft)] border-[var(--accent)] text-[var(--accent)]'
                        : 'bg-[var(--bg-canvas)] border-[var(--border-subtle)] text-[var(--ink-secondary)]'
                    }`}
                  >
                    {form.bonus2 && <Check className="w-3.5 h-3.5" />}
                    +{formatRub(activePeriod.bonus2Rate)} (Доп.)
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      setForm({ ...form, extraBonus: !form.extraBonus })
                    }
                    className={`btn-tactile inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border cursor-pointer ${
                      form.extraBonus
                        ? 'bg-[var(--profit-soft)] border-[var(--profit)] text-[var(--profit)]'
                        : 'bg-[var(--bg-canvas)] border-[var(--border-subtle)] text-[var(--ink-secondary)]'
                    }`}
                  >
                    {form.extraBonus && <Check className="w-3.5 h-3.5" />}
                    Прочий бонус
                  </button>
                </div>

                {form.extraBonus && (
                  <div className="mt-2.5">
                    <input
                      type="number"
                      min="0"
                      step="any"
                      value={form.extraBonusAmount || ''}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          extraBonusAmount: Number(e.target.value) || 0,
                        })
                      }
                      placeholder="Сумма прочего бонуса, ₽"
                      className="w-full px-3 py-2 rounded-xl text-base sm:text-sm tabular-nums-clean bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-[var(--ink-primary)] focus:outline-none focus:border-[var(--accent)]"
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
                    <label className="block text-[11px] text-[var(--ink-muted)] mb-1">
                      Заправка (₽)
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="any"
                      value={form.fuelCost || ''}
                      onChange={(e) =>
                        setForm({ ...form, fuelCost: Number(e.target.value) || 0 })
                      }
                      placeholder="0"
                      className="w-full px-2.5 py-2 rounded-xl text-base sm:text-sm tabular-nums-clean bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--ink-primary)] focus:outline-none focus:border-[var(--accent)]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-[var(--ink-muted)] mb-1">
                      Литры (л)
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="0.1"
                      value={form.fuelLiters || ''}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          fuelLiters: Number(e.target.value) || 0,
                        })
                      }
                      placeholder="0"
                      className="w-full px-2.5 py-2 rounded-xl text-base sm:text-sm tabular-nums-clean bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--ink-primary)] focus:outline-none focus:border-[var(--accent)]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-[var(--ink-muted)] mb-1">
                      Авто (₽)
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="1"
                      value={
                        form.carCostOverride !== null
                          ? form.carCostOverride
                          : carCost
                      }
                      onChange={(e) =>
                        setForm({
                          ...form,
                          carCostOverride:
                            e.target.value === '' ? null : Number(e.target.value),
                        })
                      }
                      className="w-full px-2.5 py-2 rounded-xl text-base sm:text-sm tabular-nums-clean bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--ink-primary)] focus:outline-none focus:border-[var(--accent)]"
                    />
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between gap-3 pt-2">
                {onDelete && initialShift?.id && !initialShift.id.startsWith('custom-') ? (
                  <button
                    type="button"
                    onClick={() => {
                      onDelete(form.id, form.periodId);
                      onClose();
                    }}
                    className="btn-tactile px-4 py-2.5 rounded-xl text-sm font-semibold text-[var(--cost)] bg-[var(--cost-soft)] cursor-pointer"
                  >
                    Удалить
                  </button>
                ) : (
                  <div />
                )}

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={onClose}
                    className="btn-tactile px-4 py-2.5 rounded-xl text-sm font-semibold text-[var(--ink-secondary)] hover:bg-[var(--bg-recessed)] cursor-pointer"
                  >
                    Отмена
                  </button>
                  <button
                    type="submit"
                    className="btn-tactile px-5 py-2.5 rounded-xl text-sm font-semibold bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white cursor-pointer"
                  >
                    Сохранить смену
                  </button>
                </div>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
