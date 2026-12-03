import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { HeartDiceLogo } from './Avatars';

const LOADING_TIPS = [
  'Warming up the dice...',
  'Shuffling couple cards...',
  'Lighting the cozy candles...',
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
      className="relative flex flex-col items-center justify-between min-h-dvh px-6 py-10 text-center"
    >
      <div />

      {/* Center 3D Logo + Title + Frosted Progress */}
      <div className="flex flex-col items-center w-full max-w-[290px]">
        <motion.div
          animate={{
            y: [0, -8, 0],
            scale: [1, 1.04, 1],
          }}
          transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
          className="relative"
        >
          <div className="absolute -inset-4 rounded-full bg-[#FF6B8B]/25 blur-2xl animate-pulse pointer-events-none" />
          <HeartDiceLogo className="w-28 h-28 relative z-10" />
        </motion.div>

        <h1 className="font-display text-3xl font-bold tracking-tight text-[#302344] mt-4">
          Date Night Board
        </h1>
        <p className="text-xs text-[#766A86] mt-1 font-medium">
          Cozy Co-op Game for Two
        </p>

        {/* Frosted Glass Progress Bar */}
        <div className="w-full mt-8 glass-card rounded-full p-1.5">
          <div className="w-full h-2.5 rounded-full bg-[#E9DDFB]/80 overflow-hidden">
            <motion.div
              className="h-full rounded-full"
              style={{
                width: `${progress}%`,
                background: 'linear-gradient(90deg, #FF658E 0%, #FF8E72 50%, #FFD26F 100%)',
                boxShadow: '0 0 14px rgba(255, 107, 139, 0.7)',
              }}
              transition={{ ease: 'linear', duration: 0.05 }}
            />
          </div>
        </div>

        <motion.p
          key={tipIndex}
          initial={{ opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -4 }}
          className="text-xs text-white/60 mt-3 min-h-[16px]"
        >
          {LOADING_TIPS[tipIndex]}
        </motion.p>
      </div>

      {/* Bottom Footer */}
      <p className="text-[11px] text-white/35 tracking-wide">
        Made for Long-Distance Hearts ❤️
      </p>
    </motion.div>
  );
}
