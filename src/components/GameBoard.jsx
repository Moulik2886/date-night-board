import React, { useState, useMemo, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowLeft,
  Heart,
  MessageCircle,
  Drama,
  Zap,
  Gift,
  Crown,
  Volume2,
  VolumeX,
  Bookmark,
  Check,
  RotateCcw,
  Lock,
  Send,
  X,
  Palette,
  Music,
  ShieldAlert,
  Eye,
} from 'lucide-react';
import { AnimalAvatar } from './Avatars';
import VideoCallBar, { SpeakingBars } from './VideoCallBar';
import DateRecapScreen from './DateRecapScreen';
import DoodleMiniGame from './DoodleMiniGame';
import { useVoiceActivity } from '../hooks/useVoiceActivity';
import {
  BOARD_TILES,
  TALK_CARDS,
  DARE_CARDS,
  HUG_CARDS,
  SYNC_CHALLENGES,
  MYSTERY_TWISTS,
  WINNER_WISHES,
  DOODLE_PROMPTS,
  pickRandom,
} from '../data/cards';
import { playPop, playChime } from '../utils/sound';

const TILE_STYLES = {
  talk: {
    bg: 'from-[#FF6B8B]/85 to-[#EC4899]/75 border-[#FF9EBB]/50 shadow-[0_0_16px_rgba(255,107,139,0.35)]',
    iconColor: 'text-[#4A0D25]',
    badgeBg: 'bg-[#FF6B8B]',
    Icon: MessageCircle,
  },
  dare: {
    bg: 'from-[#FF9F68]/90 to-[#FB7185]/80 border-[#FFC3A0]/50 shadow-[0_0_16px_rgba(255,142,114,0.35)]',
    iconColor: 'text-[#4A180D]',
    badgeBg: 'bg-[#FF7F5C]',
    Icon: Drama,
  },
  sync: {
    bg: 'from-[#FFE082]/90 to-[#FFD166]/80 border-[#FFF3C4]/60 shadow-[0_0_16px_rgba(255,209,102,0.38)]',
    iconColor: 'text-[#4D3400]',
    badgeBg: 'bg-[#FFD166] text-[#161129]',
    Icon: Zap,
  },
  mystery: {
    bg: 'from-[#C4B5FD]/85 to-[#A78BFA]/75 border-[#DDD6FE]/50 shadow-[0_0_16px_rgba(167,139,250,0.35)]',
    iconColor: 'text-[#281457]',
    badgeBg: 'bg-[#A78BFA]',
    Icon: Gift,
  },
  hug: {
    bg: 'from-[#FDA4AF]/85 to-[#F43F5E]/75 border-[#FECDD3]/55 shadow-[0_0_16px_rgba(244,63,94,0.35)]',
    iconColor: 'text-[#4C0519]',
    badgeBg: 'bg-[#F43F5E]',
    Icon: Heart,
  },
  doodle: {
    bg: 'from-[#7DD3FC]/90 to-[#38BDF8]/80 border-[#BAE6FD]/60 shadow-[0_0_16px_rgba(56,189,248,0.4)]',
    iconColor: 'text-[#082F49]',
    badgeBg: 'bg-[#38BDF8] text-[#082032]',
    Icon: Palette,
  },
  finish: {
    bg: 'from-[#FFE57F] via-[#FFD166] to-[#F59E0B] border-[#FFF8DC]/80 shadow-[0_0_24px_rgba(255,209,102,0.7)]',
    iconColor: 'text-[#4A2E00]',
    badgeBg: 'bg-[#FFD166] text-[#161129]',
    Icon: Crown,
  },
};

function DiceFace({ value, rolling }) {
  const pips = {
    1: [[50, 50]],
    2: [[28, 28], [72, 72]],
    3: [[28, 28], [50, 50], [72, 72]],
    4: [[28, 28], [72, 28], [28, 72], [72, 72]],
    5: [[28, 28], [72, 28], [50, 50], [28, 72], [72, 72]],
    6: [[28, 26], [72, 26], [28, 50], [72, 50], [28, 74], [72, 74]],
  };
  const [spinVal, setSpinVal] = useState(value);

  useEffect(() => {
    if (!rolling) {
      setSpinVal(value);
      return;
    }
    const t = setInterval(() => {
      setSpinVal(Math.floor(Math.random() * 6) + 1);
    }, 80);
    return () => clearInterval(t);
  }, [rolling, value]);

  const coords = pips[rolling ? spinVal : value] || pips[5];

  return (
    <motion.div
      animate={
        rolling
          ? { rotate: [0, 120, 240, 360], scale: [1, 1.2, 0.92, 1.18, 1], y: [0, -6, 0, -4, 0] }
          : { scale: [1.18, 1], rotate: [12, 0] }
      }
      transition={
        rolling
          ? { duration: 0.42, repeat: Infinity, ease: 'easeInOut' }
          : { type: 'spring', stiffness: 420, damping: 16 }
      }
      className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#FFF9EB] to-[#E9CE99] border border-white/80 shadow-md relative shrink-0"
    >
      {coords.map(([x, y], i) => (
        <span
          key={i}
          style={{ left: `${x}%`, top: `${y}%` }}
          className={`absolute w-1.5 h-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full ${
            (rolling ? spinVal : value) === 1 ? 'bg-[#FF5C8A] w-2 h-2' : 'bg-[#3B2320]'
          }`}
        />
      ))}
    </motion.div>
  );
}

function getVisualRows() {
  const rows = [];
  for (let r = 6; r >= 0; r--) {
    const startIdx = r * 4;
    const slice = BOARD_TILES.slice(startIdx, startIdx + 4);
    rows.push(r % 2 === 1 ? [...slice].reverse() : slice);
  }
  return rows;
}

