import { useEffect, useState } from 'react';
import {
  Badge,
  Button,
  Input,
  InputNumber,
  Modal,
  Popconfirm,
  Popover,
  Progress,
  Select,
} from 'antd';
import {
  Bell,
  Fuel,
  Gauge,
  Pencil,
  Plus,
  Trash2,
  Wrench,
} from 'lucide-react';
import type { PeriodSummary } from '../types/courier';
import { formatDateFull, formatNumber, formatRub } from '../utils/calculations';

const VEHICLE_STORAGE_KEY = 'courier_pro_vehicle_v1';

export interface MaintenanceRecord {
  id: string;
  date: string;
  title: string;
  mileage: number;
  cost: number;
}

export interface VehicleProfile {
  name: string;
  year: number;
  bodyType: 'Седан' | 'Лифтбек';
  plate: string;
  fuelType: 'АИ-92' | 'АИ-95' | 'АИ-98' | 'Метан / Пропан';
  colorHex: string;
  initialOdometer: number;
  odometerLastConfirmedAt?: string | null;
  odometerLastConfirmedValue?: number | null;
  odometerLastConfirmedTotalKm?: number | null;
  odometerLastPromptAt?: string | null;
  serviceIntervalKm: number;
  lastServiceOdometer: number;
  records: MaintenanceRecord[];
}

const CAR_COLORS = [
  { label: 'Белый', hex: '#e2e8f0' },
  { label: 'Серебристый', hex: '#94a3b8' },
  { label: 'Графит', hex: '#475569' },
  { label: 'Синий', hex: '#2563eb' },
  { label: 'Бордовый', hex: '#be123c' },
  { label: 'Чёрный', hex: '#1e293b' },
];

const DEFAULT_VEHICLE: VehicleProfile = {
  name: 'Lada Granta',
  year: 2022,
  bodyType: 'Седан',
  plate: 'А 123 ВС 77',
  fuelType: 'АИ-92',
  colorHex: '#94a3b8',
  initialOdometer: 64200,
  odometerLastConfirmedAt: null,
  odometerLastConfirmedValue: null,
  odometerLastConfirmedTotalKm: null,
  odometerLastPromptAt: null,
  serviceIntervalKm: 10000,
  lastServiceOdometer: 62000,
  records: [
    {
      id: 'srv-1',
      date: '2026-10-15',
      title: 'Замена масла и масляного фильтра',
      mileage: 62000,
      cost: 4200,
    },
  ],
};

