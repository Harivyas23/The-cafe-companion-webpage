import { useState } from 'react';
import { CheckCircle2, Minus, Plus, ShieldCheck, Trash2, X } from 'lucide-react';
import { formatInr, sanitizeUserText } from '../lib/sanitize';
import type { CartItem, DwellSession, UpiAppOption } from '../types/cafe';

interface CheckoutModalProps {
  tableId: number;
  cart: CartItem[];
  activeSession: DwellSession | null;
  submitting: boolean;
  onUpdateQty: (cartKey: string, delta: number) => void;
  onRemoveItem: (cartKey: string) => void;
  onClose: () => void;
  onConfirmOrder: (payload: {
    notes: string;
    upiApp: UpiAppOption;
    applyVoucher: boolean;
  }) => Promise<void>;
}

const UPI_APPS: UpiAppOption[] = [
  'GPay (Simulated)',
  'PhonePe (Simulated)',
  'BHIM UPI (Simulated)',
];

export function formatCustomizationSummary(item: CartItem): string {
  if (!item.customizable || !item.customization) return 'Fresh from bakery';
  const parts = [
    item.customization.milk,
    item.customization.roast,
    item.customization.sugar,
    ...item.customization.addons,
  ];
  return parts.join(' · ');
}

export function CheckoutModal({
  tableId,
  cart,
  activeSession,
  submitting,
  onUpdateQty,
  onRemoveItem,
  onClose,
  onConfirmOrder,
}: CheckoutModalProps) {
  const voucherAvailable = Boolean(
    activeSession && activeSession.voucherIssued && !activeSession.voucherRedeemed
  );
  const [applyVoucher, setApplyVoucher] = useState<boolean>(voucherAvailable);
  const [upiApp, setUpiApp] = useState<UpiAppOption>('GPay (Simulated)');
  const [notes, setNotes] = useState<string>('');
  const [showConfirmStep, setShowConfirmStep] = useState<boolean>(false);

  const subtotalInr = cart.reduce((sum, item) => sum + item.unitPriceInr * item.qty, 0);
  const discountPct = voucherAvailable && applyVoucher ? 20 : 0;
  const discountInr = Math.round((subtotalInr * discountPct) / 100);
  const totalInr = Math.max(40, subtotalInr - discountInr);

  const handleSubmitFinal = async () => {
    const cleanNotes = sanitizeUserText(notes, 200);
    await onConfirmOrder({
      notes: cleanNotes,
      upiApp,
      applyVoucher: voucherAvailable && applyVoucher,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#1F1814]/60 backdrop-blur-xs flex items-end sm:items-center justify-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="checkout-modal-title"
    >
      <div className="bg-[#FBF8F3] w-full sm:max-w-lg max-h-[92vh] rounded-t-3xl sm:rounded-3xl border border-[#E6DDD0] flex flex-col overflow-hidden">
        <div className="px-5 pt-3 pb-4 bg-white border-b border-[#E6DDD0]">
          <div className="w-10 h-1 rounded-full bg-[#D8CBB9] mx-auto mb-3 sm:hidden" />
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-[#6A5B50]">Table {tableId} · Skip-the-Queue</p>
              <h3 id="checkout-modal-title" className="font-serif text-xl font-semibold text-[#1F1814]">
                {showConfirmStep ? 'Confirm & Send to Barista' : 'Your Table Tray'}
              </h3>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close tray"
              className="min-h-[44px] min-w-[44px] -mr-2 flex items-center justify-center rounded-xl text-[#6A5B50] hover:bg-[#F4EFE6]"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-5 space-y-5">
          {showConfirmStep ? (
            <div className="space-y-4">
              <div className="bg-white border border-[#E6DDD0] rounded-2xl p-4 space-y-3">
                <p className="text-xs font-semibold text-[#1F1814]">
                  Ready to dispatch to Kilpauk Roastery Barista KDS
                </p>
                <ul className="divide-y divide-[#EFE7DB] text-sm">
                  {cart.map((item) => (
                    <li key={item.cartKey} className="py-2 flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="font-medium text-[#1F1814]">
                          {item.qty}× {item.name}
                        </p>
                        <p className="text-xs text-[#6A5B50] truncate">
                          {formatCustomizationSummary(item)}
                        </p>
                      </div>
                      <span className="font-mono text-xs font-semibold tabular-nums shrink-0">
                        {formatInr(item.unitPriceInr * item.qty)}
                      </span>
                    </li>
                  ))}
                </ul>
                {notes.trim() && (
                  <p className="text-xs text-[#4B3B32] pt-2 border-t border-[#EFE7DB]">
                    Note: {sanitizeUserText(notes, 200)}
                  </p>
                )}
                <div className="pt-2 border-t border-[#EFE7DB] flex items-center justify-between text-sm font-semibold">
                  <span>Total via {upiApp}</span>
                  <span className="font-mono text-base tabular-nums">{formatInr(totalInr)}</span>
                </div>
              </div>

              <div className="rounded-xl bg-[#FEF6E7] border border-[#F3DCAB] p-3.5 text-xs text-[#6F430C] flex items-start gap-2.5">
                <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5" />
                <span>
                  <strong>Simulated UPI Checkout (Demo):</strong> No real money is charged and no
                  UPI PIN or card details are collected.
                </span>
              </div>
            </div>
          ) : (
            <>
              {/* Line Items */}
              <div className="bg-white border border-[#E6DDD0] rounded-2xl divide-y divide-[#EFE7DB]">
                {cart.map((item) => (
                  <div key={item.cartKey} className="p-4 flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1 space-y-1">
                      <p className="text-sm font-semibold text-[#1F1814]">{item.name}</p>
                      <p className="text-xs text-[#6A5B50] leading-relaxed">
                        {formatCustomizationSummary(item)}
                      </p>
                      <p className="font-mono text-xs font-semibold text-[#4B3B32] tabular-nums">
                        {formatInr(item.unitPriceInr * item.qty)}
                      </p>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => onUpdateQty(item.cartKey, -1)}
                        aria-label={`Remove one ${item.name}`}
                        className="min-h-[38px] min-w-[38px] rounded-lg border border-[#E6DDD0] flex items-center justify-center text-[#4B3B32]"
                      >
                        {item.qty === 1 ? (
                          <Trash2 className="w-3.5 h-3.5" />
                        ) : (
                          <Minus className="w-3.5 h-3.5" />
                        )}
                      </button>
                      <span className="w-6 text-center font-mono text-xs font-semibold tabular-nums">
                        {item.qty}
                      </span>
                      <button
                        type="button"
                        onClick={() => onUpdateQty(item.cartKey, 1)}
                        aria-label={`Add one ${item.name}`}
                        className="min-h-[38px] min-w-[38px] rounded-lg border border-[#E6DDD0] flex items-center justify-center text-[#4B3B32]"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* 20% Second Sip Voucher Banner if unlocked */}
              {voucherAvailable && activeSession && (
                <button
                  type="button"
                  onClick={() => setApplyVoucher((prev) => !prev)}
                  className={`w-full text-left rounded-2xl border p-4 flex items-center justify-between gap-3 transition-colors ${
                    applyVoucher
                      ? 'bg-[#EBF7F1] border-[#9CD5B9]'
                      : 'bg-white border-[#E6DDD0]'
                  }`}
                >
                  <div>
                    <p className="text-xs font-semibold text-[#1D6A4A]">
                      20% Second Sip Voucher · {activeSession.voucherCode}
                    </p>
                    <p className="text-xs text-[#4B3B32] mt-0.5">
                      {applyVoucher
                        ? `Saving ${formatInr(discountInr)} on this order`
                        : 'Tap to apply your 85-minute refill discount'}
                    </p>
                  </div>
                  <CheckCircle2
                    className={`w-5 h-5 shrink-0 ${
                      applyVoucher ? 'text-[#1D6A4A]' : 'text-[#C9B9A6]'
                    }`}
                  />
                </button>
              )}

              {/* Barista Notes */}
              <div className="space-y-1.5">
                <label htmlFor="order-notes" className="text-xs font-semibold text-[#1F1814] block">
                  Barista Note (optional)
                </label>
                <textarea
                  id="order-notes"
                  rows={2}
                  maxLength={200}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Extra hot, serve pastry warmed, less ice..."
                  className="w-full rounded-xl bg-white border border-[#D8CBB9] px-3.5 py-2.5 text-sm text-[#1F1814] placeholder:text-[#9C8D80] focus:outline-none focus:border-[#B85D32]"
                />
              </div>

              {/* Simulated UPI App Selector */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold text-[#1F1814]">Simulated UPI Checkout</p>
                  <span className="text-[11px] text-[#6A5B50]">Demo mode · ₹0 real charge</span>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {UPI_APPS.map((app) => {
                    const selected = upiApp === app;
                    return (
                      <button
                        key={app}
                        type="button"
                        onClick={() => setUpiApp(app)}
                        className={`min-h-[44px] px-2 sm:px-3 py-2 rounded-xl border text-xs font-semibold truncate transition-colors ${
                          selected
                            ? 'bg-[#FDF6EE] border-[#B85D32] text-[#1F1814]'
                            : 'bg-white border-[#E6DDD0] text-[#4B3B32]'
                        }`}
                      >
                        {app.replace(' (Simulated)', '')}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Bill Summary */}
              <div className="bg-white border border-[#E6DDD0] rounded-2xl p-4 space-y-2 text-xs">
                <div className="flex justify-between text-[#6A5B50]">
                  <span>Subtotal</span>
                  <span className="font-mono tabular-nums">{formatInr(subtotalInr)}</span>
                </div>
                {discountInr > 0 && (
                  <div className="flex justify-between text-[#1D6A4A] font-medium">
                    <span>Second Sip 20% Voucher</span>
                    <span className="font-mono tabular-nums">-{formatInr(discountInr)}</span>
                  </div>
                )}
                <div className="flex justify-between text-sm font-semibold text-[#1F1814] pt-2 border-t border-[#EFE7DB]">
                  <span>Total (Simulated UPI)</span>
                  <span className="font-mono tabular-nums">{formatInr(totalInr)}</span>
                </div>
              </div>
            </>
          )}
        </div>

        {/* Footer Buttons */}
        <div className="p-4 sm:p-5 bg-white border-t border-[#E6DDD0] pb-safe">
          {showConfirmStep ? (
            <div className="flex items-center gap-3">
              <button
                type="button"
                disabled={submitting}
                onClick={() => setShowConfirmStep(false)}
                className="min-h-[46px] px-4 rounded-xl border border-[#D8CBB9] text-sm font-semibold text-[#4B3B32]"
              >
                Back
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={() => void handleSubmitFinal()}
                className="flex-1 min-h-[46px] px-4 rounded-xl bg-[#B85D32] hover:bg-[#9A4A24] disabled:opacity-60 text-white text-sm font-semibold transition-colors"
              >
                {submitting ? 'Sending to Barista...' : `Confirm & Pay ${formatInr(totalInr)}`}
              </button>
            </div>
          ) : (
            <button
              type="button"
              disabled={cart.length === 0}
              onClick={() => setShowConfirmStep(true)}
              className="w-full min-h-[48px] px-5 rounded-xl bg-[#B85D32] hover:bg-[#9A4A24] disabled:opacity-50 text-white text-sm font-semibold flex items-center justify-between transition-colors"
            >
              <span>Review Simulated UPI Order</span>
              <span className="font-mono tabular-nums">{formatInr(totalInr)}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
