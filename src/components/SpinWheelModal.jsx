import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Sparkles, RotateCw, Crown } from 'lucide-react';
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
    emoji: '🎭',
    items: [
      { short: 'First Crush', color: '#E8C07D', textColor: '#1a1126', text: 'Truth: What was your exact first impression of me?' },
      { short: 'Compliment', color: '#4A1D59', textColor: '#ffffff', text: 'Dare: Give me 3 genuine compliments in 10 seconds!' },
      { short: 'Secret Habit', color: '#E65178', textColor: '#ffffff', text: 'Truth: What cute habit of mine do you secretly love?' },
      { short: 'Sing a Line', color: '#2B1442', textColor: '#FFD166', text: 'Dare: Sing 1 romantic song line right now!' },
      { short: 'Dream Trip', color: '#E8C07D', textColor: '#1a1126', text: 'Truth: Where is our dream honeymoon / trip destination?' },
      { short: 'Funny Selfie', color: '#6D286B', textColor: '#ffffff', text: 'Dare: Send a goofy selfie or make a funny face!' },
      { short: 'Best Memory', color: '#E65178', textColor: '#ffffff', text: 'Truth: Which moment together made you happiest?' },
      { short: 'Voice Note', color: '#2B1442', textColor: '#FFD166', text: 'Dare: Say "I adore you" in your cutest dramatic voice!' },
    ],
  },
  food_movie: {
    label: 'Food & Movie',
    emoji: '🍕',
    items: [
      { short: 'Pizza Night', color: '#E8C07D', textColor: '#1a1126', text: 'Order Pizza & Garlic Bread tonight! 🍕' },
      { short: 'Rom-Com', color: '#4A1D59', textColor: '#ffffff', text: 'Watch a cozy Rom-Com movie together! 🎬' },
      { short: 'Ice Cream', color: '#E65178', textColor: '#ffffff', text: 'Late night Ice Cream / Dessert run! 🍨' },
      { short: 'Thriller', color: '#2B1442', textColor: '#FFD166', text: 'Watch a Thriller movie with lights off! 👻' },
      { short: 'Street Food', color: '#E8C07D', textColor: '#1a1126', text: 'Go for Momos / Chaat / Street Food date! 🥟' },
      { short: 'Series Night', color: '#6D286B', textColor: '#ffffff', text: 'Binge 2 episodes of a new series together! 📺' },
      { short: 'Cook-Off', color: '#E65178', textColor: '#ffffff', text: 'Make each other’s favorite pasta live on call! 🍝' },
      { short: 'Iced Coffee', color: '#2B1442', textColor: '#FFD166', text: 'Iced Coffee + deep 30-min late night talk! ☕' },
    ],
  },
  date_tasks: {
    label: 'Couple Tasks',
    emoji: '💖',
    items: [
      { short: 'Tight Hug', color: '#E8C07D', textColor: '#1a1126', text: 'Next time we meet: 1-minute tight hug mandatory! 🤗' },
      { short: 'Plan Date', color: '#4A1D59', textColor: '#ffffff', text: 'You get to plan our entire next weekend date! 📅' },
      { short: 'Love Letter', color: '#E65178', textColor: '#ffffff', text: 'Write a 3-line sweet note in chat or Memory Jar! 💌' },
      { short: 'Photo Swap', color: '#2B1442', textColor: '#FFD166', text: 'Take a cute Snap right now and send it! 📸' },
      { short: 'No Phones', color: '#E8C07D', textColor: '#1a1126', text: '15 minutes of zero distractions — just us talking! ✨' },
      { short: 'Song Dedicate', color: '#6D286B', textColor: '#ffffff', text: 'Dedicate a song that reminds you of me! 🎵' },
      { short: 'Wish Granted', color: '#E65178', textColor: '#ffffff', text: 'Lucky Spin! Ask for 1 small cute wish right now! 🌟' },
      { short: 'Extra Call', color: '#2B1442', textColor: '#FFD166', text: 'Stay on call for 5 extra minutes tonight! 📞' },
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
      onOpenUpgrade?.('Daily Free Spins Used (2/2) — Unlock Unlimited Spins with Plus! 👑');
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
        className="fixed inset-0 z-50 bg-[#0d081a]/88 backdrop-blur-md flex items-center justify-center p-4"
        onClick={() => !spinning && onClose()}
      >
        <motion.div
          initial={{ scale: 0.93, y: 14, opacity: 0 }}
          animate={{ scale: 1, y: 0, opacity: 1 }}
          exit={{ scale: 0.93, y: 14, opacity: 0 }}
          transition={{ duration: 0.2 }}
          onClick={(e) => e.stopPropagation()}
          className="w-full max-w-md rounded-3xl p-5 bg-[#1e1638]/96 border border-white/15 shadow-2xl flex flex-col items-center gap-3.5 text-white"
        >
          {/* Header */}
          <div className="w-full flex items-center justify-between">
            <div className="w-8" />
            <h2 className="font-display text-lg font-bold text-white tracking-tight">
              Quick Spin
            </h2>
            <button
              type="button"
              disabled={spinning}
              onClick={onClose}
              aria-label="Close"
              className="w-8 h-8 rounded-full bg-white/8 border border-white/12 flex items-center justify-center text-white/75 hover:text-white cursor-pointer disabled:opacity-40"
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
                  className={`py-2 px-2 rounded-full text-[11px] font-semibold flex items-center justify-center gap-1 border transition cursor-pointer ${
                    active
                      ? 'bg-[#FF6B8B]/18 border-[#FF6B8B]/65 text-white shadow-[0_0_16px_rgba(255,107,139,0.22)]'
                      : 'bg-white/5 border-white/12 text-white/60 hover:text-white'
                  }`}
                >
                  <span className="truncate">{d.label}</span>
                </button>
              );
            })}
          </div>

          {/* Wheel + Top Champagne Pointer */}
          <div className="relative w-64 h-64 my-2 flex items-center justify-center">
            {/* Champagne-Gold Teardrop Pointer */}
            <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 z-20 drop-shadow-[0_6px_12px_rgba(0,0,0,0.7)]">
              <div className="w-7 h-7 rounded-full bg-gradient-to-b from-[#FFE6A3] to-[#C89B54] border border-white/50 flex items-center justify-center rotate-45 rounded-br-none">
                <div className="w-2 h-2 rounded-full bg-[#161129] -rotate-45" />
              </div>
            </div>

            {/* Outer Glowing Halo Ring */}
            <div className="w-full h-full p-1.5 rounded-full bg-gradient-to-tr from-[#FF5E8A]/45 via-[#FFD166]/35 to-[#8B5CF6]/40 shadow-[0_0_44px_rgba(255,107,139,0.32)]">
              {/* Rotating Wheel */}
              <div
                className="w-full h-full rounded-full ring-2 ring-white/25 overflow-hidden"
                style={{
                  transform: `rotate(${rotation}deg)`,
                  transition: spinning
                    ? 'transform 3.2s cubic-bezier(0.16, 1, 0.3, 1)'
                    : 'none',
                }}
              >
                <svg viewBox="0 0 200 200" className="w-full h-full rounded-full">
                  <defs>
                    <radialGradient id="hubGrad" cx="35%" cy="30%" r="70%">
                      <stop offset="0%" stopColor="#F3D9FA" />
                      <stop offset="50%" stopColor="#9C6ADE" />
                      <stop offset="100%" stopColor="#2B1442" />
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
                          stroke="rgba(255,255,255,0.16)"
                          strokeWidth="1.2"
                        />
                        <text
                          x="100"
                          y="32"
                          fill={item.textColor || '#161129'}
                          fontSize="7.4"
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
                    r="19"
                    fill="url(#hubGrad)"
                    stroke="#FFE6A3"
                    strokeWidth="2"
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
                className="w-full rounded-2xl p-3.5 text-center bg-gradient-to-br from-[#FFD166]/18 to-[#FF6B8B]/18 border border-[#FFD166]/45"
              >
                <p className="text-[10px] font-bold uppercase tracking-widest text-[#FFD166]">
                  {result.short}
                </p>
                <p className="font-display text-sm font-semibold text-white mt-1 leading-snug">
                  {result.text}
                </p>
              </motion.div>
            ) : (
              <p className="text-xs text-white/55 text-center py-1">
                {spinning ? 'Spinning the wheel... ✨' : 'Pick a vibe & tap Spin!'}
              </p>
            )}
          </AnimatePresence>

          {/* Spin Button */}
          {!isPlus && spinsUsed >= FREE_DAILY_SPINS && !spinning ? (
            <motion.button
              whileTap={{ scale: 0.97 }}
              type="button"
              onClick={() => onOpenUpgrade?.('Daily Free Spins Used (2/2) — Unlock Unlimited Spins with Plus! 👑')}
              className="w-full py-3.5 rounded-full bg-gradient-to-r from-[#FFD166] to-[#FF9F68] text-[#161129] font-display font-bold text-sm flex items-center justify-center gap-2 cursor-pointer"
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
              className="w-full py-3.5 rounded-full btn-primary-glow text-[#161129] font-display font-bold text-sm flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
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
