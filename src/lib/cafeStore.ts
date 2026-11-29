import {
  Timestamp,
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import { CAFE_ID, INITIAL_CROWD_STATUS } from '../data/cafeSeed';
import type {
  CafeOrder,
  CrowdStatus,
  DwellSession,
  OrderLineItem,
  OrderStatus,
  UpiAppOption,
} from '../types/cafe';
import { db, handleFirestoreError, OperationType } from './firebase';
import { sanitizeUserText } from './sanitize';

function tsToMs(value: unknown, fallback: number): number {
  if (value instanceof Timestamp) {
    return value.toMillis();
  }
  if (value && typeof value === 'object' && 'toMillis' in value && typeof (value as Timestamp).toMillis === 'function') {
    return (value as Timestamp).toMillis();
  }
  return fallback;
}

function makeDocId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now()}_${rand}`;
}

export async function ensureCrowdStatusSeeded(): Promise<void> {
  const ref = doc(db, 'crowd_status', 'current');
  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        ...INITIAL_CROWD_STATUS,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'crowd_status/current');
  }
}

export function subscribeCrowdStatus(
  onData: (status: CrowdStatus) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const path = 'crowd_status/current';
  const ref = doc(db, 'crowd_status', 'current');

  return onSnapshot(
    ref,
    (snap) => {
      if (!snap.exists()) {
        onData({ ...INITIAL_CROWD_STATUS, updatedAt: null });
        return;
      }
      const d = snap.data();
      onData({
        cafeId: CAFE_ID,
        level: d.level ?? INITIAL_CROWD_STATUS.level,
        occupancyPct: typeof d.occupancyPct === 'number' ? d.occupancyPct : INITIAL_CROWD_STATUS.occupancyPct,
        estimatedWaitMins:
          typeof d.estimatedWaitMins === 'number' ? d.estimatedWaitMins : INITIAL_CROWD_STATUS.estimatedWaitMins,
        openPlugPoints:
          typeof d.openPlugPoints === 'number' ? d.openPlugPoints : INITIAL_CROWD_STATUS.openPlugPoints,
        totalPlugPoints:
          typeof d.totalPlugPoints === 'number' ? d.totalPlugPoints : INITIAL_CROWD_STATUS.totalPlugPoints,
        wifiMbps: typeof d.wifiMbps === 'number' ? d.wifiMbps : INITIAL_CROWD_STATUS.wifiMbps,
        noiseLevel: d.noiseLevel ?? INITIAL_CROWD_STATUS.noiseLevel,
        noiseDb: typeof d.noiseDb === 'number' ? d.noiseDb : INITIAL_CROWD_STATUS.noiseDb,
        updatedAt: d.updatedAt instanceof Timestamp ? d.updatedAt.toDate() : null,
      });
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.GET, path);
      } catch (wrapped) {
        if (onError && wrapped instanceof Error) {
          onError(wrapped);
        }
      }
    }
  );
}

export function subscribeOrders(
  onData: (orders: CafeOrder[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const path = 'orders';
  const q = query(collection(db, 'orders'), where('cafeId', '==', CAFE_ID));

  return onSnapshot(
    q,
    (snapshot) => {
      const now = Date.now();
      const parsed: CafeOrder[] = snapshot.docs.map((docSnap) => {
        const d = docSnap.data();
        return {
          id: docSnap.id,
          cafeId: CAFE_ID,
          tokenNumber: String(d.tokenNumber ?? 'KP-100'),
          tableId: Number(d.tableId ?? 4),
          items: Array.isArray(d.items) ? (d.items as OrderLineItem[]) : [],
          notes: String(d.notes ?? ''),
          subtotalInr: Number(d.subtotalInr ?? 0),
          discountAppliedPct: Number(d.discountAppliedPct ?? 0),
          voucherCode: String(d.voucherCode ?? ''),
          totalInr: Number(d.totalInr ?? 0),
          upiApp: (d.upiApp as UpiAppOption) ?? 'GPay (Simulated)',
          paymentMethod: 'Simulated UPI',
          status: (d.status as OrderStatus) ?? 'queued',
          createdAtMs: tsToMs(d.createdAt, now),
          updatedAtMs: tsToMs(d.updatedAt, now),
        };
      });
      parsed.sort((a, b) => b.createdAtMs - a.createdAtMs);
      onData(parsed);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        if (onError && wrapped instanceof Error) {
          onError(wrapped);
        }
      }
    }
  );
}

export interface CreateOrderInput {
  tableId: number;
  items: OrderLineItem[];
  notes: string;
  subtotalInr: number;
  discountAppliedPct: number;
  voucherCode: string;
  totalInr: number;
  upiApp: UpiAppOption;
}

export async function createTableOrder(input: CreateOrderInput): Promise<{ id: string; tokenNumber: string }> {
  const orderId = makeDocId('ord');
  const randomDigits = Math.floor(100 + Math.random() * 900);
  const tokenNumber = `KP-${randomDigits}`;
  const safeTableId = Math.max(1, Math.min(12, Math.trunc(input.tableId)));
  const safeNotes = sanitizeUserText(input.notes, 240);
  const safeItems = input.items.slice(0, 20).map((item) => ({
    itemId: sanitizeUserText(item.itemId, 64),
    name: sanitizeUserText(item.name, 96),
    qty: Math.max(1, Math.min(20, Math.trunc(item.qty))),
    unitPriceInr: Math.max(1, Math.round(item.unitPriceInr)),
    customizationSummary: sanitizeUserText(item.customizationSummary, 160),
  }));

  const path = `orders/${orderId}`;
  try {
    await setDoc(doc(db, 'orders', orderId), {
      cafeId: CAFE_ID,
      tokenNumber,
      tableId: safeTableId,
      items: safeItems,
      notes: safeNotes,
      subtotalInr: Math.max(50, Math.round(input.subtotalInr)),
      discountAppliedPct: Math.max(0, Math.min(50, Math.round(input.discountAppliedPct))),
      voucherCode: sanitizeUserText(input.voucherCode, 32),
      totalInr: Math.max(40, Math.round(input.totalInr)),
      upiApp: input.upiApp,
      paymentMethod: 'Simulated UPI',
      status: 'queued',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return { id: orderId, tokenNumber };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export function subscribeDwellSessions(
  onData: (sessions: DwellSession[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const path = 'dwell_sessions';
  const q = query(collection(db, 'dwell_sessions'), where('cafeId', '==', CAFE_ID));

  return onSnapshot(
    q,
    (snapshot) => {
      const now = Date.now();
      const parsed: DwellSession[] = snapshot.docs.map((docSnap) => {
        const d = docSnap.data();
        return {
          id: docSnap.id,
          cafeId: CAFE_ID,
          tableId: Number(d.tableId ?? 4),
          startedAtMs: Number(d.startedAtMs ?? now),
          elapsedOverrideMins: Number(d.elapsedOverrideMins ?? 0),
          status: (d.status as DwellSession['status']) ?? 'active',
          voucherIssued: Boolean(d.voucherIssued),
          voucherRedeemed: Boolean(d.voucherRedeemed),
          voucherCode: String(d.voucherCode ?? ''),
          waterRefillPrompted: Boolean(d.waterRefillPrompted),
          waterRefillServed: Boolean(d.waterRefillServed),
          createdAtMs: tsToMs(d.createdAt, now),
          updatedAtMs: tsToMs(d.updatedAt, now),
        };
      });
      parsed.sort((a, b) => b.startedAtMs - a.startedAtMs);
      onData(parsed);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        if (onError && wrapped instanceof Error) {
          onError(wrapped);
        }
      }
    }
  );
}

export async function startDwellSession(tableId: number): Promise<string> {
  const sessionId = makeDocId('sess');
  const safeTableId = Math.max(1, Math.min(12, Math.trunc(tableId)));
  const path = `dwell_sessions/${sessionId}`;
  try {
    await setDoc(doc(db, 'dwell_sessions', sessionId), {
      cafeId: CAFE_ID,
      tableId: safeTableId,
      startedAtMs: Date.now(),
      elapsedOverrideMins: 0,
      status: 'active',
      voucherIssued: false,
      voucherRedeemed: false,
      voucherCode: '',
      waterRefillPrompted: false,
      waterRefillServed: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return sessionId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function triggerDwellNudge(
  sessionId: string,
  tableId: number,
  elapsedMins = 85
): Promise<void> {
  const path = `dwell_sessions/${sessionId}`;
  try {
    await updateDoc(doc(db, 'dwell_sessions', sessionId), {
      elapsedOverrideMins: Math.min(120, Math.max(85, Math.round(elapsedMins))),
      status: 'nudged',
      voucherIssued: true,
      voucherCode: `SIP20-T${tableId}`,
      waterRefillPrompted: true,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function redeemDwellVoucher(sessionId: string): Promise<void> {
  const path = `dwell_sessions/${sessionId}`;
  try {
    await updateDoc(doc(db, 'dwell_sessions', sessionId), {
      voucherRedeemed: true,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function completeDwellSession(sessionId: string): Promise<void> {
  const path = `dwell_sessions/${sessionId}`;
  try {
    await updateDoc(doc(db, 'dwell_sessions', sessionId), {
      status: 'completed',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateOrderStatus(
  orderId: string,
  nextStatus: 'brewing' | 'ready'
): Promise<void> {
  const path = `orders/${orderId}`;
  try {
    await updateDoc(doc(db, 'orders', orderId), {
      status: nextStatus,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function markWaterRefillServed(sessionId: string): Promise<void> {
  const path = `dwell_sessions/${sessionId}`;
  try {
    await updateDoc(doc(db, 'dwell_sessions', sessionId), {
      waterRefillServed: true,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateCrowdStatus(
  next: Omit<CrowdStatus, 'cafeId' | 'updatedAt'>
): Promise<void> {
  const path = 'crowd_status/current';
  const totalPlugs = Math.max(1, Math.min(24, Math.round(next.totalPlugPoints)));
  const openPlugs = Math.max(0, Math.min(totalPlugs, Math.round(next.openPlugPoints)));
  try {
    await updateDoc(doc(db, 'crowd_status', 'current'), {
      level: next.level,
      occupancyPct: Math.max(0, Math.min(100, Math.round(next.occupancyPct))),
      estimatedWaitMins: Math.max(0, Math.min(60, Math.round(next.estimatedWaitMins))),
      openPlugPoints: openPlugs,
      totalPlugPoints: totalPlugs,
      wifiMbps: Math.max(0, Math.min(1000, Math.round(next.wifiMbps))),
      noiseLevel: next.noiseLevel,
      noiseDb: Math.max(25, Math.min(110, Math.round(next.noiseDb))),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function ensureReviewsSeeded(
  seeds: { id: string; author: string; rating: number; source: string; text: string }[]
): Promise<void> {
  try {
    const existingSnap = await getDocs(
      query(collection(db, 'reviews'), where('cafeId', '==', CAFE_ID), limit(1))
    );
    if (!existingSnap.empty) {
      return;
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'reviews');
  }

  for (const seed of seeds) {
    const ref = doc(db, 'reviews', seed.id);
    try {
      const snap = await getDoc(ref);
      if (!snap.exists()) {
        await setDoc(ref, {
          cafeId: CAFE_ID,
          author: sanitizeUserText(seed.author, 64),
          rating: seed.rating,
          source: sanitizeUserText(seed.source, 32),
          text: sanitizeUserText(seed.text, 1200),
          pillars: [],
          sentiment: 'pending',
          recurringFlag: '',
          suggestedReply: '',
          publishedReply: '',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `reviews/${seed.id}`);
    }
  }
}

export function subscribeReviews(
  onData: (reviews: import('../types/cafe').CafeReview[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const path = 'reviews';
  const q = query(collection(db, 'reviews'), where('cafeId', '==', CAFE_ID));

  return onSnapshot(
    q,
    (snapshot) => {
      const now = Date.now();
      const parsed: import('../types/cafe').CafeReview[] = snapshot.docs.map((docSnap) => {
        const d = docSnap.data();
        return {
          id: docSnap.id,
          cafeId: CAFE_ID,
          author: String(d.author ?? 'Guest'),
          rating: Number(d.rating ?? 5),
          source: String(d.source ?? 'Google Maps'),
          text: String(d.text ?? ''),
          pillars: Array.isArray(d.pillars) ? d.pillars : [],
          sentiment: d.sentiment ?? 'pending',
          recurringFlag: String(d.recurringFlag ?? ''),
          suggestedReply: String(d.suggestedReply ?? ''),
          publishedReply: String(d.publishedReply ?? ''),
          createdAtMs: tsToMs(d.createdAt, now),
          updatedAtMs: tsToMs(d.updatedAt, now),
        };
      });
      parsed.sort((a, b) => b.createdAtMs - a.createdAtMs);
      onData(parsed);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        if (onError && wrapped instanceof Error) {
          onError(wrapped);
        }
      }
    }
  );
}

export async function createCustomerReview(input: {
  author: string;
  rating: number;
  text: string;
}): Promise<string> {
  const reviewId = makeDocId('rev');
  const path = `reviews/${reviewId}`;
  try {
    await setDoc(doc(db, 'reviews', reviewId), {
      cafeId: CAFE_ID,
      author: sanitizeUserText(input.author || 'Chennai Patron', 64),
      rating: Math.max(1, Math.min(5, Math.round(input.rating))),
      source: 'Google Maps',
      text: sanitizeUserText(input.text, 1200),
      pillars: [],
      sentiment: 'pending',
      recurringFlag: '',
      suggestedReply: '',
      publishedReply: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return reviewId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function saveReviewAnalysis(
  reviewId: string,
  analysis: {
    pillars: import('../types/cafe').ReviewPillar[];
    sentiment: 'positive' | 'mixed' | 'negative';
    recurringFlag: string;
    suggestedReply: string;
  }
): Promise<void> {
  const path = `reviews/${reviewId}`;
  try {
    await updateDoc(doc(db, 'reviews', reviewId), {
      pillars: analysis.pillars.slice(0, 5),
      sentiment: analysis.sentiment,
      recurringFlag: sanitizeUserText(analysis.recurringFlag, 160),
      suggestedReply: sanitizeUserText(analysis.suggestedReply, 1200),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function publishReviewReply(reviewId: string, replyText: string): Promise<void> {
  const path = `reviews/${reviewId}`;
  try {
    await updateDoc(doc(db, 'reviews', reviewId), {
      publishedReply: sanitizeUserText(replyText, 1200),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

