import { useState } from 'react';
import { Minus, Plus, X } from 'lucide-react';
import { ADDON_OPTIONS, MILK_OPTIONS, ROAST_OPTIONS, SUGAR_OPTIONS } from '../data/cafeSeed';
import { formatInr } from '../lib/sanitize';
import type { BrewCustomization, CartItem, MenuItem } from '../types/cafe';

interface CustomizeItemSheetProps {
  item: MenuItem;
  tableId: number;
  onClose: () => void;
  onAddToCart: (cartItem: CartItem) => void;
}

export function CustomizeItemSheet({
  item,
  tableId,
  onClose,
  onAddToCart,
}: CustomizeItemSheetProps) {
  const defaultMilk: BrewCustomization['milk'] = item.dietary.includes('Dairy-free')
    ? 'Black / No Milk'
    : 'Whole Milk';

  const [milk, setMilk] = useState<BrewCustomization['milk']>(defaultMilk);
  const [roast, setRoast] = useState<BrewCustomization['roast']>('Estate Medium');
  const [sugar, setSugar] = useState<BrewCustomization['sugar']>('Light Jaggery');
  const [addons, setAddons] = useState<string[]>([]);
  const [qty, setQty] = useState<number>(1);

  const milkExtra = MILK_OPTIONS.find((m) => m.label === milk)?.extraInr ?? 0;
  const addonsExtra = addons.reduce((sum, label) => {
    const found = ADDON_OPTIONS.find((a) => a.label === label);
    return sum + (found?.extraInr ?? 0);
  }, 0);
  const unitPriceInr = item.priceInr + (item.customizable ? milkExtra + addonsExtra : 0);
  const lineTotal = unitPriceInr * qty;

  const toggleAddon = (label: string) => {
    setAddons((prev) =>
      prev.includes(label) ? prev.filter((a) => a !== label) : [...prev, label]
    );
  };

  const handleAdd = () => {
    const customization: BrewCustomization | undefined = item.customizable
      ? { milk, roast, sugar, addons }
      : undefined;
    const cartKey = item.customizable
      ? `${item.id}|${milk}|${roast}|${sugar}|${[...addons].sort().join(',')}`
      : item.id;

    onAddToCart({
      cartKey,
      itemId: item.id,
      name: item.name,
      qty,
      basePriceInr: item.priceInr,
      unitPriceInr,
      customizable: item.customizable,
      customization,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#1F1814]/55 backdrop-blur-xs flex items-end sm:items-center justify-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="customize-item-title"
    >
      <div className="bg-[#FBF8F3] w-full sm:max-w-lg max-h-[90vh] rounded-t-3xl sm:rounded-3xl border border-[#E6DDD0] flex flex-col overflow-hidden">
        {/* Top Sheet Handle & Header */}
        <div className="px-5 pt-3 pb-4 border-b border-[#E6DDD0] bg-white">
          <div className="w-10 h-1 rounded-full bg-[#D8CBB9] mx-auto mb-3 sm:hidden" />
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs text-[#6A5B50]">
                {item.originNote} · {item.servingSize}
              </p>
              <h3 id="customize-item-title" className="font-serif text-xl font-semibold text-[#1F1814] mt-0.5">
                {item.name}
              </h3>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close customization"
              className="min-h-[44px] min-w-[44px] -mr-2 -mt-2 flex items-center justify-center rounded-xl text-[#6A5B50] hover:bg-[#F4EFE6]"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
          <p className="text-xs text-[#6A5B50] mt-2 leading-relaxed">{item.description}</p>
        </div>

        {/* Scrollable Customization Controls */}
        <div className="flex-1 overflow-y-auto px-5 py-5 space-y-6">
          {item.customizable ? (
            <>
              <div className="space-y-2.5">
                <p className="text-xs font-semibold text-[#1F1814]">Milk Choice</p>
                <div className="grid grid-cols-2 gap-2">
                  {MILK_OPTIONS.map((opt) => {
                    const selected = milk === opt.label;
                    return (
                      <button
                        key={opt.label}
                        type="button"
                        onClick={() => setMilk(opt.label)}
                        className={`min-h-[44px] px-3 py-2 rounded-xl border text-left text-xs font-medium flex items-center justify-between gap-2 transition-colors ${
                          selected
                            ? 'bg-[#FDF6EE] border-[#B85D32] text-[#1F1814]'
                            : 'bg-white border-[#E6DDD0] text-[#4B3B32] hover:border-[#C9B9A6]'
                        }`}
                      >
                        <span className="truncate">{opt.label}</span>
                        {opt.extraInr > 0 && (
                          <span className="font-mono text-[11px] text-[#6A5B50] shrink-0">
                            +₹{opt.extraInr}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2.5">
                <p className="text-xs font-semibold text-[#1F1814]">Roast Profile</p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {ROAST_OPTIONS.map((opt) => {
                    const selected = roast === opt;
                    return (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => setRoast(opt)}
                        className={`min-h-[44px] px-3 py-2 rounded-xl border text-left sm:text-center text-xs font-medium transition-colors ${
                          selected
                            ? 'bg-[#FDF6EE] border-[#B85D32] text-[#1F1814]'
                            : 'bg-white border-[#E6DDD0] text-[#4B3B32] hover:border-[#C9B9A6]'
                        }`}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2.5">
                <p className="text-xs font-semibold text-[#1F1814]">Sweetness</p>
                <div className="grid grid-cols-2 gap-2">
                  {SUGAR_OPTIONS.map((opt) => {
                    const selected = sugar === opt;
                    return (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => setSugar(opt)}
                        className={`min-h-[44px] px-3 py-2 rounded-xl border text-left text-xs font-medium transition-colors ${
                          selected
                            ? 'bg-[#FDF6EE] border-[#B85D32] text-[#1F1814]'
                            : 'bg-white border-[#E6DDD0] text-[#4B3B32] hover:border-[#C9B9A6]'
                        }`}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2.5">
                <p className="text-xs font-semibold text-[#1F1814]">Craft Add-Ons</p>
                <div className="space-y-2">
                  {ADDON_OPTIONS.map((opt) => {
                    const checked = addons.includes(opt.label);
                    return (
                      <button
                        key={opt.label}
                        type="button"
                        onClick={() => toggleAddon(opt.label)}
                        className={`w-full min-h-[44px] px-3.5 py-2 rounded-xl border text-xs font-medium flex items-center justify-between transition-colors ${
                          checked
                            ? 'bg-[#FDF6EE] border-[#B85D32] text-[#1F1814]'
                            : 'bg-white border-[#E6DDD0] text-[#4B3B32] hover:border-[#C9B9A6]'
                        }`}
                      >
                        <span>{opt.label}</span>
                        <span className="font-mono text-[#6A5B50] tabular-nums">
                          +₹{opt.extraInr}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </>
          ) : (
            <p className="text-sm text-[#4B3B32]">
              Prepared fresh from our Kilpauk bakery counter and served warm directly to Table{' '}
              {tableId}.
            </p>
          )}
        </div>

        {/* Sticky Sheet Footer: Quantity + Add CTA */}
        <div className="p-4 sm:p-5 bg-white border-t border-[#E6DDD0] flex items-center gap-3 pb-safe">
          <div className="flex items-center border border-[#D8CBB9] rounded-xl bg-[#FBF8F3]">
            <button
              type="button"
              onClick={() => setQty((q) => Math.max(1, q - 1))}
              aria-label="Decrease quantity"
              className="min-h-[44px] min-w-[44px] flex items-center justify-center text-[#1F1814]"
            >
              <Minus className="w-4 h-4" />
            </button>
            <span className="w-7 text-center font-mono text-sm font-semibold tabular-nums">
              {qty}
            </span>
            <button
              type="button"
              onClick={() => setQty((q) => Math.min(10, q + 1))}
              aria-label="Increase quantity"
              className="min-h-[44px] min-w-[44px] flex items-center justify-center text-[#1F1814]"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={handleAdd}
            className="flex-1 min-h-[46px] px-4 rounded-xl bg-[#B85D32] hover:bg-[#9A4A24] text-white text-sm font-semibold flex items-center justify-between gap-2 transition-colors"
          >
            <span>Add to Table {tableId}</span>
            <span className="font-mono tabular-nums">{formatInr(lineTotal)}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
