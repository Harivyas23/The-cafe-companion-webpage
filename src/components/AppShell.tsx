import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Clock, Coffee, Radio, Sparkles } from 'lucide-react';
import { CAFE_NAME } from '../data/cafeSeed';

export type PatronTab = 'radar' | 'order' | 'sommelier' | 'session';

interface AppShellProps {
  children: React.ReactNode;
  activePatronTab?: PatronTab;
  onSelectPatronTab?: (tab: PatronTab) => void;
  tableId?: number;
  cartCount?: number;
  nudgeActive?: boolean;
  isWideWorkspace?: boolean;
}

export function AppShell({
  children,
  activePatronTab,
  onSelectPatronTab,
  tableId = 4,
  cartCount = 0,
  nudgeActive = false,
  isWideWorkspace = false,
}: AppShellProps) {
  const location = useLocation();
  const navigate = useNavigate();

  const isBarista = location.pathname.startsWith('/barista');
  const isManager = location.pathname.startsWith('/manager');
  const isPatron = !isBarista && !isManager;

  const handlePatronNav = (tab: PatronTab) => {
    if (tab === 'radar') {
      if (onSelectPatronTab && location.pathname === '/') {
        onSelectPatronTab('radar');
      } else {
        navigate('/');
      }
      return;
    }
    if (onSelectPatronTab && location.pathname.startsWith('/table/')) {
      onSelectPatronTab(tab);
      return;
    }
    navigate(`/table/${tableId}?tab=${tab}`);
  };

  return (
    <div className="min-h-screen w-full overflow-x-clip bg-[#FBF8F3] text-[#1F1814] flex flex-col">
      {/* Compact Sticky Top Bar — Zero overflow from 360px mobile to 1440px+ desktop */}
      <header className="sticky top-0 z-30 bg-[#FBF8F3]/95 backdrop-blur-md border-b border-[#E6DDD0]">
        <div
          className={`mx-auto w-full px-3 sm:px-6 lg:px-8 h-14 flex items-center justify-between gap-2 ${
            isWideWorkspace ? 'max-w-7xl' : 'max-w-6xl'
          }`}
        >
          <Link
            to="/"
            className="font-serif text-[15px] sm:text-lg font-semibold tracking-tight text-[#1F1814] whitespace-nowrap truncate min-w-0"
          >
            {CAFE_NAME}
          </Link>

          {/* Segmented Role Switcher — Responsive compact labels on narrow mobile, full labels on sm+ */}
          <nav
            aria-label="Role switcher"
            className="flex items-center p-0.5 sm:p-1 bg-[#EFE7DB] rounded-xl shrink-0"
          >
            <button
              type="button"
              onClick={() => navigate(`/table/${tableId}`)}
              className={`min-h-[34px] px-2 sm:px-3 text-[11px] sm:text-xs font-semibold rounded-lg whitespace-nowrap shrink-0 transition-colors ${
                isPatron
                  ? 'bg-white text-[#1F1814] shadow-xs'
                  : 'text-[#6A5B50] hover:text-[#1F1814]'
              }`}
            >
              Table {tableId}
            </button>
            <button
              type="button"
              onClick={() => navigate('/barista')}
              className={`min-h-[34px] px-2 sm:px-3 text-[11px] sm:text-xs font-semibold rounded-lg whitespace-nowrap shrink-0 transition-colors ${
                isBarista
                  ? 'bg-white text-[#1F1814] shadow-xs'
                  : 'text-[#6A5B50] hover:text-[#1F1814]'
              }`}
            >
              <span className="sm:hidden">KDS</span>
              <span className="hidden sm:inline">Barista KDS</span>
            </button>
            <button
              type="button"
              onClick={() => navigate('/manager')}
              className={`min-h-[34px] px-2 sm:px-3 text-[11px] sm:text-xs font-semibold rounded-lg whitespace-nowrap shrink-0 transition-colors ${
                isManager
                  ? 'bg-white text-[#1F1814] shadow-xs'
                  : 'text-[#6A5B50] hover:text-[#1F1814]'
              }`}
            >
              Manager
            </button>
          </nav>
        </div>
      </header>

      {/* Main Content Canvas */}
      <main
        className={`flex-1 mx-auto w-full px-4 sm:px-6 lg:px-8 pt-5 sm:pt-6 ${
          isPatron ? (cartCount > 0 ? 'pb-36 md:pb-24' : 'pb-24 md:pb-12') : 'pb-12'
        } ${isWideWorkspace ? 'max-w-7xl' : 'max-w-6xl'}`}
      >
        {/* Tablet & Desktop Patron Sub-Navigation Tabs */}
        {isPatron && (
          <div className="hidden md:flex items-center justify-between gap-4 border-b border-[#E6DDD0] pb-3 mb-6">
            <div className="flex items-center gap-6 overflow-x-auto no-scrollbar">
              {(
                [
                  { id: 'radar', label: 'Crowd Radar' },
                  { id: 'order', label: `Table ${tableId} Menu` },
                  { id: 'sommelier', label: 'AI Sommelier' },
                  { id: 'session', label: '2-Hr Focus Session' },
                ] as { id: PatronTab; label: string }[]
              ).map((item) => {
                const isActive = activePatronTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handlePatronNav(item.id)}
                    className={`min-h-[40px] text-sm font-semibold whitespace-nowrap shrink-0 transition-colors border-b-2 -mb-[13px] pb-3 ${
                      isActive
                        ? 'border-[#B85D32] text-[#1F1814]'
                        : 'border-transparent text-[#6A5B50] hover:text-[#1F1814]'
                    }`}
                  >
                    {item.label}
                    {item.id === 'order' && cartCount > 0 ? ` (${cartCount})` : ''}
                    {item.id === 'session' && nudgeActive ? ' · 20% Ready' : ''}
                  </button>
                );
              })}
            </div>
            <p className="hidden lg:block text-xs text-[#6A5B50] whitespace-nowrap shrink-0">
              Halls Road, Kilpauk · Chennai · INR (₹)
            </p>
          </div>
        )}

        {children}
      </main>

      {/* Fixed Mobile Bottom Navigation Bar (Patron View Only, Compact 56px height within 15% sticky budget) */}
      {isPatron && (
        <nav
          aria-label="Patron navigation"
          className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-[#E6DDD0] pb-safe"
        >
          <div className="grid grid-cols-4 h-14 max-w-lg mx-auto">
            {(
              [
                { id: 'radar', label: 'Radar', Icon: Radio },
                { id: 'order', label: `Table ${tableId}`, Icon: Coffee },
                { id: 'sommelier', label: 'Sommelier', Icon: Sparkles },
                { id: 'session', label: 'Session', Icon: Clock },
              ] as const
            ).map(({ id, label, Icon }) => {
              const active = activePatronTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => handlePatronNav(id)}
                  className={`relative flex flex-col items-center justify-center min-h-[44px] min-w-[44px] gap-0.5 transition-colors ${
                    active ? 'text-[#B85D32]' : 'text-[#6A5B50]'
                  }`}
                >
                  <div className="relative">
                    <Icon className="w-5 h-5" strokeWidth={active ? 2.25 : 1.75} />
                    {id === 'order' && cartCount > 0 && (
                      <span className="absolute -top-1.5 -right-2.5 min-w-[16px] h-4 px-1 rounded-full bg-[#B85D32] text-white font-mono text-[10px] font-semibold flex items-center justify-center tabular-nums">
                        {cartCount}
                      </span>
                    )}
                    {id === 'session' && nudgeActive && (
                      <span className="absolute -top-1 -right-2 px-1 rounded bg-[#B85D32] text-white font-mono text-[9px] font-semibold leading-tight">
                        20%
                      </span>
                    )}
                  </div>
                  <span className="text-[11px] font-semibold tracking-tight whitespace-nowrap">
                    {label}
                  </span>
                </button>
              );
            })}
          </div>
        </nav>
      )}
    </div>
  );
}
