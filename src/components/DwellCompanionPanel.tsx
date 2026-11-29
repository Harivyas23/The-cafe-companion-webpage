import { useEffect, useState } from 'react';
import { Clock, Coffee, Droplets, FastForward, CheckCircle2, LogOut } from 'lucide-react';
import type { DwellSession } from '../types/cafe';

interface DwellCompanionPanelProps {
  tableId: number;
  session: DwellSession | null;
  busy: boolean;
  onStartSession: () => Promise<void>;
  onFastForward85: () => Promise<void>;
  onApplyVoucherAndOrder: () => void;
  onCompleteSession: () => Promise<void>;
}

const TOTAL_MINUTES = 120;
const NUDGE_MINUTE = 85;

export function DwellCompanionPanel({
  tableId,
  session,
  busy,
  onStartSession,
  onFastForward85,
  onApplyVoucherAndOrder,
  onCompleteSession,
}: DwellCompanionPanelProps) {
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    if (!session || session.status === 'completed') return;
    const interval = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(interval);
  }, [session]);

  const realElapsedSecs = session
    ? Math.max(0, Math.floor((nowMs - session.startedAtMs) / 1000))
    : 0;
  const overrideSecs = session ? session.elapsedOverrideMins * 60 : 0;
  const effectiveElapsedSecs = Math.min(TOTAL_MINUTES * 60, Math.max(realElapsedSecs, overrideSecs));
  const elapsedMins = Math.floor(effectiveElapsedSecs / 60);
  const elapsedRemSecs = effectiveElapsedSecs % 60;
  const remainingMins = Math.max(0, TOTAL_MINUTES - elapsedMins);
  const progressRatio = Math.min(1, effectiveElapsedSecs / (TOTAL_MINUTES * 60));

  // Auto-trigger 85-minute nudge if real clock ever reaches 85 mins while active
  useEffect(() => {
    if (session && session.status === 'active' && elapsedMins >= NUDGE_MINUTE && !busy) {
      void onFastForward85();
    }
  }, [session, elapsedMins, busy, onFastForward85]);

  const radius = 64;
  const circumference = 2 * Math.PI * radius;
  const strokeOffset = circumference * (1 - progressRatio);

  if (!session || session.status === 'completed') {
    return (
      <section className="max-w-xl mx-auto space-y-6">
        <div className="bg-white border border-[#E6DDD0] rounded-3xl p-6 sm:p-8 space-y-5">
          <div className="space-y-2">
            <p className="text-xs font-medium text-[#6A5B50]">
              Table {tableId} · Respectful Workspace Rhythm
            </p>
            <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[#1F1814]">
              2-Hour Focus Companion
            </h2>
            <p className="text-sm text-[#6A5B50] leading-relaxed">
              Check in when you settle into Table {tableId}. We keep seating fair without awkward
              reminders: at 85 minutes, you automatically unlock a{' '}
              <strong className="font-semibold text-[#1F1814]">20% Second Sip</strong> discount and
              our barista brings over complimentary chilled water.
            </p>
          </div>

          <div className="border-t border-[#EFE7DB] pt-4 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div className="flex sm:block items-baseline justify-between gap-2">
              <p className="font-mono font-semibold text-[#1F1814] shrink-0">0 min</p>
              <p className="text-[#6A5B50] sm:mt-0.5 text-right sm:text-left">Table check-in & Wi-Fi focus timer</p>
            </div>
            <div className="flex sm:block items-baseline justify-between gap-2">
              <p className="font-mono font-semibold text-[#B85D32] shrink-0">85 min</p>
              <p className="text-[#6A5B50] sm:mt-0.5 text-right sm:text-left">20% Second Sip + water refill prompt</p>
            </div>
            <div className="flex sm:block items-baseline justify-between gap-2">
              <p className="font-mono font-semibold text-[#1F1814] shrink-0">120 min</p>
              <p className="text-[#6A5B50] sm:mt-0.5 text-right sm:text-left">Gentle wrap-up or refresh</p>
            </div>
          </div>

          <button
            type="button"
            disabled={busy}
            onClick={() => void onStartSession()}
            className="w-full min-h-[48px] rounded-xl bg-[#B85D32] hover:bg-[#9A4A24] disabled:opacity-60 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors"
          >
            <Clock className="w-4 h-4" />
            <span>{busy ? 'Checking in...' : `Start 2-Hour Session at Table ${tableId}`}</span>
          </button>
        </div>
      </section>
    );
  }

  const isNudged = session.status === 'nudged' || session.voucherIssued;

  return (
    <section className="max-w-xl mx-auto space-y-5">
      <div className="bg-white border border-[#E6DDD0] rounded-3xl p-6 sm:p-8 space-y-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs text-[#6A5B50]">
              Table {tableId} · {isNudged ? 'Second Sip Nudge Active' : 'Focus Session Running'}
            </p>
            <h2 className="font-serif text-2xl font-semibold text-[#1F1814] mt-1">
              {isNudged ? 'Time for a refreshing pause' : 'Settled in for deep focus'}
            </h2>
          </div>
          <span className="font-mono text-xs text-[#6A5B50] tabular-nums shrink-0 pt-1">
            {remainingMins}m left
          </span>
        </div>

        {/* Circular SVG Focus Ring */}
        <div className="flex flex-col items-center justify-center py-2">
          <div className="relative w-44 h-44 flex items-center justify-center">
            <svg className="w-44 h-44 -rotate-90" viewBox="0 0 160 160" aria-hidden="true">
              <circle
                cx="80"
                cy="80"
                r={radius}
                fill="none"
                stroke="#EFE7DB"
                strokeWidth="10"
              />
              <circle
                cx="80"
                cy="80"
                r={radius}
                fill="none"
                stroke={isNudged ? '#B85D32' : '#1F1814'}
                strokeWidth="10"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={strokeOffset}
                className="transition-all duration-500"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
              <span className="font-mono text-3xl font-semibold text-[#1F1814] tabular-nums">
                {String(elapsedMins).padStart(2, '0')}:{String(elapsedRemSecs).padStart(2, '0')}
              </span>
              <span className="text-xs text-[#6A5B50] mt-1 font-mono tabular-nums">
                of 120:00 min
              </span>
            </div>
          </div>
        </div>

        {/* 85-Minute Automated Voucher & Water Refill Card */}
        {isNudged ? (
          <div className="rounded-2xl bg-[#FDF6EE] border border-[#E5C6B3] p-5 space-y-4">
            <div className="space-y-1">
              <p className="text-xs font-semibold text-[#B85D32]">
                85-Minute Milestone Unlocked · Voucher {session.voucherCode}
              </p>
              <h3 className="font-serif text-xl font-semibold text-[#1F1814]">
                Enjoy 20% off your Second Sip
              </h3>
              <p className="text-sm text-[#4B3B32] leading-relaxed">
                Staying a little longer? Use your automatic refill voucher on any brew or bake—and
                our bar team has been gently notified to bring chilled water to Table {tableId}.
              </p>
            </div>

            <div className="flex items-center gap-2 text-xs text-[#4B3B32] border-t border-[#EBD6C8] pt-3">
              {session.waterRefillServed ? (
                <>
                  <CheckCircle2 className="w-4 h-4 text-[#1D6A4A] shrink-0" />
                  <span>Complimentary water refill served by Barista</span>
                </>
              ) : (
                <>
                  <Droplets className="w-4 h-4 text-[#B85D32] shrink-0" />
                  <span>Complimentary water prompt sent live to Barista KDS</span>
                </>
              )}
            </div>

            {session.voucherRedeemed ? (
              <p className="text-xs font-semibold text-[#1D6A4A]">
                20% Second Sip voucher already redeemed on your latest order.
              </p>
            ) : (
              <button
                type="button"
                onClick={onApplyVoucherAndOrder}
                className="w-full min-h-[46px] rounded-xl bg-[#B85D32] hover:bg-[#9A4A24] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors"
              >
                <Coffee className="w-4 h-4" />
                <span>Order Second Sip with 20% Off</span>
              </button>
            )}
          </div>
        ) : (
          <div className="rounded-2xl bg-[#FBF8F3] border border-[#E6DDD0] p-4 space-y-3">
            <div className="space-y-1">
              <p className="text-xs font-semibold text-[#1F1814]">Testing Demo Control</p>
              <p className="text-xs text-[#6A5B50] leading-relaxed">
                Jump straight to the 85-minute threshold to unlock the 20% Second Sip voucher and
                trigger the Barista water-refill prompt in Firestore.
              </p>
            </div>
            <button
              type="button"
              disabled={busy}
              onClick={() => void onFastForward85()}
              className="w-full min-h-[44px] rounded-xl bg-[#1F1814] hover:bg-[#332822] disabled:opacity-60 text-white text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors"
            >
              <FastForward className="w-4 h-4" />
              <span>{busy ? 'Triggering 85-min milestone...' : 'Demo Fast-Forward to 85 min'}</span>
            </button>
          </div>
        )}

        {/* Check Out / End Session */}
        <div className="pt-3 border-t border-[#EFE7DB] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-xs text-[#6A5B50]">Leaving Table {tableId}? Free it up on the radar.</p>
          <button
            type="button"
            disabled={busy}
            onClick={() => void onCompleteSession()}
            className="w-full sm:w-auto min-h-[44px] px-4 rounded-xl border border-[#D8CBB9] text-xs font-semibold text-[#4B3B32] hover:bg-[#F4EFE6] inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>End Session</span>
          </button>
        </div>
      </div>
    </section>
  );
}
