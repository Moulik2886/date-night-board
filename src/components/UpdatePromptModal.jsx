import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles, ArrowUpCircle } from 'lucide-react';
import { Capacitor } from '@capacitor/core';
import { APP_VERSION } from '../utils/appVersion';

export default function UpdatePromptModal({ info, onDismiss }) {
  if (!info) return null;

  const isNative = Capacitor.isNativePlatform();
  const forceUpdate = Boolean(info.forceUpdate);

  const handleUpdateNow = () => {
    if (isNative) {
      const targetUrl = info.androidUrl || 'https://play.google.com/store/apps/details?id=in.labourdnhdd.datenightboard';
      window.open(targetUrl, '_blank', 'noopener,noreferrer');
    } else {
      window.location.reload();
    }
  };

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-[70] bg-[#302344]/45 backdrop-blur-md flex items-center justify-center p-5"
      >
        <motion.div
          initial={{ scale: 0.92, y: 14, opacity: 0 }}
          animate={{ scale: 1, y: 0, opacity: 1 }}
          exit={{ scale: 0.95, opacity: 0 }}
          transition={{ type: 'spring', stiffness: 300, damping: 24 }}
          className="w-full max-w-[340px] rounded-[30px] bg-gradient-to-b from-white/95 via-[#FFF8FB]/95 to-[#FFF5E8]/95 border-2 border-white shadow-[0_24px_60px_rgba(120,85,150,0.28)] p-6 text-center"
        >
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#FFE9AD] to-[#FFD28D] border border-white shadow-[0_8px_20px_rgba(184,122,20,0.22)] flex items-center justify-center mx-auto">
            <ArrowUpCircle className="w-7 h-7 text-[#614A30]" />
          </div>

          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FFF0F5] border border-[#FFD6E4] text-[10px] font-bold uppercase tracking-wider text-[#D64174] mt-3.5">
            <Sparkles className="w-3 h-3" />
            <span>
              v{APP_VERSION} → v{info.latestVersion}
            </span>
          </div>

          <h2 className="font-display text-xl font-extrabold text-[#302344] mt-2.5">
            New Update Available!
          </h2>
          <p className="text-xs text-[#766A86] mt-1.5 leading-relaxed">
            {info.notes || 'A fresh update of Date Night Board is ready with new improvements and bug fixes.'}
          </p>

          <div className="mt-5 space-y-2">
            <motion.button
              whileTap={{ scale: 0.97 }}
              type="button"
              onClick={handleUpdateNow}
              className="w-full py-3 rounded-full bg-gradient-to-r from-[#E04D7E] via-[#F36F9A] to-[#FF759F] text-white font-display font-bold text-sm shadow-[0_10px_22px_rgba(224,77,126,0.3)] cursor-pointer"
            >
              Update the App
            </motion.button>

            {!forceUpdate && (
              <button
                type="button"
                onClick={onDismiss}
                className="w-full py-2.5 rounded-full bg-white/85 border border-[#E9DDFB] text-xs font-semibold text-[#766A86] hover:text-[#302344] cursor-pointer transition"
              >
                Remind Me Later
              </button>
            )}
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
