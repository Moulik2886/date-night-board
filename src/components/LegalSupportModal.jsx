import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Shield, FileText, HelpCircle, Trash2, AlertTriangle, Mail } from 'lucide-react';

export default function LegalSupportModal({
  open,
  initialTab = 'privacy',
  canDeleteAccount = false,
  onClose,
  onDeleteAccount,
}) {
  const [tab, setTab] = useState(initialTab);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) {
      setTab(initialTab);
      setConfirmDelete(false);
      setError('');
    }
  }, [open, initialTab]);

  if (!open) return null;

  const handleConfirmDelete = async () => {
    if (deleting) return;
    setDeleting(true);
    setError('');
    try {
      const ok = await onDeleteAccount?.();
      if (!ok) {
        setError('Could not delete account right now. Please try again.');
      }
    } catch {
      setError('Network error while deleting account.');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 bg-[#0d081a]/85 backdrop-blur-md flex items-center justify-center p-4"
        onClick={onClose}
      >
        <motion.div
          initial={{ scale: 0.94, y: 12, opacity: 0 }}
          animate={{ scale: 1, y: 0, opacity: 1 }}
          exit={{ scale: 0.94, y: 12, opacity: 0 }}
          transition={{ duration: 0.2 }}
          onClick={(e) => e.stopPropagation()}
          className="w-full max-w-md rounded-3xl p-5 bg-[#1e1638]/96 border border-white/15 shadow-2xl max-h-[85dvh] flex flex-col text-white"
        >
          {/* Header */}
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-white/10">
            <h2 className="font-display text-lg font-bold text-white">
              Legal, Safety &amp; Support
            </h2>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center text-white/75 hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Tabs */}
          <div className="grid grid-cols-3 gap-1.5 my-3">
            {[
              { id: 'privacy', label: 'Privacy', icon: Shield },
              { id: 'terms', label: 'Terms (18+)', icon: FileText },
              { id: 'support', label: 'Support', icon: HelpCircle },
            ].map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`py-2 px-2 rounded-xl text-[11px] font-semibold flex items-center justify-center gap-1.5 transition cursor-pointer ${
                    active
                      ? 'bg-[#FFD166] text-[#161129]'
                      : 'bg-white/8 text-white/70 hover:text-white'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>

          {/* Scrollable Content */}
          <div className="flex-1 overflow-y-auto pr-1 space-y-3 text-xs text-white/80 leading-relaxed">
            {tab === 'privacy' && (
              <>
                <p className="text-white font-semibold">Privacy Policy — Date Night Board</p>
                <p>
                  We collect only the data needed to run your couple board, memories, snaps,
                  stories, and Blind Vibe Matchmaking:
                </p>
                <ul className="list-disc pl-4 space-y-1.5 text-white/75">
                  <li>
                    <strong className="text-white">Account Data:</strong> Name, email, encrypted
                    password, gender preference, and avatar.
                  </li>
                  <li>
                    <strong className="text-white">Camera &amp; Microphone:</strong> Used only when
                    you join a live call or capture a snap/story. Live calls run peer-to-peer via
                    WebRTC.
                  </li>
                  <li>
                    <strong className="text-white">Stories &amp; Snaps:</strong> Stories expire
                    automatically after 24 hours unless saved to your Memory Jar.
                  </li>
                  <li>
                    <strong className="text-white">Account Deletion:</strong> You can permanently
                    delete your account and all stored data below or at{' '}
                    <span className="text-[#64DFDF]">date-night-board.onrender.com/delete-account</span>.
                  </li>
                </ul>
              </>
            )}

            {tab === 'terms' && (
              <>
                <p className="text-white font-semibold">
                  Terms of Service &amp; Community Guidelines
                </p>
                <ul className="list-disc pl-4 space-y-1.5 text-white/75">
                  <li>
                    <strong className="text-[#FFD166]">18+ Only:</strong> You must be at least 18
                    years old to register or enter Blind Vibe Match / 1v1 rooms.
                  </li>
                  <li>
                    <strong className="text-white">Zero Tolerance for Abuse:</strong> Harassment,
                    hate speech, nudity, non-consensual content, or spam are strictly prohibited.
                  </li>
                  <li>
                    <strong className="text-white">Block &amp; Report:</strong> Any user can block
                    and report a match immediately. Block counts are tracked for community safety
                    and abusive accounts may be banned.
                  </li>
                </ul>
              </>
            )}

            {tab === 'support' && (
              <>
                <p className="text-white font-semibold">Help &amp; Contact Support</p>
                <p>
                  Need help with partner linking, audio/video calls, or reporting a user? Reach out
                  anytime:
                </p>
                <a
                  href="mailto:media.cliptheory@gmail.com?subject=Date%20Night%20Board%20Support"
                  className="flex items-center gap-2.5 p-3 rounded-2xl bg-white/8 border border-white/15 text-[#64DFDF] font-semibold hover:bg-white/12 transition"
                >
                  <Mail className="w-4 h-4 shrink-0" />
                  <span>media.cliptheory@gmail.com</span>
                </a>
                <p className="text-[11px] text-white/55">
                  Typical response time: 24–48 hours. For urgent safety issues in a 1v1 room, tap{' '}
                  <strong className="text-white">Block &amp; Report</strong> immediately.
                </p>
              </>
            )}

            {/* Delete Account Section (Mandatory for Play Store) */}
            {canDeleteAccount && (
              <div className="mt-4 pt-3 border-t border-white/10">
                {!confirmDelete ? (
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(true)}
                    className="w-full py-2.5 px-3 rounded-2xl bg-[#FF6B8B]/15 border border-[#FF6B8B]/35 text-[#FF9EBB] font-semibold text-xs flex items-center justify-center gap-2 hover:bg-[#FF6B8B]/25 transition cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete My Account &amp; Data</span>
                  </button>
                ) : (
                  <div className="rounded-2xl p-3 bg-[#FF6B8B]/15 border border-[#FF6B8B]/45 space-y-2.5">
                    <div className="flex items-start gap-2 text-[#FF9EBB]">
                      <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                      <p className="text-[11px] leading-snug">
                        This permanently deletes your profile, memories, snaps, stories, and custom
                        cards. This cannot be undone.
                      </p>
                    </div>
                    {error && <p className="text-[11px] text-[#FFD166]">{error}</p>}
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        disabled={deleting}
                        onClick={() => setConfirmDelete(false)}
                        className="py-2 rounded-xl bg-white/10 text-white text-xs font-semibold cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        disabled={deleting}
                        onClick={handleConfirmDelete}
                        className="py-2 rounded-xl bg-[#FF4D6D] text-white text-xs font-bold cursor-pointer disabled:opacity-60"
                      >
                        {deleting ? 'Deleting...' : 'Yes, Delete'}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
