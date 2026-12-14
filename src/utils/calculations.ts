import type {
  BenchmarkItem,
  BenchmarkTargets,
  ComputedShift,
  DashboardData,
  ExpenseProfitSlice,
  IncomeSourceSlice,
  PeriodComparison,
  PeriodConfig,
  PeriodDeltaMetric,
  PeriodForecast,
  PeriodSummary,
  QuickPulse,
  ShiftInput,
  WeekdayStat,
} from '../types/courier';

export const DEFAULT_BENCHMARK_TARGETS: BenchmarkTargets = {
  minIncomePerKm: 25,
  maxCostPerKm: 18,
  minMarginPerKm: 10,
  maxKmPerOrder: 15,
};

const WEEKDAYS_SHORT = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];
const WEEKDAYS_FULL = [
  'Понедельник',
  'Вторник',
  'Среда',
  'Четверг',
  'Пятница',
  'Суббота',
  'Воскресенье',
];

export function getDefaultCarCost(dateStr: string, depositPerDay: number): number {
  let rent = 1600;
  if (dateStr < '2026-10-28') {
    rent = 990;
  } else if (dateStr < '2026-11-04') {
    rent = 1400;
  }
  return rent + depositPerDay;
}

export function getWeekdayIndex(dateStr: string): number {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1);
  // JS getDay(): 0 = Sun, 1 = Mon ... 6 = Sat -> convert to 0 = Mon ... 6 = Sun
  return (dt.getDay() + 6) % 7;
}

export function computePeriodShifts(
  period: PeriodConfig,
  fallbackAvgConsumption = 0,
  fallbackAvgFuelPrice = 0
): ComputedShift[] {
  const sorted = [...period.shifts].sort((a, b) => a.date.localeCompare(b.date));

  const totalKm = sorted.reduce((acc, s) => acc + s.km, 0);
  const totalLiters = sorted.reduce((acc, s) => acc + s.fuelLiters, 0);
  const totalFuelCost = sorted.reduce((acc, s) => acc + s.fuelCost, 0);

  const avgConsumptionPer100 =
    totalKm > 0 && totalLiters > 0
      ? (totalLiters / totalKm) * 100
      : fallbackAvgConsumption;
  const avgFuelPrice =
    totalLiters > 0 ? totalFuelCost / totalLiters : fallbackAvgFuelPrice;
  const periodFuelSource: ComputedShift['fuelEstimateSource'] =
    totalLiters > 0 && totalFuelCost > 0
      ? 'Среднее по периоду'
      : fallbackAvgConsumption > 0 && fallbackAvgFuelPrice > 0
      ? 'Среднее по всем периодам'
      : 'Нет данных';

  let runningBalance = 0;

  return sorted.map((shift) => {
    const bonus1Amount = shift.bonus1 ? period.bonus1Rate : 0;
    const bonus2Amount = shift.bonus2 ? period.bonus2Rate : 0;
    const bonus3Amount = shift.bonus3 ? (period.bonus3Rate ?? 1800) : 0;
    const extraBonusTotal = shift.extraBonus ? shift.extraBonusAmount : 0;
    const totalBonuses = bonus1Amount + bonus2Amount + bonus3Amount + extraBonusTotal;
    const totalIncome = shift.basePay + totalBonuses;
    const carCost =
      shift.carCostOverride !== null
        ? shift.carCostOverride
        : getDefaultCarCost(shift.date, period.depositPerDay);

    const fuelPricePerLiter =
      shift.fuelLiters > 0 ? shift.fuelCost / shift.fuelLiters : null;
    const shiftEarnings = totalIncome - carCost;
    const estFuelCost =
      ((shift.km * avgConsumptionPer100) / 100) * avgFuelPrice;
    const fuelDataStatus: ComputedShift['fuelDataStatus'] =
      shift.fuelLiters > 0 && shift.fuelCost > 0 ? 'Факт смены' : 'Нет данных';
    const netProfitEst = shiftEarnings - estFuelCost;
    const onHand = shiftEarnings - shift.fuelCost;
    runningBalance += onHand;

    const incomePerKm = shift.km > 0 ? totalIncome / shift.km : 0;
    const costPerKm = shift.km > 0 ? (carCost + shift.fuelCost) / shift.km : 0;
    const kmPerOrder = shift.orders > 0 ? shift.km / shift.orders : 0;
    const consumptionPer100 =
      shift.fuelLiters > 0 && shift.km > 0
        ? (shift.fuelLiters / shift.km) * 100
        : null;

    const weekdayIndex = getWeekdayIndex(shift.date);

    return {
      ...shift,
      weekdayIndex,
      weekdayShort: WEEKDAYS_SHORT[weekdayIndex],
      bonus1Amount,
      bonus2Amount,
      bonus3Amount,
      extraBonusTotal,
      totalBonuses,
      totalIncome,
      carCost,
      fuelPricePerLiter,
      shiftEarnings,
      estFuelCost,
      fuelEstimateSource: periodFuelSource,
      fuelDataStatus,
      netProfitEst,
      onHand,
      cumulativeBalance: runningBalance,
      incomePerKm,
      costPerKm,
      kmPerOrder,
      consumptionPer100,
    };
  });
}

