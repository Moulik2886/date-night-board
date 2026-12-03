import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, Trophy, RefreshCw, Heart, Flame, Sparkles } from 'lucide-react';
import { AnimalAvatar } from './Avatars';
import { apiUrl } from '../utils/api';
import { playPop } from '../utils/sound';

const MEDALS = ['🥇', '🥈', '🥉'];

export default function LeaderboardScreen({ authUser, muted, onBack }) {
  const [couples, setCouples] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchLeaderboard = async () => {
    setLoading(true);
    try {
      const res = await fetch(apiUrl('/api/leaderboard'));
      if (res.ok) {
        const data = await res.json();
        setCouples(data.couples || []);
      }
    } catch {
      // Ignore network errors
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLeaderboard();
  }, []);

  const isMyCouple = (c) =>
    authUser?.id && (c.p1.id === authUser.id || c.p2.id === authUser.id);

  return (
    <motion.div
      initial={{ opacity: 0, x: 18 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -18 }}
      transition={{ duration: 0.25 }}
      className="flex flex-col min-h-dvh px-5 pt-5 pb-24"
    >
      {/* Top Bar */}
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={() => {
            playPop(muted, 440);
            onBack();
          }}
          aria-label="Go back"
          className="glass-pill w-9 h-9 rounded-full flex items-center justify-center text-[#766A86] hover:text-[#302344] transition cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>

        <div className="flex items-center gap-1.5">
          <Trophy className="w-4 h-4 text-[#B87A14]" />
          <h1 className="font-display text-lg font-bold text-[#302344]">
            Couples Leaderboard
          </h1>
        </div>

        <button
          type="button"
          onClick={() => {
            playPop(muted, 580);
            fetchLeaderboard();
          }}
          aria-label="Refresh leaderboard"
          className="glass-pill w-9 h-9 rounded-full flex items-center justify-center text-[#766A86] hover:text-[#302344] transition cursor-pointer"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-[#B87A14]' : ''}`} />
        </button>
      </div>

      {/* Scoring Formula Info */}
      <p className="text-[11px] text-center text-[#766A86] mt-2 mb-4">
        Rankings by Date Nights (+100), Streak (+25) &amp; Memories (+15)
      </p>

      {/* Content */}
      {loading && couples.length === 0 ? (
        <div className="flex-1 flex items-center justify-center">
          <p className="text-xs text-[#766A86] animate-pulse">Loading global rankings...</p>
        </div>
      ) : couples.length === 0 ? (
        <div className="glass-card rounded-3xl p-6 text-center my-auto">
          <Sparkles className="w-8 h-8 text-[#B87A14] mx-auto mb-2" />
          <h2 className="font-display text-lg font-bold text-[#302344]">
            No Linked Couples Yet!
          </h2>
          <p className="text-xs text-[#766A86] mt-1.5 leading-relaxed">
            Link your partner in your Profile and play a Date Night to claim the{' '}
            <span className="text-[#B87A14] font-semibold">#1 Spot</span>!
          </p>
        </div>
      ) : (
        <div className="space-y-2.5 flex-1 overflow-y-auto pr-0.5">
          {couples.map((c) => {
            const mine = isMyCouple(c);
            const medal = c.rank <= 3 ? MEDALS[c.rank - 1] : `#${c.rank}`;
            return (
              <div
                key={c.pairKey}
                className={`glass-card rounded-2xl p-3.5 flex items-center justify-between gap-3 transition ${
                  mine
                    ? 'ring-2 ring-[#FF6B8B] bg-[#FF6B8B]/14 shadow-[0_0_22px_rgba(255,107,139,0.3)]'
                    : c.rank === 1
                    ? 'border-[#FFD166]/45 bg-[#FFD166]/10'
                    : ''
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="w-7 text-center font-display text-base font-bold text-[#B87A14] shrink-0">
                    {medal}
                  </span>

                  <div className="flex items-center -space-x-2 shrink-0">
                    <div className="w-9 h-9 rounded-full overflow-hidden ring-2 ring-[#FF6B8B]/70 bg-[#1c1635]">
                      <AnimalAvatar id={c.p1.avatar} avatarUrl={c.p1.avatarUrl} size="sm" />
                    </div>
                    <div className="w-9 h-9 rounded-full overflow-hidden ring-2 ring-[#FFD166]/70 bg-[#1c1635]">
                      <AnimalAvatar id={c.p2.avatar} avatarUrl={c.p2.avatarUrl} size="sm" />
                    </div>
                  </div>

                  <div className="min-w-0">
                    <p className="font-display text-sm font-bold text-[#302344] truncate">
                      {c.p1.name} &amp; {c.p2.name}
                      {mine && (
                        <span className="ml-1.5 text-[10px] font-semibold text-[#D64174]">
                          (You)
                        </span>
                      )}
                    </p>
                    <div className="flex items-center gap-2.5 text-[10px] text-[#766A86] mt-0.5">
                      <span>🎲 {c.totalDates} Dates</span>
                      <span className="inline-flex items-center gap-0.5">
                        <Flame className="w-2.5 h-2.5 text-[#B87A14]" />
                        {c.streak}
                      </span>
                      <span className="inline-flex items-center gap-0.5">
                        <Heart className="w-2.5 h-2.5 text-[#FF6B8B] fill-current" />
                        {c.memoriesCount}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="text-right shrink-0">
                  <p className="font-display text-base font-bold text-[#B87A14]">
                    {c.score}
                  </p>
                  <p className="text-[9px] uppercase tracking-wider text-[#766A86]">
                    pts
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </motion.div>
  );
}
