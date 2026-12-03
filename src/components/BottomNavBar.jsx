import React from 'react';
import { motion } from 'framer-motion';
import { Home, Sparkles, Trophy, Images } from 'lucide-react';
import { playPop } from '../utils/sound';

const TABS = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'spin', label: 'Spin', icon: Sparkles },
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
    <div className="fixed bottom-3 left-1/2 -translate-x-1/2 z-40 w-[calc(100%-28px)] max-w-[398px] pointer-events-auto">
      <nav
        aria-label="Bottom Navigation"
        className="grid grid-cols-4 gap-1 p-2 rounded-[25px] bg-white/88 backdrop-blur-xl border border-white shadow-[0_8px_35px_rgba(90,65,120,0.15)]"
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
              className="relative flex flex-col items-center justify-center py-2 px-1 rounded-[17px] cursor-pointer transition-colors"
            >
              {isActive && (
                <motion.div
                  layoutId="bottom-nav-active-pill"
                  transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                  className="absolute inset-0 rounded-[17px] bg-[#FFF0F5] border border-[#FFB6C9]/45"
                />
              )}

              <div className="relative z-10 flex flex-col items-center gap-0.5">
                <div className="relative">
                  <Icon
                    className={`w-[21px] h-[21px] transition-colors ${
                      isActive ? 'text-[#F36F9A]' : 'text-[#A69AAF]'
                    }`}
                  />
                  {tab.id === 'profile' && pendingRequestsCount > 0 && (
                    <span className="absolute -top-1 -right-1.5 w-2 h-2 rounded-full bg-[#F36F9A] ring-2 ring-white" />
                  )}
                </div>

                <span
                  className={`text-[10px] font-sans tracking-wide transition-colors ${
                    isActive ? 'text-[#F36F9A] font-bold' : 'text-[#A69AAF] font-semibold'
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
