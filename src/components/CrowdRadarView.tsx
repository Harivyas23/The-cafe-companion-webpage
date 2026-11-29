import { ArrowRight, Plug, Volume2, Wifi, Clock, QrCode } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { CAFE_LOCATION, CAFE_TABLES, HERO_IMAGE_URL } from '../data/cafeSeed';
import type { CrowdLevel, CrowdStatus, DwellSession } from '../types/cafe';

interface CrowdRadarViewProps {
  crowd: CrowdStatus;
  sessions: DwellSession[];
  activeTableId?: number;
  onSelectTable?: (tableId: number) => void;
}

const LEVEL_META: Record<
  CrowdLevel,
  {
    label: string;
    headline: string;
    summary: string;
    barClass: string;
    textClass: string;
    surfaceClass: string;
  }
> = {
  green: {
    label: 'Green · Calm',
    headline: 'Plenty of sunlit seats open',
    summary: 'Zero counter rush. Plug-point window bar seats are open right now.',
    barClass: 'bg-[#1D6A4A]',
    textClass: 'text-[#1D6A4A]',
    surfaceClass: 'bg-[#EBF7F1] border-[#C5E6D5]',
  },
  yellow: {
    label: 'Yellow · Steady Buzz',
    headline: 'Comfortable crowd, order ahead',
    summary: 'Focus Nook & Window Bar are filling up. Scan your table QR to skip the counter.',
    barClass: 'bg-[#B4690E]',
    textClass: 'text-[#8C4F08]',
    surfaceClass: 'bg-[#FEF6E7] border-[#F3DCAB]',
  },
  red: {
    label: 'Red · Peak Rush',
    headline: 'Counter queue building — use Table QR',
    summary: 'High footfall right now. Grab any open spot and send brews straight to the bar.',
    barClass: 'bg-[#A32929]',
    textClass: 'text-[#A32929]',
    surfaceClass: 'bg-[#FDF0EF] border-[#F2C7C4]',
  },
};

