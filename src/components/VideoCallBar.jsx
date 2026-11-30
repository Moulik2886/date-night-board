import React, { useEffect, useRef } from 'react';
import { Mic, MicOff, Video, VideoOff } from 'lucide-react';
import { motion } from 'framer-motion';
import { AnimalAvatar } from './Avatars';
import { useVoiceActivity } from '../hooks/useVoiceActivity';

export function SpeakingBars({ color = 'bg-emerald-400' }) {
  return (
    <span className="inline-flex items-end gap-[2px] h-3 px-1 py-0.5 rounded-full bg-black/60 backdrop-blur-sm">
      {[0, 1, 2].map((i) => (
        <motion.span
          key={i}
          animate={{ height: ['3px', '9px', '4px', '10px', '3px'] }}
          transition={{ duration: 0.65, repeat: Infinity, delay: i * 0.14 }}
          className={`w-[2.5px] rounded-full ${color}`}
        />
      ))}
    </span>
  );
}

function StreamVideo({ stream, muted = false, mirrored = false }) {
  const videoRef = useRef(null);

  useEffect(() => {
    if (videoRef.current && stream) {
      videoRef.current.srcObject = stream;
    }
  }, [stream]);

  return (
    <video
      ref={videoRef}
      autoPlay
      playsInline
      muted={muted}
      className={`w-full h-full object-cover ${mirrored ? '-scale-x-100' : ''}`}
    />
  );
}

export default function VideoCallBar({
  localStream,
  remoteStream,
  micEnabled,
  camEnabled,
  onToggleMic,
  onToggleCam,
  playerName,
  playerAvatar,
  partnerName,
  partnerAvatar,
  mediaError,
}) {
  const hasLocalVideo = Boolean(localStream && localStream.getVideoTracks().length > 0 && camEnabled);
  const hasRemoteVideo = Boolean(remoteStream && remoteStream.getVideoTracks().length > 0);
  const isLocalSpeaking = useVoiceActivity(localStream, micEnabled);
  const isRemoteSpeaking = useVoiceActivity(remoteStream, true);

  return (
    <div className="glass-card rounded-2xl p-2.5 flex items-center justify-between gap-2.5">
      {/* Live Video Thumbnails (You + Partner) */}
      <div className="flex items-center gap-2 min-w-0">
        {/* Local Video */}
        <div
          className={`relative w-14 h-14 rounded-xl overflow-hidden bg-[#110c21]/80 border shrink-0 flex items-center justify-center transition-all ${
            isLocalSpeaking
              ? 'border-emerald-400 ring-2 ring-emerald-400/70 shadow-[0_0_16px_rgba(52,211,153,0.6)]'
              : 'border-white/15'
          }`}
        >
          {hasLocalVideo ? (
            <StreamVideo stream={localStream} muted mirrored />
          ) : (
            <div className="w-10 h-10 rounded-full overflow-hidden opacity-85">
              <AnimalAvatar id={playerAvatar} size="sm" />
            </div>
          )}
          <span className="absolute bottom-0.5 left-1 text-[9px] font-semibold text-white drop-shadow">
            {playerName || 'You'}
          </span>
          {isLocalSpeaking && (
            <span className="absolute top-1 left-1">
              <SpeakingBars />
            </span>
          )}
        </div>

        {/* Partner Video */}
        <div
          className={`relative w-14 h-14 rounded-xl overflow-hidden bg-[#110c21]/80 border shrink-0 flex items-center justify-center transition-all ${
            isRemoteSpeaking
              ? 'border-emerald-400 ring-2 ring-emerald-400/70 shadow-[0_0_16px_rgba(52,211,153,0.6)]'
              : 'border-[#FF6B8B]/35'
          }`}
        >
          {hasRemoteVideo ? (
            <StreamVideo stream={remoteStream} />
          ) : (
            <div className="w-10 h-10 rounded-full overflow-hidden opacity-75">
              <AnimalAvatar id={partnerAvatar} size="sm" />
            </div>
          )}
          <span className="absolute bottom-0.5 left-1 text-[9px] font-semibold text-white drop-shadow">
            {partnerName}
          </span>
          {isRemoteSpeaking ? (
            <span className="absolute top-1 left-1">
              <SpeakingBars />
            </span>
          ) : (
            remoteStream && (
              <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-emerald-400 shadow-[0_0_6px_#34d399]" />
            )
          )}
        </div>

        {/* Status Text */}
        <div className="min-w-0 hidden xs:block sm:block">
          <p className="text-[11px] font-semibold text-white/90 truncate">
            {remoteStream ? 'Voice & Video Live' : 'Call Ready'}
          </p>
          <p className="text-[10px] text-white/50 truncate">
            {mediaError || (micEnabled ? 'Mic On' : 'Mic Muted')}
          </p>
        </div>
      </div>

      {/* Mic & Camera Controls */}
      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={onToggleMic}
          aria-label={micEnabled ? 'Turn mic off' : 'Turn mic on'}
          className={`w-10 h-10 rounded-full flex items-center justify-center transition cursor-pointer ${
            micEnabled
              ? 'glass-pill text-emerald-300 border-emerald-400/40'
              : 'bg-[#FF6B8B]/30 border border-[#FF6B8B] text-white shadow-[0_0_14px_rgba(255,107,139,0.5)]'
          }`}
        >
          {micEnabled ? <Mic className="w-4 h-4" /> : <MicOff className="w-4 h-4" />}
        </button>

        <button
          type="button"
          onClick={onToggleCam}
          aria-label={camEnabled ? 'Turn camera off' : 'Turn camera on'}
          className={`w-10 h-10 rounded-full flex items-center justify-center transition cursor-pointer ${
            camEnabled
              ? 'glass-pill text-[#FFD166] border-[#FFD166]/40'
              : 'bg-[#FF6B8B]/30 border border-[#FF6B8B] text-white shadow-[0_0_14px_rgba(255,107,139,0.5)]'
          }`}
        >
          {camEnabled ? <Video className="w-4 h-4" /> : <VideoOff className="w-4 h-4" />}
        </button>
      </div>
    </div>
  );
}
