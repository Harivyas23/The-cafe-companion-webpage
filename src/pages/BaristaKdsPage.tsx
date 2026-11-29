import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Clock, Coffee, Droplets, Flame, QrCode } from 'lucide-react';
import { AppShell } from '../components/AppShell';
import { markWaterRefillServed, updateOrderStatus } from '../lib/cafeStore';
import { formatInr } from '../lib/sanitize';
import type { CafeOrder, DwellSession } from '../types/cafe';

interface BaristaKdsPageProps {
  orders: CafeOrder[];
  sessions: DwellSession[];
}

function formatAgeMins(createdAtMs: number): string {
  const diffMins = Math.max(0, Math.floor((Date.now() - createdAtMs) / 60000));
  return diffMins === 0 ? 'Just now' : `${diffMins}m ago`;
}

export function BaristaKdsPage({ orders, sessions }: BaristaKdsPageProps) {
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const queuedOrders = orders.filter((o) => o.status === 'queued');
  const brewingOrders = orders.filter((o) => o.status === 'brewing');
  const readyOrders = orders.filter((o) => o.status === 'ready').slice(0, 8);

  const pendingWaterNudges = sessions.filter(
    (s) => s.waterRefillPrompted && !s.waterRefillServed && s.status !== 'completed'
  );
  const servedWaterNudges = sessions
    .filter((s) => s.waterRefillServed && s.status !== 'completed')
    .slice(0, 4);

  const handleAdvanceStatus = async (order: CafeOrder, nextStatus: 'brewing' | 'ready') => {
    setBusyId(order.id);
    try {
      await updateOrderStatus(order.id, nextStatus);
      setFeedback(
        nextStatus === 'brewing'
          ? `${order.tokenNumber} (Table ${order.tableId}) moved to Brewing.`
          : `${order.tokenNumber} (Table ${order.tableId}) marked Ready — patron notified live.`
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleServeWater = async (session: DwellSession) => {
    setBusyId(session.id);
    try {
      await markWaterRefillServed(session.id);
      setFeedback(`Complimentary chilled water logged as served for Table ${session.tableId}.`);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <AppShell isWideWorkspace>
      <div className="space-y-6">
        {/* Top KDS Header & Live Queue Counters */}
        <section className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#E6DDD0] pb-5">
          <div className="space-y-1">
            <p className="text-xs font-medium text-[#6A5B50]">
              Kilpauk Roastery Bar Station · Cloud Firestore Real-Time KDS
            </p>
            <h1 className="font-serif text-3xl font-semibold text-[#1F1814]">
              Barista Kitchen Display System
            </h1>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center gap-3 text-xs w-full md:w-auto">
            <div className="grid grid-cols-3 sm:flex items-center gap-2 sm:gap-3 bg-white sm:bg-transparent border sm:border-0 border-[#E6DDD0] rounded-xl p-2.5 sm:p-0 text-center sm:text-left">
              <div className="font-mono tabular-nums">
                <span className="text-[#6A5B50] block sm:inline">Queued </span>
                <span className="font-semibold text-[#1F1814]">{queuedOrders.length}</span>
              </div>
              <span aria-hidden="true" className="hidden sm:inline text-[#D8CBB9]">·</span>
              <div className="font-mono tabular-nums">
                <span className="text-[#6A5B50] block sm:inline">Brewing </span>
                <span className="font-semibold text-[#B85D32]">{brewingOrders.length}</span>
              </div>
              <span aria-hidden="true" className="hidden sm:inline text-[#D8CBB9]">·</span>
              <div className="font-mono tabular-nums">
                <span className="text-[#6A5B50] block sm:inline">Water </span>
                <span className="font-semibold text-[#1D6A4A]">{pendingWaterNudges.length}</span>
              </div>
            </div>
            <Link
              to="/table/4"
              className="w-full sm:w-auto min-h-[42px] px-3.5 rounded-xl bg-white border border-[#D8CBB9] hover:border-[#B85D32] text-xs font-semibold text-[#1F1814] inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors"
            >
              <QrCode className="w-3.5 h-3.5 text-[#B85D32]" />
              <span>Open Table 4</span>
            </Link>
          </div>
        </section>

        {feedback && (
          <div
            role="status"
            className="rounded-xl bg-[#1F1814] text-white px-4 py-3 text-xs sm:text-sm flex items-center justify-between gap-3"
          >
            <span>{feedback}</span>
            <button
              type="button"
              onClick={() => setFeedback(null)}
              className="text-xs font-semibold text-[#E5C6B3] hover:text-white shrink-0"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* 85-Minute Hospitality & Complimentary Water Refill Prompts */}
        <section className="rounded-2xl bg-[#FDF6EE] border border-[#E5C6B3] p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Droplets className="w-5 h-5 text-[#B85D32] shrink-0" />
              <div>
                <h2 className="font-serif text-lg font-semibold text-[#1F1814]">
                  85-Minute Hospitality & Water Refill Prompts
                </h2>
                <p className="text-xs text-[#6A5B50]">
                  Polite dwell-time nudges triggered when a seated guest crosses 85 minutes (20%
                  Second Sip voucher already sent to their phone).
                </p>
              </div>
            </div>
            <span className="font-mono text-xs font-semibold text-[#B85D32] tabular-nums shrink-0">
              {pendingWaterNudges.length} pending
            </span>
          </div>

          {pendingWaterNudges.length === 0 ? (
            <div className="rounded-xl bg-white/80 border border-[#EBD6C8] px-4 py-3 text-xs text-[#6A5B50] flex flex-wrap items-center justify-between gap-2">
              <span>
                No pending water refill prompts. Tip: open Table 4 → Session → tap &ldquo;Demo
                Fast-Forward to 85 min&rdquo; to trigger one live.
              </span>
              {servedWaterNudges.length > 0 && (
                <span className="text-[#1D6A4A] font-medium">
                  {servedWaterNudges.length} served this shift
                </span>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {pendingWaterNudges.map((session) => (
                <div
                  key={session.id}
                  className="bg-white border border-[#E5C6B3] rounded-xl p-4 flex flex-col justify-between gap-3"
                >
                  <div className="space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="font-serif text-base font-semibold text-[#1F1814]">
                        Table {session.tableId}
                      </span>
                      <span className="font-mono text-xs text-[#B85D32] tabular-nums">
                        {Math.max(85, session.elapsedOverrideMins)}m elapsed
                      </span>
                    </div>
                    <p className="text-xs text-[#4B3B32] leading-relaxed">
                      Offer a complimentary chilled water refill and mention their 20% Second Sip
                      code <span className="font-mono font-semibold">{session.voucherCode}</span>.
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={busyId === session.id}
                    onClick={() => void handleServeWater(session)}
                    className="w-full min-h-[44px] rounded-xl bg-[#B85D32] hover:bg-[#9A4A24] disabled:opacity-60 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>
                      {busyId === session.id ? 'Updating...' : 'Mark Water Refill Served'}
                    </span>
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* 3-Column Live KDS Kanban: 1-col mobile, 2-col tablet, 3-col desktop */}
        <section className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5 items-start">
          {/* Column 1: Queued */}
          <div className="bg-white border border-[#E6DDD0] rounded-2xl p-4 space-y-4">
            <div className="flex items-center justify-between border-b border-[#EFE7DB] pb-3">
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-[#8C4F08]" />
                <h2 className="font-serif text-lg font-semibold text-[#1F1814]">1. Queued</h2>
              </div>
              <span className="font-mono text-xs font-semibold text-[#6A5B50] tabular-nums">
                {queuedOrders.length}
              </span>
            </div>

            {queuedOrders.length === 0 ? (
              <p className="text-xs text-[#6A5B50] py-8 text-center">
                No queued tickets. New Table QR orders appear here instantly.
              </p>
            ) : (
              <div className="space-y-3">
                {queuedOrders.map((order) => (
                  <OrderTicketCard
                    key={order.id}
                    order={order}
                    actionLabel="Start Brewing"
                    actionTone="primary"
                    busy={busyId === order.id}
                    onAction={() => void handleAdvanceStatus(order, 'brewing')}
                  />
                ))}
              </div>
            )}
          </div>

          {/* Column 2: Brewing */}
          <div className="bg-white border border-[#E6DDD0] rounded-2xl p-4 space-y-4">
            <div className="flex items-center justify-between border-b border-[#EFE7DB] pb-3">
              <div className="flex items-center gap-2">
                <Flame className="w-4 h-4 text-[#B85D32]" />
                <h2 className="font-serif text-lg font-semibold text-[#1F1814]">2. Brewing</h2>
              </div>
              <span className="font-mono text-xs font-semibold text-[#B85D32] tabular-nums">
                {brewingOrders.length}
              </span>
            </div>

            {brewingOrders.length === 0 ? (
              <p className="text-xs text-[#6A5B50] py-8 text-center">
                No drinks on the espresso bar right now.
              </p>
            ) : (
              <div className="space-y-3">
                {brewingOrders.map((order) => (
                  <OrderTicketCard
                    key={order.id}
                    order={order}
                    actionLabel="Mark Ready at Bar"
                    actionTone="success"
                    busy={busyId === order.id}
                    onAction={() => void handleAdvanceStatus(order, 'ready')}
                  />
                ))}
              </div>
            )}
          </div>

          {/* Column 3: Ready */}
          <div className="bg-white border border-[#E6DDD0] rounded-2xl p-4 space-y-4">
            <div className="flex items-center justify-between border-b border-[#EFE7DB] pb-3">
              <div className="flex items-center gap-2">
                <Coffee className="w-4 h-4 text-[#1D6A4A]" />
                <h2 className="font-serif text-lg font-semibold text-[#1F1814]">3. Ready</h2>
              </div>
              <span className="font-mono text-xs font-semibold text-[#1D6A4A] tabular-nums">
                {readyOrders.length}
              </span>
            </div>

            {readyOrders.length === 0 ? (
              <p className="text-xs text-[#6A5B50] py-8 text-center">
                Completed orders ready for table delivery show here.
              </p>
            ) : (
              <div className="space-y-3">
                {readyOrders.map((order) => (
                  <OrderTicketCard key={order.id} order={order} busy={false} />
                ))}
              </div>
            )}
          </div>
        </section>
      </div>
    </AppShell>
  );
}

function OrderTicketCard({
  order,
  actionLabel,
  actionTone,
  busy,
  onAction,
}: {
  order: CafeOrder;
  actionLabel?: string;
  actionTone?: 'primary' | 'success';
  busy: boolean;
  onAction?: () => void;
}) {
  return (
    <article className="rounded-xl bg-[#FBF8F3] border border-[#E6DDD0] p-4 space-y-3">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="font-mono text-sm font-semibold text-[#1F1814] tabular-nums">
            {order.tokenNumber} · Table {order.tableId}
          </p>
          <p className="text-[11px] text-[#6A5B50]">
            {formatAgeMins(order.createdAtMs)} · {order.upiApp}
          </p>
        </div>
        <span className="font-mono text-xs font-semibold text-[#1F1814] tabular-nums">
          {formatInr(order.totalInr)}
        </span>
      </div>

      <ul className="space-y-2 border-t border-[#EFE7DB] pt-2.5">
        {order.items.map((item, idx) => (
          <li key={`${item.itemId}-${idx}`} className="text-xs">
            <p className="font-semibold text-[#1F1814]">
              {item.qty}× {item.name}
            </p>
            <p className="text-[#6A5B50] mt-0.5">{item.customizationSummary}</p>
          </li>
        ))}
      </ul>

      {order.notes && (
        <p className="text-xs text-[#8C4F08] bg-[#FEF6E7] border border-[#F3DCAB] rounded-lg px-2.5 py-1.5">
          Note: {order.notes}
        </p>
      )}

      {order.discountAppliedPct > 0 && (
        <p className="text-[11px] font-medium text-[#1D6A4A]">
          Second Sip {order.discountAppliedPct}% voucher applied ({order.voucherCode})
        </p>
      )}

      {actionLabel && onAction ? (
        <button
          type="button"
          disabled={busy}
          onClick={onAction}
          className={`w-full min-h-[44px] rounded-xl text-xs font-semibold text-white transition-colors disabled:opacity-60 ${
            actionTone === 'success'
              ? 'bg-[#1D6A4A] hover:bg-[#16543A]'
              : 'bg-[#B85D32] hover:bg-[#9A4A24]'
          }`}
        >
          {busy ? 'Syncing to Table...' : actionLabel}
        </button>
      ) : (
        <p className="text-xs font-semibold text-[#1D6A4A] flex items-center gap-1.5 pt-1">
          <CheckCircle2 className="w-4 h-4" />
          <span>Ready for Table {order.tableId}</span>
        </p>
      )}
    </article>
  );
}
