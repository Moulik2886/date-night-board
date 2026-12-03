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
    <div className="fixed bottom-3 left-1/2 -translate-x-1/2 z-40 w-[calc(100%-28px)] max-w-[404px] pointer-events-auto">
      <nav
        aria-label="Bottom Navigation"
        className="grid grid-cols-4 gap-1 p-1.5 rounded-[28px] bg-[#171226]/94 backdrop-blur-md border border-white/12 shadow-[0_16px_38px_rgba(6,4,14,0.75)]"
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
              className="relative flex flex-col items-center justify-center py-2 px-1 rounded-2xl cursor-pointer transition-colors"
            >
              {isActive && (
                <motion.div
                  layoutId="bottom-nav-active-pill"
                  transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                  className="absolute inset-0 rounded-2xl bg-gradient-to-b from-[#FF6B8B]/20 to-[#FFD166]/10 border border-[#FF6B8B]/25"
                />
              )}

              <div className="relative z-10 flex flex-col items-center gap-0.5">
                <div className="relative">
                  <Icon
                    className={`w-[19px] h-[19px] transition-colors ${
                      isActive ? 'text-[#FF859D]' : 'text-white/50'
                    }`}
                  />
                  {tab.id === 'profile' && pendingRequestsCount > 0 && (
                    <span className="absolute -top-1 -right-1.5 w-2 h-2 rounded-full bg-[#FF6B8B] ring-2 ring-[#171226]" />
                  )}
                </div>

                <span
                  className={`text-[10px] font-display tracking-wide transition-colors ${
                    isActive ? 'text-[#FF859D] font-bold' : 'text-white/50 font-medium'
                  }`}
                >
                  {tab.label}
                </span>
              </div>

              {isActive && (
                <motion.span
                  layoutId="bottom-nav-indicator"
                  transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                  className="relative z-10 mt-1 h-[3px] w-7 rounded-full bg-gradient-to-r from-[#FF5E8A] to-[#FFD166]"
                />
              )}
            </button>
          );
        })}
      </nav>
    </div>
  );
}