export function summarizeShifts(
  id: string,
  name: string,
  shifts: ComputedShift[]
): PeriodSummary {
  const totalIncome = shifts.reduce((acc, s) => acc + s.totalIncome, 0);
  const netEarnings = shifts.reduce((acc, s) => acc + s.shiftEarnings, 0);
  const moneyOnHand = shifts.reduce((acc, s) => acc + s.onHand, 0);
  const totalOrders = shifts.reduce((acc, s) => acc + s.orders, 0);
  const totalKm = shifts.reduce((acc, s) => acc + s.km, 0);
  const totalCarCost = shifts.reduce((acc, s) => acc + s.carCost, 0);
  const totalFuelCost = shifts.reduce((acc, s) => acc + s.fuelCost, 0);
  const totalLiters = shifts.reduce((acc, s) => acc + s.fuelLiters, 0);
  const totalBonuses = shifts.reduce((acc, s) => acc + s.totalBonuses, 0);
  const bonus1Total = shifts.reduce((acc, s) => acc + s.bonus1Amount, 0);
  const bonus2Total = shifts.reduce((acc, s) => acc + s.bonus2Amount, 0);
  const bonus3Total = shifts.reduce((acc, s) => acc + s.bonus3Amount, 0);
  const extraBonusTotal = shifts.reduce((acc, s) => acc + s.extraBonusTotal, 0);
  const bonus1Count = shifts.filter((s) => s.bonus1).length;
  const bonus2Count = shifts.filter((s) => s.bonus2).length;
  const bonus3Count = shifts.filter((s) => Boolean(s.bonus3)).length;
  const extraBonusCount = shifts.filter((s) => s.extraBonus).length;
  const bonusShiftsCount = bonus1Count + bonus2Count + bonus3Count;

  const incomePerKm = totalKm > 0 ? totalIncome / totalKm : 0;
  const costPerKm = totalKm > 0 ? (totalCarCost + totalFuelCost) / totalKm : 0;
  const netMarginPerKm = incomePerKm - costPerKm;
  const avgKmPerOrder = totalOrders > 0 ? totalKm / totalOrders : 0;
  const avgFuelPerOrder = totalOrders > 0 ? totalLiters / totalOrders : 0;
  const avgIncomePerOrder = totalOrders > 0 ? totalIncome / totalOrders : 0;
  const avgIncomePerShift = shifts.length > 0 ? totalIncome / shifts.length : 0;
  const avgBonusPerOrder = totalOrders > 0 ? totalBonuses / totalOrders : 0;
  const bonusSharePct = totalIncome > 0 ? (totalBonuses / totalIncome) * 100 : 0;
  const avgConsumptionPer100 = totalKm > 0 ? (totalLiters / totalKm) * 100 : 0;
  const avgFuelPrice = totalLiters > 0 ? totalFuelCost / totalLiters : 0;

  return {
    id,
    name,
    shiftsCount: shifts.length,
    totalIncome,
    netEarnings,
    moneyOnHand,
    totalOrders,
    totalKm,
    totalCarCost,
    totalFuelCost,
    totalLiters,
    totalBonuses,
    bonus1Total,
    bonus2Total,
    bonus3Total,
    extraBonusTotal,
    bonus1Count,
    bonus2Count,
    bonus3Count,
    extraBonusCount,
    bonusShiftsCount,
    incomePerKm,
    costPerKm,
    netMarginPerKm,
    avgKmPerOrder,
    avgFuelPerOrder,
    avgIncomePerOrder,
    avgIncomePerShift,
    avgBonusPerOrder,
    bonusSharePct,
    avgConsumptionPer100,
    avgFuelPrice,
  };
}

