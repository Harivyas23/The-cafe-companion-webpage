import { useNavigate } from 'react-router-dom';
import { AppShell } from '../components/AppShell';
import { CrowdRadarView } from '../components/CrowdRadarView';
import type { CrowdStatus, DwellSession } from '../types/cafe';

interface HomePageProps {
  crowd: CrowdStatus;
  sessions: DwellSession[];
}

export function HomePage({ crowd, sessions }: HomePageProps) {
  const navigate = useNavigate();

  return (
    <AppShell activePatronTab="radar" tableId={4}>
      <CrowdRadarView
        crowd={crowd}
        sessions={sessions}
        activeTableId={4}
        onSelectTable={(id) => navigate(`/table/${id}`)}
      />
    </AppShell>
  );
}
