import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, RotateCw, Crown, Sparkles } from 'lucide-react';
import { playPop, playChime } from '../utils/sound';

const SPIN_STORAGE_KEY = 'dnb_spin_usage';
const FREE_DAILY_SPINS = 2;

function getTodayStr() {
  return new Date().toISOString().slice(0, 10);
}

function getDailySpinCount() {
  try {
    const raw = localStorage.getItem(SPIN_STORAGE_KEY);
    if (!raw) return 0;
    const parsed = JSON.parse(raw);
    return parsed?.date === getTodayStr() ? Number(parsed.count || 0) : 0;
  } catch {
    return 0;
  }
}

function incrementDailySpinCount() {
  try {
    const next = getDailySpinCount() + 1;
    localStorage.setItem(SPIN_STORAGE_KEY, JSON.stringify({ date: getTodayStr(), count: next }));
    return next;
  } catch {
    return 1;
  }
}

const WHEEL_DECKS = {
  truth_dare: {
    label: 'Truth or Dare',
    items: [
      { short: 'First Crush', color: '#FFB6C9', textColor: '#302344', text: 'Truth: What was your exact first impression of me?' },
      { short: 'Compliment', color: '#E9DDFB', textColor: '#302344', text: 'Dare: Give me 3 genuine compliments in 10 seconds!' },
      { short: 'Secret Habit', color: '#FFD6C2', textColor: '#302344', text: 'Truth: What cute habit of mine do you secretly love?' },
      { short: 'Sing a Line', color: '#FFE5A1', textColor: '#302344', text: 'Dare: Sing 1 romantic song line right now!' },
      { short: 'Dream Trip', color: '#BFECE3', textColor: '#302344', text: 'Truth: Where is our dream honeymoon / trip destination?' },
      { short: 'Funny Selfie', color: '#FF9EBB', textColor: '#302344', text: 'Dare: Send a goofy selfie or make a funny face!' },
      { short: 'Best Memory', color: '#D9C4FA', textColor: '#302344', text: 'Truth: Which moment together made you happiest?' },
      { short: 'Voice Note', color: '#FFD9AD', textColor: '#302344', text: 'Dare: Say "I adore you" in your cutest dramatic voice!' },
    ],
  },
  food_movie: {
    label: 'Food & Movie',
    items: [
      { short: 'Pizza Night', color: '#FFB6C9', textColor: '#302344', text: 'Order Pizza & Garlic Bread tonight! 🍕' },
      { short: 'Rom-Com', color: '#E9DDFB', textColor: '#302344', text: 'Watch a cozy Rom-Com movie together! 🎬' },
      { short: 'Ice Cream', color: '#FFD6C2', textColor: '#302344', text: 'Late night Ice Cream / Dessert run! 🍨' },
      { short: 'Thriller', color: '#FFE5A1', textColor: '#302344', text: 'Watch a Thriller movie with lights off! 👻' },
      { short: 'Street Food', color: '#BFECE3', textColor: '#302344', text: 'Go for Momos / Chaat / Street Food date! 🥟' },
      { short: 'Series Night', color: '#FF9EBB', textColor: '#302344', text: 'Binge 2 episodes of a new series together! 📺' },
      { short: 'Cook-Off', color: '#D9C4FA', textColor: '#302344', text: 'Make each other’s favorite pasta live on call! 🍝' },
      { short: 'Iced Coffee', color: '#FFD9AD', textColor: '#302344', text: 'Iced Coffee + deep 30-min late night talk! ☕' },
    ],
  },
  date_tasks: {
    label: 'Couple Tasks',
    items: [
      { short: 'Tight Hug', color: '#FFB6C9', textColor: '#302344', text: 'Next time we meet: 1-minute tight hug mandatory! 🤗' },
      { short: 'Plan Date', color: '#E9DDFB', textColor: '#302344', text: 'You get to plan our entire next weekend date! 📅' },
      { short: 'Love Letter', color: '#FFD6C2', textColor: '#302344', text: 'Write a 3-line sweet note in chat or Memory Jar! 💌' },
      { short: 'Photo Swap', color: '#FFE5A1', textColor: '#302344', text: 'Take a cute Snap right now and send it! 📸' },
      { short: 'No Phones', color: '#BFECE3', textColor: '#302344', text: '15 minutes of zero distractions — just us talking! ✨' },
      { short: 'Song Dedicate', color: '#FF9EBB', textColor: '#302344', text: 'Dedicate a song that reminds you of me! 🎵' },
      { short: 'Wish Granted', color: '#D9C4FA', textColor: '#302344', text: 'Lucky Spin! Ask for 1 small cute wish right now! 🌟' },
      { short: 'Extra Call', color: '#FFD9AD', textColor: '#302344', text: 'Stay on call for 5 extra minutes tonight! 📞' },
    ],
  },
};

