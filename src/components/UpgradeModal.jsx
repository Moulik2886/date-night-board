import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Crown, Check, Sparkles, Heart, Flame, Infinity as InfinityIcon } from 'lucide-react';
import { playPop, playChime } from '../utils/sound';

const PLUS_PERKS = [
  { icon: Flame, text: 'Unlock Flirty & Deep Premium Card Decks' },
  { icon: InfinityIcon, text: 'Unlimited Spin the Wheel & 1v1 Blind Matches' },
  { icon: Heart, text: 'Unlimited Memories, 24h Stories & Custom Cards' },
  { icon: Sparkles, text: 'Couple Perk: 1 Partner Buys, Both Get Plus!' },
];

export default function UpgradeModal({
  open,
  currentPlan = 'free',
  planCycle = null,
  reason = '',
  muted,
  onClose,
  onActivatePlan,
  onCancelPlan,
}) {
  const [billingCycle, setBillingCycle] = useState('yearly');
  const [submitting, setSubmitting] = useState(false);

  if (!open) return null;

  const isPlus = currentPlan === 'plus';

  const handleUpgrade = async () => {
    if (submitting) return;
    playChime(muted);
    setSubmitting(true);
    try {
      await onActivatePlan?.(billingCycle);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDowngrade = async () => {
    if (submitting) return;
    playPop(muted, 420);
    setSubmitting(true);
    try {
      await onCancelPlan?.();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 bg-[#0d081a]/88 backdrop-blur-md flex items-center justify-center p-4"
        onClick={onClose}
      >
        <motion.div
          initial={{ scale: 0.93, y: 14, opacity: 0 }}
          animate={{ scale: 1, y: 0, opacity: 1 }}
          exit={{ scale: 0.93, y: 14, opacity: 0 }}
          transition={{ duration: 0.2 }}
          onClick={(e) => e.stopPropagation()}
          className="w-full max-w-md rounded-3xl p-5 bg-[#1e1638]/96 border border-[#FFD166]/35 shadow-[0_20px_60px_rgba(255,209,102,0.18)] space-y-4 text-white"
        >
          {/* Header */}
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-[#FFE58F] to-[#FF9F68] flex items-center justify-center shadow-[0_4px_16px_rgba(255,209,102,0.45)]">
                <Crown className="w-5 h-5 text-[#161129]" />
              </div>
              <div>
                <h2 className="font-display text-lg font-extrabold text-white">
                  Date Night Plus
                </h2>
                <p className="text-[11px] text-[#FFD166] font-medium">
                  {isPlus ? 'Your Couple Plus is Active!' : '1 Partner Subscribes • Both Unlock!'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center text-white/75 hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {reason && !isPlus && (
            <div className="rounded-2xl px-3.5 py-2 bg-[#FF6B8B]/15 border border-[#FF6B8B]/35 text-[11px] text-[#FFD6E0]">
              {reason}
            </div>
          )}

          {/* Perks */}
          <div className="space-y-2 rounded-2xl p-3.5 bg-white/5 border border-white/10">
            {PLUS_PERKS.map((perk, idx) => {
              const Icon = perk.icon;
              return (
                <div key={idx} className="flex items-center gap-2.5 text-xs text-white/90">
                  <div className="w-6 h-6 rounded-full bg-[#FFD166]/15 flex items-center justify-center shrink-0">
                    <Icon className="w-3.5 h-3.5 text-[#FFD166]" />
                  </div>
                  <span>{perk.text}</span>
                </div>
              );
            })}
          </div>

          {!isPlus ? (
            <>
              {/* Monthly vs Yearly Plan Cards */}
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    playPop(muted, 540);
                    setBillingCycle('monthly');
                  }}
                  className={`relative rounded-2xl p-3.5 text-left border transition cursor-pointer ${
                    billingCycle === 'monthly'
                      ? 'bg-[#FFD166]/15 border-[#FFD166] shadow-[0_0_20px_rgba(255,209,102,0.2)]'
                      : 'bg-white/5 border-white/12 opacity-80'
                  }`}
                >
                  <p className="text-[11px] font-bold uppercase tracking-wider text-white/70">
                    Monthly
                  </p>
                  <p className="font-display text-xl font-extrabold text-white mt-1">
                    ₹99<span className="text-xs font-normal text-white/60">/mo</span>
                  </p>
                  <p className="text-[10px] text-white/55 mt-1">Cancel anytime</p>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    playPop(muted, 600);
                    setBillingCycle('yearly');
                  }}
                  className={`relative rounded-2xl p-3.5 text-left border transition cursor-pointer ${
                    billingCycle === 'yearly'
                      ? 'bg-gradient-to-br from-[#FFD166]/20 to-[#FF6B8B]/15 border-[#FFD166] shadow-[0_0_24px_rgba(255,209,102,0.28)]'
                      : 'bg-white/5 border-white/12 opacity-80'
                  }`}
                >
                  <span className="absolute -top-2.5 right-2.5 px-2 py-0.5 rounded-full bg-gradient-to-r from-[#FFD166] to-[#FF9F68] text-[#161129] text-[9px] font-extrabold uppercase tracking-wider">
                    Save 41%
                  </span>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#FFD166]">
                    Yearly
                  </p>
                  <p className="font-display text-xl font-extrabold text-white mt-1">
                    ₹699<span className="text-xs font-normal text-white/60">/yr</span>
                  </p>
                  <p className="text-[10px] text-[#64DFDF] mt-1">Just ₹58/month!</p>
                </button>
              </div>

              <motion.button
                whileTap={{ scale: 0.97 }}
                disabled={submitting}
                type="button"
                onClick={handleUpgrade}
                className="w-full py-3.5 rounded-full btn-primary-glow text-[#161129] font-display font-bold text-sm flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
              >
                <Crown className="w-4 h-4" />
                <span>
                  {submitting
                    ? 'Activating Plus...'
                    : billingCycle === 'yearly'
                    ? 'Start 3-Day Free Trial (₹699/yr)'
                    : 'Start 3-Day Free Trial (₹99/mo)'}
                </span>
              </motion.button>

              <p className="text-[10px] text-center text-white/45 leading-snug">
                Google Play Billing ready (`datenight_plus_monthly` / `datenight_plus_yearly`).
                Preview mode activates Plus immediately for testing.
              </p>
            </>
          ) : (
            <div className="space-y-2.5">
              <div className="rounded-2xl p-3.5 bg-emerald-400/12 border border-emerald-400/35 flex items-center gap-2.5 text-xs text-emerald-200">
                <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>
                  Active Plan:{' '}
                  <strong className="text-white uppercase">
                    {planCycle === 'partner_shared' ? 'Partner Shared Plus ❤️' : `Plus (${planCycle || 'monthly'})`}
                  </strong>
                </span>
              </div>
              {planCycle !== 'partner_shared' && (
                <button
                  type="button"
                  disabled={submitting}
                  onClick={handleDowngrade}
                  className="w-full py-2.5 rounded-full glass-pill text-xs font-semibold text-white/70 hover:text-white cursor-pointer"
                >
                  {submitting ? 'Updating...' : 'Switch back to Free Plan'}
                </button>
              )}
            </div>
          )}
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
