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
  const winnerPlayer = p1Wins ? p1Info : p2Info;
  const runnerUpPlayer = p1Wins ? p2Info : p1Info;
  const p1Pct = Math.min(100, Math.round(((positions.p1 || 0) / 28) * 100));
  const p2Pct = Math.min(100, Math.round(((positions.p2 || 0) / 28) * 100));
  const syncRate =
    syncStats.total > 0 ? Math.round((syncStats.matched / syncStats.total) * 100) : 100;

  const confettiPieces = useMemo(
    () =>
      Array.from({ length: 24 }, (_, i) => ({
        id: i,
        left: `${5 + ((i * 4.2) % 90)}%`,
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
      className="relative min-h-dvh w-full overflow-x-hidden overflow-y-auto px-4 pt-4 pb-8 flex flex-col"
    >
      {/* Ambient Pastel Celebration Glow */}
      <div
        className="pointer-events-none fixed inset-0 -z-10"
        style={{
          background:
            'radial-gradient(circle at 50% 15%, rgba(255, 232, 163, 0.5) 0%, rgba(255, 182, 201, 0.3) 40%, transparent 75%)',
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

      <div className="relative z-10 w-full max-w-md mx-auto flex-1 flex flex-col gap-2.5">
        {/* HERO VICTORY SHOWCASE CARD */}
        <motion.div
          initial={{ scale: 0.94, y: 12, opacity: 0 }}
          animate={{ scale: 1, y: 0, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 280, damping: 22 }}
          className="relative rounded-[30px] bg-gradient-to-b from-white/95 via-[#FFF8FB]/95 to-[#FFF4E8]/95 border-2 border-white shadow-[0_20px_50px_rgba(243,111,154,0.16)] px-4 pt-3.5 pb-4 text-center overflow-hidden"
        >
          {/* Decorative Soft Glow Inside Card */}
          <div className="pointer-events-none absolute -top-12 left-1/2 -translate-x-1/2 w-56 h-56 rounded-full bg-gradient-to-tr from-[#FFE8A3]/45 via-[#FFB6C9]/35 to-[#E9DDFB]/40 blur-2xl" />

          {/* Top Champion Pill */}
          <div className="relative z-10 flex justify-center">
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-gradient-to-r from-[#FFF8E6] to-[#FFE9AD] text-[11px] font-display font-bold uppercase tracking-wider text-[#614A30] border border-white shadow-[0_4px_14px_rgba(184,122,20,0.12)]">
              <Trophy className="w-3.5 h-3.5 text-[#9A630C]" />
              <span>Date Night Champion</span>
            </span>
          </div>

          {/* Dual Podium Avatars */}
          <div className="relative z-10 flex items-end justify-center gap-4 mt-3">
            {/* Runner-up Mini Avatar */}
            <div className="flex flex-col items-center">
              <div className="w-14 h-14 rounded-full overflow-hidden ring-2 ring-white bg-[#FFF0F5] shadow-[0_6px_16px_rgba(120,85,150,0.14)] flex items-center justify-center opacity-95">
                <AnimalAvatar id={runnerUpPlayer.avatar} avatarUrl={runnerUpPlayer.avatarUrl} size="md" />
              </div>
              <span className="mt-1.5 px-2.5 py-0.5 rounded-full bg-[#F8F5FF] border border-[#E9DDFB] text-[10px] font-bold text-[#302344] max-w-[72px] truncate">
                {runnerUpPlayer.name}
              </span>
            </div>

            {/* Center Champion Avatar + 3D Crown */}
            <div className="relative flex flex-col items-center">
              <motion.img
                src="./assets/pastel/crown-3d.png"
                alt="Champion Crown"
                initial={{ y: -14, rotate: -8, opacity: 0 }}
                animate={{ y: [0, -4, 0], rotate: 0, opacity: 1 }}
                transition={{
                  y: { duration: 2.4, repeat: Infinity, ease: 'easeInOut' },
                  opacity: { duration: 0.35 },
                }}
                className="relative z-20 w-11 h-11 -mb-2.5 object-contain drop-shadow-[0_8px_14px_rgba(184,122,20,0.3)]"
              />
              <div className="relative z-10 w-20 h-20 rounded-full overflow-hidden ring-4 ring-[#FFE5A1] border-2 border-white shadow-[0_14px_32px_rgba(243,111,154,0.25)] bg-[#FFF8E6] flex items-center justify-center">
                <AnimalAvatar
                  id={winner?.avatar || winnerPlayer.avatar}
                  avatarUrl={winnerPlayer.avatarUrl}
                  size="lg"
                />
              </div>
              <span className="relative z-20 -mt-2.5 px-3 py-0.5 rounded-full bg-gradient-to-r from-[#FFE9AD] to-[#FFD28D] border border-white text-[#614A30] text-[10px] font-display font-extrabold uppercase tracking-wider shadow">
                Winner
              </span>
            </div>

            {/* Sync Chemistry Pill */}
            <div className="flex flex-col items-center">
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#FFF0F5] to-[#F8F5FF] border border-white shadow-[0_6px_16px_rgba(243,111,154,0.12)] flex flex-col items-center justify-center">
                <Sparkles className="w-3.5 h-3.5 text-[#D64174]" />
                <span className="font-display text-xs font-extrabold text-[#302344] leading-tight mt-0.5">
                  {syncRate}%
                </span>
              </div>
              <span className="mt-1.5 px-2.5 py-0.5 rounded-full bg-[#FFF0F5] border border-[#FFD6E4] text-[10px] font-bold text-[#D64174] uppercase tracking-wide">
                Sync
              </span>
            </div>
          </div>

          {/* Big Winner Headline */}
          <h1 className="relative z-10 font-display text-[26px] font-extrabold text-[#302344] mt-2.5 leading-tight tracking-tight">
            {winner?.name || winnerPlayer.name} Wins!
          </h1>
          <p className="relative z-10 text-xs text-[#766A86] font-medium mt-0.5">
            What an unforgettable cozy date night together
          </p>
        </motion.div>

        {/* BENTO STATS ROW */}
        <div className="grid grid-cols-3 gap-2.5">
          <div className="glass-card rounded-[22px] py-3 px-2 text-center border border-white">
            <div className="w-8 h-8 rounded-xl bg-[#FFE9D8] flex items-center justify-center mx-auto mb-1">
              <Dice5 className="w-4 h-4 text-[#C45E2A]" />
            </div>
            <p className="font-display text-lg font-bold text-[#302344] leading-none">{rollsCount}</p>
            <p className="text-[10px] font-semibold text-[#766A86] mt-1">Dice Rolls</p>
          </div>

          <div className="glass-card rounded-[22px] py-3 px-2 text-center border border-white">
            <div className="w-8 h-8 rounded-xl bg-[#FFF5D6] flex items-center justify-center mx-auto mb-1">
              <Zap className="w-4 h-4 text-[#9A630C]" />
            </div>
            <p className="font-display text-lg font-bold text-[#9A630C] leading-none">
              {syncStats.matched}/{syncStats.total}
            </p>
            <p className="text-[10px] font-semibold text-[#766A86] mt-1">Sync Match</p>
          </div>

          <div className="glass-card rounded-[22px] py-3 px-2 text-center border border-white">
            <div className="w-8 h-8 rounded-xl bg-[#FFE8F0] flex items-center justify-center mx-auto mb-1">
              <Heart className="w-4 h-4 text-[#D64174] fill-current" />
            </div>
            <p className="font-display text-lg font-bold text-[#D64174] leading-none">
              {savedMemories.length}
            </p>
            <p className="text-[10px] font-semibold text-[#766A86] mt-1">Saved Cards</p>
          </div>
        </div>

        {/* FEATURED WINNER'S DATE WISH TICKET */}
        <div className="rounded-[26px] p-4 bg-gradient-to-br from-[#FFF8EC]/95 via-[#FFF2F7]/95 to-[#F8F5FF]/95 border-2 border-white shadow-[0_12px_30px_rgba(243,111,154,0.12)]">
          <div className="rounded-[18px] border border-dashed border-[#FFD28D] bg-white/60 p-3.5 text-center">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#9A630C] flex items-center gap-1 whitespace-nowrap">
                <Crown className="w-3.5 h-3.5 text-[#9A630C] shrink-0" />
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
                  className="text-[11px] font-semibold text-[#302344] hover:bg-white flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/90 border border-[#E9DDFB] shadow-xs cursor-pointer transition"
                >
                  <Pencil className="w-2.5 h-2.5 text-[#D64174]" />
                  <span>Custom</span>
                </button>
                <button
                  type="button"
                  onClick={handleRerollWish}
                  className="text-[11px] font-semibold text-[#302344] hover:bg-white flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/90 border border-[#E9DDFB] shadow-xs cursor-pointer transition"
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
                  className="font-display text-[17px] font-bold text-[#302344] mt-3 leading-snug"
                >
                  &ldquo;{wish}&rdquo;
                </motion.p>
              </AnimatePresence>
            )}
          </div>
        </div>

        {/* BOARD RACE PROGRESS CARD */}
        <div className="glass-card rounded-[24px] p-3.5 border border-white space-y-2.5">
          <div className="flex items-center justify-between px-0.5">
            <span className="text-[10px] font-bold uppercase tracking-widest text-[#766A86]">
              Board Finish
            </span>
            <span className="text-[10px] font-semibold text-[#766A86]">28 Tiles</span>
          </div>

          {[
            { info: p1Info, pos: positions.p1 || 0, pct: p1Pct, isWin: p1Wins },
            { info: p2Info, pos: positions.p2 || 0, pct: p2Pct, isWin: !p1Wins },
          ].map((player, idx) => (
            <div key={idx} className="flex items-center gap-2.5">
              <div
                className={`w-9 h-9 rounded-full overflow-hidden shrink-0 ring-2 ring-white flex items-center justify-center ${
                  player.isWin ? 'bg-[#FFF8E6]' : 'bg-[#FFF0F5]'
                }`}
              >
                <AnimalAvatar id={player.info.avatar} avatarUrl={player.info.avatarUrl} size="sm" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className="font-bold text-[#302344] truncate flex items-center gap-1">
                    {player.info.name}
                    {player.isWin && <Crown className="w-3 h-3 text-[#9A630C] shrink-0" />}
                  </span>
                  <span className="text-[11px] font-bold text-[#766A86]">
                    {player.pos}/28
                  </span>
                </div>
                <div className="h-2 w-full rounded-full bg-[#E9DDFB]/75 overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${player.pct}%` }}
                    transition={{ duration: 0.7, delay: 0.15, ease: 'easeOut' }}
                    className={`h-full rounded-full ${
                      player.isWin
                        ? 'bg-gradient-to-r from-[#FFD28D] to-[#FF9F68]'
                        : 'bg-gradient-to-r from-[#FF8EAC] to-[#C5A8F4]'
                    }`}
                  />
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Saved Memories Tonight Preview */}
        {savedMemories.length > 0 && (
          <div className="space-y-1.5 max-h-[120px] overflow-y-auto pr-0.5">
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

        {/* ACTION BUTTONS */}
        <div className="space-y-2.5 pt-1 mt-auto">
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
