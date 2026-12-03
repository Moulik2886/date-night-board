import React from 'react';
import { motion } from 'framer-motion';
import { House, CircleDot, Trophy, Images } from 'lucide-react';
import { playPop } from '../utils/sound';

const TABS = [
  { id: 'home', label: 'Home', icon: House },
  { id: 'spin', label: 'Spin', icon: CircleDot },
  { id: 'leaderboard', label: 'Ranks', icon: Trophy },
  { id: 'profile', label: 'Memories', icon: Images },
];

export default function BottomNavBar({
  activeTab,
  onSelectTab,
  pendingRequestsCount = 0,
  muted,
}) {
  return (
    <div
      className="fixed left-1/2 -translate-x-1/2 z-40 w-[calc(100%-28px)] max-w-[398px] pointer-events-auto"
      style={{ bottom: 'max(14px, env(safe-area-inset-bottom))' }}
    >
      <nav
        aria-label="Bottom Navigation"
        className="grid grid-cols-4 gap-1 p-[9px] rounded-[25px] bg-white/88 backdrop-blur-xl border border-white shadow-[0_8px_28px_rgba(120,85,150,0.12)]"
      >
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                playPop(muted, isActive ? 500 : 600);
                onSelectTab(tab.id);
              }}
              className="relative flex flex-col items-center justify-center gap-[5px] py-[10px] px-[3px] rounded-[17px] cursor-pointer transition-all duration-200 active:scale-95"
            >
              {isActive && (
                <motion.div
                  layoutId="bottom-nav-active-pill"
                  transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                  className="absolute inset-0 rounded-[17px] bg-[#FFF0F5]"
                />
              )}

              <div className="relative z-10 flex flex-col items-center gap-[5px]">
                <div className="relative">
                  <Icon
                    size={22}
                    strokeWidth={2.2}
                    className={`transition-all duration-200 ${
                      isActive
                        ? 'text-[#F36F9A] fill-[#FF8EAC]/15 scale-105'
                        : 'text-[#A69AAF]'
                    }`}
                  />
                  {tab.id === 'profile' && pendingRequestsCount > 0 && (
                    <span className="absolute -top-1 -right-1.5 w-2 h-2 rounded-full bg-[#F36F9A] ring-2 ring-white" />
                  )}
                </div>

                <span
                  className={`text-[11px] font-bold leading-none transition-colors duration-200 ${
                    isActive ? 'text-[#F36F9A]' : 'text-[#A69AAF]'
                  }`}
                >
                  {tab.label}
                </span>
              </div>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
