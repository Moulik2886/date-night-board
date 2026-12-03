import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Crown,
  Heart,
  Zap,
  Dice5,
  RotateCcw,
  Home,
  Sparkles,
  Camera,
  Check,
  Pencil,
  Trophy,
} from 'lucide-react';
import { AnimalAvatar } from './Avatars';
import { WINNER_WISHES, pickRandom } from '../data/cards';
import { downloadRecapPoster } from '../utils/recapPoster';
import { playPop, playChime } from '../utils/sound';

const CONFETTI_COLORS = ['#FFD166', '#FF6B8B', '#64DFDF', '#FF9F68', '#C77DFF'];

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
  const [editingWish, setEditingWish] = useState(false);
  const [customWishDraft, setCustomWishDraft] = useState('');
  const [downloading, setDownloading] = useState(false);
  const [downloaded, setDownloaded] = useState(false);

  const p1Wins = winner?.name ? winner.name === p1Info.name : positions.p1 >= positions.p2;
  const p1Pct = Math.min(100, Math.round(((positions.p1 || 0) / 28) * 100));
  const p2Pct = Math.min(100, Math.round(((positions.p2 || 0) / 28) * 100));
  const syncRate =
    syncStats.total > 0 ? Math.round((syncStats.matched / syncStats.total) * 100) : 100;

  // Lightweight GPU-friendly celebratory confetti burst on mount
  const confettiPieces = useMemo(
    () =>
      Array.from({ length: 20 }, (_, i) => ({
        id: i,
        left: `${6 + ((i * 4.7) % 88)}%`,
        delay: (i % 5) * 0.12,
        duration: 2.2 + (i % 4) * 0.45,
        color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
        size: 6 + (i % 3) * 2,
        drift: (i % 2 === 0 ? 1 : -1) * (12 + (i % 4) * 8),
        isCircle: i % 3 === 0,
      })),
    []
  );

  const handleDownloadPoster = async () => {
    if (downloading) return;
    playChime(muted);
    setDownloading(true);
    try {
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
      setDownloaded(true);
      setTimeout(() => setDownloaded(false), 2600);
    } finally {
      setDownloading(false);
    }
  };

  const handleRerollWish = () => {
    playPop(muted, 620);
    setEditingWish(false);
    const others = WINNER_WISHES.filter((w) => w !== wish);
    setWish(pickRandom(others, WINNER_WISHES[0]));
  };

  const handleSaveCustomWish = (e) => {
    e.preventDefault();
    const trimmed = customWishDraft.trim();
    if (trimmed) {
      playChime(muted);
      setWish(trimmed);
    }
    setEditingWish(false);
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.28 }}
      className="relative min-h-dvh w-full overflow-x-hidden overflow-y-auto px-4 pt-5 pb-7 flex flex-col"
    >
      {/* Ambient Victory Glow */}
      <div
        className="pointer-events-none fixed inset-0 -z-10"
        style={{
          background:
            'radial-gradient(circle at 50% 14%, rgba(255, 209, 102, 0.18) 0%, rgba(255, 107, 139, 0.10) 38%, transparent 72%)',
        }}
      />

      {/* Celebratory Confetti Shower */}
      <div className="pointer-events-none fixed inset-x-0 top-0 h-80 overflow-hidden z-0">
        {confettiPieces.map((piece) => (
          <motion.span
            key={piece.id}
            initial={{ y: -20, x: 0, opacity: 0.95, rotate: 0 }}
            animate={{
              y: 290,
              x: piece.drift,
              opacity: 0,
              rotate: 260,
            }}
            transition={{
              duration: piece.duration,
              delay: piece.delay,
              ease: 'easeOut',
            }}
            style={{
              position: 'absolute',
              left: piece.left,
              width: piece.size,
              height: piece.isCircle ? piece.size : piece.size * 0.55,
              backgroundColor: piece.color,
              borderRadius: piece.isCircle ? '9999px' : '2px',
            }}
          />
        ))}
      </div>

      <div className="relative z-10 w-full max-w-md mx-auto flex-1 flex flex-col justify-between gap-4">
        {/* Top Badge */}
        <div className="text-center">
          <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full glass-pill text-[11px] font-display font-bold uppercase tracking-wider text-[#B87A14] border border-[#FFD166]/30">
            <Trophy className="w-3.5 h-3.5" />
            <span>Date Night Champion</span>
          </span>
        </div>

        {/* Winner Crown Hero */}
        <motion.div
          initial={{ scale: 0.9, y: 12, opacity: 0 }}
          animate={{ scale: 1, y: 0, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 300, damping: 22 }}
          className="flex flex-col items-center text-center"
        >
          <div className="relative">
            <div className="absolute -inset-4 rounded-full bg-gradient-to-tr from-[#FFD166]/35 via-[#FF6B8B]/25 to-[#64DFDF]/25 blur-xl pointer-events-none" />
            <motion.div
              initial={{ y: -14, rotate: -10, opacity: 0 }}
              animate={{ y: 0, rotate: 0, opacity: 1 }}
              transition={{ delay: 0.15, type: 'spring', stiffness: 320, damping: 18 }}
              className="absolute -top-4 left-1/2 -translate-x-1/2 z-20 w-8 h-8 rounded-full bg-gradient-to-br from-[#FFE58F] to-[#FFB703] flex items-center justify-center shadow-[0_4px_14px_rgba(255,209,102,0.7)] border border-white/40"
            >
              <Crown className="w-4 h-4 text-[#161129]" />
            </motion.div>

            <div className="relative w-24 h-24 rounded-full overflow-hidden ring-4 ring-[#FFD166] shadow-[0_0_34px_rgba(255,209,102,0.55)] bg-[#1c1635]">
              <AnimalAvatar id={winner?.avatar || p1Info.avatar} size="lg" />
            </div>

            <span className="absolute -bottom-2 left-1/2 -translate-x-1/2 px-2.5 py-0.5 rounded-full bg-gradient-to-r from-[#FFD166] to-[#FF9F68] text-[#161129] text-[10px] font-display font-extrabold uppercase tracking-wider shadow">
              Winner
            </span>
          </div>

          <h1 className="font-display text-3xl font-extrabold text-[#302344] mt-4 tracking-tight">
            {winner?.name || p1Info.name} Wins!
          </h1>
          <p className="text-xs text-[#766A86] mt-0.5">
            What a night! Sync Chemistry: <span className="text-[#B87A14] font-semibold">{syncRate}%</span> ✨
          </p>
        </motion.div>

        {/* Couple Scoreboard Comparison */}
        <div className="glass-card rounded-2xl p-3 border border-white/10">
          <div className="grid grid-cols-2 gap-3">
            {[
              { info: p1Info, pos: positions.p1 || 0, pct: p1Pct, isWin: p1Wins },
              { info: p2Info, pos: positions.p2 || 0, pct: p2Pct, isWin: !p1Wins },
            ].map((player, idx) => (
              <div
                key={idx}
                className={`rounded-xl p-2.5 flex flex-col gap-1.5 ${
                  player.isWin
                    ? 'bg-[#FFD166]/10 border border-[#FFD166]/35'
                    : 'bg-white/5 border border-white/10'
                }`}
              >
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-full overflow-hidden shrink-0 ring-2 ring-white/20 bg-[#1c1635]">
                    <AnimalAvatar id={player.info.avatar} size="sm" />
                  </div>
                  <div className="min-w-0 flex-1 text-left">
                    <div className="flex items-center gap-1">
                      <p className="text-xs font-bold text-[#302344] truncate">
                        {player.info.name}
                      </p>
                      {player.isWin && <Crown className="w-3 h-3 text-[#B87A14] shrink-0" />}
                    </div>
                    <p className="text-[10px] text-[#766A86]">
                      Tile {player.pos}/28
                    </p>
                  </div>
                </div>
                <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${player.pct}%` }}
                    transition={{ duration: 0.7, delay: 0.2, ease: 'easeOut' }}
                    className={`h-full rounded-full ${
                      player.isWin
                        ? 'bg-gradient-to-r from-[#FFD166] to-[#FF9F68]'
                        : 'bg-gradient-to-r from-[#FF6B8B] to-[#C77DFF]'
                    }`}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Winner's Date Wish Card */}
        <div
          className="rounded-3xl p-4 text-center border border-[#FFD166]/45 shadow-[inset_0_1px_0_rgba(255,255,255,0.2),0_12px_30px_-8px_rgba(255,209,102,0.22)]"
          style={{
            background:
              'linear-gradient(145deg, rgba(255, 209, 102, 0.16) 0%, rgba(255, 107, 139, 0.12) 100%)',
          }}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] font-bold uppercase tracking-widest text-[#B87A14] flex items-center gap-1">
              <Sparkles className="w-3 h-3" />
              Winner&apos;s Date Wish
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  playPop(muted, 540);
                  setCustomWishDraft(wish);
                  setEditingWish((v) => !v);
                }}
                className="text-[11px] text-[#766A86] hover:text-[#302344] flex items-center gap-1 px-2 py-0.5 rounded-full bg-white/10 cursor-pointer"
              >
                <Pencil className="w-2.5 h-2.5 text-[#D64174]" />
                <span>Custom</span>
              </button>
              <button
                type="button"
                onClick={handleRerollWish}
                className="text-[11px] text-[#766A86] hover:text-[#302344] flex items-center gap-1 px-2 py-0.5 rounded-full bg-white/10 cursor-pointer"
              >
                <Sparkles className="w-2.5 h-2.5 text-[#B87A14]" />
                <span>Swap</span>
              </button>
            </div>
          </div>

          {editingWish ? (
            <form onSubmit={handleSaveCustomWish} className="mt-2.5 flex gap-1.5">
              <input
                type="text"
                value={customWishDraft}
                onChange={(e) => setCustomWishDraft(e.target.value)}
                maxLength={120}
                placeholder="Type your special date wish..."
                className="flex-1 px-3 py-1.5 rounded-xl bg-white/90 border border-[#E9DDFB] text-xs text-[#302344] placeholder:text-[#A69AAF] focus:outline-none focus:border-[#FFD166]"
                autoFocus
              />
              <button
                type="submit"
                className="px-3 py-1.5 rounded-xl bg-[#FFD166] text-[#161129] text-xs font-bold cursor-pointer"
              >
                Save
              </button>
            </form>
          ) : (
            <AnimatePresence mode="wait">
              <motion.p
                key={wish}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.18 }}
                className="font-display text-base font-semibold text-[#302344] mt-2.5 leading-snug"
              >
                &ldquo;{wish}&rdquo;
              </motion.p>
            </AnimatePresence>
          )}
        </div>

        {/* 3 Recap Stats */}
        <div className="grid grid-cols-3 gap-2.5">
          <div className="glass-card rounded-2xl py-2.5 px-2 text-center border border-white/10">
            <div className="w-7 h-7 rounded-full bg-[#FF9F68]/15 flex items-center justify-center mx-auto mb-1">
              <Dice5 className="w-3.5 h-3.5 text-[#FF9F68]" />
            </div>
            <p className="font-display text-lg font-bold text-[#302344]">{rollsCount}</p>
            <p className="text-[10px] text-[#766A86]">Dice Rolls</p>
          </div>

          <div className="glass-card rounded-2xl py-2.5 px-2 text-center border border-white/10">
            <div className="w-7 h-7 rounded-full bg-[#FFD166]/15 flex items-center justify-center mx-auto mb-1">
              <Zap className="w-3.5 h-3.5 text-[#B87A14]" />
            </div>
            <p className="font-display text-lg font-bold text-[#B87A14]">
              {syncStats.matched}/{syncStats.total}
            </p>
            <p className="text-[10px] text-[#766A86]">Sync Match</p>
          </div>

          <div className="glass-card rounded-2xl py-2.5 px-2 text-center border border-white/10">
            <div className="w-7 h-7 rounded-full bg-[#FF6B8B]/15 flex items-center justify-center mx-auto mb-1">
              <Heart className="w-3.5 h-3.5 text-[#FF6B8B] fill-current" />
            </div>
            <p className="font-display text-lg font-bold text-[#FF6B8B]">
              {savedMemories.length}
            </p>
            <p className="text-[10px] text-[#766A86]">Saved Cards</p>
          </div>
        </div>

        {/* Saved Memories Tonight Preview */}
        {savedMemories.length > 0 && (
          <div className="space-y-1.5 max-h-[120px] overflow-y-auto pr-0.5">
            <p className="text-[11px] font-semibold text-[#766A86] px-1">
              Saved Tonight ❤️
            </p>
            {savedMemories.map((m, i) => (
              <div key={i} className="glass-card rounded-2xl px-3.5 py-2 flex items-start gap-2.5">
                <Heart className="w-3.5 h-3.5 text-[#FF6B8B] fill-current shrink-0 mt-0.5" />
                <p className="text-xs text-[#302344] leading-snug">{m.text}</p>
              </div>
            ))}
          </div>
        )}

        {/* Action Buttons */}
        <div className="space-y-2.5 pt-1">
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
              className="py-3 rounded-full glass-pill text-xs font-semibold text-[#B87A14] flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
            >
              {downloaded ? (
                <>
                  <Check className="w-3.5 h-3.5 text-[#64DFDF]" />
                  <span className="text-[#64DFDF]">Saved!</span>
                </>
              ) : (
                <>
                  <Camera className="w-3.5 h-3.5" />
                  <span>{downloading ? 'Saving...' : 'Save Pic'}</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                playPop(muted, 580);
                onOpenMemoryJar();
              }}
              className="py-3 rounded-full glass-pill text-xs font-semibold text-[#302344] flex items-center justify-center gap-1.5 cursor-pointer"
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
              className="py-3 rounded-full glass-pill text-xs font-semibold text-[#766A86] flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Home className="w-3.5 h-3.5" />
              <span>Home</span>
            </button>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
