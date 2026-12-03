import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Heart, Sparkles } from 'lucide-react';

const LOADING_TIPS = [
  'Warming up the heart dice...',
  'Shuffling couple cards...',
  'Lighting cozy pastel candles...',
  'Preparing your date night...',
];

export default function LoadingScreen({ onComplete }) {
  const [progress, setProgress] = useState(0);
  const [tipIndex, setTipIndex] = useState(0);

  useEffect(() => {
    const start = Date.now();
    const duration = 2000;

    const progressTimer = setInterval(() => {
      const elapsed = Date.now() - start;
      const pct = Math.min(100, Math.round((elapsed / duration) * 100));
      setProgress(pct);
      if (pct >= 100) {
        clearInterval(progressTimer);
        setTimeout(() => onComplete?.(), 220);
      }
    }, 30);

    const tipTimer = setInterval(() => {
      setTipIndex((prev) => (prev + 1) % LOADING_TIPS.length);
    }, 550);

    return () => {
      clearInterval(progressTimer);
      clearInterval(tipTimer);
    };
  }, [onComplete]);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, scale: 0.98 }}
      transition={{ duration: 0.35 }}
      className="relative flex flex-col items-center justify-between min-h-dvh px-6 py-10 text-center overflow-hidden"
    >
      {/* Top Frosted Badge */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45 }}
        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white/80 backdrop-blur-md border border-white shadow-[0_6px_18px_rgba(120,85,150,0.08)]"
      >
        <Sparkles className="w-3.5 h-3.5 text-[#F36F9A]" />
        <span className="text-[11px] font-bold tracking-wider uppercase text-[#766A86]">
          Cozy Co-op for Two
        </span>
      </motion.div>

      {/* Centerpiece: 3D Pastel Medallion + Typography + Glass Progress Card */}
      <div className="flex flex-col items-center w-full max-w-[320px]">
        <div className="relative flex items-center justify-center mb-5">
          {/* Soft Pastel Glow */}
          <div className="absolute w-48 h-48 rounded-full bg-gradient-to-tr from-[#FFB6C9]/45 via-[#E9DDFB]/55 to-[#FFE8A3]/45 blur-2xl animate-pulse pointer-events-none" />

          {/* Frosted Glass Medallion */}
          <motion.div
            animate={{ y: [0, -8, 0] }}
            transition={{ duration: 2.6, repeat: Infinity, ease: 'easeInOut' }}
            className="relative z-10 w-36 h-36 rounded-[36px] bg-white/80 backdrop-blur-xl border border-white shadow-[0_18px_45px_rgba(120,85,150,0.14)] flex items-center justify-center p-4"
          >
            <img
              src="./assets/pastel/heart-dice-3d.png"
              alt="Date Night Board"
              className="w-24 h-24 object-contain drop-shadow-[0_10px_18px_rgba(243,111,154,0.28)]"
            />
          </motion.div>

          {/* Floating Pastel Accents */}
          <motion.div
            animate={{ y: [0, 5, 0], rotate: [0, 8, 0] }}
            transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
            className="absolute -top-2 -right-3 z-20 w-9 h-9 rounded-2xl bg-gradient-to-br from-[#FFE9AD] to-[#FFD28D] border border-white shadow-[0_6px_16px_rgba(120,85,150,0.12)] flex items-center justify-center"
          >
            <Sparkles className="w-4 h-4 text-[#614A30]" />
          </motion.div>

          <motion.div
            animate={{ y: [0, -5, 0], rotate: [0, -8, 0] }}
            transition={{ duration: 2.8, repeat: Infinity, ease: 'easeInOut', delay: 0.3 }}
            className="absolute -bottom-2 -left-3 z-20 w-9 h-9 rounded-2xl bg-gradient-to-br from-[#FFAAC0] to-[#F36F9A] border border-white shadow-[0_6px_16px_rgba(243,111,154,0.24)] flex items-center justify-center"
          >
            <Heart className="w-4 h-4 text-white fill-white" />
          </motion.div>
        </div>

        <h1 className="font-heading text-[32px] font-bold tracking-tight text-[#302344] leading-tight">
          Date Night Board
        </h1>
        <p className="text-[13px] text-[#766A86] mt-1.5 font-medium">
          Play, Laugh &amp; Connect Anywhere
        </p>

        {/* Frosted Glass Progress Card */}
        <div className="w-full mt-8 rounded-[24px] bg-white/80 backdrop-blur-lg border border-white p-4 shadow-[0_10px_28px_rgba(120,85,150,0.10)]">
          <div className="flex items-center justify-between gap-2 mb-2.5">
            <motion.p
              key={tipIndex}
              initial={{ opacity: 0, y: 3 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -3 }}
              className="text-[12px] font-semibold text-[#302344] text-left truncate"
            >
              {LOADING_TIPS[tipIndex]}
            </motion.p>
            <span className="text-[12px] font-extrabold text-[#F36F9A] shrink-0">
              {progress}%
            </span>
          </div>

          <div className="w-full h-3 rounded-full bg-[#F2EBFC] p-0.5 overflow-hidden">
            <motion.div
              className="h-full rounded-full"
              style={{
                width: `${progress}%`,
                background: 'linear-gradient(90deg, #FF8EAC 0%, #F36F9A 55%, #FFD1AD 100%)',
                boxShadow: '0 2px 10px rgba(243, 111, 154, 0.35)',
              }}
              transition={{ ease: 'linear', duration: 0.05 }}
            />
          </div>
        </div>
      </div>

      {/* Bottom Footer Pill */}
      <div className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white/70 backdrop-blur-md border border-white/90 shadow-[0_4px_14px_rgba(120,85,150,0.06)]">
        <Heart className="w-3.5 h-3.5 text-[#F36F9A] fill-[#F36F9A]" />
        <span className="text-[11px] font-semibold text-[#766A86] tracking-wide">
          Made for Long-Distance Hearts
        </span>
      </div>
    </motion.div>
  );
}
