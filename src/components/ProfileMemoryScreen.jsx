import React, { useState, useRef } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  Heart,
  Trash2,
  Sparkles,
  Volume2,
  VolumeX,
  UserPlus,
  Copy,
  Check,
  Unlink,
  Plane,
  CalendarHeart,
  Pencil,
  Camera,
  Shield,
  Crown,
} from 'lucide-react';
import { AnimalAvatar } from './Avatars';
import { resizeImageToDataUrl } from '../utils/imageResize';
import { playPop, playChime } from '../utils/sound';

function formatShortDate(iso) {
  if (!iso) return 'Tonight';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'Tonight';
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export default function ProfileMemoryScreen({
  playerName,
  selectedAvatar,
  partnerName = 'Mia',
  partnerAvatar = 'bunny',
  isGuest,
  authUser,
  stats,
  memories,
  customCards = [],
  muted,
  setMuted,
  onLinkPartner,
  onRespondRequest,
  onCancelRequest,
  onUnlinkPartner,
  onDeleteMemory,
  onAddCustomCard,
  onDeleteCustomCard,
  onSaveMilestones,
  onUploadAvatar,
  onSavePreferences,
  isPlus = false,
  onOpenUpgrade,
  onOpenLegal,
  onBack,
  onStartNewDate,
}) {
  const fileInputRef = useRef(null);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [activeTab, setActiveTab] = useState('memories'); // 'memories' | 'deck'
  const [cardType, setCardType] = useState('talk');
  const [cardDraft, setCardDraft] = useState('');
  const [addingCard, setAddingCard] = useState(false);
  const [cardError, setCardError] = useState('');

  const [editingMilestones, setEditingMilestones] = useState(false);
  const [annivInput, setAnnivInput] = useState(authUser?.milestones?.anniversaryDate || '');
  const [meetInput, setMeetInput] = useState(authUser?.milestones?.nextMeetDate || '');
  const [cityInput, setCityInput] = useState(authUser?.milestones?.nextMeetCity || '');
  const [savingMilestones, setSavingMilestones] = useState(false);

  const [partnerInput, setPartnerInput] = useState('');
  const [linking, setLinking] = useState(false);
  const [linkError, setLinkError] = useState('');
  const [copiedCode, setCopiedCode] = useState(false);

  const linkedPartner = authUser?.partner || null;
  const incomingRequests = authUser?.incomingRequests || [];
  const outgoingRequest = authUser?.outgoingRequest || null;
  const milestones = authUser?.milestones || {};
  const displayPartnerName = linkedPartner?.name || (isGuest ? partnerName : 'No Partner Linked');
  const displayPartnerAvatar = linkedPartner?.avatar || partnerAvatar;

  const daysTogether = (() => {
    if (!milestones.anniversaryDate) return null;
    const diff = Date.now() - new Date(milestones.anniversaryDate).getTime();
    return Math.max(0, Math.floor(diff / (1000 * 60 * 60 * 24)));
  })();

  const daysUntilMeet = (() => {
    if (!milestones.nextMeetDate) return null;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const target = new Date(milestones.nextMeetDate);
    target.setHours(0, 0, 0, 0);
    return Math.ceil((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
  })();

  const handleSaveMilestonesSubmit = async (e) => {
    e.preventDefault();
    setSavingMilestones(true);
    const res = await onSaveMilestones?.({
      anniversaryDate: annivInput || null,
      nextMeetDate: meetInput || null,
      nextMeetCity: cityInput.trim(),
    });
    setSavingMilestones(false);
    if (res?.ok) {
      playChime(muted);
      setEditingMilestones(false);
    }
  };

  const handleCopyCode = async () => {
    if (!authUser?.partnerCode) return;
    try {
      await navigator.clipboard.writeText(authUser.partnerCode);
    } catch {
      // Ignore clipboard fallback
    }
    playPop(muted, 660);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 1800);
  };

  const handleLinkSubmit = async (e) => {
    e.preventDefault();
    if (!partnerInput.trim()) return;
    setLinkError('');
    setLinking(true);
    const result = await onLinkPartner?.(partnerInput.trim());
    setLinking(false);
    if (result?.ok) {
      playChime(muted);
      setPartnerInput('');
    } else {
      playPop(muted, 300);
      setLinkError(result?.error || 'Could not link partner.');
    }
  };

  const handleAddCardSubmit = async (e) => {
    e.preventDefault();
    const trimmed = cardDraft.trim();
    if (trimmed.length < 3) {
      setCardError('Write at least 3 characters.');
      return;
    }
    setCardError('');
    setAddingCard(true);
    const res = await onAddCustomCard?.(cardType, trimmed);
    setAddingCard(false);
    if (res?.ok) {
      playChime(muted);
      setCardDraft('');
    } else {
      playPop(muted, 300);
      setCardError(res?.error || 'Could not add card.');
    }
  };

  const handlePhotoSelect = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingPhoto(true);
    try {
      const dataUrl = await resizeImageToDataUrl(file, 256, 0.82);
      await onUploadAvatar?.(dataUrl);
      playChime(muted);
    } catch {
      playPop(muted, 300);
    } finally {
      setUploadingPhoto(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, x: 18 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -18 }}
      transition={{ duration: 0.25 }}
      className="flex flex-col justify-between min-h-dvh px-5 pt-5 pb-24"
    >
      {/* Top Bar */}
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={() => {
            playPop(muted, 440);
            onBack();
          }}
          aria-label="Go back"
          className="glass-pill w-9 h-9 rounded-full flex items-center justify-center text-[#766A86] hover:text-[#302344] transition cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>

        <span className="text-xs font-semibold text-[#766A86]">
          {isGuest ? 'Guest Session' : 'Cloud Synced'}
        </span>

        <button
          type="button"
          onClick={() => setMuted(!muted)}
          aria-label={muted ? 'Unmute sounds' : 'Mute sounds'}
          className="glass-pill w-9 h-9 rounded-full flex items-center justify-center text-[#766A86] hover:text-[#302344] transition cursor-pointer"
        >
          {muted ? (
            <VolumeX className="w-4 h-4" />
          ) : (
            <Volume2 className="w-4 h-4 text-[#B87A14]" />
          )}
        </button>
      </div>

      {/* Couple Avatars + Title */}
      <div className="flex flex-col items-center text-center mt-2">
        <div className="flex items-center justify-center">
          <div className="relative">
            <div className="w-20 h-20 rounded-full overflow-hidden glass-card p-1 ring-2 ring-[#FF6B8B]/60 shadow-[0_0_24px_rgba(255,107,139,0.35)]">
              <AnimalAvatar id={selectedAvatar} avatarUrl={authUser?.avatarUrl} size="lg" />
            </div>
            {!isGuest && authUser && (
              <>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoSelect}
                  className="hidden"
                />
                <button
                  type="button"
                  disabled={uploadingPhoto}
                  onClick={() => fileInputRef.current?.click()}
                  title="Upload your profile photo"
                  className="absolute -bottom-1 -left-1 z-20 w-7 h-7 rounded-full bg-gradient-to-r from-[#FFE9AD] to-[#FFD28D] text-[#614A30] flex items-center justify-center shadow-md border-2 border-white hover:scale-110 transition cursor-pointer"
                >
                  <Camera className="w-3.5 h-3.5" />
                </button>
              </>
            )}
          </div>

          <motion.div
            animate={{ scale: [1, 1.18, 1] }}
            transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
            className="-mx-2.5 z-10 w-9 h-9 rounded-full bg-[#FF6B8B] flex items-center justify-center shadow-[0_0_18px_rgba(255,107,139,0.85)] border-2 border-white"
          >
            <Heart className="w-4 h-4 text-[#302344] fill-current" />
          </motion.div>

          <div
            className={`w-20 h-20 rounded-full overflow-hidden glass-card p-1 flex items-center justify-center ${
              linkedPartner || isGuest
                ? 'ring-2 ring-[#FFD166]/60 shadow-[0_0_24px_rgba(255,209,102,0.3)]'
                : 'border-2 border-dashed border-[#FF6B8B]/40 opacity-70'
            }`}
          >
            {linkedPartner || isGuest ? (
              <AnimalAvatar
                id={displayPartnerAvatar}
                avatarUrl={linkedPartner?.avatarUrl}
                size="lg"
              />
            ) : (
              <UserPlus className="w-7 h-7 text-[#FF6B8B]/80" />
            )}
          </div>
        </div>

        {!isGuest && authUser?.avatarUrl && (
          <button
            type="button"
            onClick={() => {
              playPop(muted, 460);
              onUploadAvatar?.(null);
            }}
            className="text-[10px] text-[#766A86] hover:text-[#D64174] underline underline-offset-2 mt-1.5 cursor-pointer"
          >
            Reset to 3D Avatar
          </button>
        )}

        <h1 className="font-display text-2xl font-bold text-[#302344] mt-3">
          {linkedPartner
            ? `${playerName || 'Leo'} & ${linkedPartner.name}`
            : isGuest
            ? `${playerName || 'Leo'} & ${partnerName}`
            : `${playerName || 'Leo'}`}
        </h1>

        {/* Safety Trust / Block Count Badge (Visible on all profiles) */}
        {!isGuest && authUser && (
          <div className="mt-1.5 flex items-center justify-center gap-2 flex-wrap">
            <span
              className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border ${
                (authUser.blockCount || 0) === 0
                  ? 'bg-emerald-400/15 text-emerald-700 border-emerald-400/30'
                  : 'bg-[#FF6B8B]/20 text-[#D64174] border-[#FF6B8B]/45'
              }`}
            >
              {(authUser.blockCount || 0) === 0
                ? '🛡️ Safe Profile • 0 Blocks'
                : `⚠️ Blocked by ${authUser.blockCount} user${authUser.blockCount > 1 ? 's' : ''}`}
            </span>
          </div>
        )}

        {linkedPartner && (
          <div className="flex items-center gap-2 mt-1">
            <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-emerald-400/15 text-emerald-700 border border-emerald-400/30">
              Linked Partner ❤️ ({linkedPartner.email})
            </span>
            <button
              type="button"
              onClick={() => {
                playPop(muted, 400);
                onUnlinkPartner?.();
              }}
              title="Unlink Partner"
              className="text-[#766A86] hover:text-[#FF6B8B] transition cursor-pointer"
            >
              <Unlink className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>

      {/* Incoming Partner Approval Requests */}
      {!isGuest && authUser && !linkedPartner && incomingRequests.length > 0 && (
        <div className="space-y-2 mt-3.5">
          {incomingRequests.map((req) => (
            <div
              key={req.id}
              className="glass-card rounded-2xl p-3.5 border-[#FFD166]/45 bg-[#FFD166]/10 space-y-2.5"
            >
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-full overflow-hidden ring-2 ring-[#FFD166]/60 shrink-0">
                  <AnimalAvatar id={req.sender.avatar} size="sm" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-bold text-[#302344] truncate">
                    {req.sender.name} wants to be your partner! ❤️
                  </p>
                  <p className="text-[10px] text-[#766A86] truncate">{req.sender.email}</p>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    playPop(muted, 360);
                    onRespondRequest?.(req.id, 'reject');
                  }}
                  className="py-2 rounded-xl glass-pill text-xs font-semibold text-[#766A86] hover:text-[#302344] cursor-pointer"
                >
                  Decline
                </button>
                <button
                  type="button"
                  onClick={() => {
                    playChime(muted);
                    onRespondRequest?.(req.id, 'accept');
                  }}
                  className="py-2 rounded-xl bg-gradient-to-r from-emerald-400 to-teal-400 text-[#0b2922] text-xs font-display font-bold cursor-pointer"
                >
                  Accept ❤️
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add Partner Box (when signed in & not linked yet) */}
      {!isGuest && authUser && !linkedPartner && (
        <div className="glass-card rounded-2xl p-3.5 mt-3.5 space-y-2.5 border-white">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] text-[#766A86]">Your Couple Code:</span>
            <button
              type="button"
              onClick={handleCopyCode}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/85 border border-[#E9DDFB] text-xs font-display font-bold text-[#B87A14] hover:bg-white/14 transition cursor-pointer"
            >
              <span>{authUser.partnerCode}</span>
              {copiedCode ? (
                <Check className="w-3 h-3 text-emerald-400" />
              ) : (
                <Copy className="w-3 h-3 text-[#766A86]" />
              )}
            </button>
          </div>

          {outgoingRequest ? (
            <div className="flex items-center justify-between gap-2 rounded-xl bg-white/90 border border-[#FFD166]/30 px-3 py-2">
              <div className="min-w-0">
                <p className="text-xs font-semibold text-[#B87A14] truncate">
                  Waiting for {outgoingRequest.receiver.name} to approve...
                </p>
                <p className="text-[10px] text-[#766A86] truncate">
                  {outgoingRequest.receiver.email}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  playPop(muted, 380);
                  onCancelRequest?.(outgoingRequest.id);
                }}
                className="text-[11px] text-[#766A86] hover:text-[#FF6B8B] px-2 py-1 rounded-lg bg-white/6 cursor-pointer shrink-0"
              >
                Cancel
              </button>
            </div>
          ) : (
            <form onSubmit={handleLinkSubmit} className="flex items-center gap-2">
              <input
                type="text"
                value={partnerInput}
                onChange={(e) => {
                  setLinkError('');
                  setPartnerInput(e.target.value);
                }}
                placeholder="Partner's email or code (e.g. MIA482)"
                className="flex-1 min-w-0 bg-white/90 border border-[#E9DDFB] rounded-xl px-3 py-2 text-xs text-[#302344] placeholder:text-[#766A86]/80 focus:outline-none focus:border-[#E04D7E]"
              />
              <button
                type="submit"
                disabled={linking}
                className="px-3.5 py-2 rounded-xl bg-[#FF6B8B] text-white text-xs font-semibold hover:bg-[#ff5277] transition shrink-0 cursor-pointer disabled:opacity-60"
              >
                {linking ? '...' : 'Request ❤️'}
              </button>
            </form>
          )}
          {linkError && <p className="text-[11px] text-[#FF6B8B]">{linkError}</p>}
        </div>
      )}

      {/* Matchmaking Preferences (for Singles / Blind 1v1) */}
      {!isGuest && authUser && !linkedPartner && (
        <div className="glass-card rounded-2xl p-3 mt-3 space-y-2 border-white">
          <p className="text-[11px] font-display font-bold uppercase tracking-wider text-[#C4B5FD]">
            1v1 Matchmaking Preferences
          </p>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[10px] text-[#766A86] mb-0.5">I am</label>
              <select
                value={authUser.gender || 'unspecified'}
                onChange={(e) => onSavePreferences?.(e.target.value, authUser.lookingFor || 'any')}
                className="w-full bg-white/90 border border-[#E9DDFB] rounded-xl px-2.5 py-1.5 text-xs text-[#302344] focus:outline-none"
              >
                <option value="unspecified">Prefer not to say</option>
                <option value="male">Boy / Male</option>
                <option value="female">Girl / Female</option>
                <option value="other">Other</option>
              </select>
            </div>
            <div>
              <label className="block text-[10px] text-[#766A86] mb-0.5">Looking for</label>
              <select
                value={authUser.lookingFor || 'any'}
                onChange={(e) => onSavePreferences?.(authUser.gender || 'unspecified', e.target.value)}
                className="w-full bg-white/90 border border-[#E9DDFB] rounded-xl px-2.5 py-1.5 text-xs text-[#302344] focus:outline-none"
              >
                <option value="any">Anyone</option>
                <option value="female">Girl / Female</option>
                <option value="male">Boy / Male</option>
              </select>
            </div>
          </div>
        </div>
      )}

      {/* Streak Warning Banner */}
      {!isGuest && authUser?.streakStatus === 'warning' && (
        <div className="mt-3 rounded-2xl px-3.5 py-2.5 bg-[#FFD166]/15 border border-[#FFD166]/55 text-center">
          <p className="text-[11px] font-semibold text-[#8C5B0A]">
            ⚠️ Streak at risk! Missed 1 day — play today to save your {authUser.streak}-day streak!
          </p>
        </div>
      )}

      {/* LDR Countdown & Milestones Widget */}
      {!isGuest && authUser && (
        <div className="glass-card rounded-2xl p-3.5 mt-3.5 border-white">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-display font-bold uppercase tracking-wider text-[#B87A14]">
              LDR Countdown &amp; Milestones
            </span>
            <button
              type="button"
              onClick={() => {
                playPop(muted, 540);
                setAnnivInput(milestones.anniversaryDate || '');
                setMeetInput(milestones.nextMeetDate || '');
                setCityInput(milestones.nextMeetCity || '');
                setEditingMilestones(!editingMilestones);
              }}
              className="text-[11px] text-[#766A86] hover:text-[#302344] flex items-center gap-1 cursor-pointer"
            >
              <Pencil className="w-3 h-3" />
              <span>{editingMilestones ? 'Close' : 'Edit'}</span>
            </button>
          </div>

          {!editingMilestones ? (
            <div className="grid grid-cols-2 gap-2">
              <div className="rounded-xl bg-white/90 border border-[#E9DDFB] p-2.5 flex items-center gap-2.5">
                <CalendarHeart className="w-5 h-5 text-[#FF6B8B] shrink-0" />
                <div className="min-w-0">
                  <p className="text-[10px] text-[#766A86]">Together For</p>
                  <p className="font-display text-sm font-bold text-[#302344] truncate">
                    {daysTogether !== null ? `${daysTogether} Days ❤️` : 'Set Date'}
                  </p>
                </div>
              </div>

              <div className="rounded-xl bg-white/90 border border-[#E9DDFB] p-2.5 flex items-center gap-2.5">
                <Plane className="w-5 h-5 text-[#B87A14] shrink-0" />
                <div className="min-w-0">
                  <p className="text-[10px] text-[#766A86] truncate">
                    {milestones.nextMeetCity ? `Meet in ${milestones.nextMeetCity}` : 'Next Meet'}
                  </p>
                  <p className="font-display text-sm font-bold text-[#B87A14] truncate">
                    {daysUntilMeet === null
                      ? 'Set Date'
                      : daysUntilMeet > 0
                      ? `${daysUntilMeet} Days`
                      : daysUntilMeet === 0
                      ? 'Today! 🎉'
                      : 'Met! 💖'}
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSaveMilestonesSubmit} className="space-y-2">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[10px] text-[#766A86] mb-0.5">Together Since</label>
                  <input
                    type="date"
                    value={annivInput}
                    onChange={(e) => setAnnivInput(e.target.value)}
                    className="w-full bg-white/90 border border-[#E9DDFB] rounded-xl px-2.5 py-1.5 text-[11px] text-[#302344] focus:outline-none focus:border-[#FF6B8B]"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-[#766A86] mb-0.5">Next Meet Date</label>
                  <input
                    type="date"
                    value={meetInput}
                    onChange={(e) => setMeetInput(e.target.value)}
                    className="w-full bg-white/90 border border-[#E9DDFB] rounded-xl px-2.5 py-1.5 text-[11px] text-[#302344] focus:outline-none focus:border-[#FFD166]"
                  />
                </div>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  maxLength={80}
                  value={cityInput}
                  onChange={(e) => setCityInput(e.target.value)}
                  placeholder="Meetup city (e.g. Mumbai)"
                  className="flex-1 bg-white/90 border border-[#E9DDFB] rounded-xl px-3 py-1.5 text-xs text-[#302344] placeholder:text-[#766A86]/80 focus:outline-none focus:border-[#FFD166]"
                />
                <button
                  type="submit"
                  disabled={savingMilestones}
                  className="px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-[#FFE9AD] to-[#FFD28D] text-[#614A30] text-xs font-display font-bold cursor-pointer shrink-0"
                >
                  {savingMilestones ? '...' : 'Save'}
                </button>
              </div>
            </form>
          )}
        </div>
      )}

      {/* 3 Stats Cards */}
      <div className="grid grid-cols-3 gap-2.5 mt-4">
        <div className="glass-card rounded-2xl py-3 px-2 text-center">
          <p className="font-display text-xl font-bold text-[#302344]">
            {stats?.datesPlayed ?? 0}
          </p>
          <p className="text-[11px] text-[#766A86] mt-0.5">Dates</p>
        </div>

        <div className="glass-card rounded-2xl py-3 px-2 text-center">
          <p className="font-display text-xl font-bold text-[#B87A14]">
            {stats?.streak ?? 1}
          </p>
          <p className="text-[11px] text-[#766A86] mt-0.5">Streak</p>
        </div>

        <div className="glass-card rounded-2xl py-3 px-2 text-center">
          <p className="font-display text-xl font-bold text-[#D64174]">
            {memories.length}
          </p>
          <p className="text-[11px] text-[#766A86] mt-0.5">Memories</p>
        </div>
      </div>

      {/* Segmented Tab: Memory Jar vs Custom Deck */}
      <div className="mt-4 flex-1 flex flex-col">
        <div className="grid grid-cols-2 gap-1.5 p-1.5 rounded-full glass-card mb-3.5">
          <button
            type="button"
            onClick={() => {
              playPop(muted, 540);
              setActiveTab('memories');
            }}
            className={`py-2 rounded-full text-xs font-display font-bold flex items-center justify-center gap-1.5 transition cursor-pointer ${
              activeTab === 'memories'
                ? 'bg-gradient-to-r from-[#E04D7E] to-[#F36F9A] text-white shadow-md'
                : 'text-[#766A86] hover:text-[#302344]'
            }`}
          >
            <Heart className="w-3.5 h-3.5" />
            <span>Memory Jar ({memories.length})</span>
          </button>
          <button
            type="button"
            onClick={() => {
              playPop(muted, 580);
              setActiveTab('deck');
            }}
            className={`py-2 rounded-full text-xs font-display font-bold flex items-center justify-center gap-1.5 transition cursor-pointer ${
              activeTab === 'deck'
                ? 'bg-gradient-to-r from-[#FFE9AD] to-[#FFD28D] text-[#614A30] shadow-md'
                : 'text-[#766A86] hover:text-[#302344]'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Custom Deck ({customCards.length})</span>
          </button>
        </div>

        {activeTab === 'memories' ? (
          <div className="space-y-3">
            {memories.length === 0 ? (
              <div className="glass-card rounded-[24px] p-5 text-center">
                <Sparkles className="w-6 h-6 text-[#F36F9A] mx-auto mb-2" />
                <p className="text-sm font-bold text-[#302344]">
                  Your Memory Jar is waiting!
                </p>
                <p className="text-xs text-[#766A86] mt-1 leading-relaxed">
                  Tap &ldquo;Save&rdquo; on any favorite card or story while playing to keep it here forever.
                </p>
              </div>
            ) : (
              memories.map((m, idx) => (
                <div
                  key={m.id || idx}
                  className="glass-card rounded-[22px] p-4 flex items-start gap-3"
                >
                  <div className="w-9 h-9 rounded-xl bg-[#FFF0F5] border border-[#FFB6C9]/60 flex items-center justify-center shrink-0 mt-0.5">
                    <Heart className="w-4 h-4 text-[#F36F9A] fill-current" />
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#F36F9A]">
                        {m.badge || 'MEMORY'}
                      </span>
                      <span className="text-[11px] font-medium text-[#766A86]">
                        {formatShortDate(m.createdAt)}
                      </span>
                    </div>
                    <p className="text-[13px] font-medium text-[#302344] mt-1.5 leading-relaxed">
                      {m.text}
                    </p>
                    {m.imageData && (
                      <img
                        src={m.imageData}
                        alt={m.text}
                        className="mt-2 w-full max-h-36 object-cover rounded-xl border border-[#E9DDFB]"
                      />
                    )}
                  </div>

                  {onDeleteMemory && (
                    <button
                      type="button"
                      onClick={() => {
                        playPop(muted, 380);
                        onDeleteMemory(m.id ?? idx);
                      }}
                      aria-label="Delete memory"
                      className="text-[#766A86] hover:text-[#FF6B8B] transition p-1 cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              ))
            )}
          </div>
        ) : (
          <div className="space-y-2.5 flex-1 flex flex-col min-h-0">
            <form onSubmit={handleAddCardSubmit} className="glass-card rounded-2xl p-3 space-y-2">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setCardType('talk')}
                  className={`px-3 py-1 rounded-full text-[11px] font-semibold transition cursor-pointer ${
                    cardType === 'talk'
                      ? 'bg-[#E04D7E] text-white shadow-sm'
                      : 'bg-[#F8F5FF] text-[#766A86]'
                  }`}
                >
                  💬 Heart Talk
                </button>
                <button
                  type="button"
                  onClick={() => setCardType('dare')}
                  className={`px-3 py-1 rounded-full text-[11px] font-semibold transition cursor-pointer ${
                    cardType === 'dare'
                      ? 'bg-[#FF8E72] text-[#161129]'
                      : 'bg-[#F8F5FF] text-[#766A86]'
                  }`}
                >
                  🎭 Cute Dare
                </button>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  maxLength={240}
                  value={cardDraft}
                  onChange={(e) => {
                    setCardError('');
                    setCardDraft(e.target.value);
                  }}
                  placeholder="Write a personal question or dare..."
                  className="flex-1 min-w-0 bg-white/90 border border-[#E9DDFB] rounded-xl px-3 py-2 text-xs text-[#302344] placeholder:text-[#766A86]/80 focus:outline-none focus:border-[#E04D7E]"
                />
                <button
                  type="submit"
                  disabled={addingCard}
                  className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-[#FFE9AD] to-[#FFD28D] text-[#614A30] text-xs font-display font-bold cursor-pointer shrink-0 disabled:opacity-60"
                >
                  {addingCard ? '...' : 'Add +'}
                </button>
              </div>
              {cardError && <p className="text-[11px] text-[#FF6B8B]">{cardError}</p>}
            </form>

            <div className="space-y-2 overflow-y-auto max-h-[150px] pr-0.5">
              {customCards.length === 0 ? (
                <p className="text-[11px] text-[#766A86] text-center py-4">
                  Add inside jokes or personal dares — they&apos;ll appear in every game!
                </p>
              ) : (
                customCards.map((c, idx) => (
                  <div
                    key={c.id || idx}
                    className="glass-card rounded-2xl px-3.5 py-2.5 flex items-start justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <span
                        className={`text-[10px] font-bold uppercase tracking-wider ${
                          c.cardType === 'dare' ? 'text-[#FF9F68]' : 'text-[#FF6B8B]'
                        }`}
                      >
                        {c.cardType === 'dare' ? 'CUTE DARE' : 'HEART TALK'} • by {c.authorName}
                      </span>
                      <p className="text-xs text-[#302344] mt-0.5 leading-snug">{c.text}</p>
                    </div>
                    {(!authUser || c.userId === authUser.id) && (
                      <button
                        type="button"
                        onClick={() => {
                          playPop(muted, 380);
                          onDeleteCustomCard?.(c.id ?? idx);
                        }}
                        aria-label="Delete custom card"
                        className="text-[#766A86] hover:text-[#FF6B8B] transition p-1 cursor-pointer shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </div>

      {/* Subscription Plan Card */}
      <button
        type="button"
        onClick={() => {
          playPop(muted, 600);
          onOpenUpgrade?.('');
        }}
        className={`w-full py-2.5 px-4 rounded-2xl text-xs font-display font-bold flex items-center justify-between gap-2 mt-3 cursor-pointer border transition ${
          isPlus
            ? 'bg-[#FFD166]/15 border-[#FFD166]/45 text-[#B87A14]'
            : 'bg-gradient-to-r from-[#FFD166]/20 to-[#FF6B8B]/20 border-[#FFD166]/40 text-[#302344]'
        }`}
      >
        <span className="flex items-center gap-2">
          <Crown className="w-4 h-4 text-[#B87A14]" />
          <span>{isPlus ? 'Date Night Plus Active' : 'Free Plan • Upgrade to Plus'}</span>
        </span>
        <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-gradient-to-r from-[#FFE9AD] to-[#FFD28D] text-[#614A30]">
          {isPlus ? 'Manage' : '₹99/mo'}
        </span>
      </button>

      {/* Legal, Support & Delete Account */}
      <button
        type="button"
        onClick={() => {
          playPop(muted, 520);
          onOpenLegal?.('privacy');
        }}
        className="w-full py-2.5 px-4 rounded-2xl glass-pill text-xs font-semibold text-[#766A86] hover:text-[#302344] flex items-center justify-center gap-2 mt-3 cursor-pointer"
      >
        <Shield className="w-3.5 h-3.5 text-[#0D9488]" />
        <span>Privacy, Terms (18+), Support &amp; Delete Account</span>
      </button>

      {/* Bottom CTA */}
      <motion.button
        whileTap={{ scale: 0.97 }}
        type="button"
        onClick={() => {
          playChime(muted);
          onStartNewDate();
        }}
        className="w-full py-3.5 rounded-full bg-gradient-to-r from-[#E04D7E] via-[#F36F9A] to-[#FF759F] text-white shadow-[0_10px_24px_rgba(224,77,126,0.32)] font-display font-bold text-base tracking-wide mt-4 cursor-pointer"
      >
        Start New Date Night
      </motion.button>
    </motion.div>
  );
}
