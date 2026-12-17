import { motion } from 'framer-motion';
import type { LucideIcon } from 'lucide-react';
import { AnimatedNumber } from './AnimatedNumber';
import { EXPO_OUT } from './MotionPrimitives';

interface KpiCardProps {
  title: string;
  value: number;
  decimals?: number;
  suffix?: string;
  subtitle: string;
  icon: LucideIcon;
  tone?: 'default' | 'accent' | 'profit' | 'cost';
  sparkline?: number[];
  index?: number;
  badge?: string;
}

export function KpiCard({
  title,
  value,
  decimals = 0,
  suffix = '',
  subtitle,
  icon: Icon,
  tone = 'default',
  sparkline,
  index = 0,
  badge,
}: KpiCardProps) {
  const toneStyles = {
    default: {
      iconBg: 'bg-[var(--bg-recessed)] text-[var(--ink-primary)]',
      stroke: 'var(--ink-secondary)',
    },
    accent: {
      iconBg: 'bg-[var(--accent-soft)] text-[var(--accent)]',
      stroke: 'var(--accent)',
    },
    profit: {
      iconBg: 'bg-[var(--profit-soft)] text-[var(--profit)]',
      stroke: 'var(--profit)',
    },
    cost: {
      iconBg: 'bg-[var(--cost-soft)] text-[var(--cost)]',
      stroke: 'var(--cost)',
    },
  }[tone];

  const renderSparkline = () => {
    if (!sparkline || sparkline.length < 2) return null;
    const min = Math.min(...sparkline);
    const max = Math.max(...sparkline);
    const range = max - min || 1;
    const width = 88;
    const height = 28;
    const points = sparkline
      .map((val, i) => {
        const x = (i / (sparkline.length - 1)) * width;
        const y = height - ((val - min) / range) * (height - 6) - 3;
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');

    return (
      <svg
        width={width}
        height={height}
        viewBox={`0 0 ${width} ${height}`}
        className="overflow-visible opacity-85"
        aria-hidden="true"
      >
        <polyline
          fill="none"
          stroke={toneStyles.stroke}
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          points={points}
        />
      </svg>
    );
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: 0.4,
        delay: Math.min(index * 0.045, 0.28),
        ease: EXPO_OUT,
      }}
      whileHover={{ y: -2 }}
      className="card-surface rounded-2xl p-4 sm:p-5 flex flex-col justify-between gap-3 group"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <div
            className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${toneStyles.iconBg}`}
          >
            <Icon className="w-[18px] h-[18px]" strokeWidth={2} />
          </div>
          <span className="text-[13px] font-medium text-[var(--ink-secondary)] leading-tight sm:line-clamp-2">
            {title}
          </span>
        </div>
        {badge && (
          <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-[var(--bg-recessed)] text-[var(--ink-secondary)] shrink-0">
            {badge}
          </span>
        )}
      </div>

      <div className="flex items-end justify-between gap-2">
        <div className="min-w-0">
          <div className="text-2xl sm:text-[26px] font-bold tracking-[-0.03em] text-[var(--ink-primary)] leading-none">
            <AnimatedNumber value={value} decimals={decimals} suffix={suffix} />
          </div>
          <p className="text-xs text-[var(--ink-muted)] mt-1.5 leading-snug sm:line-clamp-2">
            {subtitle}
          </p>
        </div>
        {renderSparkline()}
      </div>
    </motion.div>
  );
}