export default function GameBoard({
  playerName,
  selectedAvatar,
  avatarUrl = null,
  partnerName: propPartnerName,
  partnerAvatar: propPartnerAvatar,
  partnerAvatarUrl = null,
  roomCall,
  lastGameAction,
  selectedVibes,
  secretCards,
  customCards = [],
  muted,
  setMuted,
  musicOn,
  setMusicOn,
  onSaveMemory,
  onCompleteDate,
  onOpenMemoryJar,
  onGoHome,
  blindMatch = null,
  onVoteReveal,
  onBlockAndExit,
  onSendPartnerRequestFromMatch,
  onExitToLobby,
}) {
  const myRole = roomCall?.myRole || 'p1';
  const isMultiplayer = (roomCall?.roomPlayers?.length || 0) >= 2;

  const fallbackPartnerName =
    propPartnerName || (playerName?.toLowerCase() === 'mia' ? 'Leo' : 'Mia');
  const fallbackPartnerAvatar =
    propPartnerAvatar || (selectedAvatar === 'bunny' ? 'bear' : 'bunny');

  // Canonical p1 (host) and p2 (guest) so both screens see the exact same board & players
  const p1Info =
    myRole === 'p1'
      ? { name: playerName || 'Leo', avatar: selectedAvatar, avatarUrl }
      : { name: fallbackPartnerName, avatar: fallbackPartnerAvatar, avatarUrl: partnerAvatarUrl };
  const p2Info =
    myRole === 'p2'
      ? { name: playerName || 'Mia', avatar: selectedAvatar, avatarUrl }
      : { name: fallbackPartnerName, avatar: fallbackPartnerAvatar, avatarUrl: partnerAvatarUrl };

  const [positions, setPositions] = useState({ p1: 1, p2: 1 });
  const [turn, setTurn] = useState('p1');
  const [diceValue, setDiceValue] = useState(5);
  const [isRolling, setIsRolling] = useState(false);
  const [isHopping, setIsHopping] = useState(false);

  const [activeCard, setActiveCard] = useState(null);
  const [savedMemories, setSavedMemories] = useState([]);
  const [rollsCount, setRollsCount] = useState(0);
  const [syncStats, setSyncStats] = useState({ matched: 0, total: 0 });
  const [floatingHearts, setFloatingHearts] = useState([]);
  const [chatOpen, setChatOpen] = useState(false);
  const [chatMessages, setChatMessages] = useState([]);
  const [chatDraft, setChatDraft] = useState('');
  const [unreadCount, setUnreadCount] = useState(0);
  const [syncState, setSyncState] = useState(null);
  const [doodleState, setDoodleState] = useState(null);
  const [incomingStroke, setIncomingStroke] = useState(null);
  const [clearSignal, setClearSignal] = useState(0);
  const [winner, setWinner] = useState(null);
  const [votedReveal, setVotedReveal] = useState(false);
  const [revealClosed, setRevealClosed] = useState(false);
  const [remainingSecretCards, setRemainingSecretCards] = useState(() => [...secretCards]);

  const positionsRef = useRef(positions);
  positionsRef.current = positions;

  const visualRows = useMemo(() => getVisualRows(), []);
  const isLocalSpeaking = useVoiceActivity(roomCall?.localStream, roomCall?.micEnabled);
  const isRemoteSpeaking = useVoiceActivity(roomCall?.remoteStream, true);

  const p1Speaking = myRole === 'p1' ? isLocalSpeaking : isRemoteSpeaking;
  const p2Speaking = myRole === 'p2' ? isLocalSpeaking : isRemoteSpeaking;

  const isMyTurn = !isMultiplayer || turn === myRole;
  const activePlayerName = turn === 'p1' ? p1Info.name : p2Info.name;
  const currentProgress = Math.max(positions.p1, positions.p2);

  const spawnFloatingEmoji = (emoji = '❤️') => {
    playPop(muted, 660);
    const batch = Array.from({ length: 5 }, (_, i) => ({
      id: Date.now() + i + Math.random(),
      emoji,
      x: 15 + Math.random() * 70,
      delay: i * 0.08,
    }));
    setFloatingHearts((prev) => [...prev, ...batch]);
    setTimeout(() => {
      setFloatingHearts((prev) => prev.filter((h) => !batch.some((b) => b.id === h.id)));
    }, 1800);
  };

  // Build deterministic event payload on the rolling player's client, then broadcast to both
  const buildTileEvent = (tileId, activeTurn) => {
    if (tileId >= 28) {
      return {
        eventType: 'WINNER',
        winner: {
          playerKey: activeTurn,
          name: activeTurn === 'p1' ? p1Info.name : p2Info.name,
          avatar: activeTurn === 'p1' ? p1Info.avatar : p2Info.avatar,
          wish: pickRandom(WINNER_WISHES),
        },
      };
    }

    const tile = BOARD_TILES[tileId - 1];
    const otherKey = activeTurn === 'p1' ? 'p2' : 'p1';

    if (positionsRef.current[otherKey] === tileId && tileId > 1) {
      const hug = pickRandom(HUG_CARDS);
      return {
        eventType: 'CARD',
        card: { type: 'hug', badge: 'SAME SPOT HUG', text: hug.text, saved: false },
      };
    }

    if (tile.type === 'sync') {
      return {
        eventType: 'SYNC',
        challenge: pickRandom(SYNC_CHALLENGES),
      };
    }

    if (tile.type === 'doodle') {
      return {
        eventType: 'DOODLE',
        prompt: pickRandom(DOODLE_PROMPTS),
      };
    }

    if (tile.type === 'mystery') {
      if (remainingSecretCards.length > 0) {
        const [first, ...rest] = remainingSecretCards;
        setRemainingSecretCards(rest);
        return {
          eventType: 'CARD',
          card: { type: 'mystery', badge: 'SECRET CARD ✍️', text: first, saved: false },
        };
      }
      const twist = pickRandom(MYSTERY_TWISTS);
      return {
        eventType: 'CARD',
        card: {
          type: 'mystery',
          badge: twist.title.toUpperCase(),
          text: twist.text,
          delta: twist.delta || 0,
          extraTurn: Boolean(twist.extraTurn),
          saved: false,
        },
      };
    }

    if (tile.type === 'hug') {
      const hug = pickRandom(HUG_CARDS);
      return {
        eventType: 'CARD',
        card: { type: 'hug', badge: 'VIRTUAL HUG', text: hug.text, saved: false },
      };
    }

    if (tile.type === 'dare') {
      const customDares = customCards.filter((c) => c.cardType === 'dare');
      if (customDares.length > 0 && Math.random() < 0.45) {
        const chosen = pickRandom(customDares);
        return {
          eventType: 'CARD',
          card: { type: 'dare', badge: 'OUR DECK • DARE', text: chosen.text, saved: false },
        };
      }
      const filtered = DARE_CARDS.filter((c) => selectedVibes.includes(c.vibe));
      const card = pickRandom(filtered, pickRandom(DARE_CARDS));
      return {
        eventType: 'CARD',
        card: { type: 'dare', badge: 'CUTE DARE', text: card.text, saved: false },
      };
    }

    const customTalks = customCards.filter((c) => c.cardType === 'talk');
    if (customTalks.length > 0 && Math.random() < 0.45) {
      const chosen = pickRandom(customTalks);
      return {
        eventType: 'CARD',
        card: { type: 'talk', badge: 'OUR DECK • TALK', text: chosen.text, saved: false },
      };
    }
    const filtered = TALK_CARDS.filter((c) => selectedVibes.includes(c.vibe));
    const card = pickRandom(filtered, pickRandom(TALK_CARDS));
    return {
      eventType: 'CARD',
      card: { type: 'talk', badge: 'HEART TALK', text: card.text, saved: false },
    };
  };

  const applyEvent = (evt) => {
    if (!evt) return;
    if (evt.eventType === 'WINNER') {
      playChime(muted);
      onCompleteDate?.();
      setWinner(evt.winner);
    } else if (evt.eventType === 'SYNC') {
      setSyncState({
        challenge: evt.challenge,
        p1Pick: null,
        p2Pick: null,
        revealed: false,
      });
    } else if (evt.eventType === 'DOODLE') {
      setDoodleState({
        prompt: evt.prompt,
        resolved: false,
        won: false,
      });
    } else if (evt.eventType === 'CARD') {
      setActiveCard(evt.card);
    }
  };

  const animateRollAndMove = (activeTurn, rolled, targetPos, eventPayload) => {
    playPop(muted, 460);
    setIsRolling(true);

    setTimeout(() => {
      setIsRolling(false);
      setDiceValue(rolled);
      setIsHopping(true);

      const startPos = positionsRef.current[activeTurn];
      let step = startPos;

      if (step >= targetPos) {
        setIsHopping(false);
        applyEvent(eventPayload);
        return;
      }

      const hopTimer = setInterval(() => {
        step += 1;
        playPop(muted, 540 + step * 12);
        setPositions((prev) => ({ ...prev, [activeTurn]: step }));
        if (step >= targetPos) {
          clearInterval(hopTimer);
          setIsHopping(false);
          setTimeout(() => applyEvent(eventPayload), 220);
        }
      }, 190);
    }, 520);
  };

  // Handle incoming Socket.IO game actions for synchronized 2-player gameplay
  useEffect(() => {
    if (!lastGameAction) return;
    const { type, payload } = lastGameAction;

    if (type === 'ROLL') {
      setRollsCount((c) => c + 1);
      animateRollAndMove(payload.turn, payload.rolled, payload.targetPos, payload.eventPayload);
    } else if (type === 'CARD_DONE') {
      playChime(muted);
      if (payload.delta) {
        setPositions((prev) => ({
          ...prev,
          [payload.turn]: Math.max(1, Math.min(28, prev[payload.turn] + payload.delta)),
        }));
      }
      setActiveCard(null);
      if (!payload.extraTurn) {
        setTurn(payload.nextTurn);
      }
    } else if (type === 'CARD_SKIP') {
      playPop(muted, 330);
      setPositions((prev) => ({
        ...prev,
        [payload.turn]: Math.max(1, prev[payload.turn] - 1),
      }));
      setActiveCard(null);
      setTurn(payload.nextTurn);
    } else if (type === 'SYNC_PICK') {
      playPop(muted, 600);
      setSyncState((prev) => {
        if (!prev) return prev;
        const updated = { ...prev, [payload.playerKey]: payload.option };
        if (updated.p1Pick && updated.p2Pick) {
          setTimeout(() => {
            playChime(muted);
            setSyncState((curr) => (curr ? { ...curr, revealed: true } : null));
          }, 350);
        }
        return updated;
      });
    } else if (type === 'SYNC_FINISH') {
      setSyncStats((s) => ({
        matched: s.matched + (payload.matched ? 1 : 0),
        total: s.total + 1,
      }));
      if (payload.matched) {
        setPositions((prev) => ({
          p1: Math.min(28, prev.p1 + 2),
          p2: Math.min(28, prev.p2 + 2),
        }));
      }
      setSyncState(null);
      setTurn(payload.nextTurn);
    } else if (type === 'HEART_NUDGE') {
      spawnFloatingEmoji(payload?.emoji || '❤️');
    } else if (type === 'CHAT_MSG') {
      playPop(muted, 580);
      setChatMessages((prev) => [...prev, payload]);
      if (!chatOpen && payload.senderRole !== myRole) {
        setUnreadCount((c) => c + 1);
      }
    } else if (type === 'DOODLE_STROKE') {
      if (lastGameAction.from !== roomCall?.mySocketId) {
        setIncomingStroke({ ...payload, _t: Date.now() + Math.random() });
      }
    } else if (type === 'DOODLE_CLEAR') {
      if (lastGameAction.from !== roomCall?.mySocketId) {
        setClearSignal((c) => c + 1);
      }
    } else if (type === 'DOODLE_GUESS') {
      setDoodleState((prev) =>
        prev ? { ...prev, resolved: true, won: Boolean(payload.won) } : null
      );
    } else if (type === 'DOODLE_FINISH') {
      if (payload.won) {
        setPositions((prev) => ({
          p1: Math.min(28, prev.p1 + 2),
          p2: Math.min(28, prev.p2 + 2),
        }));
      }
      setDoodleState(null);
      setTurn(payload.nextTurn);
    } else if (type === 'PLAY_AGAIN') {
      playChime(muted);
      setPositions({ p1: 1, p2: 1 });
      setTurn('p1');
      setRollsCount(0);
      setSyncStats({ matched: 0, total: 0 });
      setWinner(null);
      setActiveCard(null);
      setSyncState(null);
      setDoodleState(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lastGameAction]);

  const dispatchAction = (type, payload) => {
    if (isMultiplayer && roomCall?.emitGameAction) {
      roomCall.emitGameAction(type, payload);
    } else {
      // Local fallback if testing solo
      if (type === 'ROLL') {
        setRollsCount((c) => c + 1);
        animateRollAndMove(payload.turn, payload.rolled, payload.targetPos, payload.eventPayload);
      } else if (type === 'CARD_DONE') {
        playChime(muted);
        if (payload.delta) {
          setPositions((prev) => ({
            ...prev,
            [payload.turn]: Math.max(1, Math.min(28, prev[payload.turn] + payload.delta)),
          }));
        }
        setActiveCard(null);
        if (!payload.extraTurn) setTurn(payload.nextTurn);
      } else if (type === 'CARD_SKIP') {
        playPop(muted, 330);
        setPositions((prev) => ({
          ...prev,
          [payload.turn]: Math.max(1, prev[payload.turn] - 1),
        }));
        setActiveCard(null);
        setTurn(payload.nextTurn);
      } else if (type === 'SYNC_PICK') {
        playPop(muted, 600);
        setSyncState((prev) => {
          if (!prev) return prev;
          const updated = { ...prev, [payload.playerKey]: payload.option };
          if (updated.p1Pick && updated.p2Pick) {
            setTimeout(() => {
              playChime(muted);
              setSyncState((curr) => (curr ? { ...curr, revealed: true } : null));
            }, 350);
          }
          return updated;
        });
      } else if (type === 'SYNC_FINISH') {
        setSyncStats((s) => ({
          matched: s.matched + (payload.matched ? 1 : 0),
          total: s.total + 1,
        }));
        if (payload.matched) {
          setPositions((prev) => ({
            p1: Math.min(28, prev.p1 + 2),
            p2: Math.min(28, prev.p2 + 2),
          }));
        }
        setSyncState(null);
        setTurn(payload.nextTurn);
      } else if (type === 'HEART_NUDGE') {
        spawnFloatingEmoji(payload?.emoji || '❤️');
      } else if (type === 'CHAT_MSG') {
        playPop(muted, 580);
        setChatMessages((prev) => [...prev, payload]);
      } else if (type === 'DOODLE_GUESS') {
        setDoodleState((prev) =>
          prev ? { ...prev, resolved: true, won: Boolean(payload.won) } : null
        );
      } else if (type === 'DOODLE_FINISH') {
        if (payload.won) {
          setPositions((prev) => ({
            p1: Math.min(28, prev.p1 + 2),
            p2: Math.min(28, prev.p2 + 2),
          }));
        }
        setDoodleState(null);
        setTurn(payload.nextTurn);
      } else if (type === 'PLAY_AGAIN') {
        playChime(muted);
        setPositions({ p1: 1, p2: 1 });
        setTurn('p1');
        setRollsCount(0);
        setSyncStats({ matched: 0, total: 0 });
        setWinner(null);
        setActiveCard(null);
        setSyncState(null);
      }
    }
  };

  const handleRollDice = () => {
    if (!isMyTurn || isRolling || isHopping || activeCard || syncState || doodleState || winner) return;
    const rolled = Math.floor(Math.random() * 6) + 1;
    const targetPos = Math.min(28, positions[turn] + rolled);
    const eventPayload = buildTileEvent(targetPos, turn);
    dispatchAction('ROLL', { turn, rolled, targetPos, eventPayload });
  };

  const handleCardDone = () => {
    if (!activeCard || !isMyTurn) return;
    const nextTurn = turn === 'p1' ? 'p2' : 'p1';
    dispatchAction('CARD_DONE', {
      turn,
      delta: activeCard.delta || 0,
      extraTurn: Boolean(activeCard.extraTurn),
      nextTurn,
    });
  };

  const handleCardSkip = () => {
    if (!activeCard || !isMyTurn) return;
    const nextTurn = turn === 'p1' ? 'p2' : 'p1';
    dispatchAction('CARD_SKIP', { turn, nextTurn });
  };

  const handleSaveCard = () => {
    if (!activeCard || activeCard.saved) return;
    playPop(muted, 700);
    setSavedMemories((prev) => [
      ...prev,
      { badge: activeCard.badge, text: activeCard.text },
    ]);
    onSaveMemory?.({ badge: activeCard.badge, text: activeCard.text });
    setActiveCard((prev) => (prev ? { ...prev, saved: true } : null));
  };

  const handleSyncPick = (option) => {
    if (!syncState || syncState.revealed) return;
    const pickerKey = isMultiplayer
      ? myRole
      : !syncState.p1Pick
      ? 'p1'
      : 'p2';
    const field = pickerKey === 'p1' ? 'p1Pick' : 'p2Pick';
    if (syncState[field]) return;
    dispatchAction('SYNC_PICK', { playerKey: field, option });
  };

  const handleSyncFinish = () => {
    if (!syncState) return;
    const matched = syncState.p1Pick === syncState.p2Pick;
    const nextTurn = turn === 'p1' ? 'p2' : 'p1';
    dispatchAction('SYNC_FINISH', { matched, nextTurn });
  };

  const mySyncField = myRole === 'p1' ? 'p1Pick' : 'p2Pick';
  const partnerSyncField = myRole === 'p1' ? 'p2Pick' : 'p1Pick';

  const handleSendChat = (e) => {
    e.preventDefault();
    const text = chatDraft.trim();
    if (!text) return;
    const myInfo = myRole === 'p1' ? p1Info : p2Info;
    const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    dispatchAction('CHAT_MSG', {
      id: Date.now(),
      senderRole: myRole,
      senderName: myInfo.name,
      text,
      time,
    });
    setChatDraft('');
  };

  if (winner) {
    return (
      <DateRecapScreen
        winner={winner}
        p1Info={p1Info}
        p2Info={p2Info}
        positions={positions}
        rollsCount={rollsCount}
        syncStats={syncStats}
        savedMemories={savedMemories}
        muted={muted}
        onPlayAgain={() => dispatchAction('PLAY_AGAIN', {})}
        onOpenMemoryJar={() => onOpenMemoryJar?.()}
        onGoHome={() => onGoHome?.()}
      />
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="relative flex flex-col justify-between min-h-dvh px-4 pt-4 pb-5 select-none"
    >
      {/* Floating Hearts Overlay */}
      <div className="pointer-events-none fixed inset-0 z-40 overflow-hidden">
        {floatingHearts.map((h) => (
          <motion.div
            key={h.id}
            initial={{ y: '85vh', opacity: 0, scale: 0.6 }}
            animate={{ y: '15vh', opacity: [0, 1, 1, 0], scale: [0.8, 1.3, 1] }}
            transition={{ duration: 1.5, delay: h.delay }}
            style={{ left: `${h.x}%` }}
            className="absolute text-2xl"
          >
            {h.emoji || '❤️'}
          </motion.div>
        ))}
      </div>

      {/* Top HUD Bar */}
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => {
            playPop(muted, 420);
            onExitToLobby();
          }}
          aria-label="Back to Lobby"
          className="glass-pill w-9 h-9 rounded-full flex items-center justify-center text-white/80 hover:text-white cursor-pointer shrink-0"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>

        {/* Player 1 (Host) */}
        <div className="flex items-center gap-1.5">
          <div className="relative">
            {turn === 'p1' && (
              <motion.span
                animate={{ scale: [1, 1.18, 1], opacity: [0.7, 0.2, 0.7] }}
                transition={{ duration: 1.4, repeat: Infinity }}
                className="absolute -inset-1 rounded-full bg-[#FF6B8B] blur-sm pointer-events-none"
              />
            )}
            <div
              className={`relative w-10 h-10 rounded-full overflow-hidden bg-[#1c1635] border transition-all ${
                p1Speaking
                  ? 'ring-2 ring-emerald-400 shadow-[0_0_18px_rgba(52,211,153,0.8)] scale-110'
                  : turn === 'p1'
                  ? 'ring-2 ring-[#FF6B8B] shadow-[0_0_18px_rgba(255,107,139,0.75)] scale-110'
                  : 'border-white/15 opacity-55'
              }`}
            >
              <AnimalAvatar id={p1Info.avatar} avatarUrl={p1Info.avatarUrl} size="md" />
            </div>
            {p1Speaking && (
              <span className="absolute -bottom-1 -right-1 z-10">
                <SpeakingBars />
              </span>
            )}
          </div>
          <div className="flex flex-col leading-tight">
            <span className={`text-xs font-semibold max-w-[52px] truncate ${turn === 'p1' ? 'text-white' : 'text-white/55'}`}>
              {p1Info.name}
            </span>
            {turn === 'p1' && (
              <span className="text-[9px] font-bold uppercase tracking-wider text-[#FF6B8B]">
                Turn
              </span>
            )}
          </div>
        </div>

        {/* Center Progress + Heart Nudge */}
        <div className="flex items-center gap-1.5">
          <div className="px-3 py-1 rounded-full bg-gradient-to-r from-[#FF6B8B]/80 to-[#FF8E72]/80 border border-white/25 text-xs font-display font-bold text-white shadow-md">
            {currentProgress}/28
          </div>
          <motion.button
            whileTap={{ scale: 0.85 }}
            type="button"
            onClick={() => dispatchAction('HEART_NUDGE', {})}
            aria-label="Send Heart Nudge"
            className="w-8 h-8 rounded-full bg-[#FF6B8B]/25 border border-[#FF6B8B]/60 flex items-center justify-center text-[#FF6B8B] shadow-[0_0_14px_rgba(255,107,139,0.45)] cursor-pointer"
          >
            <Heart className="w-4 h-4 fill-current" />
          </motion.button>
        </div>

        {/* Player 2 (Partner) */}
        <div className="flex items-center gap-1.5">
          <div className="flex flex-col items-end leading-tight">
            <span className={`text-xs font-semibold max-w-[52px] truncate ${turn === 'p2' ? 'text-white' : 'text-white/55'}`}>
              {p2Info.name}
            </span>
            {turn === 'p2' && (
              <span className="text-[9px] font-bold uppercase tracking-wider text-[#FFD166]">
                Turn
              </span>
            )}
          </div>
          <div className="relative">
            {turn === 'p2' && (
              <motion.span
                animate={{ scale: [1, 1.18, 1], opacity: [0.7, 0.2, 0.7] }}
                transition={{ duration: 1.4, repeat: Infinity }}
                className="absolute -inset-1 rounded-full bg-[#FFD166] blur-sm pointer-events-none"
              />
            )}
            <div
              className={`relative w-10 h-10 rounded-full overflow-hidden bg-[#1c1635] border transition-all ${
                p2Speaking
                  ? 'ring-2 ring-emerald-400 shadow-[0_0_18px_rgba(52,211,153,0.8)] scale-110'
                  : turn === 'p2'
                  ? 'ring-2 ring-[#FFD166] shadow-[0_0_18px_rgba(255,209,102,0.75)] scale-110'
                  : 'border-white/15 opacity-55'
              }`}
            >
              <AnimalAvatar id={p2Info.avatar} avatarUrl={p2Info.avatarUrl} size="md" />
            </div>
            {p2Speaking && (
              <span className="absolute -bottom-1 -left-1 z-10">
                <SpeakingBars />
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => {
              playPop(muted, 620);
              setMusicOn?.(!musicOn);
            }}
            aria-label="Toggle cozy music"
            title="Cozy Lo-Fi Music"
            className={`glass-pill w-8 h-8 rounded-full flex items-center justify-center transition cursor-pointer ${
              musicOn ? 'text-[#FF9EBB] ring-1 ring-[#FF6B8B]/60 shadow-[0_0_12px_rgba(255,107,139,0.45)]' : 'text-white/60'
            }`}
          >
            <Music className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setMuted(!muted)}
            aria-label="Toggle sound"
            className="glass-pill w-8 h-8 rounded-full flex items-center justify-center text-white/80 cursor-pointer"
          >
            {muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5 text-[#FFD166]" />}
          </button>
        </div>
      </div>

      {/* Blind 1v1 Safety & Photo Reveal Bar */}
      {blindMatch && (
        <div className="mt-2 glass-card rounded-2xl px-3 py-2 flex items-center justify-between gap-2 border-[#8B5CF6]/40">
          <div className="flex items-center gap-2 min-w-0">
            <span
              className={`text-[10px] font-bold px-2 py-0.5 rounded-full border shrink-0 ${
                (blindMatch.partner?.blockCount || 0) === 0
                  ? 'bg-emerald-400/15 text-emerald-300 border-emerald-400/30'
                  : 'bg-[#FF6B8B]/25 text-[#FF9EBB] border-[#FF6B8B]/50'
              }`}
            >
              {(blindMatch.partner?.blockCount || 0) === 0
                ? '🛡️ 0 Blocks'
                : `⚠️ ${blindMatch.partner.blockCount} Blocks`}
            </span>

            {!blindMatch.revealedData && (
              <button
                type="button"
                disabled={votedReveal}
                onClick={() => {
                  playChime(muted);
                  setVotedReveal(true);
                  onVoteReveal?.();
                }}
                className="px-2.5 py-1 rounded-full bg-gradient-to-r from-[#FF6B8B] to-[#FFD166] text-[#161129] text-[10px] font-display font-bold flex items-center gap-1 cursor-pointer disabled:opacity-65"
              >
                <Eye className="w-3 h-3" />
                <span>
                  {votedReveal
                    ? `Voted (${blindMatch.revealCount}/2)`
                    : `Reveal Photo (${blindMatch.revealCount}/2)`}
                </span>
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => {
              playPop(muted, 320);
              onBlockAndExit?.(blindMatch.partner?.userId);
            }}
            className="px-2.5 py-1 rounded-full bg-[#FF6B8B]/20 border border-[#FF6B8B]/50 text-[#FF9EBB] text-[10px] font-bold flex items-center gap-1 hover:bg-[#FF6B8B]/35 transition cursor-pointer shrink-0"
          >
            <ShieldAlert className="w-3 h-3" />
            <span>Block</span>
          </button>
        </div>
      )}

      {/* Prominent Glowing Turn Banner */}
      <motion.div
        key={turn}
        initial={{ scale: 0.92, opacity: 0.6 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 320, damping: 22 }}
        className={`mt-2.5 px-3.5 py-2 rounded-2xl border flex items-center justify-center gap-2.5 backdrop-blur-xl ${
          turn === 'p1'
            ? 'bg-[#FF6B8B]/18 border-[#FF6B8B]/55 shadow-[0_0_20px_rgba(255,107,139,0.28)]'
            : 'bg-[#FFD166]/18 border-[#FFD166]/55 shadow-[0_0_20px_rgba(255,209,102,0.28)]'
        }`}
      >
        <div className="w-6 h-6 rounded-full overflow-hidden ring-1 ring-white/40 shrink-0">
          <AnimalAvatar id={turn === 'p1' ? p1Info.avatar : p2Info.avatar} size="sm" />
        </div>
        <span className="font-display text-sm font-bold text-white tracking-wide">
          {isMyTurn ? "Your Turn!" : `${activePlayerName}'s Turn`}
        </span>
        <span
          className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${
            turn === 'p1' ? 'bg-[#FF6B8B] text-white' : 'bg-[#FFD166] text-[#161129]'
          }`}
        >
          {isMyTurn ? 'Roll Now' : 'Waiting'}
        </span>
      </motion.div>

      {/* Live Voice & Video Bar */}
      {roomCall && (
        <div className="mt-2">
          <VideoCallBar
            localStream={roomCall.localStream}
            remoteStream={roomCall.remoteStream}
            micEnabled={roomCall.micEnabled}
            camEnabled={roomCall.camEnabled}
            onToggleMic={roomCall.toggleMic}
            onToggleCam={roomCall.toggleCam}
            playerName={playerName}
            playerAvatar={selectedAvatar}
            partnerName={fallbackPartnerName}
            partnerAvatar={fallbackPartnerAvatar}
            mediaError={roomCall.mediaError}
          />
        </div>
      )}

      {/* 28-Tile S-Shaped Game Board */}
      <div className="glass-card rounded-[28px] p-3 my-2.5 space-y-2">
        {visualRows.map((row, rIdx) => (
          <div key={rIdx} className="grid grid-cols-4 gap-2">
            {row.map((tile) => {
              const style = TILE_STYLES[tile.type];
              const IconComp = style.Icon;
              const p1Here = positions.p1 === tile.id;
              const p2Here = positions.p2 === tile.id;
              const activeHere = (turn === 'p1' && p1Here) || (turn === 'p2' && p2Here);
              const isFinish = tile.type === 'finish';

              return (
                <motion.div
                  key={tile.id}
                  animate={
                    activeHere && isHopping
                      ? { scale: [1, 1.12, 1], boxShadow: '0 0 22px rgba(255,255,255,0.6)' }
                      : isFinish
                      ? { scale: [1, 1.04, 1] }
                      : { scale: 1 }
                  }
                  transition={
                    isFinish && !isHopping
                      ? { duration: 2.2, repeat: Infinity, ease: 'easeInOut' }
                      : { duration: 0.22 }
                  }
                  className={`relative h-13 rounded-2xl bg-gradient-to-br ${style.bg} border flex items-center justify-center transition-transform ${
                    activeHere ? 'ring-2 ring-white/80' : ''
                  }`}
                >
                  <span className="absolute top-1 left-1.5 text-[9px] font-bold text-black/45">
                    {tile.id}
                  </span>

                  <IconComp className={`w-5 h-5 ${style.iconColor} opacity-85`} />

                  {(p1Here || p2Here) && (
                    <div className="absolute inset-0 flex items-center justify-center gap-0.5 pointer-events-none">
                      {p1Here && (
                        <motion.div
                          layoutId="token-p1"
                          animate={
                            isHopping && turn === 'p1'
                              ? { y: [0, -10, 0], scale: [1, 1.18, 1] }
                              : turn === 'p1'
                              ? { y: [0, -3, 0] }
                              : { y: 0 }
                          }
                          transition={
                            isHopping && turn === 'p1'
                              ? { duration: 0.18 }
                              : { duration: 1.6, repeat: Infinity, ease: 'easeInOut' }
                          }
                          className="w-9 h-9 rounded-full overflow-hidden ring-2 ring-white shadow-[0_4px_14px_rgba(0,0,0,0.6)] bg-[#1c1635]"
                        >
                          <AnimalAvatar id={p1Info.avatar} avatarUrl={p1Info.avatarUrl} size="sm" />
                        </motion.div>
                      )}
                      {p2Here && (
                        <motion.div
                          layoutId="token-p2"
                          animate={
                            isHopping && turn === 'p2'
                              ? { y: [0, -10, 0], scale: [1, 1.18, 1] }
                              : turn === 'p2'
                              ? { y: [0, -3, 0] }
                              : { y: 0 }
                          }
                          transition={
                            isHopping && turn === 'p2'
                              ? { duration: 0.18 }
                              : { duration: 1.6, repeat: Infinity, ease: 'easeInOut' }
                          }
                          className="w-9 h-9 rounded-full overflow-hidden ring-2 ring-[#FFD166] shadow-[0_4px_14px_rgba(0,0,0,0.6)] bg-[#1c1635]"
                        >
                          <AnimalAvatar id={p2Info.avatar} avatarUrl={p2Info.avatarUrl} size="sm" />
                        </motion.div>
                      )}
                    </div>
                  )}
                </motion.div>
              );
            })}
          </div>
        ))}
      </div>

      {/* Quick Emoji Reactions Bar */}
      <div className="flex items-center justify-between gap-1.5 mb-2">
        <div className="flex items-center gap-1.5 glass-pill px-2.5 py-1 rounded-full">
          {['❤️', '😘', '😂', '🔥', '🥺'].map((em) => (
            <motion.button
              key={em}
              whileTap={{ scale: 1.35 }}
              type="button"
              onClick={() => dispatchAction('HEART_NUDGE', { emoji: em })}
              className="text-base leading-none px-1 py-0.5 hover:scale-125 transition cursor-pointer"
              aria-label={`Send ${em}`}
            >
              {em}
            </motion.button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => {
            playPop(muted, 560);
            setUnreadCount(0);
            setChatOpen(true);
          }}
          className="relative glass-pill px-3.5 py-1.5 rounded-full flex items-center gap-1.5 text-xs font-semibold text-white/90 hover:text-white cursor-pointer"
        >
          <MessageCircle className="w-3.5 h-3.5 text-[#FFD166]" />
          <span>Chat</span>
          {unreadCount > 0 && (
            <span className="px-1.5 py-0.5 rounded-full bg-[#FF6B8B] text-white text-[10px] font-bold leading-none">
              {unreadCount}
            </span>
          )}
        </button>
      </div>

      {/* Bottom Dock: Roll Dice + Saved Memories Counter */}
      <div className="flex items-center gap-2.5">
        <motion.button
          whileTap={isMyTurn ? { scale: 0.96 } : undefined}
          disabled={!isMyTurn || isRolling || isHopping}
          type="button"
          onClick={handleRollDice}
          className={`flex-1 py-3 px-5 rounded-full flex items-center justify-center gap-3 font-display font-bold text-base tracking-wide transition ${
            isMyTurn
              ? 'btn-primary-glow text-[#161129] cursor-pointer'
              : 'glass-pill text-white/50 cursor-not-allowed opacity-75'
          }`}
        >
          {isMyTurn ? (
            <>
              <DiceFace value={diceValue} rolling={isRolling} />
              <span>
                {isRolling
                  ? 'Rolling...'
                  : isHopping
                  ? 'Moving...'
                  : `${activePlayerName} • Roll Dice`}
              </span>
            </>
          ) : (
            <>
              <Lock className="w-4 h-4 text-white/45" />
              <span>
                {isRolling
                  ? `${activePlayerName} rolling...`
                  : isHopping
                  ? `${activePlayerName} moving...`
                  : `Waiting for ${activePlayerName}...`}
              </span>
            </>
          )}
        </motion.button>

        <div
          title="Saved Memories"
          className="glass-pill h-14 px-3.5 rounded-full flex items-center gap-1.5 text-xs font-semibold text-white/85 shrink-0"
        >
          <Bookmark className="w-4 h-4 text-[#FF6B8B]" />
          <span>{savedMemories.length}</span>
        </div>
      </div>

      {/* Card Pop-up Modal */}
      <AnimatePresence>
        {activeCard && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-[#0d081a]/75 backdrop-blur-md flex items-center justify-center p-5"
          >
            <motion.div
              initial={{ scale: 0.78, rotateY: 90, opacity: 0 }}
              animate={{ scale: 1, rotateY: 0, opacity: 1 }}
              exit={{ scale: 0.85, rotateY: -45, opacity: 0 }}
              transition={{ type: 'spring', stiffness: 260, damping: 20 }}
              className="w-full max-w-[330px] glass-card rounded-[32px] p-6 text-center shadow-[0_24px_60px_rgba(0,0,0,0.75)]"
            >
              <div className="flex items-center justify-center gap-2">
                <span className="text-[11px] font-semibold text-white/65">
                  For {activePlayerName}
                </span>
                <span
                  className={`inline-block px-3.5 py-1 rounded-full text-[11px] font-display font-bold tracking-wider uppercase text-white ${
                    TILE_STYLES[activeCard.type]?.badgeBg || 'bg-[#FF6B8B]'
                  }`}
                >
                  {activeCard.badge}
                </span>
              </div>

              <p className="font-display text-xl font-semibold text-white leading-snug my-7 px-1">
                {activeCard.text}
              </p>

              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={handleSaveCard}
                  className={`py-2.5 rounded-full glass-pill text-xs font-semibold flex items-center justify-center gap-1 cursor-pointer ${
                    activeCard.saved ? 'text-[#FF6B8B] border-[#FF6B8B]/50' : 'text-white/85'
                  }`}
                >
                  <Heart className={`w-3.5 h-3.5 ${activeCard.saved ? 'fill-current' : ''}`} />
                  <span>{activeCard.saved ? 'Saved' : 'Save'}</span>
                </button>

                <button
                  type="button"
                  disabled={!isMyTurn}
                  onClick={handleCardSkip}
                  className={`py-2.5 rounded-full glass-pill text-xs font-semibold ${
                    isMyTurn
                      ? 'text-white/75 hover:text-white cursor-pointer'
                      : 'text-white/30 cursor-not-allowed'
                  }`}
                >
                  Skip -1
                </button>

                <button
                  type="button"
                  disabled={!isMyTurn}
                  onClick={handleCardDone}
                  className={`py-2.5 rounded-full text-xs font-display font-bold flex items-center justify-center gap-1 ${
                    isMyTurn
                      ? 'bg-gradient-to-r from-emerald-400 to-teal-400 text-[#0b2922] shadow-[0_0_18px_rgba(52,211,153,0.45)] cursor-pointer'
                      : 'glass-pill text-white/35 cursor-not-allowed'
                  }`}
                >
                  <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                  <span>{isMyTurn ? 'Done' : 'Wait'}</span>
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Sync Challenge Modal */}
      <AnimatePresence>
        {syncState && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-[#0d081a]/80 backdrop-blur-md flex items-center justify-center p-5"
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="w-full max-w-[340px] glass-card rounded-[32px] p-6 text-center"
            >
              <span className="inline-block px-4 py-1 rounded-full bg-[#FFD166] text-[#161129] text-[11px] font-display font-bold tracking-wider uppercase">
                ⚡ SYNC CHALLENGE
              </span>

              <p className="font-display text-lg font-semibold text-white mt-4 mb-5">
                {syncState.challenge.question}
              </p>

              {!syncState.revealed ? (
                <div className="space-y-3">
                  {isMultiplayer ? (
                    <p className="text-xs text-[#FF9EBB] font-medium">
                      {syncState[mySyncField]
                        ? 'Locked! Waiting for partner to pick... 🔒'
                        : 'Secretly pick your answer:'}
                    </p>
                  ) : (
                    <p className="text-xs text-[#FF9EBB] font-medium">
                      {!syncState.p1Pick
                        ? `${p1Info.name}, secretly pick your answer:`
                        : `${p2Info.name}, now pick your answer:`}
                    </p>
                  )}

                  <div className="grid grid-cols-2 gap-2">
                    {syncState.challenge.options.map((opt) => {
                      const pickedThis = isMultiplayer && syncState[mySyncField] === opt;
                      return (
                        <button
                          key={opt}
                          type="button"
                          disabled={isMultiplayer && Boolean(syncState[mySyncField])}
                          onClick={() => handleSyncPick(opt)}
                          className={`py-2.5 px-3 rounded-2xl text-xs font-semibold transition ${
                            pickedThis
                              ? 'bg-[#FF6B8B]/35 border border-[#FF6B8B] text-white'
                              : 'glass-pill text-white hover:border-[#FFD166]/60 cursor-pointer disabled:opacity-50'
                          }`}
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>

                  {isMultiplayer && syncState[partnerSyncField] && (
                    <p className="text-[11px] text-emerald-300">
                      Partner has locked their answer! 🔒
                    </p>
                  )}
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-2.5">
                    <div className="glass-card rounded-2xl p-3">
                      <p className="text-[11px] text-white/55">{p1Info.name}</p>
                      <p className="text-sm font-semibold text-white mt-1">{syncState.p1Pick}</p>
                    </div>
                    <div className="glass-card rounded-2xl p-3">
                      <p className="text-[11px] text-white/55">{p2Info.name}</p>
                      <p className="text-sm font-semibold text-white mt-1">{syncState.p2Pick}</p>
                    </div>
                  </div>

                  <p className="font-display text-base font-bold text-[#FFD166]">
                    {syncState.p1Pick === syncState.p2Pick
                      ? 'Same Brain! Both get +2 Steps! 🎉'
                      : 'Close! Different vibes this time 😄'}
                  </p>

                  <button
                    type="button"
                    onClick={handleSyncFinish}
                    className="w-full py-3 rounded-full btn-primary-glow text-[#161129] font-display font-bold text-sm cursor-pointer"
                  >
                    Continue
                  </button>
                </div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Winner Crown Modal */}
      <AnimatePresence>
        {winner && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-[#0d081a]/85 backdrop-blur-md flex items-center justify-center p-5"
          >
            <motion.div
              initial={{ scale: 0.85, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="w-full max-w-[340px] glass-card rounded-[32px] p-6 text-center"
            >
              <div className="w-20 h-20 mx-auto rounded-full overflow-hidden ring-4 ring-[#FFD166] shadow-[0_0_30px_rgba(255,209,102,0.6)]">
                <AnimalAvatar id={winner.avatar} size="lg" />
              </div>

              <h2 className="font-display text-2xl font-bold text-[#FFD166] mt-4">
                👑 {winner.name} Wins!
              </h2>
              <p className="text-xs text-white/60 mt-1">
                Saved Memories tonight: {savedMemories.length} ❤️
              </p>

              <div className="glass-card rounded-2xl p-4 my-5">
                <p className="text-[11px] uppercase tracking-wider text-[#FF9EBB] font-semibold">
                  Winner&apos;s Date Wish
                </p>
                <p className="text-sm font-medium text-white mt-1.5">{winner.wish}</p>
              </div>

              <div className="space-y-2.5">
                <button
                  type="button"
                  onClick={() => dispatchAction('PLAY_AGAIN', {})}
                  className="w-full py-3 rounded-full btn-primary-glow text-[#161129] font-display font-bold text-sm flex items-center justify-center gap-2 cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Play Again</span>
                </button>
                <button
                  type="button"
                  onClick={onExitToLobby}
                  className="w-full py-2.5 rounded-full glass-pill text-xs font-semibold text-white/80 cursor-pointer"
                >
                  Back to Lobby
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
      {/* 30-Sec Doodle Mini-Game Modal */}
      <AnimatePresence>
        {doodleState && (
          <DoodleMiniGame
            doodleState={doodleState}
            isDrawer={!isMultiplayer || turn === myRole}
            isMultiplayer={isMultiplayer}
            drawerName={activePlayerName}
            guesserName={turn === 'p1' ? p2Info.name : p1Info.name}
            incomingStroke={incomingStroke}
            clearSignal={clearSignal}
            muted={muted}
            onStroke={(stroke) => {
              if (isMultiplayer) roomCall?.emitGameAction?.('DOODLE_STROKE', stroke);
            }}
            onClear={() => {
              if (isMultiplayer) roomCall?.emitGameAction?.('DOODLE_CLEAR', {});
            }}
            onGuess={(opt) => {
              const won = opt === doodleState.prompt.word;
              dispatchAction('DOODLE_GUESS', { won });
            }}
            onFinish={() => {
              const nextTurn = turn === 'p1' ? 'p2' : 'p1';
              dispatchAction('DOODLE_FINISH', { won: doodleState.won, nextTurn });
            }}
          />
        )}
      </AnimatePresence>

      {/* Blind Match Photo Reveal Celebration Modal */}
      <AnimatePresence>
        {blindMatch?.revealedData && !revealClosed && (() => {
          const other =
            myRole === 'p1' ? blindMatch.revealedData.p2 : blindMatch.revealedData.p1;
          return (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-5"
            >
              <motion.div
                initial={{ scale: 0.85, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                className="w-full max-w-[330px] glass-card bg-[#1e1738]/95 rounded-3xl p-6 text-center space-y-4"
              >
                <span className="inline-block px-3.5 py-1 rounded-full bg-[#FFD166] text-[#161129] text-[11px] font-display font-bold uppercase">
                  💖 Photos Revealed!
                </span>
                <div className="w-24 h-24 mx-auto rounded-full overflow-hidden ring-4 ring-[#FF6B8B] shadow-[0_0_28px_rgba(255,107,139,0.6)]">
                  <AnimalAvatar id={other.avatar} avatarUrl={other.avatarUrl} size="lg" />
                </div>
                <div>
                  <h3 className="font-display text-xl font-bold text-white">{other.name}</h3>
                  <p className="text-xs text-white/60 mt-0.5">
                    You both voted to reveal! Want to keep playing together?
                  </p>
                </div>
                <div className="space-y-2">
                  {other.userId && (
                    <button
                      type="button"
                      onClick={() => {
                        playChime(muted);
                        onSendPartnerRequestFromMatch?.(other.userId);
                        setRevealClosed(true);
                      }}
                      className="w-full py-3 rounded-full btn-primary-glow text-[#161129] font-display font-bold text-sm cursor-pointer"
                    >
                      Keep Playing Together ❤️
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setRevealClosed(true)}
                    className="w-full py-2.5 rounded-full glass-pill text-xs font-semibold text-white/80 cursor-pointer"
                  >
                    Continue Game
                  </button>
                </div>
              </motion.div>
            </motion.div>
          );
        })()}
      </AnimatePresence>

      {/* Mini In-Game Chat Drawer */}
      <AnimatePresence>
        {chatOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-end justify-center p-3 sm:items-center"
          >
            <motion.div
              initial={{ y: 40, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 40, opacity: 0 }}
              className="w-full max-w-[360px] glass-card bg-[#1a1333]/95 rounded-[28px] p-4 shadow-2xl flex flex-col max-h-[65vh]"
            >
              <div className="flex items-center justify-between pb-2.5 border-b border-white/10">
                <div className="flex items-center gap-2">
                  <MessageCircle className="w-4 h-4 text-[#FFD166]" />
                  <h3 className="font-display text-sm font-bold text-white">
                    Date Night Mini Chat
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setChatOpen(false)}
                  className="w-7 h-7 rounded-full bg-white/8 flex items-center justify-center text-white/60 hover:text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto py-3 space-y-2 min-h-[160px]">
                {chatMessages.length === 0 ? (
                  <p className="text-xs text-white/45 text-center my-10">
                    Say something sweet to your partner... 💬
                  </p>
                ) : (
                  chatMessages.map((msg) => {
                    const isMine = msg.senderRole === myRole;
                    return (
                      <div
                        key={msg.id}
                        className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
                      >
                        <div
                          className={`max-w-[80%] rounded-2xl px-3 py-2 text-xs ${
                            isMine
                              ? 'bg-[#FF6B8B]/30 border border-[#FF6B8B]/45 text-white'
                              : 'glass-card text-white/90'
                          }`}
                        >
                          <p className="font-medium leading-snug">{msg.text}</p>
                        </div>
                        <span className="text-[9px] text-white/40 mt-0.5 px-1">
                          {msg.senderName} • {msg.time}
                        </span>
                      </div>
                    );
                  })
                )}
              </div>

              <form onSubmit={handleSendChat} className="flex items-center gap-2 pt-2 border-t border-white/10">
                <input
                  type="text"
                  autoFocus
                  value={chatDraft}
                  onChange={(e) => setChatDraft(e.target.value)}
                  placeholder="Type a message..."
                  className="flex-1 bg-[#110c21]/65 border border-white/15 rounded-full px-3.5 py-2 text-xs text-white placeholder:text-white/35 focus:outline-none focus:border-[#FF6B8B]"
                />
                <button
                  type="submit"
                  aria-label="Send message"
                  className="w-9 h-9 rounded-full btn-primary-glow flex items-center justify-center text-[#161129] cursor-pointer shrink-0"
                >
                  <Send className="w-4 h-4" />
                </button>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
