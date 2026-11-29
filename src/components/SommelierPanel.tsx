import { useState } from 'react';
import { Coffee, Plus, Sparkles, AlertCircle } from 'lucide-react';
import { MENU_ITEMS } from '../data/cafeSeed';
import { formatInr, sanitizeUserText } from '../lib/sanitize';
import type { MenuItem } from '../types/cafe';

interface SommelierPanelProps {
  tableId: number;
  onSelectMenuItem: (item: MenuItem) => void;
}

interface SommelierPairing {
  itemId: string;
  itemName: string;
  priceInr: number;
  reason: string;
  suggestedCustomization: string;
}

interface SommelierResult {
  headline: string;
  tastingNote: string;
  pairings: SommelierPairing[];
  totalInr: number;
  remainingQuota?: number;
}

const MOODS = ['Deep Focus', 'Afternoon Slump', 'Catch-up & Chill', 'Post-Rain Comfort'];
const FLAVORS = ['Low-Acidity & Smooth', 'Fruity & Bright', 'Bold South Roast', 'Sweet & Caramel'];
const DIETARY = ['No Preference', 'Vegan / Dairy-Free', 'Vegetarian', 'Zero Sugar'];
const BUDGETS = [260, 450, 650];

export function SommelierPanel({ tableId, onSelectMenuItem }: SommelierPanelProps) {
  const [mood, setMood] = useState<string>(MOODS[0]);
  const [flavorProfile, setFlavorProfile] = useState<string>(FLAVORS[0]);
  const [dietary, setDietary] = useState<string>(DIETARY[0]);
  const [budgetInr, setBudgetInr] = useState<number>(450);
  const [notes, setNotes] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<SommelierResult | null>(null);

  const handleAskSommelier = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch('/api/sommelier', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mood,
          flavorProfile,
          dietary,
          budgetInr,
          notes: sanitizeUserText(notes, 140),
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data?.error || 'Unable to generate pairing right now.');
      }
      setResult(data as SommelierResult);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reach AI Sommelier.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className={`mx-auto ${
        result ? 'grid grid-cols-1 lg:grid-cols-12 gap-6 items-start' : 'max-w-2xl space-y-6'
      }`}
    >
      <section
        className={`bg-white border border-[#E6DDD0] rounded-2xl sm:rounded-3xl p-5 sm:p-7 space-y-5 ${
          result ? 'lg:col-span-6' : ''
        }`}
      >
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-semibold text-[#B85D32] flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Gemini 2.5 Flash · Kilpauk Head Sommelier</span>
            </p>
            {typeof result?.remainingQuota === 'number' && (
              <span className="font-mono text-[11px] text-[#6A5B50] tabular-nums">
                {result.remainingQuota} req/hr left
              </span>
            )}
          </div>
          <h2 className="font-serif text-2xl font-semibold text-[#1F1814]">
            Pair your next brew & bake
          </h2>
          <p className="text-sm text-[#6A5B50] leading-relaxed">
            Tell us your focus vibe, flavor preference, diet, and ₹ budget for an instant grounded
            recommendation from today&apos;s Kilpauk menu.
          </p>
        </div>

        {/* Mood */}
        <div className="space-y-2">
          <p className="text-xs font-semibold text-[#1F1814]">Current Mood</p>
          <div className="grid grid-cols-2 gap-2">
            {MOODS.map((opt) => (
              <button
                key={opt}
                type="button"
                onClick={() => setMood(opt)}
                className={`min-h-[44px] px-3 rounded-xl border text-left text-xs font-medium transition-colors ${
                  mood === opt
                    ? 'bg-[#FDF6EE] border-[#B85D32] text-[#1F1814]'
                    : 'bg-[#FBF8F3] border-[#E6DDD0] text-[#4B3B32] hover:border-[#C9B9A6]'
                }`}
              >
                {opt}
              </button>
            ))}
          </div>
        </div>

        {/* Flavor Profile */}
        <div className="space-y-2">
          <p className="text-xs font-semibold text-[#1F1814]">Flavor Profile</p>
          <div className="grid grid-cols-2 gap-2">
            {FLAVORS.map((opt) => (
              <button
                key={opt}
                type="button"
                onClick={() => setFlavorProfile(opt)}
                className={`min-h-[44px] px-3 rounded-xl border text-left text-xs font-medium transition-colors ${
                  flavorProfile === opt
                    ? 'bg-[#FDF6EE] border-[#B85D32] text-[#1F1814]'
                    : 'bg-[#FBF8F3] border-[#E6DDD0] text-[#4B3B32] hover:border-[#C9B9A6]'
                }`}
              >
                {opt}
              </button>
            ))}
          </div>
        </div>

        {/* Dietary & Budget */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-2">
            <p className="text-xs font-semibold text-[#1F1814]">Dietary Preference</p>
            <div className="grid grid-cols-2 gap-2">
              {DIETARY.map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => setDietary(opt)}
                  className={`min-h-[42px] px-2.5 rounded-xl border text-xs font-medium transition-colors ${
                    dietary === opt
                      ? 'bg-[#FDF6EE] border-[#B85D32] text-[#1F1814]'
                      : 'bg-[#FBF8F3] border-[#E6DDD0] text-[#4B3B32]'
                  }`}
                >
                  {opt}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <p className="text-xs font-semibold text-[#1F1814]">Max Budget (₹)</p>
            <div className="grid grid-cols-3 gap-2">
              {BUDGETS.map((amt) => (
                <button
                  key={amt}
                  type="button"
                  onClick={() => setBudgetInr(amt)}
                  className={`min-h-[44px] px-2 rounded-xl border font-mono text-xs font-semibold tabular-nums transition-colors ${
                    budgetInr === amt
                      ? 'bg-[#1F1814] border-[#1F1814] text-white'
                      : 'bg-[#FBF8F3] border-[#E6DDD0] text-[#4B3B32]'
                  }`}
                >
                  ≤ ₹{amt}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Optional Note */}
        <div className="space-y-1.5">
          <label htmlFor="sommelier-note" className="text-xs font-semibold text-[#1F1814] block">
            Anything else? (optional)
          </label>
          <input
            id="sommelier-note"
            type="text"
            maxLength={140}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="e.g., Iced drink for Chennai heat, light snack for a 2-hour sprint..."
            className="w-full min-h-[44px] rounded-xl bg-[#FBF8F3] border border-[#D8CBB9] px-3.5 text-sm text-[#1F1814] placeholder:text-[#9C8D80] focus:outline-none focus:border-[#B85D32]"
          />
        </div>

        <button
          type="button"
          disabled={loading}
          onClick={() => void handleAskSommelier()}
          className="w-full min-h-[48px] rounded-xl bg-[#B85D32] hover:bg-[#9A4A24] disabled:opacity-60 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors"
        >
          <Sparkles className="w-4 h-4" />
          <span>{loading ? 'Curating pairing via Gemini 2.5 Flash...' : 'Ask AI Sommelier'}</span>
        </button>

        {error && (
          <div
            role="alert"
            className="rounded-xl bg-[#FDF0EF] border border-[#F2C7C4] p-3.5 text-xs text-[#A32929] flex items-start gap-2"
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}
      </section>

      {/* AI Pairing Results */}
      {result && (
        <section className="lg:col-span-6 bg-white border border-[#E6DDD0] rounded-2xl sm:rounded-3xl p-5 sm:p-7 space-y-5">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[#B85D32]">Sommelier Pairing</span>
              <span className="font-mono text-sm font-semibold text-[#1F1814] tabular-nums">
                Total {formatInr(result.totalInr)}
              </span>
            </div>
            <h3 className="font-serif text-xl font-semibold text-[#1F1814]">{result.headline}</h3>
            <p className="text-sm text-[#4B3B32] leading-relaxed">{result.tastingNote}</p>
          </div>

          <div className="divide-y divide-[#EFE7DB] border-t border-[#EFE7DB]">
            {result.pairings.map((pairing) => {
              const menuMatch = MENU_ITEMS.find((m) => m.id === pairing.itemId);
              return (
                <div
                  key={pairing.itemId}
                  className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <Coffee className="w-4 h-4 text-[#B85D32] shrink-0" />
                      <p className="font-serif text-base font-semibold text-[#1F1814]">
                        {pairing.itemName}
                      </p>
                      <span className="font-mono text-xs text-[#6A5B50] tabular-nums">
                        {formatInr(pairing.priceInr)}
                      </span>
                    </div>
                    <p className="text-xs text-[#4B3B32] leading-relaxed">{pairing.reason}</p>
                    <p className="text-xs text-[#6A5B50]">
                      Barista tip: {pairing.suggestedCustomization}
                    </p>
                  </div>

                  {menuMatch && (
                    <button
                      type="button"
                      onClick={() => onSelectMenuItem(menuMatch)}
                      className="w-full sm:w-auto min-h-[44px] px-4 rounded-xl bg-[#1F1814] hover:bg-[#332822] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Customize for Table {tableId}</span>
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
