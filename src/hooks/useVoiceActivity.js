import { useEffect, useState } from 'react';

// Detects real-time voice activity on a MediaStream using Web Audio AnalyserNode
export function useVoiceActivity(stream, enabled = true) {
  const [isSpeaking, setIsSpeaking] = useState(false);

  useEffect(() => {
    if (!stream || !enabled) {
      setIsSpeaking(false);
      return;
    }

    const audioTracks = stream.getAudioTracks();
    if (audioTracks.length === 0) {
      setIsSpeaking(false);
      return;
    }

    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    let ctx;
    let source;
    let timer;

    try {
      ctx = new AudioCtx();
      source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      source.connect(analyser);

      const data = new Uint8Array(analyser.frequencyBinCount);

      timer = setInterval(() => {
        if (!audioTracks[0]?.enabled) {
          setIsSpeaking(false);
          return;
        }
        analyser.getByteFrequencyData(data);
        let sum = 0;
        for (let i = 0; i < data.length; i += 1) {
          sum += data[i];
        }
        const avg = sum / data.length;
        setIsSpeaking(avg > 14);
      }, 110);
    } catch {
      setIsSpeaking(false);
    }

    return () => {
      if (timer) clearInterval(timer);
      try {
        source?.disconnect();
        ctx?.close();
      } catch {
        // Ignore cleanup errors
      }
      setIsSpeaking(false);
    };
  }, [stream, enabled]);

  return isSpeaking;
}
