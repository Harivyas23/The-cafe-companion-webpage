import { useMemo, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  MessageSquarePlus,
  Send,
  SlidersHorizontal,
  Sparkles,
  Star,
  X,
} from 'lucide-react';
import { AppShell } from '../components/AppShell';
import {
  createCustomerReview,
  publishReviewReply,
  saveReviewAnalysis,
  updateCrowdStatus,
} from '../lib/cafeStore';
import { sanitizeUserText } from '../lib/sanitize';
import type { CafeReview, CrowdLevel, CrowdStatus, NoiseLevel, ReviewPillar } from '../types/cafe';

interface ManagerPageProps {
  crowd: CrowdStatus;
  reviews: CafeReview[];
}

const PILLARS: ReviewPillar[] = ['Coffee', 'Speed', 'Ambience', 'Amenities', 'Staff'];

const CROWD_PRESETS: Record<
  CrowdLevel,
  {
    label: string;
    occupancyPct: number;
    estimatedWaitMins: number;
    openPlugPoints: number;
    wifiMbps: number;
    noiseLevel: NoiseLevel;
    noiseDb: number;
  }
> = {
  green: {
    label: 'Green · Calm',
    occupancyPct: 28,
    estimatedWaitMins: 2,
    openPlugPoints: 11,
    wifiMbps: 162,
    noiseLevel: 'Quiet',
    noiseDb: 46,
  },
  yellow: {
    label: 'Yellow · Steady',
    occupancyPct: 62,
    estimatedWaitMins: 9,
    openPlugPoints: 7,
    wifiMbps: 148,
    noiseLevel: 'Moderate',
    noiseDb: 56,
  },
  red: {
    label: 'Red · Peak Rush',
    occupancyPct: 91,
    estimatedWaitMins: 17,
    openPlugPoints: 1,
    wifiMbps: 118,
    noiseLevel: 'Lively',
    noiseDb: 68,
  },
};

