import { supabase } from '../lib/supabase';
import { readSyncQueue, removeSyncOp } from '../lib/indexedDbCache';
import seedData from '../data/seedData.json';
import type { PeriodConfig, ShiftInput } from '../types/courier';

interface DbPeriodRow {
  id: string;
  user_id: string;
  code: string;
  name: string;
  bonus1_rate: number;
  bonus2_rate: number;
  bonus3_rate?: number;
  deposit_per_day: number;
}

interface DbShiftRow {
  id: string;
  user_id: string;
  period_id: string;
  shift_date: string;
  odometer: number | null;
  km: number;
  orders: number;
  base_pay: number;
  bonus1: boolean;
  bonus2: boolean;
  bonus3?: boolean;
  extra_bonus: boolean;
  extra_bonus_amount: number;
  car_cost_override: number | null;
  fuel_cost: number;
  fuel_liters: number;
}

function mapShiftRow(row: DbShiftRow): ShiftInput {
  return {
    id: row.id,
    periodId: row.period_id,
    date: row.shift_date,
    odometer: row.odometer !== null ? Number(row.odometer) : null,
    km: Number(row.km),
    orders: Number(row.orders),
    basePay: Number(row.base_pay),
    bonus1: Boolean(row.bonus1),
    bonus2: Boolean(row.bonus2),
    bonus3: Boolean(row.bonus3),
    extraBonus: Boolean(row.extra_bonus),
    extraBonusAmount: Number(row.extra_bonus_amount),
    carCostOverride:
      row.car_cost_override !== null ? Number(row.car_cost_override) : null,
    fuelCost: Number(row.fuel_cost),
    fuelLiters: Number(row.fuel_liters),
  };
}

export async function seedInitialUserData(userId: string): Promise<PeriodConfig[]> {
  const initialPeriods = seedData as PeriodConfig[];
  const result: PeriodConfig[] = [];

  for (const p of initialPeriods) {
    const { data: insertedPeriod, error: pErr } = await supabase
      .from('periods')
      .upsert(
        {
          user_id: userId,
          code: p.id,
          name: p.name,
          bonus1_rate: p.bonus1Rate,
          bonus2_rate: p.bonus2Rate,
          bonus3_rate: p.bonus3Rate ?? 1800,
          deposit_per_day: p.depositPerDay,
        },
        { onConflict: 'user_id,code' }
      )
      .select()
      .single<DbPeriodRow>();

    if (pErr || !insertedPeriod) {
      throw pErr ?? new Error('Не удалось создать период');
    }

    const shiftRows = p.shifts.map((s) => ({
      user_id: userId,
      period_id: insertedPeriod.id,
      shift_date: s.date,
      odometer: s.odometer,
      km: s.km,
      orders: s.orders,
      base_pay: s.basePay,
      bonus1: s.bonus1,
      bonus2: s.bonus2,
      bonus3: Boolean(s.bonus3),
      extra_bonus: s.extraBonus,
      extra_bonus_amount: s.extraBonusAmount,
      car_cost_override: s.carCostOverride,
      fuel_cost: s.fuelCost,
      fuel_liters: s.fuelLiters,
    }));

    let mappedShifts: ShiftInput[] = [];
    if (shiftRows.length > 0) {
      const { data: insertedShifts, error: sErr } = await supabase
        .from('shifts')
        .insert(shiftRows)
        .select();

      if (sErr) throw sErr;
      mappedShifts = ((insertedShifts ?? []) as DbShiftRow[]).map(mapShiftRow);
    }

    result.push({
      id: insertedPeriod.id,
      name: insertedPeriod.name,
      bonus1Rate: Number(insertedPeriod.bonus1_rate),
      bonus2Rate: Number(insertedPeriod.bonus2_rate),
      bonus3Rate: Number(insertedPeriod.bonus3_rate ?? 1800),
      depositPerDay: Number(insertedPeriod.deposit_per_day),
      shifts: mappedShifts,
    });
  }

  return result;
}

export async function fetchUserPeriods(userId: string): Promise<PeriodConfig[]> {
  const { data: periodRows, error: pErr } = await supabase
    .from('periods')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: true });

  if (pErr) throw pErr;

  if (!periodRows || periodRows.length === 0) {
    return await seedInitialUserData(userId);
  }

  const { data: shiftRows, error: sErr } = await supabase
    .from('shifts')
    .select('*')
    .eq('user_id', userId)
    .order('shift_date', { ascending: true });

  if (sErr) throw sErr;

  const shiftsByPeriod = new Map<string, ShiftInput[]>();
  for (const row of (shiftRows ?? []) as DbShiftRow[]) {
    const list = shiftsByPeriod.get(row.period_id) ?? [];
    list.push(mapShiftRow(row));
    shiftsByPeriod.set(row.period_id, list);
  }

  return (periodRows as DbPeriodRow[]).map((p) => ({
    id: p.id,
    name: p.name,
    bonus1Rate: Number(p.bonus1_rate),
    bonus2Rate: Number(p.bonus2_rate),
    bonus3Rate: Number(p.bonus3_rate ?? 1800),
    depositPerDay: Number(p.deposit_per_day),
    shifts: shiftsByPeriod.get(p.id) ?? [],
  }));
}

