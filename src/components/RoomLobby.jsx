import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, Copy, Check, Plus, Sparkles, UserPlus } from 'lucide-react';
import { AnimalAvatar } from './Avatars';
import VideoCallBar, { SpeakingBars } from './VideoCallBar';
import { useVoiceActivity } from '../hooks/useVoiceActivity';
import { playPop, playChime } from '../utils/sound';

export default function RoomLobby({
  roomCode,
  playerName,
  selectedAvatar,
  avatarUrl,
  selectedVibes,
  secretCards,
  setSecretCards,
  partnerJoined,
  setPartnerJoined,
  partnerName = 'Mia',
  partnerAvatar = 'bunny',
  partnerAvatarUrl = null,
  roomCall,
  muted,
  onBack,
  onStartGame,
}) {
  const [copied, setCopied] = useState(false);
  const [showSecretInput, setShowSecretInput] = useState(false);
  const [secretDraft, setSecretDraft] = useState('');

  const digits = roomCode.split('');
  const isLocalSpeaking = useVoiceActivity(roomCall?.localStream, roomCall?.micEnabled);
  const isRemoteSpeaking = useVoiceActivity(roomCall?.remoteStream, true);

  const handleCopyLink = async () => {
    const shareUrl = `${window.location.origin}?room=${roomCode}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
    } catch {
      // Fallback ignored if clipboard blocked
    }
    playPop(muted, 680);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleAddSecretCard = (e) => {
    e.preventDefault();
    const trimmed = secretDraft.trim();
    if (!trimmed) return;
    playPop(muted, 600);
    setSecretCards((prev) => [...prev, trimmed]);
    roomCall?.emitSecretCard?.(trimmed);
    setSecretDraft('');
    setShowSecretInput(false);
  };

  return (
    <motion.div
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -20 }}
      transition={{ duration: 0.25 }}
      className="flex flex-col justify-between min-h-dvh px-5 pt-5 pb-7"
    >
      {/* Top Header */}
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={() => {
            playPop(muted, 420);
            onBack();
          }}
          aria-label="Go back"
          className="glass-card w-10 h-10 rounded-full flex items-center justify-center text-[#766A86] hover:text-[#302344] hover:bg-white/10 transition cursor-pointer"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>

        <h1 className="font-display text-lg font-bold text-[#302344]">Room Ready!</h1>

        <div className="w-10" />
      </div>

      {/* Main Content */}
      <div className="space-y-3.5 my-auto py-3">
        {/* Live Voice & Video Bar */}
        {roomCall && (
          <VideoCallBar
            localStream={roomCall.localStream}
            remoteStream={roomCall.remoteStream}
            micEnabled={roomCall.micEnabled}
            camEnabled={roomCall.camEnabled}
            onToggleMic={roomCall.toggleMic}
            onToggleCam={roomCall.toggleCam}
            playerName={playerName}
            playerAvatar={selectedAvatar}
            partnerName={partnerName}
            partnerAvatar={partnerAvatar}
            mediaError={roomCall.mediaError}
          />
        )}

        {/* Room Code Card */}
        <div className="glass-card rounded-3xl p-5 text-center shadow-lg">
          <p className="text-[11px] font-semibold tracking-[0.18em] text-[#766A86] uppercase">
            Room Code
          </p>

          <div className="flex items-center justify-center gap-2.5 my-3.5">
            {digits.map((d, i) => (
              <div
                key={i}
                className="w-12 h-14 rounded-2xl bg-[#0e0a1d]/75 backdrop-blur-md border border-white/15 flex items-center justify-center font-display text-3xl font-bold text-[#B87A14] shadow-[inset_0_2px_6px_rgba(0,0,0,0.6),0_1px_0_rgba(255,255,255,0.12)]"
              >
                {d}
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={handleCopyLink}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full glass-pill text-xs font-semibold text-[#302344] transition cursor-pointer"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-400" />
                <span className="text-emerald-700">Invite Link Copied!</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5 text-[#B87A14]" />
                <span>Copy Invite Link</span>
              </>
            )}
          </button>
        </div>

        {/* Partner Status Cards */}
        <div className="grid grid-cols-2 gap-3">
          {/* Player 1 (You) */}
          <div
            className={`glass-card rounded-3xl p-4 flex flex-col items-center text-center relative transition-all ${
              isLocalSpeaking ? 'ring-2 ring-emerald-400/80 shadow-[0_0_20px_rgba(52,211,153,0.4)]' : ''
            }`}
          >
            {isLocalSpeaking ? (
              <span className="absolute top-3 right-3">
                <SpeakingBars />
              </span>
            ) : (
              <span className="absolute top-3.5 right-3.5 w-2.5 h-2.5 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399]" />
            )}
            <div className="w-16 h-16 rounded-full overflow-hidden bg-[#1c1635] border border-white/15 flex items-center justify-center mt-1 shadow-[0_0_18px_rgba(255,107,139,0.25)]">
              <AnimalAvatar id={selectedAvatar} avatarUrl={avatarUrl} size="md" />
            </div>
            <p className="text-sm font-semibold text-[#302344] mt-3 truncate max-w-full">
              {playerName || 'Leo'}{' '}
              <span className="text-emerald-400 text-xs font-medium">• Ready</span>
            </p>
          </div>

          {/* Player 2 (Partner) */}
          <div
            className={`glass-card rounded-3xl p-4 flex flex-col items-center text-center relative transition-all ${
              isRemoteSpeaking ? 'ring-2 ring-emerald-400/80 shadow-[0_0_20px_rgba(52,211,153,0.4)]' : ''
            }`}
          >
            {partnerJoined ? (
              <>
                {isRemoteSpeaking ? (
                  <span className="absolute top-3 right-3">
                    <SpeakingBars />
                  </span>
                ) : (
                  <span className="absolute top-3.5 right-3.5 w-2.5 h-2.5 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399]" />
                )}
                <div className="w-16 h-16 rounded-full overflow-hidden bg-[#1c1635] border border-white/15 flex items-center justify-center mt-1 shadow-[0_0_18px_rgba(255,158,187,0.25)]">
                  <AnimalAvatar id={partnerAvatar} avatarUrl={partnerAvatarUrl} size="md" />
                </div>
                <p className="text-sm font-semibold text-[#302344] mt-3">
                  {partnerName} <span className="text-emerald-400 text-xs font-medium">• Ready</span>
                </p>
              </>
            ) : (
              <>
                <div className="w-16 h-16 rounded-full border-2 border-dashed border-[#FF6B8B]/50 bg-[#FF6B8B]/10 flex items-center justify-center mt-1 animate-pulse">
                  <UserPlus className="w-6 h-6 text-[#FF6B8B]/80" />
                </div>
                <p className="text-xs font-medium text-[#766A86] mt-3 leading-snug">
                  Waiting for Partner...
                </p>
              </>
            )}
          </div>
        </div>

        {/* Demo helper toggle so user can preview partner joined state */}
        <div className="flex justify-center">
          <button
            type="button"
            onClick={() => {
              playPop(muted, 540);
              setPartnerJoined(!partnerJoined);
            }}
            className="text-[11px] text-[#766A86] hover:text-[#766A86] underline underline-offset-4 transition cursor-pointer"
          >
            {partnerJoined ? 'Reset to waiting state' : 'Preview: Simulate partner joining'}
          </button>
        </div>

        {/* + Add Secret Card */}
        <div
          className="rounded-3xl p-4 backdrop-blur-xl border border-[#FF6B8B]/35 shadow-[inset_0_1px_0_rgba(255,255,255,0.18),0_10px_28px_-8px_rgba(255,107,139,0.25)]"
          style={{
            background: 'linear-gradient(145deg, rgba(255, 107, 139, 0.16) 0%, rgba(255, 209, 102, 0.06) 100%)',
          }}
        >
          {!showSecretInput ? (
            <button
              type="button"
              onClick={() => {
                playPop(muted, 580);
                setShowSecretInput(true);
              }}
              className="w-full text-center cursor-pointer"
            >
              <div className="flex items-center justify-center gap-1.5 font-display font-semibold text-sm text-[#B87A14]">
                <Plus className="w-4 h-4" />
                <span>Add Secret Card</span>
                {secretCards.length > 0 && (
                  <span className="ml-1 px-2 py-0.5 rounded-full bg-[#FF6B8B]/30 text-[#302344] text-[11px]">
                    {secretCards.length} added
                  </span>
                )}
              </div>
              <p className="text-xs text-[#766A86] mt-1">
                Write a surprise dare or question for your partner...
              </p>
            </button>
          ) : (
            <form onSubmit={handleAddSecretCard} className="space-y-2.5">
              <textarea
                rows={2}
                autoFocus
                value={secretDraft}
                onChange={(e) => setSecretDraft(e.target.value)}
                placeholder="e.g. Sing the chorus of our favourite song!"
                className="w-full bg-[#161129]/70 border border-white/15 rounded-xl px-3 py-2 text-xs text-[#302344] placeholder:text-[#A69AAF] focus:outline-none focus:border-[#FF6B8B] resize-none"
              />
              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowSecretInput(false)}
                  className="px-3 py-1.5 rounded-full text-xs text-[#766A86] hover:text-[#302344] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded-full bg-[#FF6B8B] text-white text-xs font-semibold hover:bg-[#ff5277] transition cursor-pointer"
                >
                  Save Card
                </button>
              </div>
            </form>
          )}
        </div>

        {/* Selected Vibes Summary */}
        <div className="flex items-center justify-center gap-1.5 flex-wrap">
          <span className="text-[11px] text-[#766A86]">Vibes:</span>
          {selectedVibes.map((v) => (
            <span
              key={v}
              className="text-[11px] capitalize px-2.5 py-0.5 rounded-full bg-white/8 text-[#766A86] border border-white/10"
            >
              {v}
            </span>
          ))}
        </div>
      </div>

      {/* Start Date Night CTA (locked until partner joins) */}
      <div className="space-y-2">
        <motion.button
          whileTap={partnerJoined ? { scale: 0.97 } : undefined}
          type="button"
          disabled={!partnerJoined}
          onClick={() => {
            if (!partnerJoined) return;
            playChime(muted);
            onStartGame();
          }}
          className={`w-full py-3.5 rounded-full font-display font-bold text-base tracking-wide flex items-center justify-center gap-2 transition ${
            partnerJoined
              ? 'btn-primary-glow text-[#161129] cursor-pointer'
              : 'glass-pill text-[#766A86] cursor-not-allowed opacity-70'
          }`}
        >
          <Sparkles className="w-4 h-4" />
          <span>{partnerJoined ? 'Start Date Night' : 'Waiting for Partner to Join...'}</span>
        </motion.button>
        {!partnerJoined && (
          <p className="text-[11px] text-center text-[#766A86]">
            Share the room code so your partner can join before starting
          </p>
        )}
      </div>
    </motion.div>
  );
}