function polarToCartesian(cx, cy, r, angleDeg) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

function createSlicePath(cx, cy, r, startAngle, endAngle) {
  const start = polarToCartesian(cx, cy, r, endAngle);
  const end = polarToCartesian(cx, cy, r, startAngle);
  const largeArc = endAngle - startAngle <= 180 ? '0' : '1';
  return `M ${cx} ${cy} L ${start.x} ${start.y} A ${r} ${r} 0 ${largeArc} 0 ${end.x} ${end.y} Z`;
}

export default function SpinWheelModal({ open, muted, isPlus = false, onOpenUpgrade, onClose }) {
  const [deckKey, setDeckKey] = useState('truth_dare');
  const [rotation, setRotation] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [result, setResult] = useState(null);
  const [spinsUsed, setSpinsUsed] = useState(() => getDailySpinCount());
  const spinTimerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (spinTimerRef.current) clearTimeout(spinTimerRef.current);
    };
  }, []);

  if (!open) return null;

  const deck = WHEEL_DECKS[deckKey];
  const items = deck.items;
  const sliceDeg = 360 / items.length;

  const handleSelectDeck = (key) => {
    if (spinning) return;
    playPop(muted, 540);
    setDeckKey(key);
    setResult(null);
  };

  const handleSpin = () => {
    if (spinning) return;
    if (!isPlus && spinsUsed >= FREE_DAILY_SPINS) {
      playPop(muted, 420);
      onOpenUpgrade?.('Daily Free Spins Used (2/2) — Unlock Unlimited Spins with Plus!');
      return;
    }
    playPop(muted, 660);
    setSpinning(true);
    setResult(null);
    if (!isPlus) {
      setSpinsUsed(incrementDailySpinCount());
    }

    const winIdx = Math.floor(Math.random() * items.length);
    const targetMod = (360 - winIdx * sliceDeg) % 360;
    const currentMod = ((rotation % 360) + 360) % 360;
    let delta = targetMod - currentMod;
    if (delta <= 0) delta += 360;
    const jitter = (Math.random() - 0.5) * (sliceDeg * 0.45);
    const nextRotation = rotation + 5 * 360 + delta + jitter;

    setRotation(nextRotation);

    if (spinTimerRef.current) clearTimeout(spinTimerRef.current);
    spinTimerRef.current = setTimeout(() => {
      setSpinning(false);
      setResult(items[winIdx]);
      playChime(muted);
    }, 3250);
  };

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 bg-[#302344]/35 backdrop-blur-md flex items-center justify-center p-4"
        onClick={() => !spinning && onClose()}
      >
        <motion.div
          initial={{ scale: 0.93, y: 14, opacity: 0 }}
          animate={{ scale: 1, y: 0, opacity: 1 }}
          exit={{ scale: 0.93, y: 14, opacity: 0 }}
          transition={{ duration: 0.22 }}
          onClick={(e) => e.stopPropagation()}
          className="w-full max-w-[400px] rounded-[30px] p-5 bg-gradient-to-br from-[#F8F5FF]/96 via-[#FCEEF5]/96 to-[#F0E9FF]/96 backdrop-blur-xl border-2 border-white shadow-[0_20px_55px_rgba(120,85,150,0.22)] flex flex-col items-center gap-4 text-[#302344]"
        >
          {/* Header */}
          <div className="w-full flex items-center justify-between">
            <div className="w-9" />
            <div className="flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-[#F36F9A]" />
              <h2 className="font-display text-xl font-semibold text-[#302344] tracking-tight">
                Quick Spin
              </h2>
            </div>
            <button
              type="button"
              disabled={spinning}
              onClick={onClose}
              aria-label="Close"
              className="w-9 h-9 rounded-full bg-white/85 border border-white shadow-sm flex items-center justify-center text-[#766A86] hover:text-[#302344] cursor-pointer disabled:opacity-40"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Category Tabs */}
          <div className="w-full grid grid-cols-3 gap-2">
            {Object.entries(WHEEL_DECKS).map(([key, d]) => {
              const active = deckKey === key;
              return (
                <button
                  key={key}
                  type="button"
                  disabled={spinning}
                  onClick={() => handleSelectDeck(key)}
                  className={`py-2 px-2 rounded-full text-[11px] font-bold flex items-center justify-center border transition cursor-pointer ${
                    active
                      ? 'bg-[#FFF0F5] border-[#FF8EAC] text-[#F36F9A] shadow-[0_4px_12px_rgba(243,111,154,0.16)]'
                      : 'bg-white/75 border-white text-[#766A86] hover:text-[#302344]'
                  }`}
                >
                  <span className="truncate">{d.label}</span>
                </button>
              );
            })}
          </div>

          {/* Pastel 3D Wheel + Champagne Pointer */}
          <div className="relative w-64 h-64 my-1 flex items-center justify-center">
            {/* Pointer */}
            <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 z-20 drop-shadow-[0_4px_8px_rgba(120,85,150,0.28)]">
              <div className="w-7 h-7 rounded-full bg-gradient-to-b from-[#FFE9AD] to-[#F36F9A] border-2 border-white flex items-center justify-center rotate-45 rounded-br-none">
                <div className="w-2 h-2 rounded-full bg-white -rotate-45" />
              </div>
            </div>

            {/* Outer Pastel White Ring */}
            <div className="w-full h-full p-2 rounded-full bg-white/85 border-2 border-white shadow-[0_14px_34px_rgba(120,85,150,0.18)]">
              <div
                className="w-full h-full rounded-full overflow-hidden border border-[#E9DDFB]"
                style={{
                  transform: `rotate(${rotation}deg)`,
                  transition: spinning
                    ? 'transform 3.2s cubic-bezier(0.16, 1, 0.3, 1)'
                    : 'none',
                }}
              >
                <svg viewBox="0 0 200 200" className="w-full h-full rounded-full">
                  <defs>
                    <radialGradient id="pastelHubGrad" cx="35%" cy="30%" r="70%">
                      <stop offset="0%" stopColor="#FFFFFF" />
                      <stop offset="55%" stopColor="#FFB6C9" />
                      <stop offset="100%" stopColor="#F36F9A" />
                    </radialGradient>
                  </defs>
                  {items.map((item, i) => {
                    const startAngle = i * sliceDeg - sliceDeg / 2;
                    const endAngle = startAngle + sliceDeg;
                    const midAngle = i * sliceDeg;
                    return (
                      <g key={item.short}>
                        <path
                          d={createSlicePath(100, 100, 99, startAngle, endAngle)}
                          fill={item.color}
                          stroke="#FFFFFF"
                          strokeWidth="2"
                        />
                        <text
                          x="100"
                          y="32"
                          fill={item.textColor}
                          fontSize="7.5"
                          fontWeight="800"
                          textAnchor="middle"
                          transform={`rotate(${midAngle} 100 100)`}
                        >
                          {item.short}
                        </text>
                      </g>
                    );
                  })}
                  <circle
                    cx="100"
                    cy="100"
                    r="18"
                    fill="url(#pastelHubGrad)"
                    stroke="#FFFFFF"
                    strokeWidth="3"
                  />
                </svg>
              </div>
            </div>
          </div>

          {/* Result Card */}
          <AnimatePresence mode="wait">
            {result ? (
              <motion.div
                key={result.text}
                initial={{ opacity: 0, scale: 0.94, y: 6 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="w-full rounded-[22px] p-4 text-center bg-white/85 border border-white shadow-[0_6px_20px_rgba(120,85,150,0.10)]"
              >
                <p className="text-[10px] font-extrabold uppercase tracking-widest text-[#F36F9A]">
                  {result.short}
                </p>
                <p className="font-display text-sm font-semibold text-[#302344] mt-1 leading-snug">
                  {result.text}
                </p>
              </motion.div>
            ) : (
              <p className="text-xs font-medium text-[#766A86] text-center py-1">
                {spinning ? 'Spinning the wheel...' : 'Pick a category & tap Spin!'}
              </p>
            )}
          </AnimatePresence>

          {/* Spin Button */}
          {!isPlus && spinsUsed >= FREE_DAILY_SPINS && !spinning ? (
            <motion.button
              whileTap={{ scale: 0.97 }}
              type="button"
              onClick={() => onOpenUpgrade?.('Daily Free Spins Used (2/2) — Unlock Unlimited Spins with Plus!')}
              className="w-full py-3.5 rounded-full bg-gradient-to-br from-[#FFE9AD] to-[#FFD28D] text-[#614A30] font-display font-bold text-sm flex items-center justify-center gap-2 shadow cursor-pointer"
            >
              <Crown className="w-4 h-4" />
              <span>Unlock Unlimited Spins (Plus)</span>
            </motion.button>
          ) : (
            <motion.button
              whileTap={{ scale: 0.97 }}
              disabled={spinning}
              type="button"
              onClick={handleSpin}
              className="w-full py-3.5 rounded-full btn-primary-glow text-white font-display font-semibold text-base flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
            >
              <RotateCw className={`w-4 h-4 ${spinning ? 'animate-spin' : ''}`} />
              <span>
                {spinning
                  ? 'Spinning...'
                  : result
                  ? 'Spin Again'
                  : !isPlus
                  ? `Spin the Wheel (${Math.max(0, FREE_DAILY_SPINS - spinsUsed)} Free Left)`
                  : 'Spin the Wheel!'}
              </span>
            </motion.button>
          )}
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
