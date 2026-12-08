import { useRef, useState } from 'react';
import { Button, Input, InputNumber, Modal, Popconfirm } from 'antd';
import { Check, Download, LogOut, Pencil, Plus, RotateCcw, Trash2, Upload, X } from 'lucide-react';
import type { BenchmarkTargets, PeriodConfig } from '../types/courier';
import { pluralizeRu } from '../utils/calculations';

function suggestNextPeriodName(periods: PeriodConfig[]): string {
  const last = periods[periods.length - 1];
  if (last) {
    const match = last.name.match(/(\d{2})\.(\d{2})\s*[—–-]\s*(\d{2})\.(\d{2})/);
    if (match) {
      const [, d1, m1, d2, m2] = match.map(Number);
      const nextM1 = (m1 % 12) + 1;
      const nextM2 = (m2 % 12) + 1;
      const pad = (n: number) => String(n).padStart(2, '0');
      return `${pad(d1)}.${pad(nextM1)} — ${pad(d2)}.${pad(nextM2)}`;
    }
  }
  const now = new Date();
  const nextMonth = new Date(now.getFullYear(), now.getMonth() + 1, 20);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `21.${pad(now.getMonth() + 1)} — 20.${pad(nextMonth.getMonth() + 1)}`;
}

interface SettingsViewProps {
  periods: PeriodConfig[];
  benchmarkTargets: BenchmarkTargets;
  onUpdateBenchmarkTargets: (patch: Partial<BenchmarkTargets>) => void;
  onResetBenchmarkTargets: () => void;
  onUpdatePeriodRates: (
    periodId: string,
    patch: Partial<Pick<PeriodConfig, 'name' | 'bonus1Rate' | 'bonus2Rate' | 'bonus3Rate' | 'depositPerDay'>>
  ) => void;
  onCreatePeriod: (input: Omit<PeriodConfig, 'id' | 'shifts'>) => void;
  onDeletePeriod: (periodId: string) => void;
  onExportJson: () => void;
  onImportJson: (file: File) => void;
  onResetToSeed: () => void;
  onSignOut?: () => void;
}

