import React, { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles, Users, Volume2, VolumeX, X, ArrowRight, LogOut, Heart, Trophy, AlertTriangle, Flame, Music, Send, Bell, Camera } from 'lucide-react';
import { AVATARS, AnimalAvatar, HeartDiceLogo } from './Avatars';
import { resizeImageToDataUrl } from '../utils/imageResize';
import { playPop, playChime } from '../utils/sound';

const VIBES = [
  {
    id: 'cozy',
    label: 'Cozy',
    activeClass:
      'bg-[#FF6B8B]/25 border-[#FF6B8B] text-white shadow-[0_0_18px_rgba(255,107,139,0.45)]',
  },
  {
    id: 'funny',
    label: 'Funny',
    activeClass:
      'bg-[#FFD166]/25 border-[#FFD166] text-[#FFE8A3] shadow-[0_0_18px_rgba(255,209,102,0.4)]',
  },
  {
    id: 'deep',
    label: 'Deep',
    activeClass:
      'bg-[#A78BFA]/25 border-[#A78BFA] text-[#EDE9FE] shadow-[0_0_18px_rgba(167,139,250,0.4)]',
  },
  {
    id: 'flirty',
    label: 'Flirty',
    activeClass:
      'bg-[#FB7185]/25 border-[#FB7185] text-[#FFE4E6] shadow-[0_0_18px_rgba(251,113,133,0.45)]',
  },
];