export function ManagerPage({ crowd, reviews }: ManagerPageProps) {
  const [savingCrowd, setSavingCrowd] = useState(false);
  const [crowdSavedMsg, setCrowdSavedMsg] = useState<string | null>(null);

  // Crowd editor local state initialized from live Firestore values
  const [level, setLevel] = useState<CrowdLevel>(crowd.level);
  const [occupancyPct, setOccupancyPct] = useState<number>(crowd.occupancyPct);
  const [estimatedWaitMins, setEstimatedWaitMins] = useState<number>(crowd.estimatedWaitMins);
  const [openPlugPoints, setOpenPlugPoints] = useState<number>(crowd.openPlugPoints);
  const [wifiMbps, setWifiMbps] = useState<number>(crowd.wifiMbps);
  const [noiseLevel, setNoiseLevel] = useState<NoiseLevel>(crowd.noiseLevel);
  const [noiseDb, setNoiseDb] = useState<number>(crowd.noiseDb);

  // Review Copilot states
  const [analyzingId, setAnalyzingId] = useState<string | null>(null);
  const [copilotError, setCopilotError] = useState<string | null>(null);
  const [quotaRemaining, setQuotaRemaining] = useState<number | null>(null);
  const [draftEdits, setDraftEdits] = useState<Record<string, string>>({});
  const [confirmPublishReview, setConfirmPublishReview] = useState<{
    review: CafeReview;
    replyText: string;
  } | null>(null);
  const [publishing, setPublishing] = useState(false);

  // Paste new Google Maps review form
  const [newAuthor, setNewAuthor] = useState('');
  const [newRating, setNewRating] = useState<number>(4);
  const [newText, setNewText] = useState('');
  const [addingReview, setAddingReview] = useState(false);

  const pillarCounts = useMemo(() => {
    const counts: Record<ReviewPillar, number> = {
      Coffee: 0,
      Speed: 0,
      Ambience: 0,
      Amenities: 0,
      Staff: 0,
    };
    for (const r of reviews) {
      for (const p of r.pillars) {
        if (p in counts) counts[p] += 1;
      }
    }
    return counts;
  }, [reviews]);

  const recurringFlags = useMemo(
    () =>
      reviews
        .map((r) => r.recurringFlag.trim())
        .filter((flag) => flag.length > 0),
    [reviews]
  );

  const applyPreset = (presetLevel: CrowdLevel) => {
    const p = CROWD_PRESETS[presetLevel];
    setLevel(presetLevel);
    setOccupancyPct(p.occupancyPct);
    setEstimatedWaitMins(p.estimatedWaitMins);
    setOpenPlugPoints(p.openPlugPoints);
    setWifiMbps(p.wifiMbps);
    setNoiseLevel(p.noiseLevel);
    setNoiseDb(p.noiseDb);
  };

  const handleSaveCrowd = async () => {
    setSavingCrowd(true);
    setCrowdSavedMsg(null);
    try {
      await updateCrowdStatus({
        level,
        occupancyPct,
        estimatedWaitMins,
        openPlugPoints,
        totalPlugPoints: crowd.totalPlugPoints,
        wifiMbps,
        noiseLevel,
        noiseDb,
      });
      setCrowdSavedMsg('Live Crowd Radar updated in Firestore — all Patron screens synced.');
    } finally {
      setSavingCrowd(false);
    }
  };

  const handleAnalyzeReview = async (review: CafeReview) => {
    setAnalyzingId(review.id);
    setCopilotError(null);
    try {
      const response = await fetch('/api/reviews/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          author: review.author,
          rating: review.rating,
          text: review.text,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data?.error || 'Unable to analyze review right now.');
      }

      if (typeof data.remainingQuota === 'number') {
        setQuotaRemaining(data.remainingQuota);
      }

      await saveReviewAnalysis(review.id, {
        pillars: data.pillars,
        sentiment: data.sentiment,
        recurringFlag: data.recurringFlag ?? '',
        suggestedReply: data.suggestedReply ?? '',
      });

      setDraftEdits((prev) => ({
        ...prev,
        [review.id]: data.suggestedReply ?? '',
      }));
    } catch (err) {
      setCopilotError(err instanceof Error ? err.message : 'Failed to run Gemini Review Copilot.');
    } finally {
      setAnalyzingId(null);
    }
  };

  const handleAddReview = async () => {
    const cleanText = sanitizeUserText(newText, 1000);
    if (cleanText.length < 10) {
      setCopilotError('Please paste a review of at least 10 characters.');
      return;
    }
    setAddingReview(true);
    setCopilotError(null);
    try {
      await createCustomerReview({
        author: sanitizeUserText(newAuthor || 'Chennai Guest', 64),
        rating: newRating,
        text: cleanText,
      });
      setNewAuthor('');
      setNewText('');
      setNewRating(4);
    } finally {
      setAddingReview(false);
    }
  };

  const handleConfirmPublish = async () => {
    if (!confirmPublishReview) return;
    setPublishing(true);
    try {
      await publishReviewReply(confirmPublishReview.review.id, confirmPublishReview.replyText);
      setConfirmPublishReview(null);
    } finally {
      setPublishing(false);
    }
  };

  return (
    <AppShell isWideWorkspace>
      <div className="space-y-8">
        {/* Page Heading */}
        <section className="flex flex-col md:flex-row md:items-end justify-between gap-3 border-b border-[#E6DDD0] pb-5">
          <div className="space-y-1">
            <p className="text-xs font-medium text-[#6A5B50]">
              Kilpauk Roastery Manager Console · Gemini 2.5 Flash & Firestore
            </p>
            <h1 className="font-serif text-3xl font-semibold text-[#1F1814]">
              Crowd Control & Review Copilot
            </h1>
          </div>
          {quotaRemaining !== null && (
            <span className="font-mono text-xs text-[#6A5B50] tabular-nums">
              AI Quota: {quotaRemaining} / 15 req/hr left
            </span>
          )}
        </section>

        {/* SECTION 1: LIVE CROWD RADAR CONTROLS */}
        <section className="bg-white border border-[#E6DDD0] rounded-2xl sm:rounded-3xl p-4 sm:p-7 space-y-5">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="flex items-start sm:items-center gap-2.5 min-w-0">
              <SlidersHorizontal className="w-5 h-5 text-[#B85D32] shrink-0 mt-0.5 sm:mt-0" />
              <div className="min-w-0">
                <h2 className="font-serif text-lg sm:text-xl font-semibold text-[#1F1814]">
                  Live Crowd, Seat & Plug-Point Radar Controls
                </h2>
                <p className="text-xs text-[#6A5B50]">
                  Tap a traffic-light preset or fine-tune values to broadcast live to all patrons.
                </p>
              </div>
            </div>
            <div className="grid grid-cols-3 sm:flex items-center gap-2 w-full lg:w-auto shrink-0">
              {(['green', 'yellow', 'red'] as CrowdLevel[]).map((tier) => (
                <button
                  key={tier}
                  type="button"
                  onClick={() => applyPreset(tier)}
                  className={`min-h-[42px] px-2 sm:px-3 rounded-xl border text-xs font-semibold whitespace-nowrap transition-colors ${
                    level === tier
                      ? tier === 'green'
                        ? 'bg-[#1D6A4A] border-[#1D6A4A] text-white'
                        : tier === 'yellow'
                          ? 'bg-[#B4690E] border-[#B4690E] text-white'
                          : 'bg-[#A32929] border-[#A32929] text-white'
                      : 'bg-[#FBF8F3] border-[#E6DDD0] text-[#4B3B32]'
                  }`}
                >
                  <span className="sm:hidden">
                    {tier === 'green' ? 'Calm' : tier === 'yellow' ? 'Steady' : 'Peak'}
                  </span>
                  <span className="hidden sm:inline">{CROWD_PRESETS[tier].label}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
            <label className="block space-y-1 text-xs">
              <span className="text-[#6A5B50]">Occupancy (%)</span>
              <input
                type="number"
                min={0}
                max={100}
                value={occupancyPct}
                onChange={(e) => setOccupancyPct(Number(e.target.value))}
                className="w-full min-h-[44px] rounded-xl bg-[#FBF8F3] border border-[#D8CBB9] px-3 font-mono text-sm text-[#1F1814] tabular-nums"
              />
            </label>
            <label className="block space-y-1 text-xs">
              <span className="text-[#6A5B50]">Counter Wait (min)</span>
              <input
                type="number"
                min={0}
                max={60}
                value={estimatedWaitMins}
                onChange={(e) => setEstimatedWaitMins(Number(e.target.value))}
                className="w-full min-h-[44px] rounded-xl bg-[#FBF8F3] border border-[#D8CBB9] px-3 font-mono text-sm text-[#1F1814] tabular-nums"
              />
            </label>
            <label className="block space-y-1 text-xs">
              <span className="text-[#6A5B50]">Open Plugs (/{crowd.totalPlugPoints})</span>
              <input
                type="number"
                min={0}
                max={crowd.totalPlugPoints}
                value={openPlugPoints}
                onChange={(e) => setOpenPlugPoints(Number(e.target.value))}
                className="w-full min-h-[44px] rounded-xl bg-[#FBF8F3] border border-[#D8CBB9] px-3 font-mono text-sm text-[#1F1814] tabular-nums"
              />
            </label>
            <label className="block space-y-1 text-xs">
              <span className="text-[#6A5B50]">Wi-Fi (Mbps)</span>
              <input
                type="number"
                min={1}
                max={1000}
                value={wifiMbps}
                onChange={(e) => setWifiMbps(Number(e.target.value))}
                className="w-full min-h-[44px] rounded-xl bg-[#FBF8F3] border border-[#D8CBB9] px-3 font-mono text-sm text-[#1F1814] tabular-nums"
              />
            </label>
            <label className="block space-y-1 text-xs col-span-2 lg:col-span-1">
              <span className="text-[#6A5B50]">Sound (dB)</span>
              <input
                type="number"
                min={30}
                max={95}
                value={noiseDb}
                onChange={(e) => {
                  const db = Number(e.target.value);
                  setNoiseDb(db);
                  setNoiseLevel(db < 50 ? 'Quiet' : db < 64 ? 'Moderate' : 'Lively');
                }}
                className="w-full min-h-[44px] rounded-xl bg-[#FBF8F3] border border-[#D8CBB9] px-3 font-mono text-sm text-[#1F1814] tabular-nums"
              />
            </label>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
            <p className="text-xs text-[#1D6A4A]">{crowdSavedMsg ?? ''}</p>
            <button
              type="button"
              disabled={savingCrowd}
              onClick={() => void handleSaveCrowd()}
              className="w-full sm:w-auto min-h-[44px] px-5 rounded-xl bg-[#1F1814] hover:bg-[#332822] disabled:opacity-60 text-white text-xs font-semibold whitespace-nowrap transition-colors"
            >
              {savingCrowd ? 'Publishing Radar...' : 'Publish Live Crowd Status'}
            </button>
          </div>
        </section>

        {/* SECTION 2: 5-PILLAR REVIEW COPILOT (GEMINI 2.5 FLASH) */}
        <section className="space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
            <div>
              <h2 className="font-serif text-2xl font-semibold text-[#1F1814]">
                Google Maps Review Copilot (5 Store Pillars)
              </h2>
              <p className="text-sm text-[#6A5B50] mt-0.5">
                Classify reviews across Coffee, Speed, Ambience, Amenities & Staff, flag recurring
                bottlenecks, and draft warm replies with Gemini 2.5 Flash.
              </p>
            </div>
          </div>

          {/* 5-Pillar Count Strip — Symmetrical 2+2+1 on mobile, 5-col on sm+ */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            {PILLARS.map((pillar, idx) => (
              <div
                key={pillar}
                className={`bg-white border border-[#E6DDD0] rounded-2xl p-3.5 sm:p-4 space-y-1 ${
                  idx === PILLARS.length - 1 ? 'col-span-2 sm:col-span-1' : ''
                }`}
              >
                <p className="text-xs text-[#6A5B50]">{pillar}</p>
                <p className="font-mono text-2xl font-semibold text-[#1F1814] tabular-nums">
                  {pillarCounts[pillar]}
                </p>
                <p className="text-[11px] text-[#8E7D70]">tagged reviews</p>
              </div>
            ))}
          </div>

          {/* Recurring Issue Flags Banner */}
          {recurringFlags.length > 0 && (
            <div className="rounded-2xl bg-[#FEF6E7] border border-[#F3DCAB] p-4 space-y-2">
              <p className="text-xs font-semibold text-[#8C4F08] flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>Recurring Operational Issues Flagged by Copilot</span>
              </p>
              <ul className="text-xs text-[#4B3B32] space-y-1 list-disc list-inside">
                {recurringFlags.map((flag, idx) => (
                  <li key={`${flag}-${idx}`}>{flag}</li>
                ))}
              </ul>
            </div>
          )}

          {copilotError && (
            <div
              role="alert"
              className="rounded-xl bg-[#FDF0EF] border border-[#F2C7C4] p-3.5 text-xs text-[#A32929] flex items-start gap-2"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{copilotError}</span>
            </div>
          )}

          {/* Add / Paste New Customer Review */}
          <div className="bg-white border border-[#E6DDD0] rounded-2xl p-5 space-y-4">
            <h3 className="font-serif text-lg font-semibold text-[#1F1814] flex items-center gap-2">
              <MessageSquarePlus className="w-4 h-4 text-[#B85D32]" />
              <span>Paste a New Google Maps Review</span>
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <input
                type="text"
                maxLength={60}
                value={newAuthor}
                onChange={(e) => setNewAuthor(e.target.value)}
                placeholder="Reviewer name (e.g., Divya S.)"
                className="sm:col-span-3 min-h-[44px] rounded-xl bg-[#FBF8F3] border border-[#D8CBB9] px-3.5 text-sm text-[#1F1814]"
              />
              <select
                value={newRating}
                onChange={(e) => setNewRating(Number(e.target.value))}
                aria-label="Star rating"
                className="min-h-[44px] rounded-xl bg-[#FBF8F3] border border-[#D8CBB9] px-3 text-sm text-[#1F1814]"
              >
                {[5, 4, 3, 2, 1].map((r) => (
                  <option key={r} value={r}>
                    {r} Star{r > 1 ? 's' : ''}
                  </option>
                ))}
              </select>
            </div>
            <textarea
              rows={2}
              maxLength={1000}
              value={newText}
              onChange={(e) => setNewText(e.target.value)}
              placeholder="Paste customer review text here to test 5-pillar classification & prompt-injection guardrails..."
              className="w-full rounded-xl bg-[#FBF8F3] border border-[#D8CBB9] px-3.5 py-2.5 text-sm text-[#1F1814]"
            />
            <button
              type="button"
              disabled={addingReview}
              onClick={() => void handleAddReview()}
              className="min-h-[44px] px-4 rounded-xl bg-[#1F1814] hover:bg-[#332822] disabled:opacity-60 text-white text-xs font-semibold transition-colors"
            >
              {addingReview ? 'Saving review...' : 'Add Review to Inbox'}
            </button>
          </div>

          {/* Reviews List */}
          <div className="space-y-4">
            {reviews.map((review) => {
              const draftText = draftEdits[review.id] ?? review.suggestedReply;
              const isAnalyzed = review.sentiment !== 'pending' && review.pillars.length > 0;
              return (
                <article
                  key={review.id}
                  className="bg-white border border-[#E6DDD0] rounded-2xl p-5 space-y-4"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-2 text-sm">
                        <span className="font-semibold text-[#1F1814]">{review.author}</span>
                        <span aria-hidden="true" className="text-[#C9B9A6]">·</span>
                        <span className="inline-flex items-center gap-0.5 font-mono text-xs text-[#B4690E]">
                          <Star className="w-3.5 h-3.5 fill-[#B4690E]" />
                          {review.rating}.0
                        </span>
                        <span aria-hidden="true" className="text-[#C9B9A6]">·</span>
                        <span className="text-xs text-[#6A5B50]">{review.source}</span>
                      </div>

                      {isAnalyzed && (
                        <p className="text-xs text-[#6A5B50]">
                          Pillars: <strong className="text-[#1F1814]">{review.pillars.join(' · ')}</strong>
                          {' · '}
                          Sentiment:{' '}
                          <span
                            className={
                              review.sentiment === 'positive'
                                ? 'text-[#1D6A4A] font-semibold'
                                : review.sentiment === 'negative'
                                  ? 'text-[#A32929] font-semibold'
                                  : 'text-[#8C4F08] font-semibold'
                            }
                          >
                            {review.sentiment}
                          </span>
                        </p>
                      )}
                    </div>

                    <button
                      type="button"
                      disabled={analyzingId === review.id}
                      onClick={() => void handleAnalyzeReview(review)}
                      className="w-full sm:w-auto min-h-[42px] px-4 rounded-xl bg-[#FDF6EE] hover:bg-[#F8E9DB] border border-[#E5C6B3] text-xs font-semibold text-[#B85D32] inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>
                        {analyzingId === review.id
                          ? 'Analyzing...'
                          : isAnalyzed
                            ? 'Re-analyze with Gemini'
                            : 'Analyze with Gemini 2.5 Flash'}
                      </span>
                    </button>
                  </div>

                  <p className="text-sm text-[#4B3B32] leading-relaxed">&ldquo;{review.text}&rdquo;</p>

                  {review.recurringFlag && (
                    <p className="text-xs font-medium text-[#8C4F08] bg-[#FEF6E7] border border-[#F3DCAB] rounded-lg px-3 py-2">
                      Flagged issue: {review.recurringFlag}
                    </p>
                  )}

                  {/* Drafted or Published Reply */}
                  {review.publishedReply ? (
                    <div className="rounded-xl bg-[#EBF7F1] border border-[#C5E6D5] p-4 space-y-1.5">
                      <p className="text-xs font-semibold text-[#1D6A4A] flex items-center gap-1.5">
                        <CheckCircle2 className="w-4 h-4" />
                        <span>Published Manager Reply</span>
                      </p>
                      <p className="text-sm text-[#1F1814] leading-relaxed">
                        {review.publishedReply}
                      </p>
                    </div>
                  ) : draftText ? (
                    <div className="space-y-2.5 border-t border-[#EFE7DB] pt-3">
                      <label className="text-xs font-semibold text-[#1F1814] block">
                        Drafted On-Brand Reply (edit before publishing)
                      </label>
                      <textarea
                        rows={3}
                        maxLength={1000}
                        value={draftText}
                        onChange={(e) =>
                          setDraftEdits((prev) => ({ ...prev, [review.id]: e.target.value }))
                        }
                        className="w-full rounded-xl bg-[#FBF8F3] border border-[#D8CBB9] px-3.5 py-2.5 text-sm text-[#1F1814]"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setConfirmPublishReview({ review, replyText: draftText })
                        }
                        className="min-h-[44px] px-4 rounded-xl bg-[#B85D32] hover:bg-[#9A4A24] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
                      >
                        <Send className="w-3.5 h-3.5" />
                        <span>Review & Publish Reply</span>
                      </button>
                    </div>
                  ) : null}
                </article>
              );
            })}
          </div>
        </section>
      </div>

      {/* Confirmation Modal Before Publishing Drafted Review Reply */}
      {confirmPublishReview && (
        <div
          className="fixed inset-0 z-50 bg-[#1F1814]/60 backdrop-blur-xs flex items-end sm:items-center justify-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="publish-reply-title"
        >
          <div className="bg-[#FBF8F3] w-full sm:max-w-lg rounded-t-3xl sm:rounded-3xl border border-[#E6DDD0] p-6 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs text-[#6A5B50]">
                  Replying to {confirmPublishReview.review.author}
                </p>
                <h3
                  id="publish-reply-title"
                  className="font-serif text-xl font-semibold text-[#1F1814]"
                >
                  Confirm Public Reply
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setConfirmPublishReview(null)}
                aria-label="Cancel publish"
                className="min-h-[44px] min-w-[44px] -mr-2 -mt-2 flex items-center justify-center rounded-xl text-[#6A5B50]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="rounded-xl bg-white border border-[#E6DDD0] p-4 text-sm text-[#1F1814] leading-relaxed">
              {confirmPublishReview.replyText}
            </div>

            <div className="flex items-center gap-3 pt-1">
              <button
                type="button"
                disabled={publishing}
                onClick={() => setConfirmPublishReview(null)}
                className="min-h-[44px] px-4 rounded-xl border border-[#D8CBB9] text-xs font-semibold text-[#4B3B32]"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={publishing}
                onClick={() => void handleConfirmPublish()}
                className="flex-1 min-h-[44px] px-4 rounded-xl bg-[#B85D32] hover:bg-[#9A4A24] disabled:opacity-60 text-white text-xs font-semibold transition-colors"
              >
                {publishing ? 'Publishing...' : 'Confirm & Publish Reply'}
              </button>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
