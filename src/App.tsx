import { useEffect, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ErrorBoundary } from './components/ErrorBoundary';
import { INITIAL_CROWD_STATUS, INITIAL_REVIEWS } from './data/cafeSeed';
import {
  ensureCrowdStatusSeeded,
  ensureReviewsSeeded,
  subscribeCrowdStatus,
  subscribeDwellSessions,
  subscribeOrders,
  subscribeReviews,
} from './lib/cafeStore';
import { BaristaKdsPage } from './pages/BaristaKdsPage';
import { HomePage } from './pages/HomePage';
import { ManagerPage } from './pages/ManagerPage';
import { TablePage } from './pages/TablePage';
import type { CafeOrder, CafeReview, CrowdStatus, DwellSession } from './types/cafe';

export default function App() {
  const [crowd, setCrowd] = useState<CrowdStatus>({
    ...INITIAL_CROWD_STATUS,
    updatedAt: null,
  });
  const [orders, setOrders] = useState<CafeOrder[]>([]);
  const [sessions, setSessions] = useState<DwellSession[]>([]);
  const [reviews, setReviews] = useState<CafeReview[]>([]);
  const [syncError, setSyncError] = useState<string | null>(null);

  useEffect(() => {
    void ensureCrowdStatusSeeded().catch((err) => {
      console.error('Seed crowd status error:', err);
    });
    void ensureReviewsSeeded(INITIAL_REVIEWS).catch((err) => {
      console.error('Seed reviews error:', err);
    });

    const unsubCrowd = subscribeCrowdStatus(setCrowd, (err) => setSyncError(err.message));
    const unsubOrders = subscribeOrders(setOrders, (err) => setSyncError(err.message));
    const unsubSessions = subscribeDwellSessions(setSessions, (err) => setSyncError(err.message));
    const unsubReviews = subscribeReviews(setReviews, (err) => setSyncError(err.message));

    return () => {
      unsubCrowd();
      unsubOrders();
      unsubSessions();
      unsubReviews();
    };
  }, []);

  return (
    <ErrorBoundary>
      <BrowserRouter>
        {syncError && (
          <div className="bg-[#FDF0EF] border-b border-[#F2C7C4] text-[#A32929] px-4 py-2 text-xs text-center">
            Firestore sync notice: {syncError}
          </div>
        )}
        <Routes>
          <Route path="/" element={<HomePage crowd={crowd} sessions={sessions} />} />
          <Route
            path="/table/:id"
            element={<TablePage orders={orders} sessions={sessions} />}
          />
          <Route
            path="/barista"
            element={<BaristaKdsPage orders={orders} sessions={sessions} />}
          />
          <Route
            path="/manager"
            element={<ManagerPage crowd={crowd} reviews={reviews} />}
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </ErrorBoundary>
  );
}
