export interface ShiftInput {
  id: string;
  periodId: string;
  date: string; // YYYY-MM-DD
  odometer: number | null;
  km: number;
  orders: number;
  basePay: number;
  bonus1: boolean;
  bonus2: boolean;
  bonus3?: boolean;
  extraBonus: boolean;
  extraBonusAmount: number;
  carCostOverride: number | null;
  fuelCost: number;
  fuelLiters: number;
}

export interface PeriodConfig {
  id: string;
  name: string;
  bonus1Rate: number;
  bonus2Rate: number;
  bonus3Rate?: number;
  depositPerDay: number;
  shifts: ShiftInput[];
}

export interface ComputedShift extends ShiftInput {
  weekdayIndex: number; // 0 = Пн ... 6 = Вс
  weekdayShort: string;
  bonus1Amount: number;
  bonus2Amount: number;
  bonus3Amount: number;
  extraBonusTotal: number;
  totalBonuses: number;
  totalIncome: number; // Общий доход (L)
  carCost: number; // Расход на авто (M)
  fuelPricePerLiter: number | null; // Цена / л (P)
  shiftEarnings: number; // Заработок за смену до АЗС (Q)
  estFuelCost: number; // Расчетный расход топлива за смену по среднему ценнику
  fuelEstimateSource: 'Среднее по периоду' | 'Среднее по всем периодам' | 'Нет данных';
  fuelDataStatus: 'Факт смены' | 'Нет данных';
  netProfitEst: number; // Чистый доход за день с учетом ср. расхода (R)
  onHand: number; // На руках с АЗС (S)
  cumulativeBalance: number; // Накопительный баланс (T)
  incomePerKm: number; // Доход / км (U)
  costPerKm: number; // Себестоимость / км (V)
  kmPerOrder: number; // Пробег / заказ (W)
  consumptionPer100: number | null; // Расход л/100 км (X)
}

export interface IncomeSourceSlice {
  name: string;
  value: number;
  share: number;
  color: string;
}

export interface ExpenseProfitSlice {
  name: string;
  value: number;
  share: number;
  color: string;
}

export interface WeekdayStat {
  day: string;
  dayFull: string;
  shiftsCount: number;
  avgGross: number;
  avgEarnings: number;
}

export interface BenchmarkTargets {
  minIncomePerKm: number;
  maxCostPerKm: number;
  minMarginPerKm: number;
  maxKmPerOrder: number;
}

export interface BenchmarkItem {
  id: string;
  label: string;
  targetLabel: string;
  actualValue: number;
  formattedActual: string;
  unit: string;
  passed: boolean;
  progressPct: number;
  formula: string;
  source: string;
  recommendation: string;
  priority: 'Критический' | 'Высокий' | 'Средний' | 'Базовый';
}

export interface PeriodSummary {
  id: string;
  name: string;
  shiftsCount: number;
  totalIncome: number;
  netEarnings: number;
  moneyOnHand: number;
  totalOrders: number;
  totalKm: number;
  totalCarCost: number;
  totalFuelCost: number;
  totalLiters: number;
  totalBonuses: number;
  bonus1Total: number;
  bonus2Total: number;
  bonus3Total: number;
  extraBonusTotal: number;
  bonus1Count: number;
  bonus2Count: number;
  bonus3Count: number;
  extraBonusCount: number;
  bonusShiftsCount: number;
  incomePerKm: number;
  costPerKm: number;
  netMarginPerKm: number;
  avgKmPerOrder: number;
  avgFuelPerOrder: number;
  avgIncomePerOrder: number;
  avgIncomePerShift: number;
  avgBonusPerOrder: number;
  bonusSharePct: number;
  avgConsumptionPer100: number;
  avgFuelPrice: number;
}

export interface PeriodDeltaMetric {
  current: number;
  previous: number;
  deltaPct: number | null;
}

export interface PeriodComparison {
  currentName: string;
  previousName: string;
  moneyOnHand: PeriodDeltaMetric;
  totalIncome: PeriodDeltaMetric;
  incomePerKm: PeriodDeltaMetric;
  avgIncomePerOrder: PeriodDeltaMetric;
}

export interface PeriodForecast {
  periodName: string;
  daysElapsed: number;
  totalDays: number;
  daysRemaining: number;
  currentOnHand: number;
  projectedOnHand: number;
  projectedIncome: number;
  avgOnHandPerDay: number;
}

export interface QuickPulse {
  latestShift: ComputedShift | null;
  recentLabel: string;
  recentShiftsCount: number;
  recentOrders: number;
  recentKm: number;
  recentOnHand: number;
}

export interface DashboardData {
  shifts: ComputedShift[];
  summary: PeriodSummary;
  allSummary: PeriodSummary;
  periodSummaries: PeriodSummary[];
  incomeSources: IncomeSourceSlice[];
  expenseProfit: ExpenseProfitSlice[];
  weekdayStats: WeekdayStat[];
  benchmarks: BenchmarkItem[];
  comparison: PeriodComparison | null;
  forecast: PeriodForecast | null;
  pulse: QuickPulse;
}