function LadaGrantaProfileSvg({
  colorHex,
  bodyType,
}: {
  colorHex: string;
  bodyType: 'Седан' | 'Лифтбек';
}) {
  const isLiftback = bodyType === 'Лифтбек';

  // Wheel centers
  const fw = 158;
  const rw = 436;
  const wy = 156;

  return (
    <svg
      viewBox="0 0 600 220"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="w-full max-w-[480px] h-auto select-none"
      role="img"
      aria-label={`Профиль ${isLiftback ? 'Lada Granta Лифтбек' : 'Lada Granta Седан'}`}
    >
      <defs>
        <linearGradient id="car-ground-shadow" x1="60" y1="186" x2="540" y2="186" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#0f172a" stopOpacity="0" />
          <stop offset="20%" stopColor="#0f172a" stopOpacity="0.18" />
          <stop offset="80%" stopColor="#0f172a" stopOpacity="0.18" />
          <stop offset="100%" stopColor="#0f172a" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="car-glass" x1="280" y1="48" x2="280" y2="96" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#1e293b" />
          <stop offset="60%" stopColor="#0f172a" />
          <stop offset="100%" stopColor="#1e293b" />
        </linearGradient>
        <linearGradient id="car-body-sheen" x1="300" y1="42" x2="300" y2="156" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.28" />
          <stop offset="42%" stopColor="#ffffff" stopOpacity="0.06" />
          <stop offset="72%" stopColor="#000000" stopOpacity="0.05" />
          <stop offset="100%" stopColor="#000000" stopOpacity="0.22" />
        </linearGradient>
        <linearGradient id="car-rim" x1="0" y1="-22" x2="0" y2="22" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#f1f5f9" />
          <stop offset="50%" stopColor="#cbd5e1" />
          <stop offset="100%" stopColor="#94a3b8" />
        </linearGradient>
        <linearGradient id="car-headlight" x1="50" y1="100" x2="88" y2="114" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#f8fafc" />
          <stop offset="55%" stopColor="#e2e8f0" />
          <stop offset="100%" stopColor="#94a3b8" />
        </linearGradient>
        <linearGradient id="car-taillight" x1="506" y1="88" x2="533" y2="110" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#9f1239" />
          <stop offset="60%" stopColor="#be123c" />
          <stop offset="100%" stopColor="#e11d48" />
        </linearGradient>
      </defs>

      {/* Ground Contact Shadow */}
      <ellipse cx="306" cy="187" rx="228" ry="11" fill="url(#car-ground-shadow)" />
      <ellipse cx={fw} cy="187" rx="44" ry="6" fill="#0f172a" fillOpacity="0.16" />
      <ellipse cx={rw} cy="187" rx="44" ry="6" fill="#0f172a" fillOpacity="0.16" />

      {/* Dark Underbody & Wheel Arch Liners */}
      <path d="M86 150 H522 L516 162 H92 Z" fill="#0f172a" />
      <circle cx={fw} cy={wy} r="38" fill="#0b0f19" />
      <circle cx={rw} cy={wy} r="38" fill="#0b0f19" />

      {/* Main Sculpted Body: balanced, expressive front hood & upright rear */}
      <path
        d={
          isLiftback
            ? 'M72 140 C69 124, 71 106, 84 96 C110 89, 148 87, 190 85 L240 48 C252 40, 270 39, 304 39 H364 C406 39, 452 59, 496 86 L526 91 C534 94, 536 104, 535 122 L532 144 C531 151, 524 156, 514 156 H476 C476 128, 458 112, 436 112 C414 112, 396 128, 396 156 H198 C198 128, 180 112, 158 112 C136 112, 118 128, 118 156 H86 C76 156, 73 149, 72 140 Z'
            : 'M72 140 C69 124, 71 106, 84 96 C110 89, 148 87, 190 85 L240 48 C252 40, 270 39, 304 39 H360 C384 39, 404 47, 444 79 L518 84 C530 86, 535 95, 535 114 L532 144 C531 151, 524 156, 514 156 H476 C476 128, 458 112, 436 112 C414 112, 396 128, 396 156 H198 C198 128, 180 112, 158 112 C136 112, 118 128, 118 156 H86 C76 156, 73 149, 72 140 Z'
        }
        fill={colorHex}
      />
      <path
        d={
          isLiftback
            ? 'M72 140 C69 124, 71 106, 84 96 C110 89, 148 87, 190 85 L240 48 C252 40, 270 39, 304 39 H364 C406 39, 452 59, 496 86 L526 91 C534 94, 536 104, 535 122 L532 144 C531 151, 524 156, 514 156 H476 C476 128, 458 112, 436 112 C414 112, 396 128, 396 156 H198 C198 128, 180 112, 158 112 C136 112, 118 128, 118 156 H86 C76 156, 73 149, 72 140 Z'
            : 'M72 140 C69 124, 71 106, 84 96 C110 89, 148 87, 190 85 L240 48 C252 40, 270 39, 304 39 H360 C384 39, 404 47, 444 79 L518 84 C530 86, 535 95, 535 114 L532 144 C531 151, 524 156, 514 156 H476 C476 128, 458 112, 436 112 C414 112, 396 128, 396 156 H198 C198 128, 180 112, 158 112 C136 112, 118 128, 118 156 H86 C76 156, 73 149, 72 140 Z'
        }
        fill="url(#car-body-sheen)"
        stroke="#0f172a"
        strokeOpacity="0.24"
        strokeWidth="1.5"
      />

      {/* Wheel Arch Flares */}
      <path
        d="M114 156 C114 123, 133 106, 158 106 C183 106, 202 123, 202 156"
        stroke="#0f172a"
        strokeOpacity="0.2"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      <path
        d="M392 156 C392 123, 411 106, 436 106 C461 106, 480 123, 480 156"
        stroke="#0f172a"
        strokeOpacity="0.2"
        strokeWidth="2.5"
        strokeLinecap="round"
      />

      {/* Shoulder Character Line & Lower Sill */}
      <path
        d="M112 110 C196 104, 360 98, 518 96"
        stroke="#ffffff"
        strokeOpacity="0.4"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
      <path
        d="M204 146 H390"
        stroke="#0f172a"
        strokeOpacity="0.2"
        strokeWidth="2"
        strokeLinecap="round"
      />

      {/* Side Glass Cabin */}
      <path
        d={
          isLiftback
            ? 'M200 86 L243 54 C253 47, 268 46, 300 46 H360 C396 46, 436 62, 472 84 Z'
            : 'M200 86 L243 54 C253 47, 268 46, 300 46 H356 C378 46, 398 53, 430 80 Z'
        }
        fill="url(#car-glass)"
      />

      {/* Glass Specular Reflection */}
      <path d="M214 82 L247 53 H296 L280 82 Z" fill="#ffffff" fillOpacity="0.1" />
      <path d="M312 52 H352 L374 80 H314 Z" fill="#ffffff" fillOpacity="0.06" />

      {/* Door Seams & Pillars (clean 4-door shutlines) */}
      <rect x="300" y="46" width="8" height="40" fill="#0f172a" />
      <path d="M376 48 L392 82 H383 L368 48 Z" fill="#0f172a" />

      <path
        d="M216 86 C210 105, 209 125, 212 145"
        stroke="#0f172a"
        strokeOpacity="0.22"
        strokeWidth="1.25"
        strokeLinecap="round"
      />
      <path
        d="M304 86 V145"
        stroke="#0f172a"
        strokeOpacity="0.24"
        strokeWidth="1.25"
        strokeLinecap="round"
      />
      <path
        d="M392 82 C398 95, 396 112, 391 128 C389 135, 389 140, 390 145"
        stroke="#0f172a"
        strokeOpacity="0.22"
        strokeWidth="1.25"
        strokeLinecap="round"
      />
      <path
        d="M212 145 H390"
        stroke="#0f172a"
        strokeOpacity="0.22"
        strokeWidth="1.4"
        strokeLinecap="round"
      />

      {/* Side Mirror */}
      <path
        d="M214 82 C214 75, 228 74, 234 79 L231 89 H214 Z"
        fill={colorHex}
        stroke="#0f172a"
        strokeOpacity="0.28"
        strokeWidth="1.2"
      />
      <path d="M214 86 H231" stroke="#0f172a" strokeOpacity="0.26" strokeWidth="1.4" />

      {/* Flush Body-Tone Door Handles */}
      <g>
        <rect x="278" y="96" width="16" height="4" rx="2" fill="#0f172a" fillOpacity="0.22" />
        <rect x="278" y="95" width="16" height="3.5" rx="1.75" fill={colorHex} stroke="#0f172a" strokeOpacity="0.3" strokeWidth="0.9" />
      </g>
      <g>
        <rect x="366" y="94" width="16" height="4" rx="2" fill="#0f172a" fillOpacity="0.22" />
        <rect x="366" y="93" width="16" height="3.5" rx="1.75" fill={colorHex} stroke="#0f172a" strokeOpacity="0.3" strokeWidth="0.9" />
      </g>

      {/* Front Grille / Lower Bumper Intake & Rear Bumper Diffuser + Exhaust */}
      <path d="M72 132 H96 L92 148 H74 Z" fill="#0f172a" fillOpacity="0.7" />
      <path d="M498 143 H532 L528 153 H494 Z" fill="#0f172a" fillOpacity="0.65" />
      <rect x="514" y="149" width="12" height="5" rx="2.5" fill="#cbd5e1" />

      {/* Integrated Front Headlight */}
      <path
        d="M74 110 C77 99, 89 94, 114 95 C118 96, 118 102, 112 106 C100 111, 86 113, 74 110 Z"
        fill="url(#car-headlight)"
        stroke="#0f172a"
        strokeOpacity="0.25"
        strokeWidth="1"
      />
      <path
        d="M79 107 C90 105, 101 103, 111 99"
        stroke="#ffffff"
        strokeOpacity="0.9"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <ellipse cx="86" cy="134" rx="4.5" ry="3" fill="#e2e8f0" fillOpacity="0.8" />

      {/* Integrated Rear Taillight */}
      <path
        d="M506 95 C507 89, 512 86, 519 87 C526 88, 532 92, 533 99 C533 105, 529 109, 521 109 C512 108, 506 103, 506 95 Z"
        fill="url(#car-taillight)"
        stroke="#0f172a"
        strokeOpacity="0.22"
        strokeWidth="1"
      />
      <path
        d="M511 96 C517 95, 524 96, 529 99"
        stroke="#fecdd3"
        strokeOpacity="0.65"
        strokeWidth="1.2"
        strokeLinecap="round"
      />

      {/* Classic Lada Stamped Steel Wheels (12-hole R14 4x98) */}
      {[fw, rw].map((cx) => (
        <g key={cx} transform={`translate(${cx}, ${wy})`}>
          {/* Tire */}
          <circle r="33" fill="#0f172a" />
          <circle r="29" fill="none" stroke="#1e293b" strokeWidth="2" />
          {/* Double-stepped silver/white steel rim */}
          <circle r="22.5" fill="url(#car-rim)" stroke="#94a3b8" strokeWidth="1" />
          <circle r="20.2" fill="none" stroke="#64748b" strokeOpacity="0.45" strokeWidth="0.9" />
          <circle r="18.8" fill="#e2e8f0" stroke="#94a3b8" strokeOpacity="0.6" strokeWidth="0.8" />
          {/* Raised inner bowl ring */}
          <circle r="11" fill="#f1f5f9" stroke="#94a3b8" strokeWidth="1" />
          <circle r="9.5" fill="#cbd5e1" fillOpacity="0.45" />
          {/* 12 Stamped Ventilation Holes */}
          {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((deg) => (
            <circle
              key={deg}
              cx={0}
              cy={-15.2}
              r="2.0"
              fill="#0f172a"
              stroke="#64748b"
              strokeWidth="0.5"
              transform={`rotate(${deg})`}
            />
          ))}
          {/* Open Center Bore & 4 Lug Bolts (0/90/180/270) */}
          <circle r="4.2" fill="#1e293b" stroke="#94a3b8" strokeWidth="1.2" />
          {[0, 90, 180, 270].map((deg) => (
            <circle
              key={deg}
              cx={0}
              cy={-7.3}
              r="1.35"
              fill="#475569"
              stroke="#f8fafc"
              strokeWidth="0.5"
              transform={`rotate(${deg})`}
            />
          ))}
          {/* Valve Stem */}
          <circle cx="-6" cy="18.2" r="1" fill="#0f172a" />
        </g>
      ))}
    </svg>
  );
}

