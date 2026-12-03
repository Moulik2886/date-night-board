import { useEffect, useRef, useState, useCallback } from 'react';
import { createAppSocket } from '../utils/api';

const ICE_SERVERS = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
  ],
};

export function useRoomCall({
  active,
  roomCode,
  roomMode,
  playerName,
  avatar,
  userId,
  allowedPartnerId,
  defaultMediaOff = false,
  onRemoteStart,
  onJoinError,
  onSecretCardsSync,
  onGameAction,
}) {
  const [localStream, setLocalStream] = useState(null);
  const [remoteStream, setRemoteStream] = useState(null);
  const [micEnabled, setMicEnabled] = useState(true);
  const [camEnabled, setCamEnabled] = useState(true);
  const [roomPlayers, setRoomPlayers] = useState([]);
  const [mySocketId, setMySocketId] = useState('');
  const [mediaError, setMediaError] = useState('');

  const socketRef = useRef(null);
  const pcRef = useRef(null);
  const localStreamRef = useRef(null);
  const onRemoteStartRef = useRef(onRemoteStart);
  const onJoinErrorRef = useRef(onJoinError);
  const onSecretCardsSyncRef = useRef(onSecretCardsSync);
  const onGameActionRef = useRef(onGameAction);
  const gameActionListenersRef = useRef(new Set());
  const joinInfoRef = useRef({ playerName, avatar, userId, allowedPartnerId });
  onRemoteStartRef.current = onRemoteStart;
  onJoinErrorRef.current = onJoinError;
  onSecretCardsSyncRef.current = onSecretCardsSync;
  onGameActionRef.current = onGameAction;
  joinInfoRef.current = { playerName, avatar, userId, allowedPartnerId };

  const createPeerConnection = useCallback((socket, code, stream) => {
    if (pcRef.current) {
      pcRef.current.close();
      pcRef.current = null;
    }

    const pc = new RTCPeerConnection(ICE_SERVERS);
    pcRef.current = pc;

    if (stream) {
      stream.getTracks().forEach((track) => {
        pc.addTrack(track, stream);
      });
    }

    pc.ontrack = (event) => {
      const [inbound] = event.streams;
      if (inbound) {
        setRemoteStream(inbound);
      }
    };

    pc.onicecandidate = (event) => {
      if (event.candidate) {
        socket.emit('webrtc:ice', { roomCode: code, candidate: event.candidate });
      }
    };

    return pc;
  }, []);

  useEffect(() => {
    if (!active || !roomCode) return;

    let cancelled = false;
    const socket = createAppSocket();
    socketRef.current = socket;

    socket.on('connect', () => {
      if (!cancelled) setMySocketId(socket.id || '');
    });

    const startMediaAndJoin = async () => {
      let stream = null;
      try {
        stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: true });
        if (!cancelled) {
          setMediaError('');
          if (defaultMediaOff) {
            stream.getAudioTracks().forEach((t) => { t.enabled = false; });
            stream.getVideoTracks().forEach((t) => { t.enabled = false; });
            setMicEnabled(false);
            setCamEnabled(false);
          } else {
            setMicEnabled(true);
            setCamEnabled(true);
          }
        }
      } catch {
        // Fallback to audio-only if camera is unavailable
        try {
          stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
          if (!cancelled) {
            setCamEnabled(false);
            setMicEnabled(true);
            setMediaError('Camera unavailable — Voice chat active');
          }
        } catch {
          if (!cancelled) {
            setMicEnabled(false);
            setCamEnabled(false);
            setMediaError('Mic/Camera permission blocked in browser');
          }
        }
      }

      if (cancelled) {
        stream?.getTracks().forEach((t) => t.stop());
        return;
      }

      localStreamRef.current = stream;
      setLocalStream(stream);

      const info = joinInfoRef.current;
      socket.emit('room:join', {
        roomCode,
        mode: roomMode || 'create',
        name: info.playerName || 'Leo',
        avatar: info.avatar || 'bear',
        userId: info.userId || null,
        allowedPartnerId: info.allowedPartnerId || null,
      });
    };

    socket.on('room:join-error', ({ message }) => {
      if (!cancelled) onJoinErrorRef.current?.(message);
    });

    socket.on('room:players', (players) => {
      if (!cancelled) setRoomPlayers(players || []);
    });

    socket.on('room:secret-cards', (cards) => {
      if (!cancelled) onSecretCardsSyncRef.current?.(cards || []);
    });

    socket.on('game:action', (action) => {
      if (cancelled) return;
      gameActionListenersRef.current.forEach((listener) => {
        try {
          listener(action);
        } catch {
          // Ignore listener errors
        }
      });
      onGameActionRef.current?.(action);
    });

    socket.on('room:started', () => {
      onRemoteStartRef.current?.();
    });

    socket.on('webrtc:peer-joined', async () => {
      const pc = createPeerConnection(socket, roomCode, localStreamRef.current);
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      socket.emit('webrtc:offer', { roomCode, sdp: offer });
    });

    socket.on('webrtc:offer', async ({ sdp }) => {
      const pc = createPeerConnection(socket, roomCode, localStreamRef.current);
      await pc.setRemoteDescription(new RTCSessionDescription(sdp));
      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);
      socket.emit('webrtc:answer', { roomCode, sdp: answer });
    });

    socket.on('webrtc:answer', async ({ sdp }) => {
      if (pcRef.current) {
        await pcRef.current.setRemoteDescription(new RTCSessionDescription(sdp));
      }
    });

    socket.on('webrtc:ice', async ({ candidate }) => {
      if (pcRef.current && candidate) {
        try {
          await pcRef.current.addIceCandidate(new RTCIceCandidate(candidate));
        } catch {
          // Ignore stale ICE candidates
        }
      }
    });

    socket.on('webrtc:peer-left', () => {
      setRemoteStream(null);
      if (pcRef.current) {
        pcRef.current.close();
        pcRef.current = null;
      }
    });

    startMediaAndJoin();

    return () => {
      cancelled = true;
      socket.emit('room:leave');
      socket.disconnect();
      socketRef.current = null;

      if (pcRef.current) {
        pcRef.current.close();
        pcRef.current = null;
      }
      if (localStreamRef.current) {
        localStreamRef.current.getTracks().forEach((t) => t.stop());
        localStreamRef.current = null;
      }
      setLocalStream(null);
      setRemoteStream(null);
      setRoomPlayers([]);
    };
  }, [active, roomCode, roomMode, defaultMediaOff, createPeerConnection]);

  const toggleMic = useCallback(() => {
    const stream = localStreamRef.current;
    if (!stream) return;
    const audioTracks = stream.getAudioTracks();
    if (audioTracks.length === 0) return;
    const next = !micEnabled;
    audioTracks.forEach((t) => {
      t.enabled = next;
    });
    setMicEnabled(next);
  }, [micEnabled]);

  const toggleCam = useCallback(() => {
    const stream = localStreamRef.current;
    if (!stream) return;
    const videoTracks = stream.getVideoTracks();
    if (videoTracks.length === 0) return;
    const next = !camEnabled;
    videoTracks.forEach((t) => {
      t.enabled = next;
    });
    setCamEnabled(next);
  }, [camEnabled]);

  const emitStartGame = useCallback(() => {
    socketRef.current?.emit('room:start', { roomCode });
  }, [roomCode]);

  const emitSecretCard = useCallback(
    (text) => {
      socketRef.current?.emit('room:secret-card', { roomCode, text });
    },
    [roomCode]
  );

  const emitGameAction = useCallback(
    (type, payload = {}) => {
      socketRef.current?.emit('game:action', { roomCode, type, payload });
    },
    [roomCode]
  );

  const subscribeGameAction = useCallback((listener) => {
    if (typeof listener !== 'function') return () => {};
    gameActionListenersRef.current.add(listener);
    return () => {
      gameActionListenersRef.current.delete(listener);
    };
  }, []);

  const myPlayer = roomPlayers.find((p) => p.id === mySocketId);
  const myRole = myPlayer?.role || 'p1';

  return {
    localStream,
    remoteStream,
    micEnabled,
    camEnabled,
    toggleMic,
    toggleCam,
    roomPlayers,
    mySocketId,
    myRole,
    mediaError,
    emitStartGame,
    emitSecretCard,
    emitGameAction,
    subscribeGameAction,
  };
}
