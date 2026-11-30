import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles, Users, Volume2, VolumeX, X, ArrowRight, LogOut, Heart, Trophy, AlertTriangle, Flame, Music } from 'lucide-react';
import { AVATARS, AnimalAvatar, HeartDiceLogo } from './Avatars';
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
  onBackToLogin,
  onCreateRoom,
  onJoinRoom,
}) {
  const [showJoinModal, setShowJoinModal] = useState(false);
  const [joinCode, setJoinCode] = useState('');
  const [joinError, setJoinError] = useState('');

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
