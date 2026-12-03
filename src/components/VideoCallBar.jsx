import React, { useEffect, useRef } from 'react';
import { Mic, MicOff, Video, VideoOff } from 'lucide-react';
import { motion } from 'framer-motion';
import { AnimalAvatar } from './Avatars';
import { useVoiceActivity } from '../hooks/useVoiceActivity';

export function SpeakingBars({ color = 'bg-emerald-400' }) {
  return (
    <span className="inline-flex items-end gap-[2px] h-3 px-1.5 py-0.5 rounded-full bg-black/60 backdrop-blur-sm">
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
    <div className="space-y-1.5">
      <div className="grid grid-cols-2 gap-2.5">
        {/* Local Player Video / Avatar Card */}
        <div
          className={`relative h-24 rounded-2xl overflow-hidden bg-[#18122b] border transition-all flex items-center justify-center ${
            isLocalSpeaking
              ? 'border-emerald-400 ring-2 ring-emerald-400/60 shadow-[0_0_18px_rgba(52,211,153,0.4)]'
              : 'border-white/14'
          }`}
        >
          {hasLocalVideo ? (
            <StreamVideo stream={localStream} muted mirrored />
          ) : (
            <div className="w-full h-full flex items-center justify-center bg-gradient-to-b from-[#251b42] to-[#161129]">
              <div className="w-16 h-16 rounded-full overflow-hidden ring-2 ring-white/20">
                <AnimalAvatar id={playerAvatar} size="md" />
              </div>
            </div>
          )}

          {/* Name Pill */}
          <span className="absolute bottom-1.5 left-2 px-2 py-0.5 rounded-full bg-black/55 backdrop-blur-sm text-[10px] font-semibold text-white">
            {playerName || 'You'}
          </span>

          {isLocalSpeaking && (
            <span className="absolute top-2 left-2">
              <SpeakingBars />
            </span>
          )}

          {/* Camera Toggle */}
          <button
            type="button"
            onClick={onToggleCam}
            aria-label={camEnabled ? 'Turn camera off' : 'Turn camera on'}
            className={`absolute top-1.5 right-1.5 w-7 h-7 rounded-full flex items-center justify-center transition cursor-pointer ${
              camEnabled
                ? 'bg-black/55 text-[#FFD166] border border-[#FFD166]/45'
                : 'bg-[#FF5E8A]/85 text-white border border-white/25'
            }`}
          >
            {camEnabled ? <Video className="w-3.5 h-3.5" /> : <VideoOff className="w-3.5 h-3.5" />}
          </button>

          {/* Mic Toggle */}
          <button
            type="button"
            onClick={onToggleMic}
            aria-label={micEnabled ? 'Turn mic off' : 'Turn mic on'}
            className={`absolute bottom-1.5 right-1.5 w-7 h-7 rounded-full flex items-center justify-center transition cursor-pointer ${
              micEnabled
                ? 'bg-black/55 text-emerald-300 border border-emerald-400/45'
                : 'bg-[#FF5E8A]/85 text-white border border-white/25'
            }`}
          >
            {micEnabled ? <Mic className="w-3.5 h-3.5" /> : <MicOff className="w-3.5 h-3.5" />}
          </button>
        </div>

        {/* Partner Video / Avatar Card */}
        <div
          className={`relative h-24 rounded-2xl overflow-hidden bg-[#18122b] border transition-all flex items-center justify-center ${
            isRemoteSpeaking
              ? 'border-emerald-400 ring-2 ring-emerald-400/60 shadow-[0_0_18px_rgba(52,211,153,0.4)]'
              : 'border-[#FF6B8B]/30'
          }`}
        >
          {hasRemoteVideo ? (
            <StreamVideo stream={remoteStream} />
          ) : (
            <div className="w-full h-full flex items-center justify-center bg-gradient-to-b from-[#281a3d] to-[#161129]">
              <div className="w-16 h-16 rounded-full overflow-hidden ring-2 ring-[#FF6B8B]/35">
                <AnimalAvatar id={partnerAvatar} size="md" />
              </div>
            </div>
          )}

          <span className="absolute bottom-1.5 left-2 px-2 py-0.5 rounded-full bg-black/55 backdrop-blur-sm text-[10px] font-semibold text-white">
            {partnerName}
          </span>

          {isRemoteSpeaking ? (
            <span className="absolute top-2 left-2">
              <SpeakingBars />
            </span>
          ) : (
            remoteStream && (
              <span className="absolute top-2 right-2 px-1.5 py-0.5 rounded-full bg-emerald-400/20 border border-emerald-400/50 text-[9px] font-bold text-emerald-300">
                LIVE
              </span>
            )
          )}
        </div>
      </div>

      {mediaError && (
        <p className="text-[10px] text-[#B87A14] font-semibold text-center truncate px-2">{mediaError}</p>
      )}
    </div>
  );
}