export function CrowdRadarView({
  crowd,
  sessions,
  activeTableId = 4,
  onSelectTable,
}: CrowdRadarViewProps) {
  const navigate = useNavigate();
  const meta = LEVEL_META[crowd.level];

  const occupiedTableIds = new Set(
    sessions.filter((s) => s.status !== 'completed').map((s) => s.tableId)
  );
  const nudgedTableIds = new Set(
    sessions.filter((s) => s.status === 'nudged').map((s) => s.tableId)
  );

  const openTable = (id: number) => {
    if (onSelectTable) {
      onSelectTable(id);
    } else {
      navigate(`/table/${id}`);
    }
  };

  return (
    <div className="space-y-6 sm:space-y-8">
      {/* Editorial Hero with Measured Dark Scrim + Single Dominant CTA */}
      <section className="relative overflow-hidden rounded-2xl sm:rounded-3xl bg-[#1F1814] min-h-[290px] sm:min-h-[350px] lg:min-h-[390px] flex flex-col justify-end">
        <img
          src={HERO_IMAGE_URL}
          alt="Sunlit interior of Kilpauk Roastery in Chennai with teakwood work tables and copper espresso bar"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover object-center"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#1F1814]/90 via-[#1F1814]/50 to-[#1F1814]/15" />

        <div className="relative z-10 p-5 sm:p-8 max-w-2xl space-y-3 sm:space-y-4">
          <p className="text-xs font-medium tracking-wide text-[#EBDCD0]">
            {CAFE_LOCATION} · Live Workspace & Brew Radar
          </p>
          <h1 className="font-serif text-2xl sm:text-4xl font-semibold text-white leading-tight">
            {meta.headline}
          </h1>
          <p className="text-sm sm:text-base text-[#EAE0D7] leading-relaxed max-w-xl">
            {meta.summary}
          </p>
          <div className="pt-1 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => openTable(activeTableId)}
              className="w-full sm:w-auto min-h-[48px] px-5 rounded-xl bg-[#B85D32] hover:bg-[#9A4A24] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
            >
              <QrCode className="w-4 h-4 shrink-0" />
              <span>Order at Table {activeTableId}</span>
              <ArrowRight className="w-4 h-4 shrink-0" />
            </button>
          </div>
        </div>
      </section>

      {/* Traffic-Light Busyness Meter + 4 Workspace Readiness Metrics */}
      <section className="space-y-4 sm:space-y-5">
        <div className={`rounded-2xl border p-4 sm:p-5 ${meta.surfaceClass}`}>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1 min-w-0">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs font-semibold">
                <span className={meta.textClass}>{meta.label}</span>
                <span aria-hidden="true" className="text-[#8E7D70]">·</span>
                <span className="font-mono tabular-nums text-[#4B3B32]">
                  {crowd.occupancyPct}% seats occupied
                </span>
              </div>
              <p className="text-xs sm:text-sm text-[#4B3B32]">
                Traffic-light floor meter synced live from Kilpauk Roastery operations.
              </p>
            </div>
            {/* Accessible 3-step traffic-light scale (color + explicit labels) */}
            <div className="grid grid-cols-3 gap-1.5 w-full sm:w-56 shrink-0" aria-label="Busyness level">
              {(['green', 'yellow', 'red'] as CrowdLevel[]).map((tier) => {
                const active = crowd.level === tier;
                const label = tier === 'green' ? 'Calm' : tier === 'yellow' ? 'Steady' : 'Peak';
                return (
                  <div
                    key={tier}
                    className={`rounded-lg px-2 py-1.5 text-center text-xs font-semibold transition-opacity ${
                      active
                        ? `${LEVEL_META[tier].barClass} text-white`
                        : 'bg-white/75 text-[#6A5B50]'
                    }`}
                  >
                    {label}
                  </div>
                );
              })}
            </div>
          </div>
          {/* Occupancy Progress Bar */}
          <div className="mt-4 h-2 w-full rounded-full bg-white/80 overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-300 ${meta.barClass}`}
              style={{ width: `${Math.min(100, Math.max(8, crowd.occupancyPct))}%` }}
            />
          </div>
        </div>

        {/* 4-Column Crisp Metric Strip — 2x2 on mobile, 4-col on tablet/desktop */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
          <div className="bg-white border border-[#E6DDD0] rounded-2xl p-3.5 sm:p-4 flex flex-col justify-between gap-2 min-w-0">
            <div className="flex items-center justify-between gap-1 text-xs text-[#6A5B50]">
              <span className="truncate">Counter Wait</span>
              <Clock className="w-4 h-4 text-[#8E7D70] shrink-0" />
            </div>
            <p className="font-mono text-xl sm:text-2xl font-semibold text-[#1F1814] tabular-nums">
              {crowd.estimatedWaitMins} min
            </p>
            <p className="text-[11px] sm:text-xs text-[#6A5B50] truncate">0 min via Table QR</p>
          </div>

          <div className="bg-white border border-[#E6DDD0] rounded-2xl p-3.5 sm:p-4 flex flex-col justify-between gap-2 min-w-0">
            <div className="flex items-center justify-between gap-1 text-xs text-[#6A5B50]">
              <span className="truncate">Plug Points</span>
              <Plug className="w-4 h-4 text-[#8E7D70] shrink-0" />
            </div>
            <p className="font-mono text-xl sm:text-2xl font-semibold text-[#1F1814] tabular-nums">
              {crowd.openPlugPoints}
              <span className="text-sm font-normal text-[#6A5B50]">/{crowd.totalPlugPoints}</span>
            </p>
            <p className="text-[11px] sm:text-xs text-[#6A5B50] truncate">Window & Focus Nook</p>
          </div>

          <div className="bg-white border border-[#E6DDD0] rounded-2xl p-3.5 sm:p-4 flex flex-col justify-between gap-2 min-w-0">
            <div className="flex items-center justify-between gap-1 text-xs text-[#6A5B50]">
              <span className="truncate">Fiber Wi-Fi</span>
              <Wifi className="w-4 h-4 text-[#8E7D70] shrink-0" />
            </div>
            <p className="font-mono text-xl sm:text-2xl font-semibold text-[#1F1814] tabular-nums">
              {crowd.wifiMbps}{' '}
              <span className="text-xs sm:text-sm font-normal text-[#6A5B50]">Mbps</span>
            </p>
            <p className="text-[11px] sm:text-xs text-[#6A5B50] truncate">Video-call ready</p>
          </div>

          <div className="bg-white border border-[#E6DDD0] rounded-2xl p-3.5 sm:p-4 flex flex-col justify-between gap-2 min-w-0">
            <div className="flex items-center justify-between gap-1 text-xs text-[#6A5B50]">
              <span className="truncate">Ambient Sound</span>
              <Volume2 className="w-4 h-4 text-[#8E7D70] shrink-0" />
            </div>
            <p className="font-mono text-xl sm:text-2xl font-semibold text-[#1F1814] tabular-nums">
              {crowd.noiseDb}{' '}
              <span className="text-xs sm:text-sm font-normal text-[#6A5B50]">dB</span>
            </p>
            <p className="text-[11px] sm:text-xs text-[#6A5B50] truncate">
              {crowd.noiseLevel} acoustic hum
            </p>
          </div>
        </div>
      </section>

      {/* Interactive Table QR Directory (Tables 1-12) */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-1.5">
          <div>
            <h2 className="font-serif text-xl sm:text-2xl font-semibold text-[#1F1814]">
              Pick a Table or Simulate QR Scan
            </h2>
            <p className="text-xs sm:text-sm text-[#6A5B50] mt-0.5">
              Tap any table to jump directly into its QR ordering & 2-hour dwell companion.
            </p>
          </div>
          <p className="text-xs text-[#6A5B50] font-mono tabular-nums shrink-0">
            {12 - occupiedTableIds.size} of 12 open
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
          {CAFE_TABLES.map((table) => {
            const isOccupied = occupiedTableIds.has(table.id);
            const isNudged = nudgedTableIds.has(table.id);
            const isSelected = table.id === activeTableId;
            return (
              <button
                key={table.id}
                type="button"
                onClick={() => openTable(table.id)}
                className={`text-left min-h-[84px] min-w-0 p-3.5 sm:p-4 rounded-2xl border transition-colors flex flex-col justify-between ${
                  isSelected
                    ? 'bg-[#FDF6EE] border-[#B85D32]'
                    : 'bg-white border-[#E6DDD0] hover:border-[#C9B9A6]'
                }`}
              >
                <div className="flex items-center justify-between gap-2 w-full">
                  <span className="font-serif text-sm sm:text-base font-semibold text-[#1F1814] truncate">
                    {table.label}
                  </span>
                  <span className="font-mono text-xs text-[#6A5B50] tabular-nums shrink-0">
                    {table.seats}p
                  </span>
                </div>
                <div className="mt-2 space-y-0.5 min-w-0 w-full">
                  <p className="text-[11px] sm:text-xs text-[#6A5B50] truncate">
                    {table.zone} · {table.hasPlugPoint ? 'Plug' : 'No plug'}
                  </p>
                  <p
                    className={`text-[11px] sm:text-xs font-medium truncate ${
                      isNudged
                        ? 'text-[#B85D32]'
                        : isOccupied
                          ? 'text-[#8C4F08]'
                          : 'text-[#1D6A4A]'
                    }`}
                  >
                    {isNudged
                      ? '85m+ Refill Nudge'
                      : isOccupied
                        ? 'Session Active'
                        : 'Open · Tap QR'}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