export default function HomeScreen({
  playerName,
  setPlayerName,
  selectedAvatar,
  setSelectedAvatar,
  selectedVibes,
  setSelectedVibes,
  muted,
  setMuted,
  musicOn,
  setMusicOn,
  isGuest,
  authUser,
  memoriesCount = 0,
  pendingRequestsCount = 0,
  onOpenProfile,
  onOpenLeaderboard,
  onSendLoveNote,
  snaps = [],
  onSendSnap,
  onSaveSnapToMemory,
  onBackToLogin,
  onCreateRoom,
  onJoinRoom,
}) {
  const snapInputRef = useRef(null);
  const [snapDraftImg, setSnapDraftImg] = useState(null);
  const [snapCaption, setSnapCaption] = useState('');
  const [sendingSnap, setSendingSnap] = useState(false);
  const [viewingSnap, setViewingSnap] = useState(null);
  const [savingSnapMem, setSavingSnapMem] = useState(false);

  const [showJoinModal, setShowJoinModal] = useState(false);
  const [joinCode, setJoinCode] = useState('');
  const [joinError, setJoinError] = useState('');
  const [noteDraft, setNoteDraft] = useState('');
  const [sendingNote, setSendingNote] = useState(false);
  const [notifEnabled, setNotifEnabled] = useState(
    () => typeof Notification !== 'undefined' && Notification.permission === 'granted'
  );

  const handleEnableNotif = async () => {
    if (typeof Notification === 'undefined') return;
    const perm = await Notification.requestPermission();
    setNotifEnabled(perm === 'granted');
    playPop(muted, 620);
  };

  const handleSendNote = async (textToSend) => {
    const clean = String(textToSend || noteDraft).trim();
    if (!clean || sendingNote) return;
    setSendingNote(true);
    playChime(muted);
    await onSendLoveNote?.(clean);
    setNoteDraft('');
    setSendingNote(false);
  };

  const handleSnapFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await resizeImageToDataUrl(file, 640, 0.8);
      setSnapDraftImg(dataUrl);
      setSnapCaption('');
    } catch {
      playPop(muted, 300);
    } finally {
      if (snapInputRef.current) snapInputRef.current.value = '';
    }
  };

  const handleConfirmSendSnap = async (e) => {
    e.preventDefault();
    if (!snapDraftImg || sendingSnap) return;
    setSendingSnap(true);
    playChime(muted);
    await onSendSnap?.(snapDraftImg, snapCaption.trim() || 'Daily Snap 📸');
    setSendingSnap(false);
    setSnapDraftImg(null);
    setSnapCaption('');
  };

  const toggleVibe = (vibeId) => {
    playPop(muted, 560);
    setSelectedVibes((prev) => {
      if (prev.includes(vibeId)) {
        // Keep at least 1 vibe selected
        return prev.length > 1 ? prev.filter((v) => v !== vibeId) : prev;
      }
      return [...prev, vibeId];
    });
  };

  const handleCreate = () => {
    if (!playerName.trim()) {
      setPlayerName('Leo');
    }
    playChime(muted);
    onCreateRoom();
  };

  const handleJoinSubmit = (e) => {
    e.preventDefault();
    const cleaned = joinCode.replace(/\D/g, '');
    if (cleaned.length !== 4) {
      setJoinError('Please enter a 4-digit room code');
      playPop(muted, 300);
      return;
    }
    playChime(muted);
    setShowJoinModal(false);
    onJoinRoom(cleaned);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -12 }}
      transition={{ duration: 0.28 }}
      className="relative flex flex-col justify-between min-h-dvh px-5 pt-5 pb-7"
    >
      {/* Top Bar: Account/Guest Badge & Sound Toggle */}
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={() => {
            playPop(muted, 460);
            onBackToLogin?.();
          }}
          title={authUser ? `Signed in as ${authUser.email} — Click to sign out` : 'Sign In / Register'}
          className="glass-pill px-3 py-1.5 rounded-full flex items-center gap-1.5 text-xs text-white/85 hover:text-white transition cursor-pointer"
        >
          {authUser ? (
            <>
              <LogOut className="w-3.5 h-3.5 text-[#FF6B8B]" />
              <span>{authUser.name} • Sign Out</span>
            </>
          ) : (
            <>
              <Sparkles className="w-3.5 h-3.5 text-[#FFD166]" />
              <span>{isGuest ? 'Guest Mode' : 'Sign In'}</span>
            </>
          )}
        </button>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              playPop(muted, 620);
              onOpenLeaderboard?.();
            }}
            aria-label="Global Leaderboard"
            title="Couples Leaderboard"
            className="glass-pill w-9 h-9 rounded-full flex items-center justify-center text-[#FFD166] hover:bg-white/14 transition cursor-pointer"
          >
            <Trophy className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => {
              playPop(muted, 600);
              onOpenProfile?.();
            }}
            className="relative glass-pill px-3 py-1.5 rounded-full flex items-center gap-1.5 text-xs text-white/85 hover:text-white transition cursor-pointer"
          >
            <Heart className="w-3.5 h-3.5 text-[#FF6B8B] fill-current" />
            <span>Memories ({memoriesCount})</span>
            {pendingRequestsCount > 0 && (
              <span className="ml-0.5 px-1.5 py-0.5 rounded-full bg-[#FFD166] text-[#161129] text-[10px] font-bold leading-none animate-pulse">
                {pendingRequestsCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              playPop(muted, 620);
              setMusicOn?.(!musicOn);
            }}
            aria-label={musicOn ? 'Turn off cozy music' : 'Turn on cozy music'}
            title="Cozy Lo-Fi Music"
            className={`glass-pill w-9 h-9 rounded-full flex items-center justify-center transition cursor-pointer ${
              musicOn ? 'text-[#FF9EBB] ring-1 ring-[#FF6B8B]/60 shadow-[0_0_12px_rgba(255,107,139,0.45)]' : 'text-white/60 hover:text-white'
            }`}
          >
            <Music className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => setMuted(!muted)}
            aria-label={muted ? 'Unmute sounds' : 'Mute sounds'}
            className="glass-card w-9 h-9 rounded-full flex items-center justify-center text-white/80 hover:text-white hover:bg-white/10 transition cursor-pointer"
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4 text-[#FFD166]" />}
          </button>
        </div>
      </div>

      {/* Partner's Live Screen Note (No Widget Needed) */}
      {authUser?.latestNote && (
        <div className="mt-2.5 rounded-2xl px-3.5 py-2.5 bg-[#FF6B8B]/16 border border-[#FF6B8B]/45 flex items-center justify-between gap-2 shadow-[0_0_16px_rgba(255,107,139,0.25)]">
          <p className="text-xs font-medium text-white leading-snug">
            <span className="text-[#FF9EBB] font-bold">💌 {authUser.latestNote.from}: </span>
            {authUser.latestNote.text}
          </p>
        </div>
      )}

      {/* Streak Warning / Broken Banner */}
      {authUser?.streakStatus === 'warning' && (
        <div className="mt-2.5 rounded-2xl px-3.5 py-2.5 bg-[#FFD166]/15 border border-[#FFD166]/55 flex items-center gap-2.5 shadow-[0_0_18px_rgba(255,209,102,0.2)]">
          <AlertTriangle className="w-4 h-4 text-[#FFD166] shrink-0 animate-pulse" />
          <p className="text-[11px] font-semibold text-[#FFE8A3] leading-snug">
            Streak Warning! You missed 1 day — play today or your{' '}
            <span className="font-bold text-white">{authUser.streak}-day streak</span> breaks!
          </p>
        </div>
      )}
      {authUser?.streakStatus === 'broken' && (
        <div className="mt-2.5 rounded-2xl px-3.5 py-2.5 bg-[#FF6B8B]/15 border border-[#FF6B8B]/45 flex items-center gap-2.5">
          <Flame className="w-4 h-4 text-[#FF6B8B] shrink-0" />
          <p className="text-[11px] font-medium text-[#FFC2D1] leading-snug">
            Streak broke after missing 2 days — play a Date Night today to start fresh!
          </p>
        </div>
      )}

      {/* Hero Logo & Title */}
      <div className="flex flex-col items-center text-center mt-3 mb-4">
        <motion.div
          animate={{ y: [0, -5, 0] }}
          transition={{ duration: 3.2, repeat: Infinity, ease: 'easeInOut' }}
        >
          <HeartDiceLogo className="w-24 h-24" />
        </motion.div>
        <h1 className="font-display text-[28px] font-bold tracking-tight text-white mt-2 leading-tight">
          Date Night Board
        </h1>
        <p className="text-sm text-white/60 mt-0.5">Play Together Anywhere</p>
      </div>

      {/* Setup Form */}
      <div className="space-y-5 my-auto">
        {/* Name Input */}
        <div className="glass-card rounded-2xl px-4 py-2.5 focus-within:border-[#FF6B8B]/60 transition">
          <label htmlFor="player-name" className="block text-[11px] font-medium text-white/50 uppercase tracking-wider">
            Name
          </label>
          <input
            id="player-name"
            type="text"
            maxLength={16}
            value={playerName}
            onChange={(e) => setPlayerName(e.target.value)}
            placeholder="Your nickname..."
            className="w-full bg-transparent text-white text-base font-semibold placeholder:text-white/30 focus:outline-none mt-0.5"
          />
        </div>

        {/* Avatar Picker */}
        <div>
          <h2 className="font-display text-sm font-semibold text-white/90 mb-2.5 px-1">
            Choose Avatar
          </h2>
          <div className="grid grid-cols-4 gap-2.5">
            {AVATARS.map((av) => {
              const isSelected = selectedAvatar === av.id;
              return (
                <button
                  key={av.id}
                  type="button"
                  onClick={() => {
                    playPop(muted, 620);
                    setSelectedAvatar(av.id);
                  }}
                  className="flex flex-col items-center gap-1.5 group cursor-pointer"
                >
                  <div
                    className={`w-16 h-16 rounded-full overflow-hidden flex items-center justify-center transition-all duration-200 bg-[#1c1635] border ${
                      isSelected
                        ? `ring-2 ${av.ring} border-transparent scale-105 shadow-[0_0_24px_rgba(255,107,139,0.55)]`
                        : 'border-white/12 group-hover:border-white/25'
                    }`}
                  >
                    <AnimalAvatar id={av.id} size="md" />
                  </div>
                  <span
                    className={`text-xs font-medium transition ${
                      isSelected ? 'text-white' : 'text-white/55'
                    }`}
                  >
                    {av.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Tonight's Vibe */}
        <div>
          <h2 className="font-display text-sm font-semibold text-white/90 mb-2.5 px-1">
            Tonight&apos;s Vibe
          </h2>
          <div className="grid grid-cols-4 gap-2">
            {VIBES.map((vibe) => {
              const active = selectedVibes.includes(vibe.id);
              return (
                <button
                  key={vibe.id}
                  type="button"
                  onClick={() => toggleVibe(vibe.id)}
                  className={`py-2 px-2 rounded-full text-xs font-semibold border transition-all duration-200 cursor-pointer ${
                    active
                      ? vibe.activeClass
                      : 'glass-pill text-white/65 hover:text-white'
                  }`}
                >
                  {vibe.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Send Love Note & Daily Snaps (No Widget Needed) */}
      {!isGuest && authUser?.partner && (
        <div className="glass-card rounded-2xl p-3 mt-4 space-y-2.5 border-[#FF6B8B]/25">
          {/* Daily Snaps Header + Strip */}
          <div className="flex items-center justify-between gap-2 pb-2 border-b border-white/10">
            <span className="text-[11px] font-semibold text-[#FFD166] flex items-center gap-1">
              <Camera className="w-3.5 h-3.5" />
              <span>Daily Snaps ({snaps.length})</span>
            </span>
            <input
              ref={snapInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              onChange={handleSnapFileChange}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => {
                playPop(muted, 600);
                snapInputRef.current?.click();
              }}
              className="px-3 py-1 rounded-full bg-[#FFD166] text-[#161129] text-[11px] font-display font-bold hover:brightness-105 transition cursor-pointer"
            >
              + Send Snap 📸
            </button>
          </div>

          {snaps.length > 0 && (
            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              {snaps.slice(0, 8).map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => {
                    playPop(muted, 580);
                    setViewingSnap(s);
                  }}
                  className="relative w-14 h-16 rounded-xl overflow-hidden border border-[#FF6B8B]/50 shrink-0 group cursor-pointer"
                >
                  <img
                    src={s.imageData}
                    alt={s.caption}
                    className="w-full h-full object-cover group-hover:scale-105 transition"
                  />
                  <span className="absolute bottom-0 inset-x-0 bg-black/60 text-[9px] text-white px-1 py-0.5 truncate">
                    {s.senderName}
                  </span>
                </button>
              ))}
            </div>
          )}

          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-[#FF9EBB]">
              💌 Send Note to {authUser.partner.name}&apos;s Screen
            </span>
            {!notifEnabled && typeof Notification !== 'undefined' && (
              <button
                type="button"
                onClick={handleEnableNotif}
                className="text-[10px] text-[#FFD166] hover:underline flex items-center gap-1 cursor-pointer"
              >
                <Bell className="w-3 h-3" />
                <span>Enable Lock-Screen Alerts</span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-1.5 flex-wrap">
            {['Miss you ❤️', 'Call me? 📞', 'Thinking of you 🥺'].map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => handleSendNote(preset)}
                className="px-2.5 py-1 rounded-full glass-pill text-[10px] font-medium text-white/85 hover:text-white cursor-pointer"
              >
                {preset}
              </button>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSendNote();
            }}
            className="flex items-center gap-1.5"
          >
            <input
              type="text"
              maxLength={140}
              value={noteDraft}
              onChange={(e) => setNoteDraft(e.target.value)}
              placeholder="Write a quick screen note..."
              className="flex-1 min-w-0 bg-[#110c21]/60 border border-white/14 rounded-xl px-3 py-1.5 text-xs text-white placeholder:text-white/35 focus:outline-none focus:border-[#FF6B8B]"
            />
            <button
              type="submit"
              disabled={sendingNote || !noteDraft.trim()}
              aria-label="Send screen note"
              className="w-8 h-8 rounded-xl bg-[#FF6B8B] text-white flex items-center justify-center cursor-pointer disabled:opacity-50 shrink-0"
            >
              <Send className="w-3.5 h-3.5" />
            </button>
          </form>
        </div>
      )}

      {/* Bottom CTA Buttons */}
      <div className="space-y-3 mt-6">
        <motion.button
          whileTap={{ scale: 0.97 }}
          type="button"
          onClick={handleCreate}
          className="w-full py-3.5 rounded-full btn-primary-glow text-[#161129] font-display font-bold text-base tracking-wide transition cursor-pointer"
        >
          Create Date Room
        </motion.button>

        <motion.button
          whileTap={{ scale: 0.97 }}
          type="button"
          onClick={() => {
            playPop(muted, 480);
            setJoinError('');
            setShowJoinModal(true);
          }}
          className="w-full py-3.5 rounded-full glass-pill text-white font-display font-semibold text-sm transition flex items-center justify-center gap-2 cursor-pointer"
        >
          <Users className="w-4 h-4 text-[#FF6B8B]" />
          Join with Code
        </motion.button>
      </div>

      {/* Snap Composer Modal */}
      <AnimatePresence>
        {snapDraftImg && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-5"
          >
            <motion.form
              onSubmit={handleConfirmSendSnap}
              initial={{ scale: 0.92, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.92, opacity: 0 }}
              className="w-full max-w-[340px] glass-card bg-[#1e1738]/95 rounded-3xl p-4 space-y-3"
            >
              <div className="flex items-center justify-between">
                <h3 className="font-display text-base font-bold text-white">Send Daily Snap 📸</h3>
                <button
                  type="button"
                  onClick={() => setSnapDraftImg(null)}
                  className="w-7 h-7 rounded-full bg-white/8 flex items-center justify-center text-white/60 hover:text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <img
                src={snapDraftImg}
                alt="Snap preview"
                className="w-full h-56 object-cover rounded-2xl border border-white/15"
              />
              <input
                type="text"
                maxLength={140}
                autoFocus
                value={snapCaption}
                onChange={(e) => setSnapCaption(e.target.value)}
                placeholder="What are you doing? (e.g. Coffee time ☕)"
                className="w-full bg-[#110c21]/70 border border-white/15 rounded-xl px-3 py-2 text-xs text-white placeholder:text-white/35 focus:outline-none focus:border-[#FFD166]"
              />
              <button
                type="submit"
                disabled={sendingSnap}
                className="w-full py-3 rounded-full btn-primary-glow text-[#161129] font-display font-bold text-sm cursor-pointer disabled:opacity-60"
              >
                {sendingSnap ? 'Sending...' : 'Send Snap to Partner ❤️'}
              </button>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Snap Viewer Modal (with Save to Memories) */}
      <AnimatePresence>
        {viewingSnap && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-5"
          >
            <motion.div
              initial={{ scale: 0.92, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.92, opacity: 0 }}
              className="w-full max-w-[350px] glass-card bg-[#1a1333]/95 rounded-3xl p-4 space-y-3"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-[#FFD166]">
                  📸 From {viewingSnap.senderName}
                </span>
                <button
                  type="button"
                  onClick={() => setViewingSnap(null)}
                  className="w-7 h-7 rounded-full bg-white/8 flex items-center justify-center text-white/60 hover:text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <img
                src={viewingSnap.imageData}
                alt={viewingSnap.caption}
                className="w-full max-h-72 object-cover rounded-2xl border border-white/15"
              />
              {viewingSnap.caption && (
                <p className="text-sm font-medium text-white text-center px-2">
                  {viewingSnap.caption}
                </p>
              )}
              <button
                type="button"
                disabled={savingSnapMem}
                onClick={async () => {
                  setSavingSnapMem(true);
                  const res = await onSaveSnapToMemory?.(viewingSnap.id);
                  setSavingSnapMem(false);
                  if (res?.ok) {
                    playChime(muted);
                    setViewingSnap(null);
                  }
                }}
                className="w-full py-3 rounded-full btn-primary-glow text-[#161129] font-display font-bold text-sm flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
              >
                <Heart className="w-4 h-4 fill-current" />
                <span>{savingSnapMem ? 'Saving...' : 'Save to Memory Jar ❤️'}</span>
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Join Room Modal */}
      <AnimatePresence>
        {showJoinModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-center justify-center p-5"
          >
            <motion.div
              initial={{ scale: 0.92, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.92, opacity: 0 }}
              className="w-full max-w-[340px] glass-card bg-[#1e1738]/95 rounded-3xl p-6 relative shadow-2xl"
            >
              <button
                type="button"
                onClick={() => setShowJoinModal(false)}
                className="absolute top-4 right-4 w-8 h-8 rounded-full bg-white/8 flex items-center justify-center text-white/60 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>

              <h3 className="font-display text-xl font-bold text-white">Join Partner&apos;s Room</h3>
              <p className="text-xs text-white/60 mt-1">
                Enter the 4-digit code shared by your partner
              </p>

              <form onSubmit={handleJoinSubmit} className="mt-5 space-y-4">
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={4}
                  autoFocus
                  value={joinCode}
                  onChange={(e) => {
                    setJoinError('');
                    setJoinCode(e.target.value.replace(/\D/g, ''));
                  }}
                  placeholder="4 8 2 1"
                  className="w-full text-center font-display text-3xl font-bold tracking-[0.45em] bg-white/8 border border-white/15 rounded-2xl py-3.5 text-[#FFD166] placeholder:text-white/20 focus:outline-none focus:border-[#FF6B8B]"
                />

                {joinError && <p className="text-xs text-[#FF6B8B] text-center">{joinError}</p>}

                <button
                  type="submit"
                  className="w-full py-3 rounded-full btn-primary-glow text-[#161129] font-display font-bold text-sm flex items-center justify-center gap-2 cursor-pointer"
                >
                  <span>Enter Room</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
