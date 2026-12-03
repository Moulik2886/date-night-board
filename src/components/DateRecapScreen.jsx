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

const CONFETTI_COLORS = ['#FFD28D', '#FF8EAC', '#C5A8F4', '#FFD6C2', '#BFECE3'];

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

  const confettiPieces = useMemo(
    () =>
      Array.from({ length: 22 }, (_, i) => ({
        id: i,
        left: `${6 + ((i * 4.5) % 88)}%`,
        delay: (i % 5) * 0.12,
        duration: 2.3 + (i % 4) * 0.45,
        color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
        size: 7 + (i % 3) * 2,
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
      className="relative min-h-dvh w-full overflow-x-hidden overflow-y-auto px-4 pt-5 pb-8 flex flex-col"
    >
      {/* Soft Pastel Celebration Ambient Glow */}
      <div
        className="pointer-events-none fixed inset-0 -z-10"
        style={{
          background:
            'radial-gradient(circle at 50% 16%, rgba(255, 232, 163, 0.45) 0%, rgba(255, 182, 201, 0.28) 38%, transparent 72%)',
        }}
      />

      {/* Pastel Confetti Shower */}
      <div className="pointer-events-none fixed inset-x-0 top-0 h-80 overflow-hidden z-0">
        {confettiPieces.map((piece) => (
          <motion.span
            key={piece.id}
            initial={{ y: -20, x: 0, opacity: 0.95, rotate: 0 }}
            animate={{
              y: 300,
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
              borderRadius: piece.isCircle ? '9999px' : '3px',
            }}
          />
        ))}
      </div>

      <div className="relative z-10 w-full max-w-md mx-auto flex-1 flex flex-col justify-between gap-4">
        {/* Top Champion Badge */}
        <div className="text-center">
          <span className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-gradient-to-r from-[#FFF8E6] to-[#FFE9AD] text-[11px] font-display font-bold uppercase tracking-wider text-[#614A30] border border-white shadow-[0_6px_18px_rgba(120,85,150,0.10)]">
            <Trophy className="w-3.5 h-3.5 text-[#9A630C]" />
            <span>Date Night Champion</span>
          </span>
        </div>

        {/* Winner 3D Crown Hero */}
        <motion.div
          initial={{ scale: 0.92, y: 12, opacity: 0 }}
          animate={{ scale: 1, y: 0, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 300, damping: 22 }}
          className="flex flex-col items-center text-center pt-3"
        >
          <div className="relative flex flex-col items-center">
            <div className="absolute -inset-5 rounded-full bg-gradient-to-tr from-[#FFE8A3]/55 via-[#FFB6C9]/40 to-[#E9DDFB]/50 blur-xl pointer-events-none" />

            {/* 3D Pastel Crown Floating Above Winner */}
            <motion.img
              src="/assets/pastel/crown-3d.png"
              alt="Champion Crown"
              initial={{ y: -16, rotate: -10, opacity: 0 }}
              animate={{ y: [0, -4, 0], rotate: 0, opacity: 1 }}
              transition={{
                y: { duration: 2.4, repeat: Infinity, ease: 'easeInOut' },
                opacity: { duration: 0.35 },
              }}
              className="relative z-20 w-12 h-12 -mb-3 object-contain drop-shadow-[0_8px_14px_rgba(184,122,20,0.28)]"
            />

            <div className="relative z-10 w-24 h-24 rounded-full overflow-hidden ring-4 ring-[#FFE5A1] border-2 border-white shadow-[0_14px_34px_rgba(243,111,154,0.22)] bg-[#FFF8E6]">
              <AnimalAvatar id={winner?.avatar || p1Info.avatar} size="lg" />
            </div>

            <span className="relative z-20 -mt-3 px-3 py-0.5 rounded-full bg-gradient-to-r from-[#FFE9AD] to-[#FFD28D] border border-white text-[#614A30] text-[10px] font-display font-extrabold uppercase tracking-wider shadow-[0_4px_12px_rgba(120,85,150,0.14)]">
              Winner
            </span>
          </div>

          <h1 className="font-display text-3xl font-extrabold text-[#302344] mt-3 tracking-tight">
            {winner?.name || p1Info.name} Wins!
          </h1>

          <div className="inline-flex items-center gap-1.5 mt-1.5 px-3 py-1 rounded-full bg-white/80 backdrop-blur-md border border-white shadow-[0_4px_12px_rgba(120,85,150,0.06)]">
            <Sparkles className="w-3.5 h-3.5 text-[#D64174]" />
            <span className="text-xs text-[#766A86] font-medium">
              Sync Chemistry:{' '}
              <span className="text-[#9A630C] font-bold">{syncRate}%</span>
            </span>
          </div>
        </motion.div>

        {/* Couple Scoreboard Comparison */}
        <div className="glass-card rounded-[24px] p-3.5 border border-white shadow-[0_10px_28px_rgba(120,85,150,0.08)]">
          <div className="grid grid-cols-2 gap-3">
            {[
              { info: p1Info, pos: positions.p1 || 0, pct: p1Pct, isWin: p1Wins },
              { info: p2Info, pos: positions.p2 || 0, pct: p2Pct, isWin: !p1Wins },
            ].map((player, idx) => (
              <div
                key={idx}
                className={`rounded-2xl p-3 flex flex-col gap-2 ${
                  player.isWin
                    ? 'bg-gradient-to-br from-[#FFF9E6] to-[#FFEFC2]/75 border border-[#FFD28D]/70 shadow-sm'
                    : 'bg-[#F8F5FF]/90 border border-[#E9DDFB]'
                }`}
              >
                <div className="flex items-center gap-2">
                  <div
                    className={`w-9 h-9 rounded-full overflow-hidden shrink-0 ring-2 ring-white ${
                      player.isWin ? 'bg-[#FFF8E6]' : 'bg-[#FFF0F5]'
                    }`}
                  >
                    <AnimalAvatar id={player.info.avatar} size="sm" />
                  </div>
                  <div className="min-w-0 flex-1 text-left">
                    <div className="flex items-center gap-1">
                      <p className="text-xs font-bold text-[#302344] truncate">
                        {player.info.name}
                      </p>
                      {player.isWin && <Crown className="w-3.5 h-3.5 text-[#9A630C] shrink-0" />}
                    </div>
                    <p className="text-[10px] font-medium text-[#766A86]">
                      Tile {player.pos}/28
                    </p>
                  </div>
                </div>
                <div className="h-2 w-full rounded-full bg-[#E9DDFB]/70 overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${player.pct}%` }}
                    transition={{ duration: 0.7, delay: 0.2, ease: 'easeOut' }}
                    className={`h-full rounded-full ${
                      player.isWin
                        ? 'bg-gradient-to-r from-[#FFD28D] to-[#FF9F68]'
                        : 'bg-gradient-to-r from-[#FF8EAC] to-[#C5A8F4]'
                    }`}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Winner's Date Wish Card */}
        <div className="rounded-[24px] p-4 text-center bg-gradient-to-br from-[#FFF7EC]/95 via-[#FFF0F6]/95 to-[#F8F5FF]/95 border border-white shadow-[0_12px_30px_rgba(243,111,154,0.12)]">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] font-bold uppercase tracking-widest text-[#9A630C] flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5 text-[#D64174]" />
              Winner&apos;s Date Wish
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  playPop(muted, 540);
                  setCustomWishDraft(wish);
                  setEditingWish((v) => !v);
                }}
                className="text-[11px] font-semibold text-[#302344] hover:bg-white flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/85 border border-[#E9DDFB] shadow-xs cursor-pointer transition"
              >
                <Pencil className="w-2.5 h-2.5 text-[#D64174]" />
                <span>Custom</span>
              </button>
              <button
                type="button"
                onClick={handleRerollWish}
                className="text-[11px] font-semibold text-[#302344] hover:bg-white flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/85 border border-[#E9DDFB] shadow-xs cursor-pointer transition"
              >
                <Sparkles className="w-2.5 h-2.5 text-[#9A630C]" />
                <span>Swap</span>
              </button>
            </div>
          </div>

          {editingWish ? (
            <form onSubmit={handleSaveCustomWish} className="mt-3 flex gap-2">
              <input
                type="text"
                value={customWishDraft}
                onChange={(e) => setCustomWishDraft(e.target.value)}
                maxLength={120}
                placeholder="Type your special date wish..."
                className="flex-1 px-3 py-2 rounded-xl bg-white border border-[#E9DDFB] text-xs text-[#302344] placeholder:text-[#766A86]/80 focus:outline-none focus:border-[#E04D7E]"
                autoFocus
              />
              <button
                type="submit"
                className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-[#FFE9AD] to-[#FFD28D] text-[#614A30] text-xs font-display font-bold cursor-pointer shadow-xs"
              >
                Save
              </button>
            </form>
          ) : (
            <AnimatePresence>
              <motion.p
                key={wish}
                initial={{ opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -5 }}
                transition={{ duration: 0.18 }}
                className="font-display text-base font-bold text-[#302344] mt-3 leading-snug"
              >
                &ldquo;{wish}&rdquo;
              </motion.p>
            </AnimatePresence>
          )}
        </div>

        {/* 3 Recap Stats */}
        <div className="grid grid-cols-3 gap-2.5">
          <div className="glass-card rounded-[20px] py-3 px-2 text-center border border-white">
            <div className="w-8 h-8 rounded-full bg-[#FFE9D8] flex items-center justify-center mx-auto mb-1.5">
              <Dice5 className="w-4 h-4 text-[#C45E2A]" />
            </div>
            <p className="font-display text-lg font-bold text-[#302344]">{rollsCount}</p>
            <p className="text-[10px] font-medium text-[#766A86]">Dice Rolls</p>
          </div>

          <div className="glass-card rounded-[20px] py-3 px-2 text-center border border-white">
            <div className="w-8 h-8 rounded-full bg-[#FFF5D6] flex items-center justify-center mx-auto mb-1.5">
              <Zap className="w-4 h-4 text-[#9A630C]" />
            </div>
            <p className="font-display text-lg font-bold text-[#9A630C]">
              {syncStats.matched}/{syncStats.total}
            </p>
            <p className="text-[10px] font-medium text-[#766A86]">Sync Match</p>
          </div>

          <div className="glass-card rounded-[20px] py-3 px-2 text-center border border-white">
            <div className="w-8 h-8 rounded-full bg-[#FFE8F0] flex items-center justify-center mx-auto mb-1.5">
              <Heart className="w-4 h-4 text-[#D64174] fill-current" />
            </div>
            <p className="font-display text-lg font-bold text-[#D64174]">
              {savedMemories.length}
            </p>
            <p className="text-[10px] font-medium text-[#766A86]">Saved Cards</p>
          </div>
        </div>

        {/* Saved Memories Tonight Preview */}
        {savedMemories.length > 0 && (
          <div className="space-y-1.5 max-h-[130px] overflow-y-auto pr-0.5">
            <p className="text-[11px] font-bold text-[#766A86] px-1 flex items-center gap-1.5">
              <Heart className="w-3 h-3 text-[#D64174] fill-current" />
              <span>Saved Tonight</span>
            </p>
            {savedMemories.map((m, i) => (
              <div
                key={i}
                className="glass-card rounded-2xl px-3.5 py-2.5 flex items-start gap-2.5 border border-white"
              >
                <Heart className="w-3.5 h-3.5 text-[#D64174] fill-current shrink-0 mt-0.5" />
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
            className="w-full py-3.5 rounded-full bg-gradient-to-r from-[#E04D7E] via-[#F36F9A] to-[#FF759F] text-white shadow-[0_10px_24px_rgba(224,77,126,0.32)] font-display font-bold text-base flex items-center justify-center gap-2 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Play Another Round</span>
          </motion.button>

          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              disabled={downloading}
              onClick={handleDownloadPoster}
              className="py-3 rounded-full bg-white/85 backdrop-blur-md border border-white shadow-[0_4px_14px_rgba(120,85,150,0.08)] text-xs font-semibold text-[#9A630C] flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60 hover:bg-white transition"
            >
              {downloaded ? (
                <>
                  <Check className="w-3.5 h-3.5 text-[#0D9488]" />
                  <span className="text-[#0D9488]">Saved!</span>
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
              className="py-3 rounded-full bg-white/85 backdrop-blur-md border border-white shadow-[0_4px_14px_rgba(120,85,150,0.08)] text-xs font-semibold text-[#302344] flex items-center justify-center gap-1.5 cursor-pointer hover:bg-white transition"
            >
              <Heart className="w-3.5 h-3.5 text-[#D64174] fill-current" />
              <span>Memories</span>
            </button>

            <button
              type="button"
              onClick={() => {
                playPop(muted, 440);
                onGoHome();
              }}
              className="py-3 rounded-full bg-white/85 backdrop-blur-md border border-white shadow-[0_4px_14px_rgba(120,85,150,0.08)] text-xs font-semibold text-[#766A86] flex items-center justify-center gap-1.5 cursor-pointer hover:bg-white transition"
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