interface VehicleViewProps {
  summary: PeriodSummary;
  allSummary: PeriodSummary;
}

const ODOMETER_REMINDER_DAYS = 7;

function daysSince(timestamp?: string | null): number {
  if (!timestamp) return Number.POSITIVE_INFINITY;
  return Math.floor((Date.now() - new Date(timestamp).getTime()) / 86400000);
}

export function VehicleView({ summary, allSummary }: VehicleViewProps) {
  const [vehicle, setVehicle] = useState<VehicleProfile>(() => {
    try {
      const raw = localStorage.getItem(VEHICLE_STORAGE_KEY);
      if (raw) return { ...DEFAULT_VEHICLE, ...JSON.parse(raw) };
    } catch {
      // ignore
    }
    return DEFAULT_VEHICLE;
  });

  const [editModalOpen, setEditModalOpen] = useState(false);
  const [draft, setDraft] = useState<VehicleProfile>(vehicle);

  const [serviceModalOpen, setServiceModalOpen] = useState(false);
  const [srvTitle, setSrvTitle] = useState('');
  const [srvMileage, setSrvMileage] = useState<number>(0);
  const [srvCost, setSrvCost] = useState<number>(0);
  const [srvDate, setSrvDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [odometerModalOpen, setOdometerModalOpen] = useState(false);
  const [odometerNotificationsOpen, setOdometerNotificationsOpen] = useState(false);
  const [odometerDraft, setOdometerDraft] = useState(0);

  useEffect(() => {
    try {
      localStorage.setItem(VEHICLE_STORAGE_KEY, JSON.stringify(vehicle));
    } catch {
      // ignore
    }
  }, [vehicle]);

  const odometerBaseKm = vehicle.odometerLastConfirmedTotalKm ?? 0;
  const currentOdometer = Math.round(
    vehicle.odometerLastConfirmedValue !== null &&
      vehicle.odometerLastConfirmedValue !== undefined
      ? vehicle.odometerLastConfirmedValue + allSummary.totalKm - odometerBaseKm
      : vehicle.initialOdometer + allSummary.totalKm
  );
  const odometerReminderDue =
    !vehicle.odometerLastConfirmedAt ||
    daysSince(vehicle.odometerLastConfirmedAt) >= ODOMETER_REMINDER_DAYS;
  const shouldAutoPrompt =
    odometerReminderDue &&
    (!vehicle.odometerLastPromptAt ||
      daysSince(vehicle.odometerLastPromptAt) >= ODOMETER_REMINDER_DAYS);
  const kmSinceService = Math.max(0, currentOdometer - vehicle.lastServiceOdometer);
  const kmUntilService = vehicle.serviceIntervalKm - kmSinceService;
  const serviceProgressPct =
    vehicle.serviceIntervalKm > 0
      ? Math.min(100, Math.round((kmSinceService / vehicle.serviceIntervalKm) * 100))
      : 0;
  const serviceOverdue = kmUntilService < 0;

  useEffect(() => {
    if (!shouldAutoPrompt) return;
    const now = new Date().toISOString();
    setVehicle((prev) => ({ ...prev, odometerLastPromptAt: now }));
    setOdometerDraft(currentOdometer);
    setOdometerModalOpen(true);
  }, [shouldAutoPrompt, currentOdometer]);

  const openEditModal = () => {
    setDraft(vehicle);
    setEditModalOpen(true);
  };

  const handleSaveVehicle = () => {
    setVehicle({
      ...draft,
      name: draft.name.trim() || 'Мой автомобиль',
    });
    setEditModalOpen(false);
  };

  const openServiceModal = () => {
    setSrvTitle('');
    setSrvMileage(currentOdometer);
    setSrvCost(0);
    setSrvDate(new Date().toISOString().slice(0, 10));
    setServiceModalOpen(true);
  };

  const openOdometerModal = () => {
    setOdometerDraft(currentOdometer);
    setOdometerNotificationsOpen(false);
    setOdometerModalOpen(true);
  };

  const handleConfirmOdometer = () => {
    const now = new Date().toISOString();
    setVehicle((prev) => ({
      ...prev,
      odometerLastConfirmedAt: now,
      odometerLastConfirmedValue: Math.max(0, Math.round(odometerDraft)),
      odometerLastConfirmedTotalKm: allSummary.totalKm,
      odometerLastPromptAt: now,
    }));
    setOdometerModalOpen(false);
  };

  const notificationContent = (
    <div className="w-[min(320px,calc(100vw-40px))] space-y-3">
      <div>
        <div className="text-sm font-bold text-[var(--ink-primary)]">Уведомления</div>
        <div className="text-xs text-[var(--ink-muted)] mt-0.5">
          Контроль автомобиля и пробега
        </div>
      </div>

      {odometerReminderDue ? (
        <div className="rounded-xl bg-[var(--accent-soft)] p-3">
          <div className="text-sm font-semibold text-[var(--ink-primary)]">
            Пора уточнить одометр
          </div>
          <div className="text-xs text-[var(--ink-secondary)] mt-1 leading-relaxed">
            Введите общий пробег машины. Так расчёт текущего одометра останется точным
            между периодами.
          </div>
          <Button
            type="link"
            size="small"
            onClick={openOdometerModal}
            className="!px-0 !mt-2 !font-semibold"
          >
            Уточнить пробег
          </Button>
        </div>
      ) : (
        <div className="rounded-xl bg-[var(--bg-recessed)] p-3">
          <div className="text-xs text-[var(--profit)]">Новых уведомлений нет</div>
          {vehicle.odometerLastConfirmedAt && (
            <div className="text-xs text-[var(--ink-muted)] mt-1">
              Последняя проверка:{' '}
              {formatDateFull(vehicle.odometerLastConfirmedAt.slice(0, 10))}
            </div>
          )}
          <Button
            type="link"
            size="small"
            onClick={openOdometerModal}
            className="!px-0 !mt-2 !font-semibold"
          >
            Скорректировать пробег
          </Button>
        </div>
      )}
    </div>
  );

  const handleAddServiceRecord = () => {
    const trimmed = srvTitle.trim();
    if (!trimmed) return;
    const newRecord: MaintenanceRecord = {
      id: `srv-${Date.now()}`,
      date: srvDate,
      title: trimmed,
      mileage: srvMileage,
      cost: srvCost,
    };
    setVehicle((prev) => ({
      ...prev,
      lastServiceOdometer:
        trimmed.toLowerCase().includes('то') || trimmed.toLowerCase().includes('масл')
          ? Math.max(prev.lastServiceOdometer, srvMileage)
          : prev.lastServiceOdometer,
      records: [newRecord, ...prev.records],
    }));
    setServiceModalOpen(false);
  };

  const handleDeleteRecord = (id: string) => {
    setVehicle((prev) => ({
      ...prev,
      records: prev.records.filter((r) => r.id !== id),
    }));
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-[-0.025em] text-[var(--ink-primary)] leading-[1.2]">
            Мой транспорт
          </h1>
          <p className="text-sm text-[var(--ink-secondary)] mt-1">
            Профиль автомобиля, текущий пробег, телеметрия топлива и контроль ТО
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Popover
            open={odometerNotificationsOpen}
            onOpenChange={setOdometerNotificationsOpen}
            trigger="click"
            placement="bottomRight"
            content={notificationContent}
          >
            <Badge dot={odometerReminderDue} offset={[-4, 4]}>
              <Button
                size="large"
                icon={<Bell className="w-4 h-4" />}
                aria-label="Уведомления"
                className="!font-semibold"
              >
                Уведомления
              </Button>
            </Badge>
          </Popover>
          <Button
            size="large"
            icon={<Pencil className="w-4 h-4" />}
            onClick={openEditModal}
            className="!font-semibold"
          >
            Настроить авто
          </Button>
        </div>
      </div>

      {/* Hero Car Showcase Card */}
      <section className="panel-surface rounded-2xl overflow-hidden">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-center bg-gradient-to-br from-[var(--accent-soft)]/30 via-[var(--bg-surface)] to-[var(--bg-recessed)]/50">
          {/* Car Info */}
          <div className="lg:col-span-5 p-5 sm:p-6 space-y-4">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold px-2.5 py-0.5 rounded-lg bg-[var(--accent-soft)] text-[var(--accent)] tabular-nums-clean">
                  {vehicle.year} г.
                </span>
                <span className="text-xs font-semibold px-2.5 py-0.5 rounded-lg bg-[var(--bg-recessed)] text-[var(--ink-secondary)]">
                  {vehicle.bodyType}
                </span>
                <span className="text-xs font-semibold px-2.5 py-0.5 rounded-lg bg-[var(--bg-recessed)] text-[var(--ink-secondary)]">
                  {vehicle.fuelType}
                </span>
              </div>

              <h2 className="text-2xl sm:text-3xl font-extrabold tracking-[-0.03em] text-[var(--ink-primary)] mt-3">
                {vehicle.name}
              </h2>

              {vehicle.plate && (
                <div className="inline-flex items-center mt-2 px-3 py-1 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] text-xs font-bold tracking-wider text-[var(--ink-primary)] tabular-nums-clean">
                  {vehicle.plate}
                </div>
              )}
            </div>

            {/* Color Swatches */}
            <div>
              <div className="text-xs text-[var(--ink-muted)] mb-1.5">Цвет кузова</div>
              <div className="flex items-center gap-2">
                {CAR_COLORS.map((c) => {
                  const selected = vehicle.colorHex === c.hex;
                  return (
                    <button
                      key={c.hex}
                      type="button"
                      title={c.label}
                      aria-label={`Цвет: ${c.label}`}
                      onClick={() => setVehicle((prev) => ({ ...prev, colorHex: c.hex }))}
                      className={`w-6 h-6 rounded-full border transition-transform cursor-pointer ${
                        selected
                          ? 'ring-2 ring-[var(--accent)] ring-offset-2 ring-offset-[var(--bg-surface)] scale-110'
                          : 'border-[var(--border-strong)] hover:scale-105'
                      }`}
                      style={{ backgroundColor: c.hex }}
                    />
                  );
                })}
              </div>
            </div>
          </div>

          {/* Car Profile SVG */}
          <div className="lg:col-span-7 px-4 pb-5 pt-2 sm:p-6 flex items-center justify-center text-[var(--ink-primary)]">
            <LadaGrantaProfileSvg colorHex={vehicle.colorHex} bodyType={vehicle.bodyType} />
          </div>
        </div>

        {/* Live Telemetry Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 border-t border-[var(--border-subtle)]">
          <div className="p-4 sm:px-6 border-b lg:border-b-0 border-r border-[var(--border-subtle)]">
            <div className="text-xs font-medium text-[var(--ink-muted)] flex items-center gap-1.5">
              <Gauge className="w-3.5 h-3.5 text-[var(--accent)]" />
              Текущий одометр
            </div>
            <div className="text-xl font-bold tracking-[-0.02em] text-[var(--ink-primary)] mt-1 tabular-nums-clean">
              {formatNumber(currentOdometer)} км
            </div>
            <div className="text-xs text-[var(--ink-secondary)] mt-0.5 tabular-nums-clean">
              +{formatNumber(allSummary.totalKm)} км за все периоды
            </div>
          </div>

          <div className="p-4 sm:px-6 border-b lg:border-b-0 lg:border-r border-[var(--border-subtle)]">
            <div className="text-xs font-medium text-[var(--ink-muted)] flex items-center gap-1.5">
              <Fuel className="w-3.5 h-3.5 text-[var(--cost)]" />
              Средний расход
            </div>
            <div className="text-xl font-bold tracking-[-0.02em] text-[var(--ink-primary)] mt-1 tabular-nums-clean">
              {summary.avgConsumptionPer100.toFixed(2).replace('.', ',')} л/100
            </div>
            <div className="text-xs text-[var(--ink-secondary)] mt-0.5 tabular-nums-clean">
              Всего: {formatNumber(summary.totalLiters, 1)} л
            </div>
          </div>

          <div className="p-4 sm:px-6 border-r border-[var(--border-subtle)]">
            <div className="text-xs font-medium text-[var(--ink-muted)]">
              Потрачено на топливо
            </div>
            <div className="text-xl font-bold tracking-[-0.02em] text-[var(--cost)] mt-1 tabular-nums-clean">
              {formatRub(summary.totalFuelCost)}
            </div>
            <div className="text-xs text-[var(--ink-secondary)] mt-0.5 tabular-nums-clean">
              ~{summary.avgFuelPrice.toFixed(2).replace('.', ',')} ₽/л
            </div>
          </div>

          <div className="p-4 sm:px-6">
            <div className="text-xs font-medium text-[var(--ink-muted)]">
              Себестоимость 1 км
            </div>
            <div className="text-xl font-bold tracking-[-0.02em] text-[var(--ink-primary)] mt-1 tabular-nums-clean">
              {summary.costPerKm.toFixed(2).replace('.', ',')} ₽/км
            </div>
            <div className="text-xs text-[var(--ink-secondary)] mt-0.5 tabular-nums-clean">
              Аренда + топливо за период
            </div>
          </div>
        </div>
      </section>

      {/* Maintenance Tracker & Service Log */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Service Interval Progress */}
        <section className="lg:col-span-5 panel-surface rounded-2xl p-5 sm:p-6 flex flex-col justify-between gap-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="text-base font-bold tracking-[-0.02em] text-[var(--ink-primary)]">
                Контроль ТО и масла
              </h2>
              <p className="text-xs text-[var(--ink-secondary)] mt-0.5 tabular-nums-clean">
                Интервал: каждые {formatNumber(vehicle.serviceIntervalKm)} км
              </p>
            </div>
            <span
              className={`text-xs font-semibold px-2.5 py-1 rounded-lg shrink-0 ${
                serviceOverdue
                  ? 'bg-[var(--cost-soft)] text-[var(--cost)]'
                  : 'bg-[var(--profit-soft)] text-[var(--profit)]'
              }`}
            >
              {serviceOverdue ? 'Пора на ТО' : 'В норме'}
            </span>
          </div>

          <div className="space-y-2">
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-2xl font-extrabold tracking-[-0.02em] text-[var(--ink-primary)] tabular-nums-clean">
                {serviceOverdue
                  ? `Перепробег ${formatNumber(Math.abs(kmUntilService))} км`
                  : `Осталось ${formatNumber(kmUntilService)} км`}
              </span>
              <span className="text-xs text-[var(--ink-muted)] tabular-nums-clean">
                {serviceProgressPct}%
              </span>
            </div>

            <Progress
              percent={serviceProgressPct}
              showInfo={false}
              strokeColor={serviceOverdue ? '#e11d48' : '#2563eb'}
              railColor="var(--bg-recessed)"
            />

            <div className="text-xs text-[var(--ink-secondary)] tabular-nums-clean">
              Прошлое ТО на {formatNumber(vehicle.lastServiceOdometer)} км · пройдено{' '}
              {formatNumber(kmSinceService)} км
            </div>
          </div>

          <Button
            size="large"
            icon={<Wrench className="w-4 h-4" />}
            onClick={openServiceModal}
            className="!font-semibold w-full"
          >
            Записать ТО или расход
          </Button>
        </section>

        {/* Service Records List */}
        <section className="lg:col-span-7 panel-surface rounded-2xl overflow-hidden flex flex-col">
          <div className="px-5 sm:px-6 py-4 border-b border-[var(--border-subtle)] flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold tracking-[-0.02em] text-[var(--ink-primary)]">
                История обслуживания
              </h2>
              <p className="text-xs text-[var(--ink-secondary)] mt-0.5">
                Замены масла, ремонт, страховка и мойки
              </p>
            </div>
            <Button
              size="middle"
              type="primary"
              icon={<Plus className="w-4 h-4" />}
              onClick={openServiceModal}
              className="!font-semibold !shadow-none"
            >
              Добавить
            </Button>
          </div>

          {vehicle.records.length === 0 ? (
            <div className="p-8 text-center text-sm text-[var(--ink-muted)]">
              Пока нет записей об обслуживании
            </div>
          ) : (
            <div className="divide-y divide-[var(--border-subtle)]">
              {vehicle.records.map((rec) => (
                <div
                  key={rec.id}
                  className="px-5 sm:px-6 py-3.5 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-[var(--ink-primary)] truncate">
                      {rec.title}
                    </div>
                    <div className="text-xs text-[var(--ink-muted)] mt-0.5 tabular-nums-clean">
                      {formatDateFull(rec.date)} · {formatNumber(rec.mileage)} км
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-sm font-bold text-[var(--ink-primary)] tabular-nums-clean">
                      {formatRub(rec.cost)}
                    </span>
                    <Popconfirm
                      title="Удалить запись?"
                      okText="Удалить"
                      cancelText="Отмена"
                      okButtonProps={{ danger: true }}
                      onConfirm={() => handleDeleteRecord(rec.id)}
                    >
                      <Button
                        type="text"
                        size="small"
                        danger
                        icon={<Trash2 className="w-3.5 h-3.5" />}
                        aria-label="Удалить запись"
                      />
                    </Popconfirm>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Edit Vehicle Modal */}
      <Modal
        open={odometerModalOpen}
        onCancel={() => setOdometerModalOpen(false)}
        title="Уточнить текущий одометр"
        footer={[
          <Button key="later" size="large" onClick={() => setOdometerModalOpen(false)}>
            Позже
          </Button>,
          <Button
            key="save"
            type="primary"
            size="large"
            onClick={handleConfirmOdometer}
            className="!font-semibold !shadow-none"
          >
            Сохранить пробег
          </Button>,
        ]}
      >
        <div className="space-y-4 py-2">
          <div className="rounded-xl bg-[var(--accent-soft)] p-3 text-sm text-[var(--ink-secondary)] leading-relaxed">
            Введите показание одометра машины сейчас. После этого приложение будет
            добавлять новые рабочие километры к этому значению.
          </div>
          <div>
            <label className="block text-xs font-semibold text-[var(--ink-secondary)] mb-1.5">
              Общий пробег на одометре (км)
            </label>
            <InputNumber
              size="large"
              min={0}
              step={100}
              autoFocus
              className="!w-full tabular-nums-clean"
              value={odometerDraft}
              onChange={(val) => setOdometerDraft(Math.max(0, Number(val) || 0))}
            />
          </div>
          <div className="text-xs text-[var(--ink-muted)] tabular-nums-clean">
            Расчётное значение сейчас: {formatNumber(currentOdometer)} км
          </div>
        </div>
      </Modal>

      <Modal
        open={editModalOpen}
        onCancel={() => setEditModalOpen(false)}
        title="Настройки автомобиля"
        footer={[
          <Button key="cancel" size="large" onClick={() => setEditModalOpen(false)}>
            Отмена
          </Button>,
          <Button
            key="save"
            type="primary"
            size="large"
            onClick={handleSaveVehicle}
            className="!font-semibold !shadow-none"
          >
            Сохранить
          </Button>,
        ]}
      >
        <div className="space-y-4 py-2">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-[var(--ink-secondary)] mb-1.5">
                Марка и модель
              </label>
              <Input
                size="large"
                value={draft.name}
                onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                placeholder="Lada Granta"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[var(--ink-secondary)] mb-1.5">
                Год выпуска
              </label>
              <InputNumber
                size="large"
                min={1980}
                max={2030}
                className="!w-full tabular-nums-clean"
                value={draft.year}
                onChange={(val) => setDraft({ ...draft, year: Number(val) || 2022 })}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[var(--ink-secondary)] mb-1.5">
                Кузов
              </label>
              <Select
                size="large"
                className="!w-full"
                value={draft.bodyType}
                onChange={(val) => setDraft({ ...draft, bodyType: val })}
                options={[
                  { value: 'Седан', label: 'Седан' },
                  { value: 'Лифтбек', label: 'Лифтбек' },
                ]}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[var(--ink-secondary)] mb-1.5">
                Топливо
              </label>
              <Select
                size="large"
                className="!w-full"
                value={draft.fuelType}
                onChange={(val) => setDraft({ ...draft, fuelType: val })}
                options={[
                  { value: 'АИ-92', label: 'АИ-92' },
                  { value: 'АИ-95', label: 'АИ-95' },
                  { value: 'АИ-98', label: 'АИ-98' },
                  { value: 'Метан / Пропан', label: 'Метан / Пропан' },
                ]}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[var(--ink-secondary)] mb-1.5">
                Госномер
              </label>
              <Input
                size="large"
                value={draft.plate}
                onChange={(e) => setDraft({ ...draft, plate: e.target.value })}
                placeholder="А 123 ВС 77"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[var(--ink-secondary)] mb-1.5">
                Стартовый пробег (км)
              </label>
              <InputNumber
                size="large"
                min={0}
                step={500}
                className="!w-full tabular-nums-clean"
                value={draft.initialOdometer}
                onChange={(val) =>
                  setDraft({ ...draft, initialOdometer: Math.max(0, Number(val) || 0) })
                }
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[var(--ink-secondary)] mb-1.5">
                Прошлое ТО (км)
              </label>
              <InputNumber
                size="large"
                min={0}
                step={500}
                className="!w-full tabular-nums-clean"
                value={draft.lastServiceOdometer}
                onChange={(val) =>
                  setDraft({ ...draft, lastServiceOdometer: Math.max(0, Number(val) || 0) })
                }
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[var(--ink-secondary)] mb-1.5">
                Интервал ТО (км)
              </label>
              <InputNumber
                size="large"
                min={1000}
                step={1000}
                className="!w-full tabular-nums-clean"
                value={draft.serviceIntervalKm}
                onChange={(val) =>
                  setDraft({ ...draft, serviceIntervalKm: Math.max(1000, Number(val) || 10000) })
                }
              />
            </div>
          </div>
        </div>
      </Modal>

      {/* Add Service Record Modal */}
      <Modal
        open={serviceModalOpen}
        onCancel={() => setServiceModalOpen(false)}
        title="Добавить запись обслуживания"
        footer={[
          <Button key="cancel" size="large" onClick={() => setServiceModalOpen(false)}>
            Отмена
          </Button>,
          <Button
            key="add"
            type="primary"
            size="large"
            disabled={!srvTitle.trim()}
            onClick={handleAddServiceRecord}
            className="!font-semibold !shadow-none"
          >
            Добавить
          </Button>,
        ]}
      >
        <div className="space-y-4 py-2">
          <div>
            <label className="block text-xs font-semibold text-[var(--ink-secondary)] mb-1.5">
              Что сделано
            </label>
            <Input
              size="large"
              value={srvTitle}
              onChange={(e) => setSrvTitle(e.target.value)}
              placeholder="Например: Замена масла, мойка, колодки"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[var(--ink-secondary)] mb-1.5">
                Дата
              </label>
              <Input
                size="large"
                type="date"
                value={srvDate}
                onChange={(e) => setSrvDate(e.target.value)}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[var(--ink-secondary)] mb-1.5">
                Пробег (км)
              </label>
              <InputNumber
                size="large"
                min={0}
                step={100}
                className="!w-full tabular-nums-clean"
                value={srvMileage}
                onChange={(val) => setSrvMileage(Math.max(0, Number(val) || 0))}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[var(--ink-secondary)] mb-1.5">
                Стоимость (₽)
              </label>
              <InputNumber
                size="large"
                min={0}
                step={100}
                className="!w-full tabular-nums-clean"
                value={srvCost}
                onChange={(val) => setSrvCost(Math.max(0, Number(val) || 0))}
              />
            </div>
          </div>
        </div>
      </Modal>
    </div>
  );
}
