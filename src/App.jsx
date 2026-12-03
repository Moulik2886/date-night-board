import React, { useState, useEffect, useCallback } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import LoadingScreen from './components/LoadingScreen';
import LoginScreen from './components/LoginScreen';
import RegisterScreen from './components/RegisterScreen';
import HomeScreen from './components/HomeScreen';
import RoomLobby from './components/RoomLobby';
import GameBoard from './components/GameBoard';
import ProfileMemoryScreen from './components/ProfileMemoryScreen';
import LegalSupportModal from './components/LegalSupportModal';
import BottomNavBar from './components/BottomNavBar';
import SpinWheelModal from './components/SpinWheelModal';
import UpgradeModal from './components/UpgradeModal';
import LeaderboardScreen from './components/LeaderboardScreen';
import UpdatePromptModal from './components/UpdatePromptModal';
import { APP_VERSION, isNewerVersion } from './utils/appVersion';
import { useRoomCall } from './hooks/useRoomCall';
import { apiUrl, createAppSocket, wakeServer } from './utils/api';
import { startCozyMusic, stopCozyMusic } from './utils/sound';

const TOKEN_KEY = 'dnb_token';

function generateRoomCode() {
  return String(Math.floor(1000 + Math.random() * 9000));
}

export default function App() {
  const [screen, setScreen] = useState('loading'); // 'loading' | 'login' | 'register' | 'home' | 'lobby'
  const [nextScreenAfterLoad, setNextScreenAfterLoad] = useState('login');
  const [authToken, setAuthToken] = useState(() => localStorage.getItem(TOKEN_KEY) || '');
  const [authUser, setAuthUser] = useState(null);
  const [isGuest, setIsGuest] = useState(false);

  const [playerName, setPlayerName] = useState('Leo');
  const [selectedAvatar, setSelectedAvatar] = useState('bear');
  const [selectedVibes, setSelectedVibes] = useState(['cozy', 'funny']);
  const [roomCode, setRoomCode] = useState('4821');
  const [roomMode, setRoomMode] = useState('create'); // 'create' | 'join'
  const [secretCards, setSecretCards] = useState([]);
  const [partnerJoined, setPartnerJoined] = useState(false);
  const [muted, setMuted] = useState(false);
  const [musicOn, setMusicOn] = useState(false);
  const [toast, setToast] = useState(null);
  const [updatePrompt, setUpdatePrompt] = useState(null);

  useEffect(() => {
    let cancelled = false;
    fetch(apiUrl('/api/app-version'))
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (cancelled || !data?.latestVersion) return;
        if (isNewerVersion(data.latestVersion, APP_VERSION)) {
          const force =
            Boolean(data.forceUpdate) ||
            (data.minVersion ? isNewerVersion(data.minVersion, APP_VERSION) : false);
          setUpdatePrompt({ ...data, forceUpdate: force });
        }
      })
      .catch(() => {
        // Ignore version check network errors
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (musicOn && !muted) {
      startCozyMusic();
    } else {
      stopCozyMusic();
    }
    return () => stopCozyMusic();
  }, [musicOn, muted]);
  const [memories, setMemories] = useState([]);
  const [customCards, setCustomCards] = useState([]);
  const [snaps, setSnaps] = useState([]);
  const [stories, setStories] = useState([]);
  const [profileStats, setProfileStats] = useState({ datesPlayed: 0, streak: 1 });
  const [lastGameAction, setLastGameAction] = useState(null);
  const [matchingStatus, setMatchingStatus] = useState('idle'); // 'idle' | 'searching'
  const [blindMatch, setBlindMatch] = useState(null); // { roomCode, role, partner, revealCount, revealedData }
  const matchSocketRef = React.useRef(null);

  const loadMemories = useCallback(async (token) => {
    if (!token) return;
    try {
      const [memRes, deckRes, snapRes, storyRes] = await Promise.all([
        fetch(apiUrl('/api/memories'), { headers: { Authorization: `Bearer ${token}` } }),
        fetch(apiUrl('/api/custom-cards'), { headers: { Authorization: `Bearer ${token}` } }),
        fetch(apiUrl('/api/snaps'), { headers: { Authorization: `Bearer ${token}` } }),
        fetch(apiUrl('/api/stories'), { headers: { Authorization: `Bearer ${token}` } }),
      ]);
      if (memRes.ok) {
        const data = await memRes.json();
        setMemories(data.memories || []);
        if (data.stats) setProfileStats(data.stats);
      }
      if (deckRes.ok) {
        const deckData = await deckRes.json();
        setCustomCards(deckData.cards || []);
      }
      if (snapRes.ok) {
        const snapData = await snapRes.json();
        setSnaps(snapData.snaps || []);
      }
      if (storyRes.ok) {
        const storyData = await storyRes.json();
        setStories(storyData.stories || []);
      }
    } catch {
      // Ignore network errors
    }
  }, []);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3200);
  };

  // Restore session from MySQL via /api/auth/me + check ?room=XXXX invite link
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const codeFromUrl = params.get('room');
    const hasInvite = codeFromUrl && /^\d{4}$/.test(codeFromUrl);

    if (hasInvite) {
      setRoomCode(codeFromUrl);
      setRoomMode('join');
      setPartnerJoined(true);
    }

    const token = localStorage.getItem(TOKEN_KEY);
    if (!token) {
      wakeServer();
      setNextScreenAfterLoad(hasInvite ? 'lobby' : 'login');
      return;
    }

    fetch(apiUrl('/api/auth/me'), {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => (res.ok ? res.json() : Promise.reject()))
      .then((data) => {
        if (data?.user) {
          setAuthUser(data.user);
          setPlayerName(data.user.name);
          setSelectedAvatar(data.user.avatar);
          setIsGuest(false);
          loadMemories(token);
          setNextScreenAfterLoad(hasInvite ? 'lobby' : 'home');
        } else {
          localStorage.removeItem(TOKEN_KEY);
          setAuthToken('');
          setNextScreenAfterLoad(hasInvite ? 'lobby' : 'login');
        }
      })
      .catch(() => {
        localStorage.removeItem(TOKEN_KEY);
        setAuthToken('');
        setNextScreenAfterLoad(hasInvite ? 'lobby' : 'login');
      });
  }, []);

  const handleLoadComplete = useCallback(() => {
    setScreen(nextScreenAfterLoad);
  }, [nextScreenAfterLoad]);

  // Real-time listener for incoming/accepted/rejected partner requests without page refresh
  useEffect(() => {
    if (!authToken || !authUser?.id) return;
    const socket = createAppSocket();
    socket.on('connect', () => {
      socket.emit('user:join', { userId: authUser.id });
    });
    socket.on('user:sync', async ({ reason, note, from }) => {
      try {
        const res = await fetch(apiUrl('/api/auth/me'), {
          headers: { Authorization: `Bearer ${authToken}` },
        });
        if (res.ok) {
          const data = await res.json();
          if (data?.user) {
            setAuthUser(data.user);
            if (reason === 'love_note' && note) {
              showToast(`💌 ${from || 'Partner'}: ${note}`);
              if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
                try {
                  new Notification(`💌 ${from || 'Partner'}`, {
                    body: note,
                    icon: './assets/heart-dice-logo.jpg',
                  });
                } catch {
                  // Ignore notification errors in restricted webviews
                }
              }
            } else if (reason === 'new_story') {
              loadMemories(authToken);
              showToast(`✨ ${from || 'Partner'} posted a 24h Story!`);
              if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
                try {
                  new Notification(`✨ ${from || 'Partner'}’s Story`, {
                    body: note || 'Tap to view before it disappears in 24h!',
                    icon: './assets/heart-dice-logo.jpg',
                  });
                } catch {
                  // Ignore
                }
              }
            } else if (reason === 'new_snap') {
              loadMemories(authToken);
              showToast(`📸 New Daily Snap from ${from || 'Partner'}!`);
              if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
                try {
                  new Notification(`📸 Snap from ${from || 'Partner'}`, {
                    body: note || 'Tap to view your partner’s daily snap!',
                    icon: './assets/heart-dice-logo.jpg',
                  });
                } catch {
                  // Ignore
                }
              }
            } else if (reason === 'incoming_request') {
              showToast('New partner request received! ❤️');
            } else if (reason === 'request_accepted') {
              showToast(`Partner request accepted! Linked with ${data.user.partner?.name || 'partner'} ❤️`);
              loadMemories(authToken);
            } else if (reason === 'custom_card_added') {
              loadMemories(authToken);
              showToast('Partner added a new Custom Card! 🃏');
            } else if (reason === 'milestones_updated') {
              showToast('LDR Countdown updated! ✈️');
            } else if (reason === 'streak_updated') {
              loadMemories(authToken);
              showToast('Daily Streak updated! 🔥');
            } else if (reason === 'request_rejected') {
              showToast('Partner request was declined');
            } else if (reason === 'partner_unlinked') {
              showToast('Partner profile unlinked');
            }
          }
        }
      } catch {
        // Ignore transient fetch errors
      }
    });
    return () => {
      socket.disconnect();
    };
  }, [authToken, authUser?.id]);

  const handleAuthSuccess = (token, user) => {
    localStorage.setItem(TOKEN_KEY, token);
    setAuthToken(token);
    setAuthUser(user);
    setIsGuest(false);
    setPlayerName(user.name);
    setSelectedAvatar(user.avatar);
    loadMemories(token);
    setScreen('home');
    showToast(`Welcome, ${user.name}!`);
  };

  const handleSaveMemory = async ({ badge, text }) => {
    if (!isGuest && authToken) {
      try {
        const res = await fetch(apiUrl('/api/memories'), {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authToken}`,
          },
          body: JSON.stringify({ badge, text, partnerName }),
        });
        if (res.ok) {
          const data = await res.json();
          if (data.memory) {
            setMemories((prev) => [data.memory, ...prev]);
            return;
          }
        }
      } catch {
        // Fallback to local state
      }
    }
    setMemories((prev) => [
      { id: Date.now(), badge, text, partnerName, createdAt: new Date().toISOString() },
      ...prev,
    ]);
  };

  const handleDeleteMemory = async (idOrIdx) => {
    if (!isGuest && authToken && typeof idOrIdx === 'number') {
      try {
        await fetch(`/api/memories/${idOrIdx}`, {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${authToken}` },
        });
      } catch {
        // Ignore
      }
    }
    setMemories((prev) => prev.filter((m, idx) => (m.id ?? idx) !== idOrIdx));
  };

  const handleAddCustomCard = async (cardType, text) => {
    if (!isGuest && authToken) {
      try {
        const res = await fetch(apiUrl('/api/custom-cards'), {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authToken}`,
          },
          body: JSON.stringify({ cardType, text }),
        });
        const data = await res.json();
        if (!res.ok) return { ok: false, error: data.error || 'Could not add card.' };
        if (data.card) setCustomCards((prev) => [data.card, ...prev]);
        return { ok: true };
      } catch {
        return { ok: false, error: 'Server unreachable.' };
      }
    }
    setCustomCards((prev) => [
      {
        id: Date.now(),
        cardType,
        text,
        authorName: playerName || 'You',
        createdAt: new Date().toISOString(),
      },
      ...prev,
    ]);
    return { ok: true };
  };

  const handleDeleteCustomCard = async (idOrIdx) => {
    if (!isGuest && authToken && typeof idOrIdx === 'number') {
      try {
        await fetch(`/api/custom-cards/${idOrIdx}`, {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${authToken}` },
        });
      } catch {
        // Ignore
      }
    }
    setCustomCards((prev) => prev.filter((c, idx) => (c.id ?? idx) !== idOrIdx));
  };

  const handleSaveMilestones = async (milestones) => {
    if (!isGuest && authToken) {
      try {
        const res = await fetch(apiUrl('/api/profile/milestones'), {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authToken}`,
          },
          body: JSON.stringify(milestones),
        });
        const data = await res.json();
        if (res.ok && data.user) {
          setAuthUser(data.user);
          showToast('Milestones saved! ✈️❤️');
          return { ok: true };
        }
        return { ok: false, error: data.error || 'Could not save milestones.' };
      } catch {
        return { ok: false, error: 'Server unreachable.' };
      }
    }
    return { ok: false, error: 'Sign in to save milestones.' };
  };

  const handleSendLoveNote = async (note) => {
    if (isGuest || !authToken) return { ok: false };
    try {
      const res = await fetch(apiUrl('/api/profile/send-note'), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({ note }),
      });
      const data = await res.json();
      if (res.ok) {
        showToast('Love note sent to partner’s screen! 💌');
        return { ok: true };
      }
      showToast(data.error || 'Could not send note.');
      return { ok: false };
    } catch {
      showToast('Server unreachable.');
      return { ok: false };
    }
  };

  const handleSendSnap = async (imageData, caption) => {
    if (isGuest || !authToken) return { ok: false };
    try {
      const res = await fetch(apiUrl('/api/snaps'), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({ imageData, caption }),
      });
      const data = await res.json();
      if (res.ok && data.snap) {
        setSnaps((prev) => [data.snap, ...prev]);
        showToast('Daily Snap sent! 📸');
        return { ok: true };
      }
      showToast(data.error || 'Could not send snap.');
      return { ok: false };
    } catch {
      showToast('Server unreachable.');
      return { ok: false };
    }
  };

  const handleSaveSnapToMemory = async (snapId) => {
    if (isGuest || !authToken) return { ok: false };
    try {
      const res = await fetch(apiUrl(`/api/snaps/${snapId}/save-memory`), {
        method: 'POST',
        headers: { Authorization: `Bearer ${authToken}` },
      });
      const data = await res.json();
      if (res.ok && data.memory) {
        setMemories((prev) => [data.memory, ...prev]);
        showToast('Saved Snap to Memory Jar! ❤️');
        return { ok: true };
      }
      return { ok: false };
    } catch {
      return { ok: false };
    }
  };

  const handlePostStory = async (imageData, caption) => {
    if (isGuest || !authToken) return { ok: false };
    try {
      const res = await fetch(apiUrl('/api/stories'), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({ imageData, caption }),
      });
      const data = await res.json();
      if (res.ok && data.story) {
        setStories((prev) => [...prev, data.story]);
        showToast('24h Story posted! ✨');
        return { ok: true };
      }
      showToast(data.error || 'Could not post story.');
      return { ok: false };
    } catch {
      showToast('Server unreachable.');
      return { ok: false };
    }
  };

  const handleSaveStoryToMemory = async (storyId) => {
    if (isGuest || !authToken) return { ok: false };
    try {
      const res = await fetch(apiUrl(`/api/stories/${storyId}/save-memory`), {
        method: 'POST',
        headers: { Authorization: `Bearer ${authToken}` },
      });
      const data = await res.json();
      if (res.ok && data.memory) {
        setMemories((prev) => [data.memory, ...prev]);
        showToast('Saved Story to Memory Jar! ❤️');
        return { ok: true };
      }
      return { ok: false };
    } catch {
      return { ok: false };
    }
  };

  const handleUploadAvatar = async (avatarUrl) => {
    if (isGuest || !authToken) return;
    try {
      const res = await fetch(apiUrl('/api/auth/profile'), {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          name: playerName.trim() || authUser?.name || 'Leo',
          avatar: selectedAvatar,
          avatarUrl,
        }),
      });
      const data = await res.json();
      if (res.ok && data.user) {
        setAuthUser(data.user);
        showToast(avatarUrl ? 'Profile photo updated! 📸' : 'Switched back to 3D avatar!');
      } else {
        showToast(data.error || 'Could not update photo.');
      }
    } catch {
      showToast('Server error uploading photo.');
    }
  };

  const handleCompleteDate = async () => {
    setProfileStats((prev) => ({ ...prev, datesPlayed: prev.datesPlayed + 1 }));
    if (!isGuest && authToken) {
      try {
        const res = await fetch(apiUrl('/api/profile/complete-date'), {
          method: 'POST',
          headers: { Authorization: `Bearer ${authToken}` },
        });
        if (res.ok) {
          const data = await res.json();
          setProfileStats((prev) => ({
            ...prev,
            datesPlayed: data.datesPlayed ?? prev.datesPlayed,
            streak: data.streak ?? prev.streak,
          }));
        }
      } catch {
        // Ignore
      }
    }
  };

  const handleSignOut = () => {
    localStorage.removeItem(TOKEN_KEY);
    setAuthToken('');
    setAuthUser(null);
    setIsGuest(false);
    setScreen('login');
  };

  const [legalModal, setLegalModal] = useState({ open: false, tab: 'privacy' });
  const [showSpinWheel, setShowSpinWheel] = useState(false);
  const [upgradeModal, setUpgradeModal] = useState({ open: false, reason: '' });

  const isPlus = authUser?.plan === 'plus';

  const handleActivatePlan = async (billingCycle) => {
    if (isGuest || !authToken) {
      setUpgradeModal({ open: false, reason: '' });
      showToast('Please sign in first to activate Date Night Plus!');
      setScreen('login');
      return;
    }
    const res = await fetch(apiUrl('/api/subscription/activate'), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`,
      },
      body: JSON.stringify({ billingCycle }),
    });
    const data = await res.json();
    if (res.ok && data.user) {
      setAuthUser(data.user);
      setUpgradeModal({ open: false, reason: '' });
      showToast(`Date Night Plus (${billingCycle}) unlocked! 👑`);
    } else {
      showToast(data.error || 'Could not activate plan');
    }
  };

  const handleCancelPlan = async () => {
    if (!authToken) return;
    const res = await fetch(apiUrl('/api/subscription/cancel'), {
      method: 'POST',
      headers: { Authorization: `Bearer ${authToken}` },
    });
    const data = await res.json();
    if (res.ok && data.user) {
      setAuthUser(data.user);
      setUpgradeModal({ open: false, reason: '' });
      showToast('Switched to Free Plan');
    }
  };

  const handleDeleteAccount = async () => {
    if (!authToken) return false;
    const res = await fetch(apiUrl('/api/auth/account'), {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${authToken}` },
    });
    if (!res.ok) return false;
    setLegalModal({ open: false, tab: 'privacy' });
    handleSignOut();
    showToast('Account & all data permanently deleted.');
    return true;
  };

  const syncProfileIfSignedIn = async () => {
    if (isGuest || !authToken) return;
    try {
      const res = await fetch(apiUrl('/api/auth/profile'), {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          name: playerName.trim() || 'Leo',
          avatar: selectedAvatar,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data?.user) setAuthUser(data.user);
      }
    } catch {
      // Non-blocking sync
    }
  };

  const handleSavePreferences = async (gender, lookingFor) => {
    if (isGuest || !authToken) return;
    try {
      const res = await fetch(apiUrl('/api/profile/preferences'), {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({ gender, lookingFor }),
      });
      const data = await res.json();
      if (res.ok && data.user) {
        setAuthUser(data.user);
        showToast('Match preferences saved! ✨');
      }
    } catch {
      showToast('Could not save preferences.');
    }
  };

  const handleFindBlindMatch = () => {
    if (matchingStatus === 'searching') return;
    setMatchingStatus('searching');

    const socket = createAppSocket();
    matchSocketRef.current = socket;

    socket.on('connect', () => {
      socket.emit('match:find', {
        userId: authUser?.id || null,
        name: playerName || authUser?.name || 'Player',
        avatar: selectedAvatar,
        avatarUrl: authUser?.avatarUrl || null,
        gender: authUser?.gender || 'unspecified',
        lookingFor: authUser?.lookingFor || 'any',
        blockCount: authUser?.blockCount || 0,
      });
    });

    socket.on('match:found', ({ roomCode: matchedRoom, role, partner }) => {
      setMatchingStatus('idle');
      setBlindMatch({
        roomCode: matchedRoom,
        role,
        partner,
        revealCount: 0,
        revealedData: null,
      });
      setRoomCode(matchedRoom);
      setRoomMode('join');
      setPartnerJoined(true);
      setScreen('board');
      showToast(`Matched with ${partner.name}! Play first, reveal later ✨`);
    });

    socket.on('match:reveal-status', ({ count }) => {
      setBlindMatch((prev) => (prev ? { ...prev, revealCount: count } : null));
    });

    socket.on('match:revealed', (revealedData) => {
      setBlindMatch((prev) => (prev ? { ...prev, revealedData } : null));
      showToast('Both voted! Photos Revealed! 💖');
    });
  };

  const handleCancelBlindMatch = () => {
    if (matchSocketRef.current) {
      matchSocketRef.current.emit('match:cancel');
      matchSocketRef.current.disconnect();
      matchSocketRef.current = null;
    }
    setMatchingStatus('idle');
  };

  const handleVoteReveal = () => {
    if (!blindMatch || !matchSocketRef.current) return;
    matchSocketRef.current.emit('match:reveal-vote', { roomCode: blindMatch.roomCode });
  };

  const handleBlockAndExit = async (targetUserId) => {
    if (targetUserId && !isGuest && authToken) {
      try {
        await fetch(apiUrl('/api/safety/block'), {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authToken}`,
          },
          body: JSON.stringify({ targetUserId, reason: 'Blocked during Blind 1v1 Match' }),
        });
      } catch {
        // Ignore
      }
    }
    if (matchSocketRef.current) {
      matchSocketRef.current.disconnect();
      matchSocketRef.current = null;
    }
    setBlindMatch(null);
    setScreen('home');
    showToast('User blocked & reported. You won’t match again. 🛡️');
  };

  const handleCreateRoom = () => {
    syncProfileIfSignedIn();
    setBlindMatch(null);
    const newCode = generateRoomCode();
    setRoomCode(newCode);
    setRoomMode('create');
    setPartnerJoined(false);
    setScreen('lobby');
  };

  const handleJoinRoom = (code) => {
    syncProfileIfSignedIn();
    setBlindMatch(null);
    setRoomCode(code);
    setRoomMode('join');
    setPartnerJoined(true);
    setScreen('lobby');
  };

  const handleStartGame = () => {
    if (!effectivePartnerJoined) {
      showToast('Wait for your partner to join the room first!');
      return;
    }
    roomCall.emitStartGame();
    setScreen('board');
  };

  const inRoom = screen === 'lobby' || screen === 'board';
  const roomCall = useRoomCall({
    active: inRoom,
    roomCode,
    roomMode,
    playerName,
    avatar: selectedAvatar,
    userId: authUser?.id || null,
    allowedPartnerId: blindMatch ? null : authUser?.partner?.id || null,
    defaultMediaOff: Boolean(blindMatch),
    onRemoteStart: () => setScreen('board'),
    onJoinError: (msg) => {
      setScreen('home');
      showToast(msg || 'Cannot join this private room.');
    },
    onSecretCardsSync: (cards) => setSecretCards(cards),
    onGameAction: (action) => setLastGameAction({ ...action, _seq: Date.now() + Math.random() }),
  });

  const remotePlayer = roomCall.roomPlayers.find(
    (p) => p.id !== roomCall.mySocketId
  );

  const effectivePartnerJoined = partnerJoined || roomCall.roomPlayers.length >= 2;
  const partnerName =
    remotePlayer?.name ||
    authUser?.partner?.name ||
    (playerName?.toLowerCase() === 'mia' ? 'Leo' : 'Mia');
  const partnerAvatar =
    remotePlayer?.avatar ||
    authUser?.partner?.avatar ||
    (selectedAvatar === 'bunny' ? 'bear' : 'bunny');
  const myAvatarUrl = authUser?.avatarUrl || null;
  const partnerAvatarUrl = authUser?.partner?.avatarUrl || null;

  const handleLinkPartner = async (partnerIdentifier) => {
    if (!authToken || isGuest) {
      return { ok: false, error: 'Please sign in first to link a partner.' };
    }
    try {
      const res = await fetch(apiUrl('/api/profile/link-partner'), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({ partnerIdentifier }),
      });
      const data = await res.json();
      if (!res.ok) {
        return { ok: false, error: data.error || 'Could not send partner request.' };
      }
      if (data.user) {
        setAuthUser(data.user);
        showToast(data.message || 'Partner request sent! Waiting for approval.');
      }
      return { ok: true };
    } catch {
      return { ok: false, error: 'Server unreachable.' };
    }
  };

  const handleRespondPartnerRequest = async (requestId, action) => {
    if (!authToken || isGuest) return;
    try {
      const res = await fetch(apiUrl('/api/profile/respond-partner-request'), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({ requestId, action }),
      });
      const data = await res.json();
      if (res.ok && data.user) {
        setAuthUser(data.user);
        if (action === 'accept' && data.user.partner) {
          showToast(`Linked with ${data.user.partner.name}! ❤️`);
        } else {
          showToast('Request declined');
        }
      }
    } catch {
      // Ignore
    }
  };

  const handleCancelPartnerRequest = async (requestId) => {
    if (!authToken || isGuest) return;
    try {
      const res = await fetch(apiUrl('/api/profile/cancel-partner-request'), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({ requestId }),
      });
      const data = await res.json();
      if (res.ok && data.user) {
        setAuthUser(data.user);
        showToast('Request cancelled');
      }
    } catch {
      // Ignore
    }
  };

  const handleUnlinkPartner = async () => {
    if (!authToken || isGuest) return;
    try {
      const res = await fetch(apiUrl('/api/profile/unlink-partner'), {
        method: 'POST',
        headers: { Authorization: `Bearer ${authToken}` },
      });
      if (res.ok) {
        const data = await res.json();
        if (data.user) setAuthUser(data.user);
        showToast('Partner unlinked');
      }
    } catch {
      // Ignore
    }
  };

  return (
    <div className="min-h-dvh w-full bg-gradient-to-br from-[#F8F5FF] via-[#FCEEF5] to-[#F0E9FF] text-[#302344] flex items-center justify-center relative overflow-hidden">
      {/* Ambient soft pastel glows for frosted glass refraction */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute top-[8%] left-[8%] w-96 h-96 rounded-full bg-[#FFB6C9]/45 blur-[120px]" />
        <div className="absolute bottom-[8%] right-[8%] w-96 h-96 rounded-full bg-[#D6BCFA]/65 blur-[120px]" />
        <div className="absolute top-[45%] left-[38%] w-80 h-80 rounded-full bg-[#FFD6C2]/55 blur-[110px]" />
      </div>

      {/* Mobile-first 9:16 Pastel Luxury App Shell */}
      <main className="relative z-10 w-full max-w-[430px] min-h-dvh sm:min-h-[820px] sm:max-h-[860px] sm:my-6 sm:rounded-[42px] sm:border sm:border-white bg-gradient-to-br from-[#F8F5FF] via-[#FCEEF5] to-[#F0E9FF] shadow-[0_24px_70px_rgba(120,85,150,0.16)] overflow-y-auto overflow-x-hidden">
        {/* Subtle internal pastel highlights */}
        <div className="pointer-events-none absolute -top-12 -left-12 w-56 h-56 rounded-full bg-[#FFB6C9]/25 blur-[70px]" />
        <div className="pointer-events-none absolute bottom-16 -right-12 w-56 h-56 rounded-full bg-[#FFE8A3]/35 blur-[75px]" />

        <AnimatePresence>
          {screen === 'loading' && (
            <LoadingScreen key="loading" onComplete={handleLoadComplete} />
          )}

          {screen === 'login' && (
            <LoginScreen
              key="login"
              muted={muted}
              setMuted={setMuted}
              onLoginSuccess={handleAuthSuccess}
              onGoToRegister={() => setScreen('register')}
              onGuestPlay={() => {
                setIsGuest(true);
                setAuthUser(null);
                setScreen('home');
              }}
              onNotify={showToast}
              onOpenLegal={(tab) => setLegalModal({ open: true, tab })}
            />
          )}

          {screen === 'register' && (
            <RegisterScreen
              key="register"
              muted={muted}
              setMuted={setMuted}
              onRegisterSuccess={handleAuthSuccess}
              onGoToLogin={() => setScreen('login')}
              onOpenLegal={(tab) => setLegalModal({ open: true, tab })}
            />
          )}

          {screen === 'home' && (
            <HomeScreen
              key="home"
              playerName={playerName}
              setPlayerName={setPlayerName}
              selectedAvatar={selectedAvatar}
              setSelectedAvatar={setSelectedAvatar}
              selectedVibes={selectedVibes}
              setSelectedVibes={setSelectedVibes}
              muted={muted}
              setMuted={setMuted}
              musicOn={musicOn}
              setMusicOn={setMusicOn}
              isGuest={isGuest}
              authUser={authUser}
              isPlus={isPlus}
              onOpenUpgrade={(reason) => setUpgradeModal({ open: true, reason: reason || '' })}
              memoriesCount={memories.length}
              pendingRequestsCount={authUser?.incomingRequests?.length || 0}
              onOpenProfile={() => setScreen('profile')}
              onOpenLeaderboard={() => setScreen('leaderboard')}
              onSendLoveNote={handleSendLoveNote}
              snaps={snaps}
              onSendSnap={handleSendSnap}
              onSaveSnapToMemory={handleSaveSnapToMemory}
              stories={stories}
              onPostStory={handlePostStory}
              onSaveStoryToMemory={handleSaveStoryToMemory}
              matchingStatus={matchingStatus}
              onFindBlindMatch={handleFindBlindMatch}
              onCancelBlindMatch={handleCancelBlindMatch}
              onBackToLogin={handleSignOut}
              onCreateRoom={handleCreateRoom}
              onJoinRoom={handleJoinRoom}
            />
          )}

          {screen === 'leaderboard' && (
            <LeaderboardScreen
              key="leaderboard"
              authUser={authUser}
              muted={muted}
              onBack={() => setScreen('home')}
            />
          )}

          {screen === 'profile' && (
            <ProfileMemoryScreen
              key="profile"
              playerName={playerName}
              selectedAvatar={selectedAvatar}
              avatarUrl={myAvatarUrl}
              partnerName={partnerName}
              partnerAvatar={partnerAvatar}
              partnerAvatarUrl={partnerAvatarUrl}
              isGuest={isGuest}
              authUser={authUser}
              stats={profileStats}
              memories={memories}
              customCards={customCards}
              muted={muted}
              setMuted={setMuted}
              onLinkPartner={handleLinkPartner}
              onRespondRequest={handleRespondPartnerRequest}
              onCancelRequest={handleCancelPartnerRequest}
              onUnlinkPartner={handleUnlinkPartner}
              onDeleteMemory={handleDeleteMemory}
              onAddCustomCard={handleAddCustomCard}
              onDeleteCustomCard={handleDeleteCustomCard}
              onSaveMilestones={handleSaveMilestones}
              onUploadAvatar={handleUploadAvatar}
              onSavePreferences={handleSavePreferences}
              isPlus={isPlus}
              onOpenUpgrade={(reason) => setUpgradeModal({ open: true, reason: reason || '' })}
              onOpenLegal={(tab) => setLegalModal({ open: true, tab })}
              onBack={() => setScreen('home')}
              onStartNewDate={() => setScreen('home')}
            />
          )}

          {screen === 'lobby' && (
            <RoomLobby
              key="lobby"
              roomCode={roomCode}
              playerName={playerName}
              selectedAvatar={selectedAvatar}
              selectedVibes={selectedVibes}
              secretCards={secretCards}
              customCards={customCards}
              setSecretCards={setSecretCards}
              partnerJoined={effectivePartnerJoined}
              setPartnerJoined={setPartnerJoined}
              partnerName={partnerName}
              partnerAvatar={partnerAvatar}
              roomCall={roomCall}
              muted={muted}
              onBack={() => setScreen('home')}
              onStartGame={handleStartGame}
            />
          )}

          {screen === 'board' && (
            <GameBoard
              key="board"
              playerName={playerName}
              selectedAvatar={selectedAvatar}
              avatarUrl={myAvatarUrl}
              partnerName={partnerName}
              partnerAvatar={partnerAvatar}
              partnerAvatarUrl={partnerAvatarUrl}
              roomCall={roomCall}
              lastGameAction={lastGameAction}
              selectedVibes={selectedVibes}
              secretCards={secretCards}
              customCards={customCards}
              muted={muted}
              setMuted={setMuted}
              musicOn={musicOn}
              setMusicOn={setMusicOn}
              onSaveMemory={handleSaveMemory}
              onCompleteDate={handleCompleteDate}
              onOpenMemoryJar={() => setScreen('profile')}
              onGoHome={() => {
                setBlindMatch(null);
                setScreen('home');
              }}
              blindMatch={blindMatch}
              onVoteReveal={handleVoteReveal}
              onBlockAndExit={handleBlockAndExit}
              onSendPartnerRequestFromMatch={(targetUserId) => {
                if (targetUserId) handleLinkPartner(String(targetUserId));
              }}
              onExitToLobby={() => {
                if (blindMatch) {
                  setBlindMatch(null);
                  setScreen('home');
                } else {
                  setScreen('lobby');
                }
              }}
            />
          )}
        </AnimatePresence>
      </main>

      {/* Floating Bottom Navigation Bar (outside main backdrop-filter so it stays pinned while scrolling) */}
      {(screen === 'home' || screen === 'leaderboard' || screen === 'profile') && (
        <BottomNavBar
          activeTab={showSpinWheel ? 'spin' : screen}
          pendingRequestsCount={authUser?.incomingRequests?.length || 0}
          muted={muted}
          onSelectTab={(tab) => {
            if (tab === 'spin') {
              setShowSpinWheel(true);
            } else {
              setShowSpinWheel(false);
              setScreen(tab);
            }
          }}
        />
      )}

      {/* Quick Spin Wheel Modal */}
      <SpinWheelModal
        open={showSpinWheel}
        muted={muted}
        isPlus={isPlus}
        onOpenUpgrade={(reason) => setUpgradeModal({ open: true, reason: reason || '' })}
        onClose={() => setShowSpinWheel(false)}
      />

      {/* Date Night Plus Subscription Modal */}
      <UpgradeModal
        open={upgradeModal.open}
        currentPlan={authUser?.plan || 'free'}
        planCycle={authUser?.planCycle || null}
        reason={upgradeModal.reason}
        muted={muted}
        onClose={() => setUpgradeModal({ open: false, reason: '' })}
        onActivatePlan={handleActivatePlan}
        onCancelPlan={handleCancelPlan}
      />

      {/* Legal, Safety, Support & Delete Account Modal */}
      <LegalSupportModal
        open={legalModal.open}
        initialTab={legalModal.tab}
        canDeleteAccount={Boolean(!isGuest && authToken && authUser)}
        onClose={() => setLegalModal((prev) => ({ ...prev, open: false }))}
        onDeleteAccount={handleDeleteAccount}
      />

      {/* In-App Update Prompt Modal */}
      <UpdatePromptModal
        info={updatePrompt}
        onDismiss={() => setUpdatePrompt(null)}
      />

      {/* Toast Notification */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            className="fixed bottom-20 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-full bg-[#241b42] border border-[#FFD166]/40 text-xs font-medium text-[#FFE8A3] shadow-xl whitespace-nowrap"
          >
            {toast}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
