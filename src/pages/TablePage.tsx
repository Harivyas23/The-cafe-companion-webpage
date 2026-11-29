import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  CheckCircle2,
  Clock,
  Coffee,
  Plus,
  QrCode,
  ShoppingBag,
  Utensils,
} from 'lucide-react';
import { AppShell, type PatronTab } from '../components/AppShell';
import { CheckoutModal, formatCustomizationSummary } from '../components/CheckoutModal';
import { CustomizeItemSheet } from '../components/CustomizeItemSheet';
import { DwellCompanionPanel } from '../components/DwellCompanionPanel';
import { SommelierPanel } from '../components/SommelierPanel';
import { CAFE_TABLES, MENU_ITEMS } from '../data/cafeSeed';
import {
  completeDwellSession,
  createTableOrder,
  redeemDwellVoucher,
  startDwellSession,
  triggerDwellNudge,
} from '../lib/cafeStore';
import { clampTableId, formatInr } from '../lib/sanitize';
import type {
  CafeOrder,
  CartItem,
  DwellSession,
  MenuCategory,
  MenuItem,
  OrderStatus,
  UpiAppOption,
} from '../types/cafe';

interface TablePageProps {
  orders: CafeOrder[];
  sessions: DwellSession[];
}

const CATEGORIES: ('All' | MenuCategory)[] = [
  'All',
  'Signature Brews',
  'Filter & Pour-Over',
  'Cold Craft',
  'Artisanal Bakes',
];

const ORDER_STEPS: { key: OrderStatus; label: string }[] = [
  { key: 'queued', label: 'Queued' },
  { key: 'brewing', label: 'Brewing' },
  { key: 'ready', label: 'Ready at Bar' },
];

