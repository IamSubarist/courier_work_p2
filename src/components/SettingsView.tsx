import { Button, InputNumber } from 'antd';
import { Download, RotateCcw } from 'lucide-react';
import type { BenchmarkTargets, PeriodConfig } from '../types/courier';

interface SettingsViewProps {
  periods: PeriodConfig[];
  benchmarkTargets: BenchmarkTargets;
  onUpdateBenchmarkTargets: (patch: Partial<BenchmarkTargets>) => void;
  onResetBenchmarkTargets: () => void;
  onUpdatePeriodRates: (
    periodId: string,
    patch: Partial<Pick<PeriodConfig, 'bonus1Rate' | 'bonus2Rate' | 'depositPerDay'>>
  ) => void;
  onExportJson: () => void;
  onResetToSeed: () => void;
}

export function SettingsView({
  periods,
  benchmarkTargets,
  onUpdateBenchmarkTargets,
  onResetBenchmarkTargets,
  onUpdatePeriodRates,
  onExportJson,
  onResetToSeed,
}: SettingsViewProps) {
  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold tracking-[-0.025em] text-[var(--ink-primary)] leading-[1.2]">
          Тарифы и резервное копирование
        </h1>
        <p className="text-sm text-[var(--ink-secondary)] mt-1">
          Изменение ставок и целевых нормативов автоматически пересчитывает отчеты и графики
        </p>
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
                onUpdateBenchmarkTargets({ minIncomePerKm: Number(val) || 0 })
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
                onUpdateBenchmarkTargets({ maxCostPerKm: Number(val) || 0 })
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
                onUpdateBenchmarkTargets({ minMarginPerKm: Number(val) || 0 })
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
                onUpdateBenchmarkTargets({ maxKmPerOrder: Number(val) || 0 })
              }
            />
          </div>
        </div>
      </section>

      <section className="panel-surface rounded-2xl overflow-hidden">
        <div className="px-5 sm:px-6 py-4 border-b border-[var(--border-subtle)]">
          <h2 className="text-base font-bold tracking-[-0.02em] text-[var(--ink-primary)]">
            Ставки бонусов и депозита по периодам
          </h2>
        </div>

        <div className="divide-y divide-[var(--border-subtle)]">
          {periods.map((period) => (
            <div key={period.id} className="p-5 sm:px-6 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm font-bold text-[var(--ink-primary)]">
                  Период: {period.name}
                </span>
                <span className="text-xs tabular-nums-clean text-[var(--ink-muted)]">
                  {period.shifts.length} смен
                </span>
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
                      onUpdatePeriodRates(period.id, {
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
                      onUpdatePeriodRates(period.id, {
                        bonus2Rate: Number(val) || 0,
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
                      onUpdatePeriodRates(period.id, {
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
            Все смены сохраняются локально. Можно выгрузить JSON или вернуться к исходной таблице.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <Button
            size="large"
            icon={<Download className="w-4 h-4" />}
            onClick={onExportJson}
            className="!font-semibold"
          >
            Экспорт JSON
          </Button>

          <Button
            size="large"
            danger
            icon={<RotateCcw className="w-4 h-4" />}
            onClick={onResetToSeed}
            className="!font-semibold"
          >
            Сбросить к таблице
          </Button>
        </div>
      </section>
    </div>
  );
}
