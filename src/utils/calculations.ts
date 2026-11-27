import type {
  BenchmarkItem,
  ComputedShift,
  DashboardData,
  ExpenseProfitSlice,
  IncomeSourceSlice,
  PeriodConfig,
  PeriodSummary,
  ShiftInput,
  WeekdayStat,
} from '../types/courier';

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

export function computePeriodShifts(period: PeriodConfig): ComputedShift[] {
  const sorted = [...period.shifts].sort((a, b) => a.date.localeCompare(b.date));

  const totalKm = sorted.reduce((acc, s) => acc + s.km, 0);
  const totalLiters = sorted.reduce((acc, s) => acc + s.fuelLiters, 0);
  const totalFuelCost = sorted.reduce((acc, s) => acc + s.fuelCost, 0);

  const avgConsumptionPer100 = totalKm > 0 ? (totalLiters / totalKm) * 100 : 0;
  const avgFuelPrice = totalLiters > 0 ? totalFuelCost / totalLiters : 0;

  let runningBalance = 0;

  return sorted.map((shift) => {
    const bonus1Amount = shift.bonus1 ? period.bonus1Rate : 0;
    const bonus2Amount = shift.bonus2 ? period.bonus2Rate : 0;
    const extraBonusTotal = shift.extraBonus ? shift.extraBonusAmount : 0;
    const totalBonuses = bonus1Amount + bonus2Amount + extraBonusTotal;
    const totalIncome = shift.basePay + totalBonuses;
    const carCost =
      shift.carCostOverride !== null
        ? shift.carCostOverride
        : getDefaultCarCost(shift.date, period.depositPerDay);

    const fuelPricePerLiter =
      shift.fuelLiters > 0 ? shift.fuelCost / shift.fuelLiters : null;
    const shiftEarnings = totalIncome - carCost;
    const estFuelForShift =
      (shift.km * avgConsumptionPer100) / 100 * avgFuelPrice;
    const netProfitEst = shiftEarnings - estFuelForShift;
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
      extraBonusTotal,
      totalBonuses,
      totalIncome,
      carCost,
      fuelPricePerLiter,
      shiftEarnings,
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
  const extraBonusTotal = shifts.reduce((acc, s) => acc + s.extraBonusTotal, 0);
  const bonus1Count = shifts.filter((s) => s.bonus1).length;
  const bonus2Count = shifts.filter((s) => s.bonus2).length;
  const extraBonusCount = shifts.filter((s) => s.extraBonus).length;
  const bonusShiftsCount = bonus1Count + bonus2Count;

  const incomePerKm = totalKm > 0 ? totalIncome / totalKm : 0;
  const costPerKm = totalKm > 0 ? (totalCarCost + totalFuelCost) / totalKm : 0;
  const netMarginPerKm = incomePerKm - costPerKm;
  const avgKmPerOrder = totalOrders > 0 ? totalKm / totalOrders : 0;
  const avgIncomePerOrder = totalOrders > 0 ? totalIncome / totalOrders : 0;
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
    extraBonusTotal,
    bonus1Count,
    bonus2Count,
    extraBonusCount,
    bonusShiftsCount,
    incomePerKm,
    costPerKm,
    netMarginPerKm,
    avgKmPerOrder,
    avgIncomePerOrder,
    avgConsumptionPer100,
    avgFuelPrice,
  };
}

export function buildDashboardData(
  periods: PeriodConfig[],
  selectedPeriodId: string | 'all'
): DashboardData {
  const periodSummaries: PeriodSummary[] = [];
  const allComputedShifts: ComputedShift[] = [];

  for (const period of periods) {
    const computed = computePeriodShifts(period);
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

  const basePayTotal = activeShifts.reduce((acc, s) => acc + s.basePay, 0);
  const incomeSum =
    basePayTotal +
    summary.bonus1Total +
    summary.bonus2Total +
    summary.extraBonusTotal;

  const incomeSources: IncomeSourceSlice[] = [
    {
      name: 'Базовая оплата заказов',
      value: basePayTotal,
      share: incomeSum > 0 ? basePayTotal / incomeSum : 0,
      color: '#FF6B1A',
    },
    {
      name: 'Бонус 1 170 ₽ (Яндекс)',
      value: summary.bonus1Total,
      share: incomeSum > 0 ? summary.bonus1Total / incomeSum : 0,
      color: '#12805C',
    },
    {
      name: 'Прочие доп. бонусы',
      value: summary.extraBonusTotal,
      share: incomeSum > 0 ? summary.extraBonusTotal / incomeSum : 0,
      color: '#2563EB',
    },
    {
      name: 'Бонус 350 ₽ (доп.)',
      value: summary.bonus2Total,
      share: incomeSum > 0 ? summary.bonus2Total / incomeSum : 0,
      color: '#D97706',
    },
  ];

  const totalDist =
    summary.totalCarCost + summary.totalFuelCost + Math.max(0, summary.moneyOnHand);
  const expenseProfit: ExpenseProfitSlice[] = [
    {
      name: 'Чистая прибыль (на руках)',
      value: Math.max(0, summary.moneyOnHand),
      share: totalDist > 0 ? Math.max(0, summary.moneyOnHand) / totalDist : 0,
      color: '#12805C',
    },
    {
      name: 'Аренда авто и депозит',
      value: summary.totalCarCost,
      share: totalDist > 0 ? summary.totalCarCost / totalDist : 0,
      color: '#64748B',
    },
    {
      name: 'Топливо (АЗС)',
      value: summary.totalFuelCost,
      share: totalDist > 0 ? summary.totalFuelCost / totalDist : 0,
      color: '#C93B2B',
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
      label: 'Доход на 1 км пробега',
      targetLabel: '> 25,00 ₽/км',
      actualValue: summary.incomePerKm,
      formattedActual: `${summary.incomePerKm.toFixed(2).replace('.', ',')} ₽/км`,
      unit: '₽/км',
      passed: summary.incomePerKm >= 25,
      progressPct: Math.min(100, (summary.incomePerKm / 40) * 100),
      recommendation:
        'Работать в зонах с повышенным спросом и коэффициентами',
      priority: 'Высокий',
    },
    {
      id: 'cost-km',
      label: 'Себестоимость 1 км (аренда + ГСМ)',
      targetLabel: '< 18,00 ₽/км',
      actualValue: summary.costPerKm,
      formattedActual: `${summary.costPerKm.toFixed(2).replace('.', ',')} ₽/км`,
      unit: '₽/км',
      passed: summary.costPerKm <= 18,
      progressPct: Math.min(100, (summary.costPerKm / 25) * 100),
      recommendation:
        'Контролировать стиль вождения и заправляться по выгодным ценам',
      priority: 'Высокий',
    },
    {
      id: 'margin-km',
      label: 'Чистая маржа на 1 км',
      targetLabel: '> 10,00 ₽/км',
      actualValue: summary.netMarginPerKm,
      formattedActual: `${summary.netMarginPerKm.toFixed(2).replace('.', ',')} ₽/км`,
      unit: '₽/км',
      passed: summary.netMarginPerKm >= 10,
      progressPct: Math.min(100, Math.max(0, (summary.netMarginPerKm / 22) * 100)),
      recommendation:
        'Удерживать чистую прибыль с каждого км пробега не ниже 10 ₽',
      priority: 'Критический',
    },
    {
      id: 'km-order',
      label: 'Средний рабочий пробег на заказ',
      targetLabel: '< 15,0 км',
      actualValue: summary.avgKmPerOrder,
      formattedActual: `${summary.avgKmPerOrder.toFixed(2).replace('.', ',')} км`,
      unit: 'км/зак.',
      passed: summary.avgKmPerOrder <= 15,
      progressPct: Math.min(100, (summary.avgKmPerOrder / 20) * 100),
      recommendation:
        'Минимизировать холостой километраж при возвратах и переездах',
      priority: 'Средний',
    },
    {
      id: 'bonus-shifts',
      label: 'Выполнение смен с бонусом',
      targetLabel: 'Регулярно',
      actualValue: summary.bonusShiftsCount,
      formattedActual: `${summary.bonusShiftsCount} смен с бонусом`,
      unit: 'смен',
      passed: summary.bonusShiftsCount > 0,
      progressPct:
        summary.shiftsCount > 0
          ? Math.min(100, (summary.bonusShiftsCount / summary.shiftsCount) * 100)
          : 0,
      recommendation:
        'Закрывать минимальный порог заказов для гарантированных выплат',
      priority: 'Высокий',
    },
    {
      id: 'balance',
      label: 'Контроль денег на руках',
      targetLabel: 'Баланс > 0',
      actualValue: summary.moneyOnHand,
      formattedActual: formatRub(summary.moneyOnHand, 2),
      unit: '₽',
      passed: summary.moneyOnHand > 0,
      progressPct: summary.moneyOnHand > 0 ? 100 : 15,
      recommendation:
        'Ежедневно фиксировать заправки и сверять остаток с приложением',
      priority: 'Базовый',
    },
  ];

  return {
    shifts: activeShifts,
    summary,
    periodSummaries,
    incomeSources,
    expenseProfit,
    weekdayStats,
    benchmarks,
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
    extraBonus: false,
    extraBonusAmount: 0,
    carCostOverride: null,
    fuelCost: 0,
    fuelLiters: 0,
  };
}
