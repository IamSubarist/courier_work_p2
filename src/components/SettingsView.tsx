import { Download, RotateCcw } from 'lucide-react';
import type { PeriodConfig } from '../types/courier';

interface SettingsViewProps {
  periods: PeriodConfig[];
  onUpdatePeriodRates: (
    periodId: string,
    patch: Partial<Pick<PeriodConfig, 'bonus1Rate' | 'bonus2Rate' | 'depositPerDay'>>
  ) => void;
  onExportJson: () => void;
  onResetToSeed: () => void;
}

export function SettingsView({
  periods,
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
          Изменение ставок автоматически пересчитывает журнал и графики
        </p>
      </div>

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
                  <label className="block text-xs font-semibold text-[var(--ink-secondary)] mb-1">
                    Бонус Яндекс (₽)
                  </label>
                  <input
                    type="number"
                    value={period.bonus1Rate}
                    onChange={(e) =>
                      onUpdatePeriodRates(period.id, {
                        bonus1Rate: Number(e.target.value) || 0,
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl text-base sm:text-sm tabular-nums-clean bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-[var(--ink-primary)] focus:outline-none focus:border-[var(--accent)]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[var(--ink-secondary)] mb-1">
                    Доп. бонус (₽)
                  </label>
                  <input
                    type="number"
                    value={period.bonus2Rate}
                    onChange={(e) =>
                      onUpdatePeriodRates(period.id, {
                        bonus2Rate: Number(e.target.value) || 0,
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl text-base sm:text-sm tabular-nums-clean bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-[var(--ink-primary)] focus:outline-none focus:border-[var(--accent)]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[var(--ink-secondary)] mb-1">
                    Депозит авто / день (₽)
                  </label>
                  <input
                    type="number"
                    value={period.depositPerDay}
                    onChange={(e) =>
                      onUpdatePeriodRates(period.id, {
                        depositPerDay: Number(e.target.value) || 0,
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl text-base sm:text-sm tabular-nums-clean bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-[var(--ink-primary)] focus:outline-none focus:border-[var(--accent)]"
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
          <button
            type="button"
            onClick={onExportJson}
            className="btn-tactile inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold border border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--ink-primary)] hover:bg-[var(--bg-hover)] cursor-pointer"
          >
            <Download className="w-4 h-4" />
            Экспорт JSON
          </button>

          <button
            type="button"
            onClick={onResetToSeed}
            className="btn-tactile inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold text-[var(--cost)] bg-[var(--cost-soft)] cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            Сбросить к таблице
          </button>
        </div>
      </section>
    </div>
  );
}