export function buildDashboardData(
  periods: PeriodConfig[],
  selectedPeriodId: string | 'all',
  targets: BenchmarkTargets = DEFAULT_BENCHMARK_TARGETS
): DashboardData {
  const periodSummaries: PeriodSummary[] = [];
  const allComputedShifts: ComputedShift[] = [];

  const globalRawShifts = periods.flatMap((p) => p.shifts);
  const globalKm = globalRawShifts.reduce((acc, s) => acc + s.km, 0);
  const globalLiters = globalRawShifts.reduce((acc, s) => acc + s.fuelLiters, 0);
  const globalFuelCost = globalRawShifts.reduce((acc, s) => acc + s.fuelCost, 0);
  const globalAvgConsumption = globalKm > 0 ? (globalLiters / globalKm) * 100 : 0;
  const globalAvgFuelPrice = globalLiters > 0 ? globalFuelCost / globalLiters : 0;

  for (const period of periods) {
    const computed = computePeriodShifts(
      period,
      globalAvgConsumption,
      globalAvgFuelPrice
    );
    periodSummaries.push(summarizeShifts(period.id, period.name, computed));
    allComputedShifts.push(...computed);
  }

  // Recompute cumulative balance across all periods when viewing 'all'
  const sortedAll = [...allComputedShifts].sort((a, b) =>
    a.date.localeCompare(b.date)
  );
  let globalRunning = 0;
  const globalShifts = sortedAll.map((s) => {
    globalRunning += s.onHand;
    return { ...s, cumulativeBalance: globalRunning };
  });

  const activeShifts =
    selectedPeriodId === 'all'
      ? globalShifts
      : globalShifts.filter((s) => s.periodId === selectedPeriodId);

  const activeName =
    selectedPeriodId === 'all'
      ? 'Все периоды'
      : periods.find((p) => p.id === selectedPeriodId)?.name ?? 'Период';

  const summary = summarizeShifts(selectedPeriodId, activeName, activeShifts);
  const allSummary = summarizeShifts('all', 'Все периоды', globalShifts);

  const basePayTotal = activeShifts.reduce((acc, s) => acc + s.basePay, 0);
  const incomeSum =
    basePayTotal +
    summary.bonus1Total +
    summary.bonus2Total +
    summary.bonus3Total +
    summary.extraBonusTotal;

  const activePeriod =
    selectedPeriodId === 'all'
      ? undefined
      : periods.find((period) => period.id === selectedPeriodId);
  const bonus1Label = activePeriod
    ? `Бонус 1 (${formatRub(activePeriod.bonus1Rate)})`
    : 'Бонус 1';
  const bonus2Label = activePeriod
    ? `Бонус 2 (${formatRub(activePeriod.bonus2Rate)})`
    : 'Бонус 2';
  const bonus3Label = activePeriod
    ? `Фиксированный бонус (${formatRub(activePeriod.bonus3Rate ?? 1800)})`
    : 'Фиксированный бонус';

  const incomeSources: IncomeSourceSlice[] = [
    {
      name: 'Базовая оплата заказов',
      value: basePayTotal,
      share: incomeSum > 0 ? basePayTotal / incomeSum : 0,
      color: '#2563eb',
    },
    {
      name: bonus1Label,
      value: summary.bonus1Total,
      share: incomeSum > 0 ? summary.bonus1Total / incomeSum : 0,
      color: '#059669',
    },
    ...(summary.bonus3Total > 0
      ? [
          {
            name: bonus3Label,
            value: summary.bonus3Total,
            share: incomeSum > 0 ? summary.bonus3Total / incomeSum : 0,
            color: '#8b5cf6',
          },
        ]
      : []),
    {
      name: 'Прочие доп. бонусы',
      value: summary.extraBonusTotal,
      share: incomeSum > 0 ? summary.extraBonusTotal / incomeSum : 0,
      color: '#0ea5e9',
    },
    {
      name: bonus2Label,
      value: summary.bonus2Total,
      share: incomeSum > 0 ? summary.bonus2Total / incomeSum : 0,
      color: '#f59e0b',
    },
  ];

  const totalDist =
    summary.totalCarCost + summary.totalFuelCost + Math.max(0, summary.moneyOnHand);
  const expenseProfit: ExpenseProfitSlice[] = [
    {
      name: 'Остаток после фактического топлива',
      value: Math.max(0, summary.moneyOnHand),
      share: totalDist > 0 ? Math.max(0, summary.moneyOnHand) / totalDist : 0,
      color: '#059669',
    },
    {
      name: 'Аренда авто и депозит',
      value: summary.totalCarCost,
      share: totalDist > 0 ? summary.totalCarCost / totalDist : 0,
      color: '#64748b',
    },
    {
      name: 'Фактическое топливо',
      value: summary.totalFuelCost,
      share: totalDist > 0 ? summary.totalFuelCost / totalDist : 0,
      color: '#e11d48',
    },
  ];

  const weekdayStats: WeekdayStat[] = WEEKDAYS_SHORT.map((day, idx) => {
    const dayShifts = activeShifts.filter(
      (s) => s.weekdayIndex === idx && s.totalIncome > 0
    );
    const count = dayShifts.length;
    const avgGross =
      count > 0
        ? dayShifts.reduce((a, s) => a + s.totalIncome, 0) / count
        : 0;
    const avgEarnings =
      count > 0
        ? dayShifts.reduce((a, s) => a + s.shiftEarnings, 0) / count
        : 0;
    return {
      day,
      dayFull: WEEKDAYS_FULL[idx],
      shiftsCount: count,
      avgGross,
      avgEarnings,
    };
  });

  const benchmarks: BenchmarkItem[] = [
    {
      id: 'income-km',
      label: 'Выручка на 1 км пробега',
      targetLabel: `> ${targets.minIncomePerKm.toFixed(2).replace('.', ',')} ₽/км`,
      actualValue: summary.incomePerKm,
      formattedActual: `${summary.incomePerKm.toFixed(2).replace('.', ',')} ₽/км`,
      unit: '₽/км',
      passed: summary.incomePerKm >= targets.minIncomePerKm,
      progressPct:
        targets.minIncomePerKm > 0
          ? Math.min(100, (summary.incomePerKm / (targets.minIncomePerKm * 1.4)) * 100)
          : 100,
      formula: 'Выручка ÷ общий пробег',
      source: `${formatRub(summary.totalIncome)} ÷ ${formatNumber(summary.totalKm)} км`,
      recommendation:
        'Работать в зонах с повышенным спросом и коэффициентами',
      priority: 'Высокий',
    },
    {
      id: 'cost-km',
      label: 'Себестоимость 1 км (аренда + топливо)',
      targetLabel: `< ${targets.maxCostPerKm.toFixed(2).replace('.', ',')} ₽/км`,
      actualValue: summary.costPerKm,
      formattedActual: `${summary.costPerKm.toFixed(2).replace('.', ',')} ₽/км`,
      unit: '₽/км',
      passed: summary.costPerKm <= targets.maxCostPerKm,
      progressPct:
        targets.maxCostPerKm > 0
          ? Math.min(100, (summary.costPerKm / (targets.maxCostPerKm * 1.35)) * 100)
          : 0,
      formula: '(Аренда и депозит + фактическое топливо) ÷ общий пробег',
      source: `${formatRub(summary.totalCarCost + summary.totalFuelCost)} ÷ ${formatNumber(summary.totalKm)} км`,
      recommendation:
        'Контролировать стиль вождения и заправляться по выгодным ценам',
      priority: 'Высокий',
    },
    {
      id: 'margin-km',
      label: 'Остаток на 1 км',
      targetLabel: `> ${targets.minMarginPerKm.toFixed(2).replace('.', ',')} ₽/км`,
      actualValue: summary.netMarginPerKm,
      formattedActual: `${summary.netMarginPerKm.toFixed(2).replace('.', ',')} ₽/км`,
      unit: '₽/км',
      passed: summary.netMarginPerKm >= targets.minMarginPerKm,
      progressPct:
        targets.minMarginPerKm > 0
          ? Math.min(100, Math.max(0, (summary.netMarginPerKm / (targets.minMarginPerKm * 1.8)) * 100))
          : 100,
      formula: 'Выручка на 1 км − себестоимость 1 км',
      source: `${summary.incomePerKm.toFixed(2).replace('.', ',')} − ${summary.costPerKm.toFixed(2).replace('.', ',')} ₽/км`,
      recommendation: `Удерживать чистую прибыль с каждого км не ниже ${targets.minMarginPerKm} ₽`,
      priority: 'Критический',
    },
    {
      id: 'km-order',
      label: 'Средний рабочий пробег на заказ',
      targetLabel: `< ${targets.maxKmPerOrder.toFixed(1).replace('.', ',')} км`,
      actualValue: summary.avgKmPerOrder,
      formattedActual: `${summary.avgKmPerOrder.toFixed(2).replace('.', ',')} км`,
      unit: 'км/зак.',
      passed: summary.avgKmPerOrder <= targets.maxKmPerOrder,
      progressPct:
        targets.maxKmPerOrder > 0
          ? Math.min(100, (summary.avgKmPerOrder / (targets.maxKmPerOrder * 1.35)) * 100)
          : 0,
      formula: 'Общий пробег ÷ Количество заказов',
      source: `${formatNumber(summary.totalKm)} км ÷ ${formatNumber(summary.totalOrders)} зак.`,
      recommendation:
        'Минимизировать холостой километраж при возвратах и переездах',
      priority: 'Средний',
    },
  ];

  const calcDelta = (current: number, previous: number): PeriodDeltaMetric => ({
    current,
    previous,
    deltaPct: previous !== 0 ? ((current - previous) / Math.abs(previous)) * 100 : null,
  });

  let comparison: PeriodComparison | null = null;
  if (periodSummaries.length >= 2) {
    const targetIdx =
      selectedPeriodId === 'all'
        ? periodSummaries.length - 1
        : periodSummaries.findIndex((p) => p.id === selectedPeriodId);
    if (targetIdx > 0) {
      const curr = periodSummaries[targetIdx];
      const prev = periodSummaries[targetIdx - 1];
      const currOnHandPerShift = curr.shiftsCount > 0 ? curr.moneyOnHand / curr.shiftsCount : 0;
      const prevOnHandPerShift = prev.shiftsCount > 0 ? prev.moneyOnHand / prev.shiftsCount : 0;
      const currIncomePerShift = curr.shiftsCount > 0 ? curr.totalIncome / curr.shiftsCount : 0;
      const prevIncomePerShift = prev.shiftsCount > 0 ? prev.totalIncome / prev.shiftsCount : 0;
      comparison = {
        currentName: curr.name,
        previousName: prev.name,
        moneyOnHand: calcDelta(currOnHandPerShift, prevOnHandPerShift),
        totalIncome: calcDelta(currIncomePerShift, prevIncomePerShift),
        incomePerKm: calcDelta(curr.incomePerKm, prev.incomePerKm),
        avgIncomePerOrder: calcDelta(curr.avgIncomePerOrder, prev.avgIncomePerOrder),
      };
    }
  }

  let forecast: PeriodForecast | null = null;
  const forecastPeriod =
    selectedPeriodId === 'all'
      ? periods[periods.length - 1]
      : periods.find((p) => p.id === selectedPeriodId);
  const forecastSummary = forecastPeriod
    ? periodSummaries.find((ps) => ps.id === forecastPeriod.id)
    : undefined;

  if (forecastPeriod && forecastSummary && forecastPeriod.shifts.length > 0) {
    const periodShiftsSorted = [...forecastPeriod.shifts].sort((a, b) =>
      a.date.localeCompare(b.date)
    );
    const firstDateStr = periodShiftsSorted[0].date;
    const lastDateStr = periodShiftsSorted[periodShiftsSorted.length - 1].date;
    const year = Number(firstDateStr.slice(0, 4)) || new Date().getFullYear();

    let totalDays = 30;
    let startMs = new Date(firstDateStr).getTime();

    const rangeMatch = forecastPeriod.name.match(
      /(\d{2})\.(\d{2})\s*[—–-]\s*(\d{2})\.(\d{2})/
    );
    if (rangeMatch) {
      const [, d1, m1, d2, m2] = rangeMatch.map(Number);
      const sDate = new Date(year, m1 - 1, d1);
      const endYear = m2 < m1 ? year + 1 : year;
      const eDate = new Date(endYear, m2 - 1, d2);
      const diff = Math.round((eDate.getTime() - sDate.getTime()) / 86400000) + 1;
      if (diff > 0 && diff <= 62) {
        totalDays = diff;
        startMs = sDate.getTime();
      }
    }

    const lastMs = new Date(lastDateStr).getTime();
    const rawElapsed = Math.round((lastMs - startMs) / 86400000) + 1;
    const daysElapsed = Math.max(1, Math.min(totalDays, rawElapsed));
    const daysRemaining = Math.max(0, totalDays - daysElapsed);
    const avgOnHandPerDay = forecastSummary.moneyOnHand / daysElapsed;
    const projectedOnHand =
      daysRemaining > 0
        ? avgOnHandPerDay * totalDays
        : forecastSummary.moneyOnHand;
    const projectedIncome =
      daysRemaining > 0
        ? (forecastSummary.totalIncome / daysElapsed) * totalDays
        : forecastSummary.totalIncome;

    forecast = {
      periodName: forecastPeriod.name,
      daysElapsed,
      totalDays,
      daysRemaining,
      currentOnHand: forecastSummary.moneyOnHand,
      projectedOnHand,
      projectedIncome,
      avgOnHandPerDay,
    };
  }

  const latestShift =
    activeShifts.length > 0 ? activeShifts[activeShifts.length - 1] : null;
  let pulse: QuickPulse = {
    latestShift,
    recentLabel: 'Посл. 7 дней',
    recentShiftsCount: 0,
    recentOrders: 0,
    recentKm: 0,
    recentOnHand: 0,
  };

  if (latestShift) {
    const latestMs = new Date(latestShift.date).getTime();
    const weekAgoMs = latestMs - 6 * 86400000;
    const recentShifts = activeShifts.filter(
      (s) => new Date(s.date).getTime() >= weekAgoMs
    );
    pulse = {
      latestShift,
      recentLabel: `${formatDateShort(recentShifts[0]?.date ?? latestShift.date)}–${formatDateShort(latestShift.date)}`,
      recentShiftsCount: recentShifts.length,
      recentOrders: recentShifts.reduce((a, s) => a + s.orders, 0),
      recentKm: recentShifts.reduce((a, s) => a + s.km, 0),
      recentOnHand: recentShifts.reduce((a, s) => a + s.onHand, 0),
    };
  }

  return {
    shifts: activeShifts,
    summary,
    allSummary,
    periodSummaries,
    incomeSources,
    expenseProfit,
    weekdayStats,
    benchmarks,
    comparison,
    forecast,
    pulse,
  };
}

