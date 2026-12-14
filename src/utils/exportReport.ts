import type { ComputedShift, DashboardData } from '../types/courier';
import { formatDateFull, formatNumber, formatRub } from './calculations';

function escapeCsvCell(val: string | number): string {
  const str = String(val);
  if (str.includes(';') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function exportShiftsToCsv(
  shifts: ComputedShift[],
  periodName: string
): void {
  const headers = [
    'Дата',
    'День',
    'Пробег (км)',
    'Заказы',
    'Оплата (₽)',
    'Бонусы (₽)',
    'Общий доход (₽)',
    'Авто (₽)',
    'Фактическое топливо (₽)',
    'Литры (л)',
    'На руках (₽)',
    'Расч. ГСМ (₽)',
    'Оценка после среднего топлива (₽)',
    'Доход/км (₽)',
  ];

  const rows = shifts.map((s) => [
    formatDateFull(s.date),
    s.weekdayShort,
    s.km,
    s.orders,
    Math.round(s.basePay),
    Math.round(s.totalBonuses),
    Math.round(s.totalIncome),
    Math.round(s.carCost),
    Math.round(s.fuelCost),
    s.fuelLiters.toFixed(1).replace('.', ','),
    Math.round(s.onHand),
    Math.round(s.estFuelCost),
    Math.round(s.netProfitEst),
    s.incomePerKm.toFixed(2).replace('.', ','),
  ]);

  const csvLines = [
    headers.map(escapeCsvCell).join(';'),
    ...rows.map((row) => row.map(escapeCsvCell).join(';')),
  ];

  // UTF-8 BOM so Russian Excel opens Cyrillic cleanly without encoding glitches
  const bom = '\uFEFF';
  const blob = new Blob([bom + csvLines.join('\r\n')], {
    type: 'text/csv;charset=utf-8;',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const safeName = periodName.replace(/[^\p{L}\p{N}_-]+/gu, '_');
  a.href = url;
  a.download = `courier-pro-${safeName}-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

export function printPeriodReport(data: DashboardData): void {
  const { summary, shifts, benchmarks } = data;
  const win = window.open('', '_blank', 'width=920,height=740');
  if (!win) return;

  const shiftRowsHtml = shifts
    .map(
      (s) => `
      <tr>
        <td>${formatDateFull(s.date)} (${s.weekdayShort})</td>
        <td class="num">${formatNumber(s.km)} км</td>
        <td class="num">${s.orders}</td>
        <td class="num">${formatRub(s.totalIncome)}</td>
        <td class="num">${formatRub(s.carCost)}</td>
        <td class="num">${s.fuelCost > 0 ? `−${formatRub(s.fuelCost)}` : '—'}</td>
        <td class="num ${s.onHand >= 0 ? 'pos' : 'neg'}">${formatRub(s.onHand)}</td>
        <td class="num">${formatRub(s.netProfitEst)}</td>
      </tr>`
    )
    .join('');

  const benchmarksHtml = benchmarks
    .map(
      (b) => `
      <div class="bm">
        <div class="bm-title">${b.label}</div>
        <div class="bm-val">${b.formattedActual} <span class="${b.passed ? 'pos' : 'neg'}">(${b.passed ? 'В норме' : 'Ниже цели'})</span></div>
        <div class="bm-sub">Цель: ${b.targetLabel} · ${b.formula}</div>
      </div>`
    )
    .join('');

  const html = `<!doctype html>
<html lang="ru">
<head>
  <meta charset="UTF-8" />
  <title>КурьерПро — Отчёт (${summary.name})</title>
  <style>
    * { box-sizing: border-box; }
    body { font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; color: #0f172a; margin: 28px; font-size: 12px; }
    h1 { font-size: 20px; margin: 0 0 4px; }
    .sub { color: #475569; margin: 0 0 20px; font-size: 13px; }
    .grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin-bottom: 18px; }
    .card { border: 1px solid #e2e8f0; border-radius: 10px; padding: 10px 12px; }
    .card-lbl { color: #64748b; font-size: 11px; margin-bottom: 4px; }
    .card-val { font-size: 16px; font-weight: 700; font-variant-numeric: tabular-nums; }
    .bm-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 10px; margin-bottom: 18px; }
    .bm { border: 1px solid #e2e8f0; border-radius: 10px; padding: 8px 12px; }
    .bm-title { font-weight: 600; margin-bottom: 2px; }
    .bm-val { font-weight: 700; font-size: 13px; }
    .bm-sub { color: #64748b; font-size: 11px; margin-top: 2px; }
    table { width: 100%; border-collapse: collapse; margin-top: 8px; }
    th, td { border-bottom: 1px solid #e2e8f0; padding: 6px 8px; text-align: left; }
    th { font-size: 10px; text-transform: uppercase; color: #64748b; background: #f8fafc; }
    .num { text-align: right; font-variant-numeric: tabular-nums; white-space: nowrap; }
    .pos { color: #059669; font-weight: 600; }
    .neg { color: #e11d48; font-weight: 600; }
    @media print { body { margin: 12mm; } }
  </style>
</head>
<body>
  <h1>КурьерПро — Финансовый отчёт (${summary.name})</h1>
  <p class="sub">Сформировано ${new Date().toLocaleDateString('ru-RU')} · Смен: ${summary.shiftsCount} · Заказов: ${formatNumber(summary.totalOrders)} · Пробег: ${formatNumber(summary.totalKm)} км</p>

  <div class="grid">
    <div class="card"><div class="card-lbl">Осталось после топлива</div><div class="card-val pos">${formatRub(summary.moneyOnHand, 2)}</div></div>
    <div class="card"><div class="card-lbl">После аренды</div><div class="card-val">${formatRub(summary.netEarnings)}</div></div>
    <div class="card"><div class="card-lbl">Валовый доход</div><div class="card-val">${formatRub(summary.totalIncome)}</div></div>
    <div class="card"><div class="card-lbl">Топливо / Авто</div><div class="card-val">${formatRub(summary.totalFuelCost)} / ${formatRub(summary.totalCarCost)}</div></div>
  </div>

  <div class="bm-grid">${benchmarksHtml}</div>

  <table>
    <thead>
      <tr>
        <th>Дата</th>
        <th class="num">Пробег</th>
        <th class="num">Заказы</th>
        <th class="num">Доход</th>
        <th class="num">Авто</th>
        <th class="num">Фактическое топливо</th>
        <th class="num">На руках</th>
        <th class="num">Оценка после среднего топлива</th>
      </tr>
    </thead>
    <tbody>${shiftRowsHtml}</tbody>
  </table>
  <script>window.onload = function() { window.print(); };</script>
</body>
</html>`;

  win.document.open();
  win.document.write(html);
  win.document.close();
}
