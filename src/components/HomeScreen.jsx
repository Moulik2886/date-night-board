import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Sparkles,
  Users,
  Volume2,
  VolumeX,
  X,
  ArrowRight,
  LogOut,
  Heart,
  AlertTriangle,
  Flame,
  Music,
  Send,
  Bell,
  Camera,
  Plus,
  Crown,
  Coffee,
  Smile,
  Moon,
} from 'lucide-react';
import { AVATARS, AnimalAvatar } from './Avatars';
import { resizeImageToDataUrl } from '../utils/imageResize';
import { playPop, playChime } from '../utils/sound';

const VIBES = [
  { id: 'cozy', label: 'Cozy', Icon: Coffee },
  { id: 'funny', label: 'Funny', Icon: Smile },
  { id: 'deep', label: 'Deep', Icon: Moon },
  { id: 'flirty', label: 'Flirty', Icon: Flame },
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
  isPlus = false,
  onOpenUpgrade,
  onSendLoveNote,
  snaps = [],
  onSendSnap,
  onSaveSnapToMemory,
  stories = [],
  onPostStory,
  onSaveStoryToMemory,
  matchingStatus = 'idle',
  onFindBlindMatch,
  onCancelBlindMatch,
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

  const storyInputRef = useRef(null);
  const [storyDraftImg, setStoryDraftImg] = useState(null);
  const [storyCaption, setStoryCaption] = useState('');
  const [postingStory, setPostingStory] = useState(false);
  const [storyViewer, setStoryViewer] = useState(null); // { items: [], index: 0 }
  const [savingStoryMem, setSavingStoryMem] = useState(false);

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

  const myStories = stories.filter((s) => s.userId === authUser?.id);
  const partnerStories = stories.filter((s) => s.userId !== authUser?.id);

  // Auto-advance Instagram-style story viewer every 5s
  useEffect(() => {
    if (!storyViewer) return;
    const timer = setTimeout(() => {
      setStoryViewer((prev) => {
        if (!prev) return null;
        if (prev.index + 1 < prev.items.length) {
          return { ...prev, index: prev.index + 1 };
        }
        return null;
      });
    }, 5000);
    return () => clearTimeout(timer);
  }, [storyViewer]);

  const handleStoryFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await resizeImageToDataUrl(file, 720, 0.82);
      setStoryDraftImg(dataUrl);
      setStoryCaption('');
    } catch {
      playPop(muted, 300);
    } finally {
      if (storyInputRef.current) storyInputRef.current.value = '';
    }
  };

  const handleConfirmPostStory = async (e) => {
    e.preventDefault();
    if (!storyDraftImg || postingStory) return;
    setPostingStory(true);
    playChime(muted);
    await onPostStory?.(storyDraftImg, storyCaption.trim());
    setPostingStory(false);
    setStoryDraftImg(null);
    setStoryCaption('');
  };

  const toggleVibe = (vibeId) => {
    if ((vibeId === 'deep' || vibeId === 'flirty') && !isPlus) {
      playPop(muted, 420);
      onOpenUpgrade?.('Unlock Flirty & Deep Vibes with Date Night Plus! 👑');
      return;
    }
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
      className="relative flex flex-col gap-4 min-h-dvh px-[18px] pt-4 pb-28 text-[#302344]"
    >
      {/* 1. App Header */}
      <header className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => {
            playPop(muted, 460);
            onBackToLogin?.();
          }}
          title={authUser ? `Signed in as ${authUser.email} — Click to sign out` : 'Sign In / Register'}
          className="flex items-center gap-2 cursor-pointer text-left min-w-0"
        >
          <img
            src="./assets/pastel/heart-dice-3d.png"
            alt="Logo"
            className="w-8 h-8 object-contain shrink-0"
          />
          <span className="font-display text-[15px] sm:text-[17px] font-semibold leading-[1.05] text-[#302344]">
            Date Night<br className="sm:hidden" /> Board
          </span>
        </button>

        <div className="flex items-center gap-1.5 shrink-0">
          <span className="bg-white border border-white rounded-full px-2.5 py-1.5 shadow-[0_5px_18px_rgba(120,85,150,0.08)] flex items-center gap-1 text-[11px] font-bold text-[#302344]">
            <Flame className="w-3.5 h-3.5 text-[#F36F9A] fill-current" />
            <span>{authUser?.streak || 1}d</span>
          </span>

          <button
            type="button"
            onClick={() => {
              playPop(muted, 620);
              onOpenUpgrade?.('');
            }}
            className="rounded-full px-2.5 py-1.5 bg-gradient-to-br from-[#FFE9AD] to-[#FFD28D] text-[#614A30] text-[11px] font-extrabold shadow-[0_5px_14px_rgba(255,210,141,0.35)] flex items-center gap-1 cursor-pointer"
          >
            <Crown className="w-3 h-3" />
            <span>Plus</span>
          </button>

          <button
            type="button"
            onClick={() => {
              playPop(muted, 620);
              setMusicOn?.(!musicOn);
            }}
            aria-label={musicOn ? 'Turn off cozy music' : 'Turn on cozy music'}
            className={`w-9 h-9 rounded-full flex items-center justify-center bg-white/80 border border-white shadow-[0_5px_18px_rgba(120,85,150,0.08)] cursor-pointer transition ${
              musicOn ? 'text-[#F36F9A]' : 'text-[#766A86]'
            }`}
          >
            <Music className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => setMuted(!muted)}
            aria-label={muted ? 'Unmute sounds' : 'Mute sounds'}
            className="w-9 h-9 rounded-full flex items-center justify-center bg-white/80 border border-white shadow-[0_5px_18px_rgba(120,85,150,0.08)] text-[#766A86] cursor-pointer"
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4 text-[#F36F9A]" />}
          </button>
        </div>
      </header>

      {/* Streak Warning Banner */}
      {authUser?.streakStatus === 'warning' && (
        <div className="rounded-2xl px-3.5 py-2.5 bg-[#FFE9AD]/70 border border-[#FFD28D] flex items-center gap-2.5">
          <AlertTriangle className="w-4 h-4 text-[#9A6B21] shrink-0" />
          <p className="text-[11px] font-semibold text-[#614A30] leading-snug">
            Streak Warning! Play today or your {authUser.streak}-day streak breaks!
          </p>
        </div>
      )}

      {/* 2. Hero Section */}
      <section className="relative min-h-[195px] flex items-center overflow-hidden rounded-[30px] bg-gradient-to-br from-[#E8D9FC] to-[#DCCBFA] border border-white shadow-[0_8px_28px_rgba(120,85,150,0.10)]">
        <div className="relative z-10 w-[57%] py-5 pl-5 pr-2">
          <h1 className="font-display text-[24px] font-semibold leading-[1.15] text-[#302344]">
            Your Perfect Date Night Awaits!
          </h1>
          <p className="text-[12px] text-[#766A86] mt-2 leading-relaxed font-medium">
            Play, Connect, Fall in Love.
          </p>
        </div>
        <img
          src="./assets/pastel/hero-couple.png"
          alt="Romantic Couple"
          className="absolute right-0 bottom-0 w-[48%] h-[96%] object-contain object-bottom pointer-events-none"
        />
      </section>

      {/* 3. Couple Stories (24h) */}
      <section>
        <div className="flex items-center justify-between mb-2.5 px-0.5">
          <h2 className="font-display text-[17px] font-semibold text-[#302344]">
            Couple Stories
          </h2>
          <span className="text-[11px] font-bold text-[#F36F9A]">24h Stories</span>
        </div>

        <input
          ref={storyInputRef}
          type="file"
          accept="image/*"
          onChange={handleStoryFileChange}
          className="hidden"
        />

        {!isGuest && authUser ? (
          <div className="flex items-center gap-3 overflow-x-auto pb-1">
            <div className="flex flex-col items-center gap-1 shrink-0">
              <div className="relative">
                <button
                  type="button"
                  onClick={() => {
                    playPop(muted, 580);
                    if (myStories.length > 0) {
                      setStoryViewer({ items: myStories, index: 0 });
                    } else {
                      storyInputRef.current?.click();
                    }
                  }}
                  className={`w-[64px] h-[64px] rounded-full p-[3px] cursor-pointer ${
                    myStories.length > 0
                      ? 'bg-gradient-to-tr from-[#FF8EAC] via-[#C5A8F4] to-[#FFD6A5]'
                      : 'bg-[#E9DDFB]'
                  }`}
                >
                  <div className="w-full h-full rounded-full overflow-hidden bg-white p-[2px]">
                    <AnimalAvatar id={selectedAvatar} avatarUrl={authUser.avatarUrl} size="md" />
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    playPop(muted, 640);
                    storyInputRef.current?.click();
                  }}
                  aria-label="Add 24h story"
                  className="absolute -bottom-0.5 -right-0.5 w-6 h-6 rounded-full bg-gradient-to-r from-[#FF8EAC] to-[#F36F9A] text-white flex items-center justify-center ring-2 ring-white shadow cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
                </button>
              </div>
              <span className="text-[10px] text-[#766A86] font-semibold">Your Story</span>
            </div>

            {authUser.partner && (
              <div className="flex flex-col items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    if (partnerStories.length > 0) {
                      playPop(muted, 620);
                      setStoryViewer({ items: partnerStories, index: 0 });
                    }
                  }}
                  className={`w-[64px] h-[64px] rounded-full p-[3px] ${
                    partnerStories.length > 0
                      ? 'bg-gradient-to-tr from-[#FF8EAC] via-[#C5A8F4] to-[#FFD6A5] cursor-pointer'
                      : 'bg-[#E9DDFB]/60 opacity-65 cursor-default'
                  }`}
                >
                  <div className="w-full h-full rounded-full overflow-hidden bg-white p-[2px]">
                    <AnimalAvatar
                      id={authUser.partner.avatar}
                      avatarUrl={authUser.partner.avatarUrl}
                      size="md"
                    />
                  </div>
                </button>
                <span className="text-[10px] text-[#766A86] font-semibold truncate max-w-[64px]">
                  {authUser.partner.name}
                </span>
              </div>
            )}
          </div>
        ) : (
          <div className="flex items-center gap-3 overflow-x-auto pb-1">
            {AVATARS.map((av) => (
              <button
                key={av.id}
                type="button"
                onClick={() => {
                  playPop(muted, 540);
                  onBackToLogin?.();
                }}
                className="flex flex-col items-center gap-1 shrink-0 cursor-pointer"
                title="Sign in to post 24h Couple Stories"
              >
                <div className="w-[62px] h-[62px] rounded-full p-[3px] bg-gradient-to-tr from-[#FF8EAC] via-[#C5A8F4] to-[#FFD6A5]">
                  <div className="w-full h-full rounded-full overflow-hidden bg-white p-[2px]">
                    <AnimalAvatar id={av.id} size="md" />
                  </div>
                </div>
                <span className="text-[10px] text-[#766A86] font-medium">{av.label}</span>
              </button>
            ))}
          </div>
        )}
      </section>

      {/* 4. Daily Snaps & Live Note */}
      {!isGuest && authUser?.partner ? (
        <section className="glass-card rounded-[24px] p-3.5 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-[#302344] flex items-center gap-1.5">
              <Camera className="w-4 h-4 text-[#F36F9A]" />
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
              className="px-3 py-1 rounded-full bg-gradient-to-r from-[#FFE9AD] to-[#FFD28D] text-[#614A30] text-[11px] font-bold cursor-pointer"
            >
              + Send Snap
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
                  className="relative w-[72px] h-[72px] rounded-[15px] overflow-hidden border-2 border-white shadow shrink-0 cursor-pointer"
                >
                  <img
                    src={s.imageData}
                    alt={s.caption}
                    className="w-full h-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}

          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSendNote();
            }}
            className="flex items-center gap-2 bg-white border border-[#E9DDFB] rounded-full px-3.5 py-2"
          >
            <input
              type="text"
              maxLength={140}
              value={noteDraft}
              onChange={(e) => setNoteDraft(e.target.value)}
              placeholder="Write a screen note..."
              className="flex-1 min-w-0 bg-transparent text-xs text-[#302344] placeholder:text-[#A69AAF] focus:outline-none"
            />
            <button
              type="submit"
              disabled={sendingNote || !noteDraft.trim()}
              aria-label="Send screen note"
              className="w-7 h-7 rounded-full bg-[#F36F9A] text-white flex items-center justify-center cursor-pointer disabled:opacity-45 shrink-0"
            >
              <Send className="w-3.5 h-3.5" />
            </button>
          </form>
        </section>
      ) : (
        <section className="glass-card rounded-[24px] px-3.5 py-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-2xl bg-[#FFF0F5] flex items-center justify-center shrink-0">
              <Camera className="w-4 h-4 text-[#F36F9A]" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-bold text-[#302344]">Daily Snaps &amp; Live Note</p>
              <p className="text-[10px] text-[#766A86] truncate">
                {isGuest ? 'Sign in & link partner to share daily snaps' : 'Link partner in Memories to share snaps'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              playPop(muted, 560);
              if (isGuest) onBackToLogin?.();
            }}
            className="px-3 py-1.5 rounded-full bg-white border border-[#E9DDFB] text-[10px] font-bold text-[#F36F9A] shrink-0 cursor-pointer"
          >
            {isGuest ? 'Sign In' : 'Link'}
          </button>
        </section>
      )}

      {/* Guest Quick Nickname/Avatar Bar */}
      {(isGuest || !authUser) && (
        <div className="glass-card rounded-[22px] px-3.5 py-2.5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0 flex-1">
            <div className="w-8 h-8 rounded-full overflow-hidden ring-2 ring-[#FFB6C9] shrink-0 bg-white">
              <AnimalAvatar id={selectedAvatar} size="sm" />
            </div>
            <input
              id="player-name"
              type="text"
              maxLength={16}
              value={playerName}
              onChange={(e) => setPlayerName(e.target.value)}
              placeholder="Your nickname..."
              className="w-full bg-transparent text-xs font-bold text-[#302344] placeholder:text-[#A69AAF] focus:outline-none"
            />
          </div>
          <div className="flex items-center gap-1 shrink-0">
            {AVATARS.map((av) => (
              <button
                key={av.id}
                type="button"
                onClick={() => {
                  playPop(muted, 620);
                  setSelectedAvatar(av.id);
                }}
                className={`w-7 h-7 rounded-full overflow-hidden border transition cursor-pointer ${
                  selectedAvatar === av.id
                    ? 'ring-2 ring-[#F36F9A] border-white scale-110'
                    : 'border-white/80 opacity-65 hover:opacity-100'
                }`}
                title={av.label}
              >
                <AnimalAvatar id={av.id} size="sm" />
              </button>
            ))}
          </div>
        </div>
      )}

      {/* 5. Vibe Selector */}
      <section>
        <h2 className="font-display text-[17px] font-semibold text-[#302344] mb-2.5 px-0.5">
          Vibe
        </h2>
        <div className="grid grid-cols-4 gap-2">
          {VIBES.map((vibe) => {
            const active = selectedVibes.includes(vibe.id);
            const Icon = vibe.Icon;
            const locked = (vibe.id === 'deep' || vibe.id === 'flirty') && !isPlus;
            return (
              <button
                key={vibe.id}
                type="button"
                onClick={() => toggleVibe(vibe.id)}
                className={`relative flex flex-col items-center gap-1.5 py-3 px-1 rounded-[18px] text-[11px] font-bold transition-all cursor-pointer ${
                  active
                    ? 'bg-gradient-to-br from-[#E8D9FC] to-[#DCCBFA] border-2 border-[#C5A8F4] text-[#302344] -translate-y-0.5 shadow-[0_5px_18px_rgba(120,85,150,0.12)]'
                    : 'bg-white/80 border border-white text-[#766A86] shadow-[0_5px_18px_rgba(120,85,150,0.06)]'
                }`}
              >
                {locked && (
                  <Crown className="w-3 h-3 text-[#D49B27] absolute top-1.5 right-1.5" />
                )}
                <Icon className={`w-5 h-5 ${active ? 'text-[#F36F9A]' : 'text-[#8C7AA8]'}`} />
                <span>{vibe.label}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* 6. Primary CTA */}
      <motion.button
        whileTap={{ scale: 0.98 }}
        type="button"
        onClick={handleCreate}
        className="w-full min-h-[66px] px-5 rounded-full btn-primary-glow flex items-center justify-center gap-3 font-display text-[20px] font-semibold text-white cursor-pointer"
      >
        <img
          src="./assets/pastel/heart-dice-3d.png"
          alt=""
          className="w-10 h-10 object-contain drop-shadow"
        />
        <span>Start Date Night</span>
      </motion.button>

      {/* 7. Secondary Action Cards */}
      <div className="grid grid-cols-2 gap-3">
        <motion.button
          whileTap={{ scale: 0.98 }}
          type="button"
          onClick={() => {
            playChime(muted);
            onFindBlindMatch?.();
          }}
          className="min-h-[108px] flex items-center gap-2.5 p-3 rounded-[24px] bg-gradient-to-br from-[#E8D9FC] to-[#DCCBFA] border border-white shadow-[0_5px_18px_rgba(120,85,150,0.08)] text-left cursor-pointer"
        >
          <img
            src="./assets/pastel/controller-3d.png"
            alt=""
            className="w-12 h-12 object-contain shrink-0"
          />
          <div className="min-w-0">
            <h3 className="text-[12px] font-extrabold text-[#302344] leading-tight">
              Blind 1v1 Match
            </h3>
            <p className="text-[10px] text-[#766A86] mt-1 leading-snug">
              Play &amp; reveal later
            </p>
          </div>
        </motion.button>

        <motion.button
          whileTap={{ scale: 0.98 }}
          type="button"
          onClick={() => {
            playPop(muted, 480);
            setJoinError('');
            setShowJoinModal(true);
          }}
          className="min-h-[108px] flex items-center gap-2.5 p-3 rounded-[24px] bg-gradient-to-br from-[#FFE9D8] to-[#FFD4C5] border border-white shadow-[0_5px_18px_rgba(120,85,150,0.08)] text-left cursor-pointer"
        >
          <img
            src="./assets/pastel/door-3d.png"
            alt=""
            className="w-12 h-12 object-contain shrink-0"
          />
          <div className="min-w-0">
            <h3 className="text-[12px] font-extrabold text-[#302344] leading-tight">
              Join Room Code
            </h3>
            <p className="text-[10px] text-[#766A86] mt-1 leading-snug">
              Enter 4-digit code
            </p>
          </div>
        </motion.button>
      </div>

      {/* 8. Plus Membership Banner */}
      <section className="flex items-center justify-between gap-2 p-3.5 rounded-[24px] bg-gradient-to-br from-[#FFE9D8] to-[#FFD4C5] border border-white shadow-[0_5px_18px_rgba(120,85,150,0.08)]">
        <div className="flex items-center gap-2.5 min-w-0">
          <img
            src="./assets/pastel/crown-3d.png"
            alt=""
            className="w-11 h-11 object-contain shrink-0"
          />
          <div className="min-w-0">
            <h3 className="font-display text-[15px] font-semibold text-[#302344]">
              {isPlus ? 'Date Night Plus Active' : 'Date Night Plus'}
            </h3>
            <p className="text-[10px] text-[#766A86] mt-0.5 truncate">
              {isPlus ? 'All vibes & unlimited spins unlocked' : 'Unlock Flirty, Deep & Unlimited Spins'}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => {
            playPop(muted, 600);
            onOpenUpgrade?.('');
          }}
          className="px-3.5 py-2.5 rounded-full bg-gradient-to-br from-[#FFE9AD] to-[#FFD28D] text-[#614A30] text-[11px] font-extrabold whitespace-nowrap shadow cursor-pointer shrink-0"
        >
          {isPlus ? 'Manage' : 'Upgrade Now'}
        </button>
      </section>


      {/* Blind 1v1 Matchmaking Searching Modal */}
      <AnimatePresence>
        {matchingStatus === 'searching' && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-5"
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="w-full max-w-[330px] glass-card bg-white/95 text-[#302344] rounded-3xl p-6 text-center space-y-4"
            >
              <div className="w-16 h-16 mx-auto rounded-full bg-[#FF6B8B]/20 border border-[#FF6B8B]/50 flex items-center justify-center animate-pulse">
                <Sparkles className="w-7 h-7 text-[#FFD166]" />
              </div>
              <div>
                <h3 className="font-display text-lg font-bold text-[#302344]">
                  Finding Your Player 2...
                </h3>
                <p className="text-xs text-[#766A86] mt-1">
                  Matching you for a safe Blind 1v1 Icebreaker game. Photos stay hidden until you both like!
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  playPop(muted, 400);
                  onCancelBlindMatch?.();
                }}
                className="w-full py-2.5 rounded-full glass-pill text-xs font-semibold text-[#302344] hover:text-[#F36F9A] cursor-pointer"
              >
                Cancel Search
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Story Composer Modal */}
      <AnimatePresence>
        {storyDraftImg && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-5"
          >
            <motion.form
              onSubmit={handleConfirmPostStory}
              initial={{ scale: 0.92, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.92, opacity: 0 }}
              className="w-full max-w-[340px] glass-card bg-white/95 text-[#302344] rounded-3xl p-4 space-y-3"
            >
              <div className="flex items-center justify-between">
                <h3 className="font-display text-base font-bold text-[#302344]">Post 24h Story ✨</h3>
                <button
                  type="button"
                  onClick={() => setStoryDraftImg(null)}
                  className="w-7 h-7 rounded-full bg-white/8 flex items-center justify-center text-[#766A86] hover:text-[#302344] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <img
                src={storyDraftImg}
                alt="Story preview"
                className="w-full h-60 object-cover rounded-2xl border border-white/15"
              />
              <input
                type="text"
                maxLength={140}
                autoFocus
                value={storyCaption}
                onChange={(e) => setStoryCaption(e.target.value)}
                placeholder="Add a caption (disappears in 24h)..."
                className="w-full bg-white/90 border border-[#E9DDFB] rounded-xl px-3 py-2 text-xs text-[#302344] placeholder:text-[#A69AAF] focus:outline-none focus:border-[#FF6B8B]"
              />
              <button
                type="submit"
                disabled={postingStory}
                className="w-full py-3 rounded-full btn-primary-glow text-[#161129] font-display font-bold text-sm cursor-pointer disabled:opacity-60"
              >
                {postingStory ? 'Posting...' : 'Share Story (24h) ✨'}
              </button>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Instagram-style 24h Story Viewer */}
      <AnimatePresence>
        {storyViewer && storyViewer.items[storyViewer.index] && (() => {
          const curr = storyViewer.items[storyViewer.index];
          const hoursLeft = Math.max(
            1,
            Math.ceil((new Date(curr.expiresAt).getTime() - Date.now()) / (1000 * 60 * 60))
          );
          return (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 bg-black/92 backdrop-blur-md flex items-center justify-center p-4"
            >
              <div className="w-full max-w-[360px] glass-card bg-[#161129] rounded-3xl p-4 space-y-3 relative">
                {/* Progress Bars */}
                <div className="flex items-center gap-1">
                  {storyViewer.items.map((_, i) => (
                    <div key={i} className="h-1 flex-1 rounded-full bg-white/20 overflow-hidden">
                      <div
                        className={`h-full rounded-full bg-gradient-to-r from-[#FF6B8B] to-[#FFD166] ${
                          i < storyViewer.index
                            ? 'w-full'
                            : i === storyViewer.index
                            ? 'w-full animate-pulse'
                            : 'w-0'
                        }`}
                      />
                    </div>
                  ))}
                </div>

                {/* Header */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-full overflow-hidden ring-1 ring-[#FFD166]">
                      <AnimalAvatar id={curr.authorAvatar} size="sm" />
                    </div>
                    <div>
                      <p className="text-xs font-bold text-white">{curr.authorName}</p>
                      <p className="text-[10px] text-white/50">{hoursLeft}h left</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setStoryViewer(null)}
                    className="w-7 h-7 rounded-full bg-white/10 flex items-center justify-center text-white/75 hover:text-white cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {/* Tap left/right to navigate */}
                <div
                  onClick={(e) => {
                    const rect = e.currentTarget.getBoundingClientRect();
                    const clickX = e.clientX - rect.left;
                    if (clickX < rect.width * 0.35 && storyViewer.index > 0) {
                      setStoryViewer((p) => ({ ...p, index: p.index - 1 }));
                    } else if (storyViewer.index + 1 < storyViewer.items.length) {
                      setStoryViewer((p) => ({ ...p, index: p.index + 1 }));
                    } else {
                      setStoryViewer(null);
                    }
                  }}
                  className="relative cursor-pointer"
                >
                  <img
                    src={curr.imageData}
                    alt={curr.caption || 'Story'}
                    className="w-full h-80 object-cover rounded-2xl border border-white/15"
                  />
                </div>

                {curr.caption && (
                  <p className="text-sm font-medium text-white text-center px-2">
                    {curr.caption}
                  </p>
                )}

                <button
                  type="button"
                  disabled={savingStoryMem}
                  onClick={async () => {
                    setSavingStoryMem(true);
                    const res = await onSaveStoryToMemory?.(curr.id);
                    setSavingStoryMem(false);
                    if (res?.ok) playChime(muted);
                  }}
                  className="w-full py-2.5 rounded-full glass-pill text-xs font-semibold text-[#FF9EBB] flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Heart className="w-3.5 h-3.5 fill-current" />
                  <span>{savingStoryMem ? 'Saving...' : 'Save to Memory Jar ❤️'}</span>
                </button>
              </div>
            </motion.div>
          );
        })()}
      </AnimatePresence>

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
              className="w-full max-w-[340px] glass-card bg-white/95 text-[#302344] rounded-3xl p-4 space-y-3"
            >
              <div className="flex items-center justify-between">
                <h3 className="font-display text-base font-bold text-[#302344]">Send Daily Snap 📸</h3>
                <button
                  type="button"
                  onClick={() => setSnapDraftImg(null)}
                  className="w-7 h-7 rounded-full bg-white/8 flex items-center justify-center text-[#766A86] hover:text-[#302344] cursor-pointer"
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
                className="w-full bg-white/90 border border-[#E9DDFB] rounded-xl px-3 py-2 text-xs text-[#302344] placeholder:text-[#A69AAF] focus:outline-none focus:border-[#FFD166]"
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
                  className="w-7 h-7 rounded-full bg-white/8 flex items-center justify-center text-[#766A86] hover:text-[#302344] cursor-pointer"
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
              className="w-full max-w-[340px] glass-card bg-white/95 text-[#302344] rounded-3xl p-6 relative shadow-2xl"
            >
              <button
                type="button"
                onClick={() => setShowJoinModal(false)}
                className="absolute top-4 right-4 w-8 h-8 rounded-full bg-white/8 flex items-center justify-center text-[#766A86] hover:text-[#302344] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>

              <h3 className="font-display text-xl font-bold text-[#302344]">Join Partner&apos;s Room</h3>
              <p className="text-xs text-[#766A86] mt-1">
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
                  className="w-full text-center font-display text-3xl font-bold tracking-[0.45em] bg-[#F8F5FF] border border-[#E9DDFB] rounded-2xl py-3.5 text-[#F36F9A] placeholder:text-[#A69AAF] focus:outline-none focus:border-[#FF6B8B]"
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