export async function upsertShiftRemote(
  userId: string,
  shift: ShiftInput
): Promise<ShiftInput> {
  const isLocalId = shift.id.startsWith('custom-') || shift.id.startsWith('p1-') || shift.id.startsWith('p2-');
  const payload = {
    ...(isLocalId ? {} : { id: shift.id }),
    user_id: userId,
    period_id: shift.periodId,
    shift_date: shift.date,
    odometer: shift.odometer,
    km: shift.km,
    orders: shift.orders,
    base_pay: shift.basePay,
    bonus1: shift.bonus1,
    bonus2: shift.bonus2,
    bonus3: Boolean(shift.bonus3),
    extra_bonus: shift.extraBonus,
    extra_bonus_amount: shift.extraBonusAmount,
    car_cost_override: shift.carCostOverride,
    fuel_cost: shift.fuelCost,
    fuel_liters: shift.fuelLiters,
    updated_at: new Date().toISOString(),
  };

  const { data, error } = await supabase
    .from('shifts')
    .upsert(payload)
    .select()
    .single<DbShiftRow>();

  if (error || !data) throw error ?? new Error('Не удалось сохранить смену');
  return mapShiftRow(data);
}

export async function deleteShiftRemote(
  userId: string,
  shiftId: string
): Promise<void> {
  const { error } = await supabase
    .from('shifts')
    .delete()
    .eq('id', shiftId)
    .eq('user_id', userId);
  if (error) throw error;
}

export async function updatePeriodRatesRemote(
  userId: string,
  periodId: string,
  patch: Partial<Pick<PeriodConfig, 'name' | 'bonus1Rate' | 'bonus2Rate' | 'bonus3Rate' | 'depositPerDay'>>
): Promise<void> {
  const dbPatch: Record<string, string | number> = {};
  if (patch.name !== undefined) dbPatch.name = patch.name;
  if (patch.bonus1Rate !== undefined) dbPatch.bonus1_rate = patch.bonus1Rate;
  if (patch.bonus2Rate !== undefined) dbPatch.bonus2_rate = patch.bonus2Rate;
  if (patch.bonus3Rate !== undefined) dbPatch.bonus3_rate = patch.bonus3Rate;
  if (patch.depositPerDay !== undefined) dbPatch.deposit_per_day = patch.depositPerDay;

  const { error } = await supabase
    .from('periods')
    .update(dbPatch)
    .eq('id', periodId)
    .eq('user_id', userId);
  if (error) throw error;
}

export async function createPeriodRemote(
  userId: string,
  period: Omit<PeriodConfig, 'shifts'>
): Promise<PeriodConfig> {
  const { data, error } = await supabase
    .from('periods')
    .insert({
      user_id: userId,
      code: period.id,
      name: period.name,
      bonus1_rate: period.bonus1Rate,
      bonus2_rate: period.bonus2Rate,
      bonus3_rate: period.bonus3Rate ?? 1800,
      deposit_per_day: period.depositPerDay,
    })
    .select()
    .single<DbPeriodRow>();

  if (error || !data) {
    throw error ?? new Error('Не удалось создать период');
  }

  return {
    id: data.id,
    name: data.name,
    bonus1Rate: Number(data.bonus1_rate),
    bonus2Rate: Number(data.bonus2_rate),
    bonus3Rate: Number(data.bonus3_rate ?? 1800),
    depositPerDay: Number(data.deposit_per_day),
    shifts: [],
  };
}

export async function deletePeriodRemote(
  userId: string,
  periodId: string
): Promise<void> {
  const { error: sErr } = await supabase
    .from('shifts')
    .delete()
    .eq('period_id', periodId)
    .eq('user_id', userId);
  if (sErr) throw sErr;

  const { error: pErr } = await supabase
    .from('periods')
    .delete()
    .eq('id', periodId)
    .eq('user_id', userId);
  if (pErr) throw pErr;
}

export async function resetToSeedRemote(userId: string): Promise<PeriodConfig[]> {
  const { error: delShiftsErr } = await supabase
    .from('shifts')
    .delete()
    .eq('user_id', userId);
  if (delShiftsErr) throw delShiftsErr;

  const { error: delPeriodsErr } = await supabase
    .from('periods')
    .delete()
    .eq('user_id', userId);
  if (delPeriodsErr) throw delPeriodsErr;

  return await seedInitialUserData(userId);
}

export interface FlushResult {
  processed: number;
  remaining: number;
  idReplacements: Record<string, ShiftInput>;
}

export async function flushSyncQueue(userId: string): Promise<FlushResult> {
  const ops = await readSyncQueue(userId);
  if (ops.length === 0) {
    return { processed: 0, remaining: 0, idReplacements: {} };
  }

  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return { processed: 0, remaining: ops.length, idReplacements: {} };
  }

  let processed = 0;
  const idReplacements: Record<string, ShiftInput> = {};

  for (const op of ops) {
    try {
      if (op.type === 'upsert_shift') {
        const synced = await upsertShiftRemote(userId, op.shift);
        idReplacements[op.shift.id] = synced;
      } else if (op.type === 'delete_shift') {
        if (!op.shiftId.startsWith('custom-')) {
          await deleteShiftRemote(userId, op.shiftId);
        }
      } else if (op.type === 'update_period_rates') {
        await updatePeriodRatesRemote(userId, op.periodId, op.patch);
      }

      await removeSyncOp(op.id);
      processed += 1;
    } catch {
      // Stop on network/server failure so remaining ops stay ordered in queue
      break;
    }
  }

  return {
    processed,
    remaining: ops.length - processed,
    idReplacements,
  };
}
