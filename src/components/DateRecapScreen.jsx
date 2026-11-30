import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Crown, Heart, Zap, Dice5, RotateCcw, Home, Sparkles, Camera } from 'lucide-react';
import { AnimalAvatar } from './Avatars';
import { WINNER_WISHES, pickRandom } from '../data/cards';
import { downloadRecapPoster } from '../utils/recapPoster';
import { playPop, playChime } from '../utils/sound';

export default function DateRecapScreen({
  winner,
  p1Info,
  p2Info,
  positions,
  rollsCount,
  syncStats,
  savedMemories,
  muted,
  onPlayAgain,
  onOpenMemoryJar,
  onGoHome,
}) {
  const [wish, setWish] = useState(winner?.wish || WINNER_WISHES[0]);
  const [downloading, setDownloading] = useState(false);

  const handleDownloadPoster = async () => {
    if (downloading) return;
    playChime(muted);
    setDownloading(true);
    await downloadRecapPoster({
      winner,
      p1Info,
      p2Info,
      positions,
      wish,
      rollsCount,
      syncStats,
      savedMemories,
    });
    setDownloading(false);
  };

  const handleRerollWish = () => {
    playPop(muted, 620);
    const others = WINNER_WISHES.filter((w) => w !== wish);
    setWish(pickRandom(others, WINNER_WISHES[0]));
  };

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.96 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.96 }}
      transition={{ duration: 0.3 }}
      className="relative flex flex-col justify-between min-h-dvh px-5 pt-6 pb-7 overflow-hidden"
    >
      {/* Subtle celebratory sparkles */}
      <div className="pointer-events-none absolute inset-x-0 top-6 flex justify-around opacity-65">
        <motion.span
          animate={{ y: [0, -8, 0], rotate: [0, 15, 0] }}
          transition={{ duration: 2.4, repeat: Infinity }}
          className="text-xl"
        >
          ✨
        </motion.span>
        <motion.span
          animate={{ y: [0, -10, 0], rotate: [0, -15, 0] }}
          transition={{ duration: 2.8, repeat: Infinity, delay: 0.3 }}
          className="text-xl"
        >
          🎉
        </motion.span>
        <motion.span
          animate={{ y: [0, -7, 0] }}
          transition={{ duration: 2.2, repeat: Infinity, delay: 0.6 }}
          className="text-xl"
        >
          💖
        </motion.span>
      </div>

      {/* Top Badge */}
      <div className="text-center">
        <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full glass-pill text-[11px] font-display font-bold uppercase tracking-wider text-[#FFD166]">
          <Crown className="w-3.5 h-3.5" />
          <span>Tonight&apos;s Date Recap</span>
        </span>
      </div>

      {/* Winner Crown Hero */}
      <div className="flex flex-col items-center text-center mt-3">
        <div className="relative">
          <div className="absolute -inset-3 rounded-full bg-[#FFD166]/30 blur-xl animate-pulse pointer-events-none" />
          <div className="relative w-24 h-24 rounded-full overflow-hidden ring-4 ring-[#FFD166] shadow-[0_0_32px_rgba(255,209,102,0.65)] bg-[#1c1635]">
            <AnimalAvatar id={winner?.avatar || p1Info.avatar} size="lg" />
          </div>
          <span className="absolute -top-3 left-1/2 -translate-x-1/2 text-2xl drop-shadow">
            👑
          </span>
        </div>

        <h1 className="font-display text-3xl font-bold text-white mt-3">
          {winner?.name || p1Info.name} Wins!
        </h1>
        <p className="text-xs text-white/60 mt-0.5">
          {p1Info.name} ({positions.p1}/28) • {p2Info.name} ({positions.p2}/28)
        </p>
      </div>

      {/* Winner's Date Wish Card */}
      <div
        className="rounded-3xl p-4 mt-4 text-center backdrop-blur-xl border border-[#FFD166]/45 shadow-[inset_0_1px_0_rgba(255,255,255,0.2),0_12px_30px_-8px_rgba(255,209,102,0.25)]"
        style={{
          background:
            'linear-gradient(145deg, rgba(255, 209, 102, 0.16) 0%, rgba(255, 107, 139, 0.12) 100%)',
        }}
      >
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-bold uppercase tracking-widest text-[#FFD166]">
            Winner&apos;s Date Wish
          </span>
          <button
            type="button"
            onClick={handleRerollWish}
            className="text-[11px] text-white/70 hover:text-white flex items-center gap-1 cursor-pointer"
          >
            <Sparkles className="w-3 h-3 text-[#FFD166]" />
            <span>Swap</span>
          </button>
        </div>
        <p className="font-display text-base font-semibold text-white mt-2 leading-snug">
          {wish}
        </p>
      </div>

      {/* 3 Recap Stats */}
      <div className="grid grid-cols-3 gap-2.5 mt-4">
        <div className="glass-card rounded-2xl py-3 px-2 text-center">
          <Dice5 className="w-4 h-4 text-[#FF9F68] mx-auto mb-1" />
          <p className="font-display text-lg font-bold text-white">{rollsCount}</p>
          <p className="text-[10px] text-white/55">Dice Rolls</p>
        </div>

        <div className="glass-card rounded-2xl py-3 px-2 text-center">
          <Zap className="w-4 h-4 text-[#FFD166] mx-auto mb-1" />
          <p className="font-display text-lg font-bold text-[#FFD166]">
            {syncStats.matched}/{syncStats.total}
          </p>
          <p className="text-[10px] text-white/55">Sync Match</p>
        </div>

        <div className="glass-card rounded-2xl py-3 px-2 text-center">
          <Heart className="w-4 h-4 text-[#FF6B8B] fill-current mx-auto mb-1" />
          <p className="font-display text-lg font-bold text-[#FF6B8B]">
            {savedMemories.length}
          </p>
          <p className="text-[10px] text-white/55">Saved Cards</p>
        </div>
      </div>

      {/* Saved Memories Tonight Preview */}
      {savedMemories.length > 0 && (
        <div className="mt-4 space-y-2 max-h-[140px] overflow-y-auto pr-0.5">
          <p className="text-[11px] font-semibold text-white/60 px-1">
            Saved Tonight ❤️
          </p>
          {savedMemories.map((m, i) => (
            <div key={i} className="glass-card rounded-2xl px-3.5 py-2.5 flex items-start gap-2.5">
              <Heart className="w-3.5 h-3.5 text-[#FF6B8B] fill-current shrink-0 mt-0.5" />
              <p className="text-xs text-white/90 leading-snug">{m.text}</p>
            </div>
          ))}
        </div>
      )}

      {/* Action Buttons */}
      <div className="space-y-2.5 mt-5">
        <motion.button
          whileTap={{ scale: 0.97 }}
          type="button"
          onClick={() => {
            playChime(muted);
            onPlayAgain();
          }}
          className="w-full py-3.5 rounded-full btn-primary-glow text-[#161129] font-display font-bold text-base flex items-center justify-center gap-2 cursor-pointer"
        >
          <RotateCcw className="w-4 h-4" />
          <span>Play Another Round</span>
        </motion.button>

        <div className="grid grid-cols-3 gap-2">
          <button
            type="button"
            disabled={downloading}
            onClick={handleDownloadPoster}
            className="py-3 rounded-full glass-pill text-xs font-semibold text-[#FFD166] flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
          >
            <Camera className="w-3.5 h-3.5" />
            <span>{downloading ? 'Saving...' : 'Save Pic'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              playPop(muted, 580);
              onOpenMemoryJar();
            }}
            className="py-3 rounded-full glass-pill text-xs font-semibold text-white flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Heart className="w-3.5 h-3.5 text-[#FF6B8B] fill-current" />
            <span>Memories</span>
          </button>

          <button
            type="button"
            onClick={() => {
              playPop(muted, 440);
              onGoHome();
            }}
            className="py-3 rounded-full glass-pill text-xs font-semibold text-white/80 flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Home className="w-3.5 h-3.5" />
            <span>Home</span>
          </button>
        </div>
      </div>
    </motion.div>
  );
}