export function formatRub(value: number, decimals = 0): string {
  const formatted = new Intl.NumberFormat('ru-RU', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(value);
  return `${formatted} ₽`;
}

export function formatNumber(value: number, decimals = 0): string {
  return new Intl.NumberFormat('ru-RU', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(value);
}

export function pluralizeRu(
  count: number,
  forms: [string, string, string]
): string {
  const mod10 = Math.abs(count) % 10;
  const mod100 = Math.abs(count) % 100;
  if (mod10 === 1 && mod100 !== 11) return forms[0];
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return forms[1];
  return forms[2];
}

export function formatDateShort(dateStr: string): string {
  const [y, m, d] = dateStr.split('-');
  if (!y || !m || !d) return dateStr;
  return `${d}.${m}`;
}

export function formatDateFull(dateStr: string): string {
  const [y, m, d] = dateStr.split('-');
  if (!y || !m || !d) return dateStr;
  return `${d}.${m}.${y}`;
}

export function createEmptyShift(periodId: string): ShiftInput {
  const today = new Date().toISOString().slice(0, 10);
  return {
    id: `custom-${Date.now()}`,
    periodId,
    date: today,
    odometer: null,
    km: 0,
    orders: 0,
    basePay: 0,
    bonus1: false,
    bonus2: false,
    bonus3: false,
    extraBonus: false,
    extraBonusAmount: 0,
    carCostOverride: null,
    fuelCost: 0,
    fuelLiters: 0,
  };
}