export function SettingsView({
  periods,
  benchmarkTargets,
  onUpdateBenchmarkTargets,
  onResetBenchmarkTargets,
  onUpdatePeriodRates,
  onCreatePeriod,
  onDeletePeriod,
  onExportJson,
  onImportJson,
  onResetToSeed,
  onSignOut,
}: SettingsViewProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [savedFlag, setSavedFlag] = useState(false);

  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [newBonus1, setNewBonus1] = useState(1170);
  const [newBonus2, setNewBonus2] = useState(350);
  const [newBonus3, setNewBonus3] = useState(1800);
  const [newDeposit, setNewDeposit] = useState(200);

  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState('');

  const openCreateModal = () => {
    const last = periods[periods.length - 1];
    setNewName(suggestNextPeriodName(periods));
    setNewBonus1(last?.bonus1Rate ?? 1170);
    setNewBonus2(last?.bonus2Rate ?? 350);
    setNewBonus3(last?.bonus3Rate ?? 1800);
    setNewDeposit(last?.depositPerDay ?? 200);
    setCreateModalOpen(true);
  };

  const handleCreateSubmit = () => {
    const trimmed = newName.trim();
    if (!trimmed) return;
    onCreatePeriod({
      name: trimmed,
      bonus1Rate: newBonus1,
      bonus2Rate: newBonus2,
      bonus3Rate: newBonus3,
      depositPerDay: newDeposit,
    });
    setCreateModalOpen(false);
  };

  const handleSaveRename = (periodId: string) => {
    const trimmed = renameDraft.trim();
    if (trimmed) {
      handleRatesChange(periodId, { name: trimmed });
    }
    setRenamingId(null);
  };

  const flashSaved = () => {
    setSavedFlag(true);
    window.setTimeout(() => setSavedFlag(false), 1800);
  };

  const handleBenchmarkChange = (patch: Partial<BenchmarkTargets>) => {
    onUpdateBenchmarkTargets(patch);
    flashSaved();
  };

  const handleRatesChange = (
    periodId: string,
    patch: Partial<Pick<PeriodConfig, 'name' | 'bonus1Rate' | 'bonus2Rate' | 'bonus3Rate' | 'depositPerDay'>>
  ) => {
    onUpdatePeriodRates(periodId, patch);
    flashSaved();
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-[-0.025em] text-[var(--ink-primary)] leading-[1.2]">
            Тарифы и резервное копирование
          </h1>
          <p className="text-sm text-[var(--ink-secondary)] mt-1">
            Изменение ставок и целевых нормативов автоматически пересчитывает отчеты и графики
          </p>
        </div>
        {savedFlag && (
          <span className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full bg-[var(--profit-soft)] text-[var(--profit)]">
            <Check className="w-3.5 h-3.5" />
            Сохранено
          </span>
        )}
      </div>

      {/* Configurable Efficiency Benchmarks */}
      <section className="panel-surface rounded-2xl overflow-hidden">
        <div className="px-5 sm:px-6 py-4 border-b border-[var(--border-subtle)] flex items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold tracking-[-0.02em] text-[var(--ink-primary)]">
              Целевые нормативы эффективности
            </h2>
            <p className="text-xs text-[var(--ink-secondary)] mt-0.5">
              Пороговые значения для блока нормативов на главном экране
            </p>
          </div>
          <Button
            size="middle"
            icon={<RotateCcw className="w-3.5 h-3.5" />}
            onClick={onResetBenchmarkTargets}
          >
            Сбросить
          </Button>
        </div>

        <div className="p-5 sm:px-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-[var(--ink-secondary)] mb-1.5">
              Мин. доход на 1 км (₽/км)
            </label>
            <InputNumber
              size="large"
              min={1}
              step={1}
              className="!w-full tabular-nums-clean"
              value={benchmarkTargets.minIncomePerKm}
              onChange={(val) =>
                handleBenchmarkChange({ minIncomePerKm: Number(val) || 0 })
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
              className="!w-full tabular-nums-clean"
              value={benchmarkTargets.maxCostPerKm}
              onChange={(val) =>
                handleBenchmarkChange({ maxCostPerKm: Number(val) || 0 })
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
              className="!w-full tabular-nums-clean"
              value={benchmarkTargets.minMarginPerKm}
              onChange={(val) =>
                handleBenchmarkChange({ minMarginPerKm: Number(val) || 0 })
              }
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[var(--ink-secondary)] mb-1.5">
              Макс. рабочий пробег на заказ (км)
            </label>
            <InputNumber
              size="large"
              min={1}
              step={0.5}
              className="!w-full tabular-nums-clean"
              value={benchmarkTargets.maxKmPerOrder}
              onChange={(val) =>
                handleBenchmarkChange({ maxKmPerOrder: Number(val) || 0 })
              }
            />
          </div>
        </div>
      </section>

      <section className="panel-surface rounded-2xl overflow-hidden">
        <div className="px-5 sm:px-6 py-4 border-b border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold tracking-[-0.02em] text-[var(--ink-primary)]">
              Учётные периоды и ставки
            </h2>
            <p className="text-xs text-[var(--ink-secondary)] mt-0.5">
              Создавайте новые расчётные месяцы и настраивайте ставки бонусов
            </p>
          </div>
          <Button
            type="primary"
            size="middle"
            icon={<Plus className="w-4 h-4" />}
            onClick={openCreateModal}
            className="!font-semibold !shadow-none"
          >
            Новый период
          </Button>
        </div>

        <div className="divide-y divide-[var(--border-subtle)]">
          {periods.map((period) => (
            <div key={period.id} className="p-5 sm:px-6 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                {renamingId === period.id ? (
                  <div className="flex items-center gap-1.5 flex-1 min-w-[200px]">
                    <Input
                      size="middle"
                      value={renameDraft}
                      onChange={(e) => setRenameDraft(e.target.value)}
                      onPressEnter={() => handleSaveRename(period.id)}
                      placeholder="Например: 21.12 — 20.01"
                      className="max-w-[220px]"
                      autoFocus
                    />
                    <Button
                      size="middle"
                      type="primary"
                      icon={<Check className="w-3.5 h-3.5" />}
                      onClick={() => handleSaveRename(period.id)}
                      aria-label="Сохранить название"
                    />
                    <Button
                      size="middle"
                      icon={<X className="w-3.5 h-3.5" />}
                      onClick={() => setRenamingId(null)}
                      aria-label="Отменить переименование"
                    />
                  </div>
                ) : (
                  <div className="flex items-center gap-1.5">
                    <span className="text-sm font-bold text-[var(--ink-primary)]">
                      Период: {period.name}
                    </span>
                    <Button
                      type="text"
                      size="small"
                      icon={<Pencil className="w-3.5 h-3.5 text-[var(--ink-muted)]" />}
                      onClick={() => {
                        setRenamingId(period.id);
                        setRenameDraft(period.name);
                      }}
                      title="Переименовать период"
                      aria-label={`Переименовать период ${period.name}`}
                    />
                  </div>
                )}

                <div className="flex items-center gap-2">
                  <span className="text-xs tabular-nums-clean text-[var(--ink-muted)]">
                    {period.shifts.length} {pluralizeRu(period.shifts.length, ['смена', 'смены', 'смен'])}
                  </span>
                  {periods.length > 1 && (
                    <Popconfirm
                      title={`Удалить период «${period.name}»?`}
                      description={
                        period.shifts.length > 0
                          ? `Вместе с периодом будут удалены все ${period.shifts.length} смен.`
                          : 'Пустой период будет удалён.'
                      }
                      okText="Удалить"
                      cancelText="Отмена"
                      okButtonProps={{ danger: true }}
                      onConfirm={() => onDeletePeriod(period.id)}
                    >
                      <Button
                        type="text"
                        size="small"
                        danger
                        icon={<Trash2 className="w-3.5 h-3.5" />}
                        title="Удалить период"
                        aria-label={`Удалить период ${period.name}`}
                      />
                    </Popconfirm>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[var(--ink-secondary)] mb-1.5">
                    Бонус Яндекс (₽)
                  </label>
                  <InputNumber
                    size="large"
                    min={0}
                    step={50}
                    className="!w-full tabular-nums-clean"
                    value={period.bonus1Rate}
                    onChange={(val) =>
                      handleRatesChange(period.id, {
                        bonus1Rate: Number(val) || 0,
                      })
                    }
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[var(--ink-secondary)] mb-1.5">
                    Доп. бонус (₽)
                  </label>
                  <InputNumber
                    size="large"
                    min={0}
                    step={50}
                    className="!w-full tabular-nums-clean"
                    value={period.bonus2Rate}
                    onChange={(val) =>
                      handleRatesChange(period.id, {
                        bonus2Rate: Number(val) || 0,
                      })
                    }
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[var(--ink-secondary)] mb-1.5">
                    Фикс. бонус 3 (₽)
                  </label>
                  <InputNumber
                    size="large"
                    min={0}
                    step={50}
                    className="!w-full tabular-nums-clean"
                    value={period.bonus3Rate ?? 1800}
                    onChange={(val) =>
                      handleRatesChange(period.id, {
                        bonus3Rate: Number(val) || 0,
                      })
                    }
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[var(--ink-secondary)] mb-1.5">
                    Депозит авто / день (₽)
                  </label>
                  <InputNumber
                    size="large"
                    min={0}
                    step={50}
                    className="!w-full tabular-nums-clean"
                    value={period.depositPerDay}
                    onChange={(val) =>
                      handleRatesChange(period.id, {
                        depositPerDay: Number(val) || 0,
                      })
                    }
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="panel-surface rounded-2xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="text-base font-bold text-[var(--ink-primary)]">
            Управление данными
          </h3>
          <p className="text-xs text-[var(--ink-secondary)] mt-0.5">
            Все смены сохраняются локально. Можно выгрузить или восстановить JSON-копию.
          </p>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept=".json,application/json"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) {
              onImportJson(file);
              e.target.value = '';
            }
          }}
        />

        <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2.5 shrink-0 w-full sm:w-auto">
          <Button
            size="large"
            icon={<Download className="w-4 h-4" />}
            onClick={onExportJson}
            className="!font-semibold w-full sm:w-auto"
          >
            Экспорт JSON
          </Button>

          <Button
            size="large"
            icon={<Upload className="w-4 h-4" />}
            onClick={() => fileInputRef.current?.click()}
            className="!font-semibold w-full sm:w-auto"
          >
            Импорт JSON
          </Button>

          <Popconfirm
            title="Сбросить все смены к демо-данным?"
            description="Текущие локальные изменения будут заменены исходными данными."
            okText="Сбросить"
            cancelText="Отмена"
            okButtonProps={{ danger: true }}
            onConfirm={onResetToSeed}
          >
            <Button
              size="large"
              danger
              icon={<RotateCcw className="w-4 h-4" />}
              className="!font-semibold w-full sm:w-auto"
            >
              Сбросить к демо-данным
            </Button>
          </Popconfirm>

          {onSignOut && (
            <Button
              size="large"
              icon={<LogOut className="w-4 h-4" />}
              onClick={onSignOut}
              className="!font-semibold w-full lg:!hidden"
            >
              Выйти
            </Button>
          )}
        </div>
      </section>

      <Modal
        open={createModalOpen}
        onCancel={() => setCreateModalOpen(false)}
        title="Новый учётный период"
        footer={[
          <Button key="cancel" size="large" onClick={() => setCreateModalOpen(false)}>
            Отмена
          </Button>,
          <Button
            key="create"
            type="primary"
            size="large"
            disabled={!newName.trim()}
            onClick={handleCreateSubmit}
            className="!font-semibold !shadow-none"
          >
            Создать период
          </Button>,
        ]}
      >
        <div className="space-y-4 py-2">
          <div>
            <label className="block text-xs font-semibold text-[var(--ink-secondary)] mb-1.5">
              Название периода
            </label>
            <Input
              size="large"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              onPressEnter={handleCreateSubmit}
              placeholder="21.12 — 20.01"
            />
            <p className="text-xs text-[var(--ink-muted)] mt-1">
              Формат «ДД.ММ — ДД.ММ» автоматически используется для прогноза до конца периода
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[var(--ink-secondary)] mb-1.5">
                Бонус Яндекс (₽)
              </label>
              <InputNumber
                size="large"
                min={0}
                step={50}
                className="!w-full tabular-nums-clean"
                value={newBonus1}
                onChange={(val) => setNewBonus1(Number(val) || 0)}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[var(--ink-secondary)] mb-1.5">
                Доп. бонус (₽)
              </label>
              <InputNumber
                size="large"
                min={0}
                step={50}
                className="!w-full tabular-nums-clean"
                value={newBonus2}
                onChange={(val) => setNewBonus2(Number(val) || 0)}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[var(--ink-secondary)] mb-1.5">
                Фикс. бонус 3 (₽)
              </label>
              <InputNumber
                size="large"
                min={0}
                step={50}
                className="!w-full tabular-nums-clean"
                value={newBonus3}
                onChange={(val) => setNewBonus3(Number(val) || 0)}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[var(--ink-secondary)] mb-1.5">
                Депозит / день (₽)
              </label>
              <InputNumber
                size="large"
                min={0}
                step={50}
                className="!w-full tabular-nums-clean"
                value={newDeposit}
                onChange={(val) => setNewDeposit(Number(val) || 0)}
              />
            </div>
          </div>
        </div>
      </Modal>
    </div>
  );
}
