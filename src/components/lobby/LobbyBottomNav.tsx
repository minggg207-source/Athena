import React from 'react';
import {
  Award,
  CalendarClock,
  Home,
  LayoutGrid,
  Lock,
  ShoppingBag,
  Swords,
  UserCircle2,
} from 'lucide-react';

export type LobbyNavTab =
  | 'LOBBY'
  | 'HEROES'
  | 'EMBLEMS'
  | 'FORMATIONS'
  | 'EVENTS_LOCKED'
  | 'SHOP_LOCKED'
  | 'PROFILE';

interface NavItemConfig {
  id: LobbyNavTab;
  label: string;
  locked?: boolean;
  icon: React.ReactNode;
}

const NAV_ITEMS: NavItemConfig[] = [
  { id: 'LOBBY', label: 'Sảnh', icon: <Home className="h-4 w-4" /> },
  { id: 'HEROES', label: 'Tướng', icon: <Swords className="h-4 w-4" /> },
  { id: 'EMBLEMS', label: 'Huy hiệu', icon: <Award className="h-4 w-4" /> },
  { id: 'FORMATIONS', label: 'Trận phái', icon: <LayoutGrid className="h-4 w-4" /> },
  {
    id: 'EVENTS_LOCKED',
    label: 'Sự kiện',
    locked: true,
    icon: <CalendarClock className="h-4 w-4" />,
  },
  {
    id: 'SHOP_LOCKED',
    label: 'Cửa hàng',
    locked: true,
    icon: <ShoppingBag className="h-4 w-4" />,
  },
  { id: 'PROFILE', label: 'Hồ sơ', icon: <UserCircle2 className="h-4 w-4" /> },
];

export interface LobbyBottomNavProps {
  activeTab: LobbyNavTab;
  onSelectTab: (tab: LobbyNavTab) => void;
}

export const LobbyBottomNav: React.FC<LobbyBottomNavProps> = ({ activeTab, onSelectTab }) => {
  return (
    <footer className="relative z-20 mx-auto w-full max-w-[1440px] px-3 pb-2.5 sm:px-6 sm:pb-3.5">
      <nav
        aria-label="Điều hướng chính sảnh chờ"
        className="flex items-center justify-between gap-1.5 overflow-x-auto rounded-2xl border border-slate-600/80 bg-slate-950/92 p-1.5 shadow-2xl"
      >
        {NAV_ITEMS.map((item) => {
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`relative flex min-h-[44px] flex-1 min-w-[78px] items-center justify-center gap-1.5 rounded-xl px-2.5 py-2 text-xs font-bold transition-all whitespace-nowrap ${
                item.locked
                  ? 'cursor-not-allowed text-slate-400 hover:bg-slate-900/80'
                  : isActive
                    ? 'cursor-pointer bg-amber-400 text-slate-950 shadow-md'
                    : 'cursor-pointer text-slate-200 hover:bg-slate-800/90 hover:text-white'
              }`}
            >
              {item.icon}
              <span>{item.label}</span>
              {item.locked && (
                <span className="inline-flex items-center gap-0.5 text-[9px] font-extrabold uppercase text-amber-300/90">
                  <Lock className="h-2.5 w-2.5" />
                  Soon
                </span>
              )}
            </button>
          );
        })}
      </nav>
    </footer>
  );
};