export function TablePage({ orders, sessions }: TablePageProps) {
  const { id } = useParams();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const tableId = clampTableId(id);

  const rawTab = searchParams.get('tab');
  const activeTab: PatronTab =
    rawTab === 'session' || rawTab === 'sommelier' ? rawTab : 'order';

  const [selectedCategory, setSelectedCategory] = useState<'All' | MenuCategory>('All');
  const [customizingItem, setCustomizingItem] = useState<MenuItem | null>(null);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [submittingOrder, setSubmittingOrder] = useState(false);
  const [sessionBusy, setSessionBusy] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const tableInfo = useMemo(
    () => CAFE_TABLES.find((t) => t.id === tableId) ?? CAFE_TABLES[3],
    [tableId]
  );

  const activeSession = useMemo(
    () => sessions.find((s) => s.tableId === tableId && s.status !== 'completed') ?? null,
    [sessions, tableId]
  );

  const tableOrders = useMemo(
    () => orders.filter((o) => o.tableId === tableId).slice(0, 3),
    [orders, tableId]
  );

  const filteredMenu = useMemo(
    () =>
      selectedCategory === 'All'
        ? MENU_ITEMS
        : MENU_ITEMS.filter((item) => item.category === selectedCategory),
    [selectedCategory]
  );

  const cartCount = cart.reduce((sum, i) => sum + i.qty, 0);
  const cartSubtotal = cart.reduce((sum, i) => sum + i.unitPriceInr * i.qty, 0);

  const voucherUnlocked = Boolean(
    activeSession && activeSession.voucherIssued && !activeSession.voucherRedeemed
  );

  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => setToastMessage(null), 4500);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  const setTab = (next: PatronTab) => {
    if (next === 'radar') {
      navigate('/');
      return;
    }
    if (next === 'order') {
      setSearchParams({});
    } else {
      setSearchParams({ tab: next });
    }
  };

  const handleAddToCart = (newItem: CartItem) => {
    setCart((prev) => {
      const existing = prev.find((i) => i.cartKey === newItem.cartKey);
      if (existing) {
        return prev.map((i) =>
          i.cartKey === newItem.cartKey ? { ...i, qty: Math.min(10, i.qty + newItem.qty) } : i
        );
      }
      return [...prev, newItem];
    });
    setToastMessage(`Added ${newItem.qty}× ${newItem.name} to Table ${tableId} tray.`);
  };

  const handleUpdateQty = (cartKey: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((i) => (i.cartKey === cartKey ? { ...i, qty: i.qty + delta } : i))
        .filter((i) => i.qty > 0)
    );
  };

  const handleRemoveItem = (cartKey: string) => {
    setCart((prev) => prev.filter((i) => i.cartKey !== cartKey));
  };

  const handleConfirmOrder = async (payload: {
    notes: string;
    upiApp: UpiAppOption;
    applyVoucher: boolean;
  }) => {
    setSubmittingOrder(true);
    try {
      const discountAppliedPct = payload.applyVoucher && voucherUnlocked ? 20 : 0;
      const discountInr = Math.round((cartSubtotal * discountAppliedPct) / 100);
      const totalInr = Math.max(40, cartSubtotal - discountInr);
      const voucherCode =
        discountAppliedPct > 0 && activeSession ? activeSession.voucherCode : '';

      const result = await createTableOrder({
        tableId,
        items: cart.map((item) => ({
          itemId: item.itemId,
          name: item.name,
          qty: item.qty,
          unitPriceInr: item.unitPriceInr,
          customizationSummary: formatCustomizationSummary(item),
        })),
        notes: payload.notes,
        subtotalInr: cartSubtotal,
        discountAppliedPct,
        voucherCode,
        totalInr,
        upiApp: payload.upiApp,
      });

      if (discountAppliedPct > 0 && activeSession) {
        await redeemDwellVoucher(activeSession.id);
      }

      setCart([]);
      setCheckoutOpen(false);
      setToastMessage(
        `Order ${result.tokenNumber} sent to Barista KDS for Table ${tableId}.`
      );
    } finally {
      setSubmittingOrder(false);
    }
  };

  const handleStartSession = async () => {
    setSessionBusy(true);
    try {
      await startDwellSession(tableId);
      setToastMessage(`2-Hour Focus Companion started for Table ${tableId}.`);
    } finally {
      setSessionBusy(false);
    }
  };

  const handleFastForward85 = async () => {
    if (!activeSession) return;
    setSessionBusy(true);
    try {
      await triggerDwellNudge(activeSession.id, tableId, 85);
      setToastMessage(
        `85-min milestone reached: 20% Second Sip voucher unlocked & Barista water prompt sent.`
      );
    } finally {
      setSessionBusy(false);
    }
  };

  const handleCompleteSession = async () => {
    if (!activeSession) return;
    setSessionBusy(true);
    try {
      await completeDwellSession(activeSession.id);
      setToastMessage(`Checked out of Table ${tableId}. Thank you for visiting Kilpauk Roastery.`);
    } finally {
      setSessionBusy(false);
    }
  };

  return (
    <AppShell
      activePatronTab={activeTab}
      onSelectPatronTab={setTab}
      tableId={tableId}
      cartCount={cartCount}
      nudgeActive={voucherUnlocked}
    >
      <div className="space-y-6">
        {/* Table QR Context Header Strip */}
        <section className="bg-white border border-[#E6DDD0] rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1 min-w-0">
            <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs text-[#6A5B50]">
              <QrCode className="w-3.5 h-3.5 text-[#B85D32] shrink-0" />
              <span>Table QR Connected</span>
              <span aria-hidden="true">·</span>
              <span>{tableInfo.zone}</span>
              <span aria-hidden="true">·</span>
              <span>{tableInfo.hasPlugPoint ? 'Plug at seat' : 'No wall outlet'}</span>
            </div>
            <h1 className="font-serif text-xl sm:text-2xl font-semibold text-[#1F1814]">
              Table {tableId} · Skip the Counter Line
            </h1>
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto shrink-0">
            <label htmlFor="table-switcher" className="text-xs text-[#6A5B50] whitespace-nowrap shrink-0">
              Table
            </label>
            <select
              id="table-switcher"
              value={tableId}
              onChange={(e) => navigate(`/table/${e.target.value}`)}
              className="flex-1 sm:flex-none min-h-[44px] px-3 rounded-xl bg-[#FBF8F3] border border-[#D8CBB9] text-sm font-medium text-[#1F1814] focus:outline-none focus:border-[#B85D32]"
            >
              {CAFE_TABLES.map((t) => (
                <option key={t.id} value={t.id}>
                  Table {t.id} ({t.zone})
                </option>
              ))}
            </select>
          </div>
        </section>

        {/* Feedback Toast */}
        {toastMessage && (
          <div
            role="status"
            className="rounded-xl bg-[#1F1814] text-white px-4 py-3 text-xs sm:text-sm flex items-center justify-between gap-3"
          >
            <span>{toastMessage}</span>
            <button
              type="button"
              onClick={() => setToastMessage(null)}
              className="text-xs text-[#E5C6B3] hover:text-white shrink-0 font-semibold"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* TAB 1: SKIP-THE-QUEUE TABLE QR MENU */}
        {activeTab === 'order' && (
          <div className="space-y-6">
            {/* Live Order Status Tracker for this table */}
            {tableOrders.length > 0 && (
              <section className="space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="font-serif text-lg font-semibold text-[#1F1814]">
                    Live Orders for Table {tableId}
                  </h2>
                  <span className="text-xs text-[#6A5B50]">Synced live with Barista KDS</span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {tableOrders.map((order) => {
                    const currentIdx = ORDER_STEPS.findIndex((s) => s.key === order.status);
                    return (
                      <div
                        key={order.id}
                        className="bg-white border border-[#E6DDD0] rounded-2xl p-4 space-y-3"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-sm font-semibold text-[#1F1814]">
                              {order.tokenNumber}
                            </span>
                            <span aria-hidden="true" className="text-[#C9B9A6]">·</span>
                            <span className="text-xs text-[#6A5B50]">
                              {order.items.reduce((s, i) => s + i.qty, 0)} item(s)
                            </span>
                          </div>
                          <span className="font-mono text-xs font-semibold text-[#1F1814] tabular-nums">
                            {formatInr(order.totalInr)}
                          </span>
                        </div>

                        <p className="text-xs text-[#4B3B32] line-clamp-2">
                          {order.items.map((i) => `${i.qty}× ${i.name}`).join(', ')}
                        </p>

                        {/* 3-Step Order Progress */}
                        <div className="grid grid-cols-3 gap-1.5 pt-1">
                          {ORDER_STEPS.map((step, idx) => {
                            const reached = idx <= currentIdx;
                            const isCurrent = idx === currentIdx;
                            return (
                              <div key={step.key} className="space-y-1">
                                <div
                                  className={`h-1.5 rounded-full transition-colors ${
                                    reached
                                      ? step.key === 'ready'
                                        ? 'bg-[#1D6A4A]'
                                        : 'bg-[#B85D32]'
                                      : 'bg-[#EFE7DB]'
                                  }`}
                                />
                                <p
                                  className={`text-[11px] font-medium ${
                                    isCurrent
                                      ? 'text-[#1F1814] font-semibold'
                                      : reached
                                        ? 'text-[#6A5B50]'
                                        : 'text-[#A29387]'
                                  }`}
                                >
                                  {step.label}
                                </p>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            )}

            {/* 20% Second Sip Voucher Callout if unlocked */}
            {voucherUnlocked && activeSession && (
              <div className="rounded-2xl bg-[#EBF7F1] border border-[#C5E6D5] p-4 flex items-center justify-between gap-3">
                <div className="space-y-0.5">
                  <p className="text-xs font-semibold text-[#1D6A4A]">
                    20% Second Sip Voucher Active ({activeSession.voucherCode})
                  </p>
                  <p className="text-xs text-[#345444]">
                    Automatically ready in your Table {tableId} tray on checkout.
                  </p>
                </div>
                <CheckCircle2 className="w-5 h-5 text-[#1D6A4A] shrink-0" />
              </div>
            )}

            {/* Category Filter Buttons */}
            <div
              role="tablist"
              aria-label="Menu categories"
              className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1"
            >
              {CATEGORIES.map((category) => {
                const active = selectedCategory === category;
                return (
                  <button
                    key={category}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setSelectedCategory(category)}
                    className={`min-h-[44px] px-4 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-colors border ${
                      active
                        ? 'bg-[#1F1814] border-[#1F1814] text-white'
                        : 'bg-white border-[#E6DDD0] text-[#4B3B32] hover:border-[#C9B9A6]'
                    }`}
                  >
                    {category}
                  </button>
                );
              })}
            </div>

            {/* Menu Grid — 1 col mobile, 2 cols tablet, 3 cols laptop/desktop */}
            <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredMenu.map((item) => (
                <article
                  key={item.id}
                  className="bg-white border border-[#E6DDD0] rounded-2xl overflow-hidden flex flex-col justify-between min-w-0"
                >
                  <div>
                    {item.imageUrl ? (
                      <div className="aspect-[16/10] w-full bg-[#EFE7DB] overflow-hidden">
                        <img
                          src={item.imageUrl}
                          alt={item.name}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      </div>
                    ) : (
                      <div className="h-24 w-full bg-gradient-to-br from-[#F4EFE6] to-[#EAE0D2] px-4 sm:px-5 flex items-center justify-between gap-2 border-b border-[#EFE7DB]">
                        <span className="text-xs font-medium text-[#6A5B50] truncate">
                          {item.category} · {item.originNote}
                        </span>
                        {item.customizable ? (
                          <Coffee className="w-5 h-5 text-[#B85D32]/70 shrink-0" />
                        ) : (
                          <Utensils className="w-5 h-5 text-[#B85D32]/70 shrink-0" />
                        )}
                      </div>
                    )}

                    <div className="p-4 sm:p-5 space-y-2">
                      <div className="flex items-start justify-between gap-3">
                        <h3 className="font-serif text-base sm:text-lg font-semibold text-[#1F1814] leading-snug">
                          {item.name}
                        </h3>
                        <span className="font-mono text-sm font-semibold text-[#1F1814] tabular-nums shrink-0 pt-0.5">
                          {formatInr(item.priceInr)}
                        </span>
                      </div>

                      <p className="text-xs text-[#6A5B50]">
                        {item.originNote} · {item.servingSize} · {item.dietary.join(' / ')}
                      </p>

                      <p className="text-sm text-[#4B3B32] leading-relaxed">{item.description}</p>
                    </div>
                  </div>

                  <div className="px-4 sm:px-5 pb-4 pt-1 flex items-center justify-between gap-3">
                    <span className="text-xs text-[#6A5B50] truncate min-w-0">
                      {item.customizable ? 'Custom milk, roast & sugar' : 'Served warm to table'}
                    </span>
                    <button
                      type="button"
                      onClick={() => setCustomizingItem(item)}
                      className="min-h-[44px] px-4 rounded-xl bg-[#FBF8F3] hover:bg-[#FDF6EE] border border-[#D8CBB9] hover:border-[#B85D32] text-xs font-semibold text-[#1F1814] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
                    >
                      <Plus className="w-3.5 h-3.5 text-[#B85D32]" />
                      <span>{item.customizable ? 'Customize' : 'Add'}</span>
                    </button>
                  </div>
                </article>
              ))}
            </section>

            {/* Quick CTA to Start 2-Hour Dwell Companion if not started */}
            {!activeSession && (
              <section className="rounded-2xl bg-[#F4EFE6] border border-[#E6DDD0] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1">
                  <p className="text-sm font-semibold text-[#1F1814]">
                    Working from Table {tableId}?
                  </p>
                  <p className="text-xs text-[#6A5B50]">
                    Start your gentle 2-hour focus timer to unlock a 20% Second Sip voucher at 85
                    minutes.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setTab('session')}
                  className="min-h-[44px] px-4 rounded-xl bg-white border border-[#D8CBB9] text-xs font-semibold text-[#1F1814] inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 hover:border-[#B85D32] transition-colors"
                >
                  <Clock className="w-4 h-4 text-[#B85D32]" />
                  <span>Open Focus Session</span>
                </button>
              </section>
            )}
          </div>
        )}

        {/* TAB 2: 2-HOUR DWELL-TIME & FOCUS COMPANION */}
        {activeTab === 'session' && (
          <DwellCompanionPanel
            tableId={tableId}
            session={activeSession}
            busy={sessionBusy}
            onStartSession={handleStartSession}
            onFastForward85={handleFastForward85}
            onApplyVoucherAndOrder={() => setTab('order')}
            onCompleteSession={handleCompleteSession}
          />
        )}

        {/* TAB 3: LIVE AI COFFEE & FOOD SOMMELIER (GEMINI 2.5 FLASH) */}
        {activeTab === 'sommelier' && (
          <SommelierPanel
            tableId={tableId}
            onSelectMenuItem={(menuItem) => {
              setTab('order');
              setCustomizingItem(menuItem);
            }}
          />
        )}
      </div>

      {/* Floating Cart Action Bar when items are in tray */}
      {activeTab === 'order' && cartCount > 0 && (
        <div className="fixed bottom-[4.5rem] md:bottom-6 left-4 right-4 z-30 flex justify-center pointer-events-none">
          <button
            type="button"
            onClick={() => setCheckoutOpen(true)}
            className="pointer-events-auto w-full max-w-md min-h-[52px] px-4 sm:px-5 rounded-2xl bg-[#1F1814] hover:bg-[#312620] text-white shadow-lg flex items-center justify-between gap-3 transition-colors"
          >
            <div className="flex items-center gap-2 text-sm font-semibold min-w-0">
              <ShoppingBag className="w-4 h-4 text-[#E5A680] shrink-0" />
              <span className="truncate">
                {cartCount} item{cartCount > 1 ? 's' : ''} · Table {tableId} Tray
              </span>
            </div>
            <span className="font-mono text-sm font-semibold tabular-nums whitespace-nowrap shrink-0">
              {formatInr(cartSubtotal)} →
            </span>
          </button>
        </div>
      )}

      {/* Brew Customization Bottom Sheet */}
      {customizingItem && (
        <CustomizeItemSheet
          item={customizingItem}
          tableId={tableId}
          onClose={() => setCustomizingItem(null)}
          onAddToCart={handleAddToCart}
        />
      )}

      {/* Simulated UPI Checkout & Confirmation Modal */}
      {checkoutOpen && (
        <CheckoutModal
          tableId={tableId}
          cart={cart}
          activeSession={activeSession}
          submitting={submittingOrder}
          onUpdateQty={handleUpdateQty}
          onRemoveItem={handleRemoveItem}
          onClose={() => setCheckoutOpen(false)}
          onConfirmOrder={handleConfirmOrder}
        />
      )}
    </AppShell>
  );
}
