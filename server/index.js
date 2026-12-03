import express from 'express';
import http from 'http';
import { Server } from 'socket.io';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { initDb, getPool } from './db.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(__dirname, '.env') });

const DEFAULT_ORIGINS = [
  'https://labourdnhdd.in',
  'https://www.labourdnhdd.in',
  'https://date-night-board.onrender.com',
  'capacitor://localhost',
  'http://localhost',
  'https://localhost',
  'http://localhost:5173',
  'http://127.0.0.1:5173',
];
const ENV_ORIGINS = (process.env.CORS_ORIGIN || '')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);
const ALLOWED_ORIGINS = new Set([...DEFAULT_ORIGINS, ...ENV_ORIGINS]);

function corsOriginCheck(origin, callback) {
  if (
    !origin ||
    ALLOWED_ORIGINS.has(origin) ||
    /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origin)
  ) {
    return callback(null, true);
  }
  return callback(new Error('Origin not allowed by CORS'));
}

const app = express();
const httpServer = http.createServer(app);
const io = new Server(httpServer, {
  cors: { origin: corsOriginCheck, credentials: true },
});

// In-memory room membership & secret cards for WebRTC & multiplayer sync
const rooms = new Map(); // roomCode -> { players: Map(socketId -> { id, name, avatar, role }), secretCards: [] }

function emitRoomPlayers(roomCode) {
  const room = rooms.get(roomCode);
  const list = room ? Array.from(room.players.values()) : [];
  io.to(roomCode).emit('room:players', list);
}

// Matchmaking queue for Random 1v1 Blind Vibe Match
const matchQueue = []; // { socketId, userId, name, avatar, avatarUrl, gender, lookingFor, blockCount }

function isGenderCompatible(a, b) {
  const aWantsB = a.lookingFor === 'any' || b.gender === 'unspecified' || a.lookingFor === b.gender;
  const bWantsA = b.lookingFor === 'any' || a.gender === 'unspecified' || b.gender === a.lookingFor;
  return aWantsB && bWantsA;
}

io.on('connection', (socket) => {
  socket.on('user:join', ({ userId }) => {
    if (!userId) return;
    socket.join(`user:${userId}`);
  });

  socket.on('match:find', async (profile) => {
    // Remove if already in queue
    const existingIdx = matchQueue.findIndex((q) => q.socketId === socket.id);
    if (existingIdx !== -1) matchQueue.splice(existingIdx, 1);

    const seeker = {
      socketId: socket.id,
      userId: profile?.userId || null,
      name: profile?.name || 'Player',
      avatar: profile?.avatar || 'bear',
      avatarUrl: profile?.avatarUrl || null,
      gender: profile?.gender || 'unspecified',
      lookingFor: profile?.lookingFor || 'any',
      blockCount: Number(profile?.blockCount || 0),
    };

    // Check blocked users in DB if signed in
    let blockedIds = new Set();
    if (seeker.userId) {
      try {
        const pool = getPool();
        const [bRows] = await pool.query(
          'SELECT blocker_id, blocked_id FROM user_blocks WHERE blocker_id = ? OR blocked_id = ?',
          [seeker.userId, seeker.userId]
        );
        bRows.forEach((r) => {
          blockedIds.add(Number(r.blocker_id));
          blockedIds.add(Number(r.blocked_id));
        });
        blockedIds.delete(Number(seeker.userId));
      } catch {
        // Ignore if DB unavailable
      }
    }

    const matchIdx = matchQueue.findIndex((cand) => {
      if (cand.socketId === socket.id) return false;
      if (seeker.userId && cand.userId && Number(seeker.userId) === Number(cand.userId)) return false;
      if (cand.userId && blockedIds.has(Number(cand.userId))) return false;
      return isGenderCompatible(seeker, cand);
    });

    if (matchIdx === -1) {
      matchQueue.push(seeker);
      socket.emit('match:waiting');
      return;
    }

    const partner = matchQueue.splice(matchIdx, 1)[0];
    const roomCode = `B${Math.floor(100 + Math.random() * 900)}`;

    // Create blind match room (no real photo revealed until both vote!)
    rooms.set(roomCode, {
      players: new Map(),
      secretCards: [],
      hostUserId: partner.userId || null,
      allowedPartnerId: null,
      blindMatch: true,
      revealVotes: new Set(),
      profiles: { p1: partner, p2: seeker },
    });

    io.to(partner.socketId).emit('match:found', {
      roomCode,
      role: 'p1',
      partner: {
        userId: seeker.userId,
        name: seeker.name,
        avatar: seeker.avatar,
        blockCount: seeker.blockCount,
      },
    });

    socket.emit('match:found', {
      roomCode,
      role: 'p2',
      partner: {
        userId: partner.userId,
        name: partner.name,
        avatar: partner.avatar,
        blockCount: partner.blockCount,
      },
    });
  });

  socket.on('match:cancel', () => {
    const idx = matchQueue.findIndex((q) => q.socketId === socket.id);
    if (idx !== -1) matchQueue.splice(idx, 1);
  });

  socket.on('match:reveal-vote', ({ roomCode }) => {
    const room = rooms.get(roomCode);
    if (!room) return;
    room.revealVotes.add(socket.id);
    io.to(roomCode).emit('match:reveal-status', { count: room.revealVotes.size });

    if (room.revealVotes.size >= 2 && room.profiles) {
      io.to(roomCode).emit('match:revealed', {
        p1: {
          userId: room.profiles.p1.userId,
          name: room.profiles.p1.name,
          avatar: room.profiles.p1.avatar,
          avatarUrl: room.profiles.p1.avatarUrl,
        },
        p2: {
          userId: room.profiles.p2.userId,
          name: room.profiles.p2.name,
          avatar: room.profiles.p2.avatar,
          avatarUrl: room.profiles.p2.avatarUrl,
        },
      });
    }
  });

  socket.on('room:join', ({ roomCode, mode, name, avatar, userId, allowedPartnerId }) => {
    if (!roomCode) return;
    if (socket.data.roomCode && socket.data.roomCode !== roomCode) {
      socket.leave(socket.data.roomCode);
      const prevRoom = rooms.get(socket.data.roomCode);
      if (prevRoom) {
        prevRoom.players.delete(socket.id);
        if (prevRoom.players.size === 0) rooms.delete(socket.data.roomCode);
        else emitRoomPlayers(socket.data.roomCode);
      }
    }

    if (!rooms.has(roomCode)) {
      if (mode === 'join') {
        socket.emit('room:join-error', {
          message: `Room ${roomCode} does not exist! Ask your partner to create a room first. ❌`,
        });
        return;
      }
      rooms.set(roomCode, {
        players: new Map(),
        secretCards: [],
        hostUserId: userId || null,
        allowedPartnerId: allowedPartnerId || null,
      });
    }
    const room = rooms.get(roomCode);

    // If room is locked to a linked partner, block anyone else
    if (room.allowedPartnerId) {
      const isHost = userId && Number(userId) === Number(room.hostUserId);
      const isAllowedPartner = userId && Number(userId) === Number(room.allowedPartnerId);
      if (!isHost && !isAllowedPartner) {
        socket.emit('room:join-error', {
          message: 'Private room! Only the host’s linked partner can join. 🔒',
        });
        return;
      }
    }

    // Prevent more than 2 players in a room
    if (room.players.size >= 2 && !room.players.has(socket.id)) {
      socket.emit('room:join-error', {
        message: 'Room is already full (2/2 players).',
      });
      return;
    }

    socket.join(roomCode);
    socket.data.roomCode = roomCode;

    // Assign p1 if p1 slot is free, otherwise p2
    const existingRoles = Array.from(room.players.values()).map((p) => p.role);
    const role = !existingRoles.includes('p1') ? 'p1' : 'p2';

    room.players.set(socket.id, {
      id: socket.id,
      name: name || 'Player',
      avatar: avatar || 'bear',
      role,
    });

    emitRoomPlayers(roomCode);
    socket.emit('room:secret-cards', room.secretCards);

    // Notify other peer(s) in room to initiate WebRTC offer
    socket.to(roomCode).emit('webrtc:peer-joined', { peerId: socket.id });
  });

  socket.on('room:secret-card', ({ roomCode, text }) => {
    if (!roomCode || !text) return;
    const room = rooms.get(roomCode);
    if (!room) return;
    room.secretCards.push(String(text));
    io.to(roomCode).emit('room:secret-cards', room.secretCards);
  });

  socket.on('room:start', ({ roomCode }) => {
    if (roomCode) io.to(roomCode).emit('room:started');
  });

  socket.on('game:action', ({ roomCode, type, payload }) => {
    if (!roomCode || !type) return;
    io.to(roomCode).emit('game:action', { type, payload, from: socket.id });
  });

  socket.on('webrtc:offer', ({ roomCode, sdp }) => {
    if (roomCode) socket.to(roomCode).emit('webrtc:offer', { sdp, from: socket.id });
  });

  socket.on('webrtc:answer', ({ roomCode, sdp }) => {
    if (roomCode) socket.to(roomCode).emit('webrtc:answer', { sdp, from: socket.id });
  });

  socket.on('webrtc:ice', ({ roomCode, candidate }) => {
    if (roomCode) socket.to(roomCode).emit('webrtc:ice', { candidate, from: socket.id });
  });

  const handleLeave = () => {
    const qIdx = matchQueue.findIndex((q) => q.socketId === socket.id);
    if (qIdx !== -1) matchQueue.splice(qIdx, 1);

    const roomCode = socket.data.roomCode;
    if (!roomCode) return;
    const room = rooms.get(roomCode);
    if (room) {
      room.players.delete(socket.id);
      if (room.players.size === 0) rooms.delete(roomCode);
      else emitRoomPlayers(roomCode);
    }
    socket.to(roomCode).emit('webrtc:peer-left', { peerId: socket.id });
    socket.leave(roomCode);
    socket.data.roomCode = null;
  };

  socket.on('room:leave', handleLeave);
  socket.on('disconnect', handleLeave);
});
const PORT = Number(process.env.PORT || 3001);
const JWT_SECRET = process.env.JWT_SECRET || (() => {
  console.warn('[SECURITY] JWT_SECRET not set in env — using ephemeral random secret for this process.');
  return crypto.randomBytes(32).toString('hex');
})();
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || '';
const RAZORPAY_KEY_SECRET = process.env.RAZORPAY_KEY_SECRET || '';
const VALID_AVATARS = new Set(['bear', 'bunny', 'fox', 'cat']);

app.set('trust proxy', 1);
app.use(helmet({ contentSecurityPolicy: false }));
app.use(cors({ origin: corsOriginCheck, credentials: true }));
app.use(express.json({ limit: '4mb' }));

const apiLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 120,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many requests, please try again shortly.' },
});

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 25,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many authentication attempts. Please wait 15 minutes.' },
});

const adminLoginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many admin login attempts. Please try again later.' },
});

app.use('/api/', apiLimiter);
app.use('/api/auth/login', authLimiter);
app.use('/api/auth/register', authLimiter);
app.use('/api/admin/login', adminLoginLimiter);

// Support subfolder hosting (e.g., https://labourdnhdd.in/DateNightBoard)
// Strip /DateNightBoard prefix if cPanel Passenger forwards the full path
app.use((req, _res, next) => {
  if (req.url === '/DateNightBoard') {
    req.url = '/';
  } else if (req.url.startsWith('/DateNightBoard/')) {
    req.url = req.url.slice('/DateNightBoard'.length);
  }
  next();
});

function signToken(user) {
  return jwt.sign({ id: user.id, email: user.email }, JWT_SECRET, { expiresIn: '14d' });
}

function generatePartnerCode(name) {
  const prefix = String(name || 'DNB')
    .replace(/[^a-zA-Z]/g, '')
    .toUpperCase()
    .slice(0, 3)
    .padEnd(3, 'X');
  const digits = Math.floor(100 + Math.random() * 900);
  return `${prefix}${digits}`;
}

function toLocalDateStr(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function formatDateOnly(val) {
  if (!val) return null;
  if (val instanceof Date) return toLocalDateStr(val);
  return String(val).slice(0, 10);
}

function getTodayDateStr() {
  return toLocalDateStr(new Date());
}

function diffDaysBetween(fromStr, toStr) {
  if (!fromStr || !toStr) return null;
  const a = new Date(`${fromStr}T00:00:00Z`).getTime();
  const b = new Date(`${toStr}T00:00:00Z`).getTime();
  return Math.round((b - a) / (1000 * 60 * 60 * 24));
}

function evaluateStreakStatus(streakVal, lastPlayedStr) {
  const streak = Number(streakVal || 0);
  if (!lastPlayedStr) {
    return { streak, streakStatus: 'none', diffDays: null };
  }
  const diff = diffDaysBetween(lastPlayedStr, getTodayDateStr());
  if (diff === 0) return { streak, streakStatus: 'active_today', diffDays: diff };
  if (diff === 1) return { streak, streakStatus: 'ready', diffDays: diff };
  if (diff === 2 && streak > 0) return { streak, streakStatus: 'warning', diffDays: diff };
  if (diff >= 3 && streak > 0) return { streak: 0, streakStatus: 'broken', diffDays: diff };
  return { streak, streakStatus: 'none', diffDays: diff };
}

async function fetchFullUser(pool, userId) {
  const [rows] = await pool.query(
    'SELECT id, name, email, avatar, avatar_url, partner_code, partner_id, anniversary_date, next_meet_date, next_meet_city, streak, last_played_date, latest_note, latest_note_from, latest_note_at, gender, looking_for, block_count, plan, plan_cycle, plan_expires_at FROM users WHERE id = ?',
    [userId]
  );
  if (rows.length === 0) return null;
  const row = rows[0];

  let partnerCode = row.partner_code;
  if (!partnerCode) {
    partnerCode = generatePartnerCode(row.name);
    await pool.query('UPDATE users SET partner_code = ? WHERE id = ?', [partnerCode, row.id]);
  }

  let partner = null;
  let partnerHasPlus = false;
  if (row.partner_id) {
    const [pRows] = await pool.query(
      'SELECT id, name, email, avatar, avatar_url, plan, plan_expires_at FROM users WHERE id = ?',
      [row.partner_id]
    );
    if (pRows.length > 0) {
      const pActive =
        pRows[0].plan === 'plus' &&
        (!pRows[0].plan_expires_at || new Date(pRows[0].plan_expires_at).getTime() > Date.now());
      partnerHasPlus = pActive;
      partner = {
        id: pRows[0].id,
        name: pRows[0].name,
        email: pRows[0].email,
        avatar: pRows[0].avatar,
        avatarUrl: pRows[0].avatar_url || null,
        plan: pActive ? 'plus' : 'free',
      };
    }
  }

  const selfActive =
    row.plan === 'plus' &&
    (!row.plan_expires_at || new Date(row.plan_expires_at).getTime() > Date.now());
  const effectivePlan = selfActive || partnerHasPlus ? 'plus' : 'free';

  const [incomingRows] = await pool.query(
    `SELECT pr.id, pr.created_at AS createdAt, u.id AS senderId, u.name, u.email, u.avatar
     FROM partner_requests pr
     JOIN users u ON u.id = pr.sender_id
     WHERE pr.receiver_id = ? AND pr.status = 'pending'
     ORDER BY pr.created_at DESC`,
    [row.id]
  );

  const [outgoingRows] = await pool.query(
    `SELECT pr.id, pr.created_at AS createdAt, u.id AS receiverId, u.name, u.email, u.avatar
     FROM partner_requests pr
     JOIN users u ON u.id = pr.receiver_id
     WHERE pr.sender_id = ? AND pr.status = 'pending'
     ORDER BY pr.created_at DESC
     LIMIT 1`,
    [row.id]
  );

  const lastPlayedStr = formatDateOnly(row.last_played_date);
  const evalResult = evaluateStreakStatus(row.streak, lastPlayedStr);
  if (evalResult.streakStatus === 'broken' && Number(row.streak) > 0) {
    await pool.query('UPDATE users SET streak = 0 WHERE id = ?', [row.id]);
  }

  return {
    id: row.id,
    name: row.name,
    email: row.email,
    avatar: row.avatar,
    avatarUrl: row.avatar_url || null,
    partnerCode,
    partner,
    streak: evalResult.streak,
    streakStatus: evalResult.streakStatus,
    gender: row.gender || 'unspecified',
    lookingFor: row.looking_for || 'any',
    blockCount: Number(row.block_count || 0),
    plan: effectivePlan,
    planCycle: selfActive ? row.plan_cycle || 'monthly' : partnerHasPlus ? 'partner_shared' : null,
    planExpiresAt: row.plan_expires_at || null,
    latestNote: row.latest_note
      ? {
          text: row.latest_note,
          from: row.latest_note_from || 'Partner',
          at: row.latest_note_at,
        }
      : null,
    milestones: {
      anniversaryDate: formatDateOnly(row.anniversary_date),
      nextMeetDate: formatDateOnly(row.next_meet_date),
      nextMeetCity: row.next_meet_city || '',
    },
    incomingRequests: incomingRows.map((r) => ({
      id: r.id,
      createdAt: r.createdAt,
      sender: { id: r.senderId, name: r.name, email: r.email, avatar: r.avatar },
    })),
    outgoingRequest: outgoingRows[0]
      ? {
          id: outgoingRows[0].id,
          createdAt: outgoingRows[0].createdAt,
          receiver: {
            id: outgoingRows[0].receiverId,
            name: outgoingRows[0].name,
            email: outgoingRows[0].email,
            avatar: outgoingRows[0].avatar,
          },
        }
      : null,
  };
}

function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) {
    return res.status(401).json({ error: 'Authentication required' });
  }
  try {
    req.auth = jwt.verify(token, JWT_SECRET);
    next();
  } catch {
    return res.status(401).json({ error: 'Invalid or expired session' });
  }
}

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, db: 'mysql' });
});

app.get('/api/app-version', (_req, res) => {
  res.json({
    latestVersion: process.env.LATEST_APP_VERSION || '1.1.0',
    minVersion: process.env.MIN_APP_VERSION || '1.0.0',
    forceUpdate: process.env.FORCE_APP_UPDATE === 'true',
    androidUrl:
      process.env.ANDROID_UPDATE_URL ||
      'https://play.google.com/store/apps/details?id=in.labourdnhdd.datenightboard',
    webUrl: process.env.WEB_UPDATE_URL || 'https://labourdnhdd.in/DateNightBoard/',
    notes:
      process.env.UPDATE_NOTES ||
      'New Soft Pastel Luxury UI, Ludo exact-roll win rule, and real-time drawing sync!',
  });
});

app.post('/api/auth/register', async (req, res) => {
  try {
    const name = String(req.body.name || '').trim();
    const email = String(req.body.email || '').trim().toLowerCase();
    const password = String(req.body.password || '');
    const avatar = VALID_AVATARS.has(req.body.avatar) ? req.body.avatar : 'bear';

    if (name.length < 2 || name.length > 60) {
      return res.status(400).json({ error: 'Name must be between 2 and 60 characters.' });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ error: 'Please enter a valid email address.' });
    }
    if (password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters.' });
    }

    const pool = getPool();
    const [existing] = await pool.query('SELECT id FROM users WHERE email = ?', [email]);
    if (existing.length > 0) {
      return res.status(409).json({ error: 'An account with this email already exists.' });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const partnerCode = generatePartnerCode(name);
    const [result] = await pool.query(
      'INSERT INTO users (name, email, password_hash, avatar, partner_code) VALUES (?, ?, ?, ?, ?)',
      [name, email, passwordHash, avatar, partnerCode]
    );

    const user = await fetchFullUser(pool, result.insertId);
    const token = signToken(user);
    return res.status(201).json({ token, user });
  } catch (err) {
    console.error('Register error:', err);
    return res.status(500).json({ error: 'Server error while creating account.' });
  }
});

app.post('/api/auth/login', async (req, res) => {
  try {
    const email = String(req.body.email || '').trim().toLowerCase();
    const password = String(req.body.password || '');

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required.' });
    }

    const pool = getPool();
    const [rows] = await pool.query(
      'SELECT id, name, email, password_hash, avatar FROM users WHERE email = ?',
      [email]
    );

    if (rows.length === 0) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const row = rows[0];
    const match = await bcrypt.compare(password, row.password_hash);
    if (!match) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const user = await fetchFullUser(pool, row.id);
    const token = signToken(user);
    return res.json({ token, user });
  } catch (err) {
    console.error('Login error:', err);
    return res.status(500).json({ error: 'Server error while signing in.' });
  }
});

app.get('/api/auth/me', requireAuth, async (req, res) => {
  try {
    const pool = getPool();
    const user = await fetchFullUser(pool, req.auth.id);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    return res.json({ user });
  } catch (err) {
    console.error('Me error:', err);
    return res.status(500).json({ error: 'Server error' });
  }
});

app.patch('/api/auth/profile', requireAuth, async (req, res) => {
  try {
    const name = String(req.body.name || '').trim();
    const avatar = VALID_AVATARS.has(req.body.avatar) ? req.body.avatar : null;
    const hasAvatarUrl = Object.prototype.hasOwnProperty.call(req.body, 'avatarUrl');
    const avatarUrl = req.body.avatarUrl;

    if (name.length < 2 || name.length > 60 || !avatar) {
      return res.status(400).json({ error: 'Invalid name or avatar.' });
    }
    if (hasAvatarUrl && avatarUrl !== null) {
      if (typeof avatarUrl !== 'string' || !avatarUrl.startsWith('data:image/') || avatarUrl.length > 2_500_000) {
        return res.status(400).json({ error: 'Invalid profile image format or size.' });
      }
    }

    const pool = getPool();
    if (hasAvatarUrl) {
      await pool.query('UPDATE users SET name = ?, avatar = ?, avatar_url = ? WHERE id = ?', [
        name,
        avatar,
        avatarUrl,
        req.auth.id,
      ]);
    } else {
      await pool.query('UPDATE users SET name = ?, avatar = ? WHERE id = ?', [
        name,
        avatar,
        req.auth.id,
      ]);
    }

    const user = await fetchFullUser(pool, req.auth.id);
    if (user?.partner?.id) {
      io.to(`user:${user.partner.id}`).emit('user:sync', { reason: 'profile_updated' });
    }
    return res.json({ user });
  } catch (err) {
    console.error('Profile update error:', err);
    return res.status(500).json({ error: 'Server error updating profile' });
  }
});

app.delete('/api/auth/account', requireAuth, async (req, res) => {
  try {
    const pool = getPool();
    const userId = req.auth.id;
    const [rows] = await pool.query('SELECT partner_id FROM users WHERE id = ?', [userId]);
    const partnerId = rows?.[0]?.partner_id || null;

    await pool.query('UPDATE users SET partner_id = NULL WHERE partner_id = ?', [userId]);
    await pool.query('DELETE FROM partner_requests WHERE sender_id = ? OR receiver_id = ?', [userId, userId]);
    await pool.query('DELETE FROM user_blocks WHERE blocker_id = ? OR blocked_id = ?', [userId, userId]);
    await pool.query('DELETE FROM memories WHERE user_id = ?', [userId]);
    await pool.query('DELETE FROM snaps WHERE sender_id = ? OR receiver_id = ?', [userId, userId]);
    await pool.query('DELETE FROM stories WHERE user_id = ?', [userId]);
    await pool.query('DELETE FROM custom_cards WHERE user_id = ?', [userId]);
    await pool.query('DELETE FROM users WHERE id = ?', [userId]);

    if (partnerId) {
      io.to(`user:${partnerId}`).emit('user:sync', { reason: 'partner_deleted' });
    }
    return res.json({ ok: true, message: 'Account and associated data permanently deleted.' });
  } catch (err) {
    console.error('Delete account error:', err);
    return res.status(500).json({ error: 'Failed to delete account' });
  }
});

app.post('/api/subscription/activate', requireAuth, async (req, res) => {
  try {
    if (!RAZORPAY_KEY_SECRET) {
      return res.status(503).json({ error: 'Payment verification is not configured on this server' });
    }
    const orderId = String(req.body.razorpay_order_id || '').trim();
    const paymentId = String(req.body.razorpay_payment_id || '').trim();
    const signature = String(req.body.razorpay_signature || '').trim();
    if (!orderId || !paymentId || !signature) {
      return res.status(400).json({ error: 'Missing payment verification details' });
    }
    const expectedSig = crypto
      .createHmac('sha256', RAZORPAY_KEY_SECRET)
      .update(`${orderId}|${paymentId}`)
      .digest('hex');
    const sigBuf = Buffer.from(signature, 'utf8');
    const expBuf = Buffer.from(expectedSig, 'utf8');
    if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
      return res.status(403).json({ error: 'Invalid payment signature' });
    }

    const cycle = req.body.billingCycle === 'yearly' ? 'yearly' : 'monthly';
    const days = cycle === 'yearly' ? 365 : 30;
    const expiresAt = new Date(Date.now() + days * 24 * 60 * 60 * 1000);
    const pool = getPool();

    await pool.query(
      'UPDATE users SET plan = ?, plan_cycle = ?, plan_expires_at = ? WHERE id = ?',
      ['plus', cycle, expiresAt, req.auth.id]
    );
    const user = await fetchFullUser(pool, req.auth.id);
    if (user?.partner?.id) {
      io.to(`user:${user.partner.id}`).emit('user:sync', { reason: 'plan_updated' });
    }
    return res.json({ user });
  } catch (err) {
    console.error('Subscription activate error:', err);
    return res.status(500).json({ error: 'Failed to activate Plus plan' });
  }
});

app.post('/api/subscription/cancel', requireAuth, async (req, res) => {
  try {
    const pool = getPool();
    await pool.query(
      'UPDATE users SET plan = ?, plan_cycle = NULL, plan_expires_at = NULL WHERE id = ?',
      ['free', req.auth.id]
    );
    const user = await fetchFullUser(pool, req.auth.id);
    if (user?.partner?.id) {
      io.to(`user:${user.partner.id}`).emit('user:sync', { reason: 'plan_updated' });
    }
    return res.json({ user });
  } catch (err) {
    console.error('Subscription cancel error:', err);
    return res.status(500).json({ error: 'Failed to update plan' });
  }
});

const renderLegalHtml = (title, bodyHtml) => `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>${title} — Date Night Board</title>
  <style>
    body{margin:0;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;background:#120d24;color:#f4f0ff;line-height:1.65;padding:32px 18px}
    .wrap{max-width:740px;margin:0 auto;background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.12);border-radius:20px;padding:28px}
    h1{margin-top:0;color:#FFD166;font-size:1.75rem}
    h2{color:#FF9EBB;font-size:1.1rem;margin-top:1.5rem}
    a{color:#64DFDF}
    .nav{display:flex;gap:14px;flex-wrap:wrap;margin-bottom:20px;font-size:0.9rem}
  </style>
</head>
<body>
  <div class="wrap">
    <div class="nav">
      <a href="/privacy">Privacy Policy</a>
      <a href="/terms">Terms & Guidelines</a>
      <a href="/support">Support</a>
      <a href="/delete-account">Delete Account</a>
    </div>
    ${bodyHtml}
    <p style="margin-top:28px;font-size:0.85rem;color:#b8b0d0">Last updated: December 2026 • Date Night Board</p>
  </div>
</body>
</html>`;

app.get('/privacy', (_req, res) => {
  res.type('html').send(renderLegalHtml('Privacy Policy', `
    <h1>Privacy Policy</h1>
    <p>Date Night Board ("we", "our", or "us") respects your privacy. This policy explains how we handle your information when you use our mobile and web app.</p>
    <h2>1. Information We Collect</h2>
    <ul>
      <li><strong>Account Info:</strong> Name, email address, encrypted password hash, gender preference, and selected or uploaded avatar.</li>
      <li><strong>User Content:</strong> Memories, custom cards, snaps, stories (auto-expiring after 24 hours), and in-game chat messages you choose to share.</li>
      <li><strong>Camera & Microphone:</strong> Used only when you actively join a live voice/video call or capture a snap/story. Calls are peer-to-peer via WebRTC.</li>
    </ul>
    <h2>2. How We Use Information</h2>
    <p>We use your data strictly to provide couple gameplay, partner linking, Blind Vibe Matchmaking, live audio/video calls, and safety moderation (blocking/reporting).</p>
    <h2>3. Data Retention & Deletion</h2>
    <p>You can permanently delete your account and all associated data anytime inside the app under <strong>Profile → Legal, Safety & Account → Delete My Account</strong>, or by following <a href="/delete-account">/delete-account</a>.</p>
    <h2>4. Contact</h2>
    <p>Questions? Email <a href="mailto:media.cliptheory@gmail.com">media.cliptheory@gmail.com</a>.</p>
  `));
});

app.get('/terms', (_req, res) => {
  res.type('html').send(renderLegalHtml('Terms of Service & Community Guidelines', `
    <h1>Terms of Service & Community Guidelines</h1>
    <h2>1. 18+ Age Requirement</h2>
    <p>You must be at least 18 years old to create an account or use Blind Vibe Match / 1v1 rooms on Date Night Board.</p>
    <h2>2. Zero-Tolerance Safety Rules</h2>
    <ul>
      <li>No harassment, hate speech, threats, non-consensual sexual content, or nudity.</li>
      <li>No impersonation, spam, or solicitation.</li>
      <li>Users can block & report any participant instantly. Repeatedly blocked profiles are flagged and may be suspended.</li>
    </ul>
    <h2>3. Termination</h2>
    <p>We reserve the right to suspend accounts that violate these community guidelines.</p>
  `));
});

app.get('/support', (_req, res) => {
  res.type('html').send(renderLegalHtml('Help & Support', `
    <h1>Help & Support</h1>
    <p>Need help with your account, partner linking, audio/video calls, or reporting a safety issue?</p>
    <ul>
      <li><strong>Support Email:</strong> <a href="mailto:media.cliptheory@gmail.com">media.cliptheory@gmail.com</a></li>
      <li><strong>Safety Reports:</strong> Use the in-game <strong>Block & Report</strong> button during any Blind Match or email us with details.</li>
      <li><strong>Response Time:</strong> Typically within 24–48 hours.</li>
    </ul>
  `));
});

app.get('/delete-account', (_req, res) => {
  res.type('html').send(renderLegalHtml('Delete Account & Data', `
    <h1>Delete Your Date Night Board Account</h1>
    <p>You can permanently delete your account and all personal data (profile, memories, snaps, stories, custom cards, and partner links) directly from the app:</p>
    <ol>
      <li>Open <strong>Date Night Board</strong> and sign in.</li>
      <li>Go to your <strong>Profile</strong> screen.</li>
      <li>Open <strong>Privacy, Terms & Account</strong> at the bottom.</li>
      <li>Tap <strong>Delete My Account</strong> and confirm.</li>
    </ol>
    <p>If you cannot access the app, email <a href="mailto:media.cliptheory@gmail.com?subject=Delete%20My%20Account">media.cliptheory@gmail.com</a> from your registered email address and we will erase your account within 48 hours.</p>
  `));
});

app.post('/api/profile/link-partner', requireAuth, async (req, res) => {
  try {
    const raw = String(req.body.partnerIdentifier || '').trim();
    if (!raw) {
      return res.status(400).json({ error: 'Enter your partner email or couple code.' });
    }

    const pool = getPool();
    const isEmail = raw.includes('@');
    const [targets] = await pool.query(
      isEmail
        ? 'SELECT id, name, partner_id FROM users WHERE email = ?'
        : 'SELECT id, name, partner_id FROM users WHERE partner_code = ?',
      [isEmail ? raw.toLowerCase() : raw.toUpperCase()]
    );

    if (targets.length === 0) {
      return res.status(404).json({ error: 'No partner found with that email or couple code.' });
    }

    const target = targets[0];
    if (target.id === req.auth.id) {
      return res.status(400).json({ error: 'You cannot send a request to yourself.' });
    }
    if (target.partner_id) {
      return res.status(409).json({ error: 'This user is already linked with a partner.' });
    }

    const [existing] = await pool.query(
      "SELECT id FROM partner_requests WHERE sender_id = ? AND receiver_id = ? AND status = 'pending'",
      [req.auth.id, target.id]
    );
    if (existing.length > 0) {
      return res.status(409).json({ error: 'Partner request already sent. Waiting for approval.' });
    }

    await pool.query(
      "INSERT INTO partner_requests (sender_id, receiver_id, status) VALUES (?, ?, 'pending')",
      [req.auth.id, target.id]
    );

    io.to(`user:${target.id}`).emit('user:sync', {
      reason: 'incoming_request',
    });

    const user = await fetchFullUser(pool, req.auth.id);
    return res.json({ user, message: `Request sent to ${target.name}!` });
  } catch (err) {
    console.error('Link partner error:', err);
    return res.status(500).json({ error: 'Server error sending partner request.' });
  }
});

app.post('/api/profile/respond-partner-request', requireAuth, async (req, res) => {
  try {
    const requestId = Number(req.body.requestId);
    const action = req.body.action === 'accept' ? 'accept' : 'reject';

    const pool = getPool();
    const [rows] = await pool.query(
      "SELECT id, sender_id, receiver_id FROM partner_requests WHERE id = ? AND receiver_id = ? AND status = 'pending'",
      [requestId, req.auth.id]
    );
    if (rows.length === 0) {
      return res.status(404).json({ error: 'Pending partner request not found.' });
    }

    const reqRow = rows[0];
    if (action === 'accept') {
      await pool.query("UPDATE partner_requests SET status = 'accepted' WHERE id = ?", [reqRow.id]);
      await pool.query('UPDATE users SET partner_id = ? WHERE id = ?', [
        reqRow.sender_id,
        reqRow.receiver_id,
      ]);
      await pool.query('UPDATE users SET partner_id = ? WHERE id = ?', [
        reqRow.receiver_id,
        reqRow.sender_id,
      ]);
      // Close any other pending requests for either user
      await pool.query(
        "UPDATE partner_requests SET status = 'rejected' WHERE id != ? AND status = 'pending' AND (sender_id IN (?, ?) OR receiver_id IN (?, ?))",
        [reqRow.id, reqRow.sender_id, reqRow.receiver_id, reqRow.sender_id, reqRow.receiver_id]
      );
    } else {
      await pool.query("UPDATE partner_requests SET status = 'rejected' WHERE id = ?", [reqRow.id]);
    }

    const user = await fetchFullUser(pool, req.auth.id);
    io.to(`user:${reqRow.sender_id}`).emit('user:sync', {
      reason: action === 'accept' ? 'request_accepted' : 'request_rejected',
    });
    return res.json({ user });
  } catch (err) {
    console.error('Respond partner request error:', err);
    return res.status(500).json({ error: 'Server error responding to request.' });
  }
});

app.post('/api/profile/cancel-partner-request', requireAuth, async (req, res) => {
  try {
    const requestId = Number(req.body.requestId);
    const pool = getPool();
    const [rows] = await pool.query(
      "SELECT receiver_id FROM partner_requests WHERE id = ? AND sender_id = ? AND status = 'pending'",
      [requestId, req.auth.id]
    );
    await pool.query(
      "UPDATE partner_requests SET status = 'rejected' WHERE id = ? AND sender_id = ? AND status = 'pending'",
      [requestId, req.auth.id]
    );
    if (rows[0]?.receiver_id) {
      io.to(`user:${rows[0].receiver_id}`).emit('user:sync', { reason: 'request_cancelled' });
    }
    const user = await fetchFullUser(pool, req.auth.id);
    return res.json({ user });
  } catch (err) {
    console.error('Cancel partner request error:', err);
    return res.status(500).json({ error: 'Server error cancelling request.' });
  }
});

app.post('/api/profile/unlink-partner', requireAuth, async (req, res) => {
  try {
    const pool = getPool();
    const [[me]] = await pool.query('SELECT partner_id FROM users WHERE id = ?', [req.auth.id]);
    if (me?.partner_id) {
      await pool.query('UPDATE users SET partner_id = NULL WHERE id = ?', [me.partner_id]);
    }
    await pool.query('UPDATE users SET partner_id = NULL WHERE id = ?', [req.auth.id]);
    if (me?.partner_id) {
      io.to(`user:${me.partner_id}`).emit('user:sync', { reason: 'partner_unlinked' });
    }
    const user = await fetchFullUser(pool, req.auth.id);
    return res.json({ user });
  } catch (err) {
    console.error('Unlink partner error:', err);
    return res.status(500).json({ error: 'Server error unlinking partner.' });
  }
});

app.get('/api/memories', requireAuth, async (req, res) => {
  try {
    const pool = getPool();
    const [[userRow]] = await pool.query(
      'SELECT dates_played, streak FROM users WHERE id = ?',
      [req.auth.id]
    );
    const [memories] = await pool.query(
      'SELECT id, badge, prompt_text AS text, partner_name AS partnerName, image_data AS imageData, created_at AS createdAt FROM memories WHERE user_id = ? ORDER BY created_at DESC',
      [req.auth.id]
    );
    return res.json({
      stats: {
        datesPlayed: userRow?.dates_played ?? 0,
        streak: userRow?.streak ?? 1,
        memoriesCount: memories.length,
      },
      memories,
    });
  } catch (err) {
    console.error('Get memories error:', err);
    return res.status(500).json({ error: 'Server error loading memories' });
  }
});

app.post('/api/memories', requireAuth, async (req, res) => {
  try {
    const badge = String(req.body.badge || 'MEMORY').slice(0, 50);
    const text = String(req.body.text || '').trim();
    const partnerName = String(req.body.partnerName || 'Partner').slice(0, 60);
    if (!text) {
      return res.status(400).json({ error: 'Memory text is required' });
    }
    const pool = getPool();
    const [result] = await pool.query(
      'INSERT INTO memories (user_id, badge, prompt_text, partner_name) VALUES (?, ?, ?, ?)',
      [req.auth.id, badge, text, partnerName]
    );
    return res.status(201).json({
      memory: {
        id: result.insertId,
        badge,
        text,
        partnerName,
        createdAt: new Date().toISOString(),
      },
    });
  } catch (err) {
    console.error('Save memory error:', err);
    return res.status(500).json({ error: 'Server error saving memory' });
  }
});

app.delete('/api/memories/:id', requireAuth, async (req, res) => {
  try {
    const pool = getPool();
    await pool.query('DELETE FROM memories WHERE id = ? AND user_id = ?', [
      Number(req.params.id),
      req.auth.id,
    ]);
    return res.json({ ok: true });
  } catch (err) {
    console.error('Delete memory error:', err);
    return res.status(500).json({ error: 'Server error deleting memory' });
  }
});

app.post('/api/profile/complete-date', requireAuth, async (req, res) => {
  try {
    const pool = getPool();
    const [[me]] = await pool.query(
      'SELECT id, partner_id, streak, last_played_date FROM users WHERE id = ?',
      [req.auth.id]
    );

    const today = getTodayDateStr();
    const lastStr = formatDateOnly(me?.last_played_date);
    const diff = diffDaysBetween(lastStr, today);

    let newStreak = Number(me?.streak || 0);
    if (diff === 0) {
      // Already played today; keep current streak (at least 1)
      newStreak = Math.max(1, newStreak);
    } else if (diff === 1 || diff === 2) {
      // Played yesterday OR saved during 1-day grace warning!
      newStreak = newStreak + 1;
    } else {
      // First time or missed 2+ days -> start fresh streak = 1
      newStreak = 1;
    }

    const ids = me?.partner_id ? [req.auth.id, me.partner_id] : [req.auth.id];
    const placeholders = ids.map(() => '?').join(', ');

    await pool.query('UPDATE users SET dates_played = dates_played + 1 WHERE id = ?', [
      req.auth.id,
    ]);
    await pool.query(
      `UPDATE users SET streak = ?, last_played_date = ? WHERE id IN (${placeholders})`,
      [newStreak, today, ...ids]
    );

    if (me?.partner_id) {
      io.to(`user:${me.partner_id}`).emit('user:sync', { reason: 'streak_updated' });
    }

    const [[userRow]] = await pool.query(
      'SELECT dates_played, streak FROM users WHERE id = ?',
      [req.auth.id]
    );
    return res.json({
      datesPlayed: userRow?.dates_played ?? 1,
      streak: userRow?.streak ?? newStreak,
    });
  } catch (err) {
    console.error('Complete date error:', err);
    return res.status(500).json({ error: 'Server error updating date count' });
  }
});

app.patch('/api/profile/preferences', requireAuth, async (req, res) => {
  try {
    const validGenders = new Set(['male', 'female', 'other', 'unspecified']);
    const validLooking = new Set(['male', 'female', 'any']);
    const gender = validGenders.has(req.body.gender) ? req.body.gender : 'unspecified';
    const lookingFor = validLooking.has(req.body.lookingFor) ? req.body.lookingFor : 'any';

    const pool = getPool();
    await pool.query('UPDATE users SET gender = ?, looking_for = ? WHERE id = ?', [
      gender,
      lookingFor,
      req.auth.id,
    ]);
    const user = await fetchFullUser(pool, req.auth.id);
    return res.json({ user });
  } catch (err) {
    console.error('Preferences error:', err);
    return res.status(500).json({ error: 'Server error saving preferences.' });
  }
});

app.post('/api/safety/block', requireAuth, async (req, res) => {
  try {
    const targetUserId = Number(req.body.targetUserId);
    const reason = String(req.body.reason || 'Reported in Blind Match').slice(0, 120);
    if (!targetUserId || targetUserId === req.auth.id) {
      return res.status(400).json({ error: 'Invalid user to block.' });
    }

    const pool = getPool();
    const [existing] = await pool.query(
      'SELECT id FROM user_blocks WHERE blocker_id = ? AND blocked_id = ?',
      [req.auth.id, targetUserId]
    );
    if (existing.length === 0) {
      await pool.query(
        'INSERT INTO user_blocks (blocker_id, blocked_id, reason) VALUES (?, ?, ?)',
        [req.auth.id, targetUserId, reason]
      );
      await pool.query('UPDATE users SET block_count = block_count + 1 WHERE id = ?', [
        targetUserId,
      ]);
    }

    const [[target]] = await pool.query('SELECT block_count FROM users WHERE id = ?', [
      targetUserId,
    ]);
    return res.json({ ok: true, blockCount: Number(target?.block_count || 1) });
  } catch (err) {
    console.error('Block user error:', err);
    return res.status(500).json({ error: 'Server error blocking user.' });
  }
});

app.get('/api/stories', requireAuth, async (req, res) => {
  try {
    const pool = getPool();
    const [[me]] = await pool.query('SELECT partner_id FROM users WHERE id = ?', [req.auth.id]);
    const ids = me?.partner_id ? [req.auth.id, me.partner_id] : [req.auth.id];
    const placeholders = ids.map(() => '?').join(', ');

    const [stories] = await pool.query(
      `SELECT st.id, st.user_id AS userId, st.image_data AS imageData, st.caption, st.created_at AS createdAt, st.expires_at AS expiresAt, u.name AS authorName, u.avatar AS authorAvatar
       FROM stories st
       JOIN users u ON u.id = st.user_id
       WHERE st.user_id IN (${placeholders}) AND st.expires_at > CURRENT_TIMESTAMP
       ORDER BY st.created_at ASC`,
      ids
    );
    return res.json({ stories });
  } catch (err) {
    console.error('Get stories error:', err);
    return res.status(500).json({ error: 'Server error loading stories.' });
  }
});

app.post('/api/stories', requireAuth, async (req, res) => {
  try {
    const imageData = req.body.imageData;
    const caption = String(req.body.caption || '').trim().slice(0, 140) || '';
    if (typeof imageData !== 'string' || !imageData.startsWith('data:image/') || imageData.length > 3_000_000) {
      return res.status(400).json({ error: 'Invalid story image.' });
    }

    const pool = getPool();
    const [[me]] = await pool.query('SELECT name, avatar, partner_id FROM users WHERE id = ?', [
      req.auth.id,
    ]);
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);

    const [result] = await pool.query(
      'INSERT INTO stories (user_id, image_data, caption, expires_at) VALUES (?, ?, ?, ?)',
      [req.auth.id, imageData, caption, expiresAt]
    );

    if (me?.partner_id) {
      io.to(`user:${me.partner_id}`).emit('user:sync', {
        reason: 'new_story',
        from: me.name,
        note: caption || 'Posted a 24h story!',
      });
    }

    return res.status(201).json({
      story: {
        id: result.insertId,
        userId: req.auth.id,
        imageData,
        caption,
        authorName: me?.name || 'You',
        authorAvatar: me?.avatar || 'bear',
        createdAt: new Date().toISOString(),
        expiresAt: expiresAt.toISOString(),
      },
    });
  } catch (err) {
    console.error('Post story error:', err);
    return res.status(500).json({ error: 'Server error posting story.' });
  }
});

app.post('/api/stories/:id/save-memory', requireAuth, async (req, res) => {
  try {
    const storyId = Number(req.params.id);
    const pool = getPool();
    const [rows] = await pool.query(
      'SELECT st.id, st.image_data, st.caption, u.name AS authorName FROM stories st JOIN users u ON u.id = st.user_id WHERE st.id = ?',
      [storyId]
    );
    if (rows.length === 0) {
      return res.status(404).json({ error: 'Story not found or expired.' });
    }
    const st = rows[0];
    const [result] = await pool.query(
      'INSERT INTO memories (user_id, badge, prompt_text, partner_name, image_data) VALUES (?, ?, ?, ?, ?)',
      [req.auth.id, '24H STORY ✨', st.caption || '24h Story Moment', st.authorName, st.image_data]
    );
    return res.status(201).json({
      memory: {
        id: result.insertId,
        badge: '24H STORY ✨',
        text: st.caption || '24h Story Moment',
        partnerName: st.authorName,
        imageData: st.image_data,
        createdAt: new Date().toISOString(),
      },
    });
  } catch (err) {
    console.error('Save story memory error:', err);
    return res.status(500).json({ error: 'Server error saving story.' });
  }
});

app.get('/api/snaps', requireAuth, async (req, res) => {
  try {
    const pool = getPool();
    const [[me]] = await pool.query('SELECT partner_id FROM users WHERE id = ?', [req.auth.id]);
    if (!me?.partner_id) return res.json({ snaps: [] });

    const [snaps] = await pool.query(
      `SELECT s.id, s.sender_id AS senderId, s.receiver_id AS receiverId, s.image_data AS imageData, s.caption, s.created_at AS createdAt, u.name AS senderName, u.avatar AS senderAvatar
       FROM snaps s
       JOIN users u ON u.id = s.sender_id
       WHERE (s.sender_id = ? AND s.receiver_id = ?) OR (s.sender_id = ? AND s.receiver_id = ?)
       ORDER BY s.created_at DESC
       LIMIT 20`,
      [req.auth.id, me.partner_id, me.partner_id, req.auth.id]
    );
    return res.json({ snaps });
  } catch (err) {
    console.error('Get snaps error:', err);
    return res.status(500).json({ error: 'Server error loading snaps.' });
  }
});

app.post('/api/snaps', requireAuth, async (req, res) => {
  try {
    const imageData = req.body.imageData;
    const caption = String(req.body.caption || '').trim().slice(0, 140) || 'Daily Snap 📸';
    if (typeof imageData !== 'string' || !imageData.startsWith('data:image/') || imageData.length > 3_000_000) {
      return res.status(400).json({ error: 'Invalid snap image.' });
    }

    const pool = getPool();
    const [[me]] = await pool.query('SELECT name, avatar, partner_id FROM users WHERE id = ?', [
      req.auth.id,
    ]);
    if (!me?.partner_id) {
      return res.status(400).json({ error: 'Link your partner first to send snaps.' });
    }

    const [result] = await pool.query(
      'INSERT INTO snaps (sender_id, receiver_id, image_data, caption) VALUES (?, ?, ?, ?)',
      [req.auth.id, me.partner_id, imageData, caption]
    );

    io.to(`user:${me.partner_id}`).emit('user:sync', {
      reason: 'new_snap',
      from: me.name,
      caption,
    });

    return res.status(201).json({
      snap: {
        id: result.insertId,
        senderId: req.auth.id,
        receiverId: me.partner_id,
        imageData,
        caption,
        senderName: me.name,
        senderAvatar: me.avatar,
        createdAt: new Date().toISOString(),
      },
    });
  } catch (err) {
    console.error('Send snap error:', err);
    return res.status(500).json({ error: 'Server error sending snap.' });
  }
});

app.post('/api/snaps/:id/save-memory', requireAuth, async (req, res) => {
  try {
    const snapId = Number(req.params.id);
    const pool = getPool();
    const [rows] = await pool.query(
      'SELECT s.id, s.image_data, s.caption, u.name AS senderName FROM snaps s JOIN users u ON u.id = s.sender_id WHERE s.id = ? AND (s.sender_id = ? OR s.receiver_id = ?)',
      [snapId, req.auth.id, req.auth.id]
    );
    if (rows.length === 0) {
      return res.status(404).json({ error: 'Snap not found.' });
    }
    const snap = rows[0];
    const [result] = await pool.query(
      'INSERT INTO memories (user_id, badge, prompt_text, partner_name, image_data) VALUES (?, ?, ?, ?, ?)',
      [req.auth.id, 'DAILY SNAP 📸', snap.caption || 'Daily Snap', snap.senderName, snap.image_data]
    );
    return res.status(201).json({
      memory: {
        id: result.insertId,
        badge: 'DAILY SNAP 📸',
        text: snap.caption || 'Daily Snap',
        partnerName: snap.senderName,
        imageData: snap.image_data,
        createdAt: new Date().toISOString(),
      },
    });
  } catch (err) {
    console.error('Save snap memory error:', err);
    return res.status(500).json({ error: 'Server error saving snap to memories.' });
  }
});

app.post('/api/profile/send-note', requireAuth, async (req, res) => {
  try {
    const note = String(req.body.note || '').trim().slice(0, 140);
    if (!note) {
      return res.status(400).json({ error: 'Write a short note first.' });
    }
    const pool = getPool();
    const [[me]] = await pool.query('SELECT name, partner_id FROM users WHERE id = ?', [
      req.auth.id,
    ]);
    if (!me?.partner_id) {
      return res.status(400).json({ error: 'Link your partner first to send a screen note.' });
    }

    await pool.query(
      'UPDATE users SET latest_note = ?, latest_note_from = ?, latest_note_at = CURRENT_TIMESTAMP WHERE id = ?',
      [note, me.name, me.partner_id]
    );

    io.to(`user:${me.partner_id}`).emit('user:sync', {
      reason: 'love_note',
      note,
      from: me.name,
    });

    return res.json({ ok: true });
  } catch (err) {
    console.error('Send note error:', err);
    return res.status(500).json({ error: 'Server error sending note.' });
  }
});

app.patch('/api/profile/milestones', requireAuth, async (req, res) => {
  try {
    const anniversaryDate = req.body.anniversaryDate ? String(req.body.anniversaryDate).slice(0, 10) : null;
    const nextMeetDate = req.body.nextMeetDate ? String(req.body.nextMeetDate).slice(0, 10) : null;
    const nextMeetCity = String(req.body.nextMeetCity || '').trim().slice(0, 80) || null;

    const pool = getPool();
    const [[me]] = await pool.query('SELECT partner_id FROM users WHERE id = ?', [req.auth.id]);
    const ids = me?.partner_id ? [req.auth.id, me.partner_id] : [req.auth.id];
    const placeholders = ids.map(() => '?').join(', ');

    await pool.query(
      `UPDATE users SET anniversary_date = ?, next_meet_date = ?, next_meet_city = ? WHERE id IN (${placeholders})`,
      [anniversaryDate, nextMeetDate, nextMeetCity, ...ids]
    );

    if (me?.partner_id) {
      io.to(`user:${me.partner_id}`).emit('user:sync', { reason: 'milestones_updated' });
    }

    const user = await fetchFullUser(pool, req.auth.id);
    return res.json({ user });
  } catch (err) {
    console.error('Milestones update error:', err);
    return res.status(500).json({ error: 'Server error saving milestones.' });
  }
});

app.get('/api/custom-cards', requireAuth, async (req, res) => {
  try {
    const pool = getPool();
    const [[me]] = await pool.query('SELECT partner_id FROM users WHERE id = ?', [req.auth.id]);
    const ids = me?.partner_id ? [req.auth.id, me.partner_id] : [req.auth.id];
    const placeholders = ids.map(() => '?').join(', ');
    const [cards] = await pool.query(
      `SELECT cc.id, cc.user_id AS userId, cc.card_type AS cardType, cc.prompt_text AS text, u.name AS authorName, cc.created_at AS createdAt
       FROM custom_cards cc
       JOIN users u ON u.id = cc.user_id
       WHERE cc.user_id IN (${placeholders})
       ORDER BY cc.created_at DESC`,
      ids
    );
    return res.json({ cards });
  } catch (err) {
    console.error('Get custom cards error:', err);
    return res.status(500).json({ error: 'Server error loading custom deck' });
  }
});

app.post('/api/custom-cards', requireAuth, async (req, res) => {
  try {
    const cardType = req.body.cardType === 'dare' ? 'dare' : 'talk';
    const text = String(req.body.text || '').trim();
    if (text.length < 3 || text.length > 240) {
      return res.status(400).json({ error: 'Card text must be between 3 and 240 characters.' });
    }
    const pool = getPool();
    const [result] = await pool.query(
      'INSERT INTO custom_cards (user_id, card_type, prompt_text) VALUES (?, ?, ?)',
      [req.auth.id, cardType, text]
    );
    const [[me]] = await pool.query('SELECT name, partner_id FROM users WHERE id = ?', [req.auth.id]);
    if (me?.partner_id) {
      io.to(`user:${me.partner_id}`).emit('user:sync', { reason: 'custom_card_added' });
    }
    return res.status(201).json({
      card: {
        id: result.insertId,
        userId: req.auth.id,
        cardType,
        text,
        authorName: me?.name || 'You',
        createdAt: new Date().toISOString(),
      },
    });
  } catch (err) {
    console.error('Save custom card error:', err);
    return res.status(500).json({ error: 'Server error saving custom card' });
  }
});

app.delete('/api/custom-cards/:id', requireAuth, async (req, res) => {
  try {
    const pool = getPool();
    await pool.query('DELETE FROM custom_cards WHERE id = ? AND user_id = ?', [
      Number(req.params.id),
      req.auth.id,
    ]);
    return res.json({ ok: true });
  } catch (err) {
    console.error('Delete custom card error:', err);
    return res.status(500).json({ error: 'Server error deleting custom card' });
  }
});

app.get('/api/leaderboard', async (req, res) => {
  try {
    const pool = getPool();
    const [rows] = await pool.query(`
      SELECT
        u1.id AS p1Id,
        u1.name AS p1Name,
        u1.avatar AS p1Avatar,
        u1.avatar_url AS p1AvatarUrl,
        u2.id AS p2Id,
        u2.name AS p2Name,
        u2.avatar AS p2Avatar,
        u2.avatar_url AS p2AvatarUrl,
        (u1.dates_played + u2.dates_played) AS totalDates,
        GREATEST(u1.streak, u2.streak) AS streak,
        (
          SELECT COUNT(*) FROM memories m WHERE m.user_id IN (u1.id, u2.id)
        ) AS memoriesCount
      FROM users u1
      JOIN users u2 ON u2.id = u1.partner_id
      WHERE u1.partner_id IS NOT NULL AND u1.id < u2.id
    `);

    const couples = rows
      .map((r) => {
        const totalDates = Number(r.totalDates || 0);
        const streak = Number(r.streak || 1);
        const memoriesCount = Number(r.memoriesCount || 0);
        const score = totalDates * 100 + streak * 25 + memoriesCount * 15;
        return {
          pairKey: `${r.p1Id}-${r.p2Id}`,
          p1: { id: r.p1Id, name: r.p1Name, avatar: r.p1Avatar, avatarUrl: r.p1AvatarUrl || null },
          p2: { id: r.p2Id, name: r.p2Name, avatar: r.p2Avatar, avatarUrl: r.p2AvatarUrl || null },
          totalDates,
          streak,
          memoriesCount,
          score,
        };
      })
      .sort((a, b) => b.score - a.score)
      .slice(0, 25)
      .map((c, idx) => ({ ...c, rank: idx + 1 }));

    return res.json({ couples });
  } catch (err) {
    console.error('Leaderboard error:', err);
    return res.status(500).json({ error: 'Server error loading leaderboard' });
  }
});

function requireAdmin(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) {
    return res.status(401).json({ error: 'Admin authentication required' });
  }
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    if (decoded?.role !== 'admin') {
      return res.status(403).json({ error: 'Admin access only' });
    }
    req.admin = decoded;
    next();
  } catch {
    return res.status(401).json({ error: 'Invalid or expired admin session' });
  }
}

app.post('/api/admin/login', (req, res) => {
  if (!ADMIN_PASSWORD) {
    return res.status(503).json({ error: 'Admin login is not configured on this server' });
  }
  const pwd = String(req.body.password || '');
  const pwdBuf = Buffer.from(pwd, 'utf8');
  const expectedBuf = Buffer.from(ADMIN_PASSWORD, 'utf8');
  if (!pwd || pwdBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(pwdBuf, expectedBuf)) {
    return res.status(401).json({ error: 'Invalid admin password' });
  }
  const token = jwt.sign({ role: 'admin', at: Date.now() }, JWT_SECRET, { expiresIn: '7d' });
  return res.json({ token });
});

app.get('/api/admin/stats', requireAdmin, async (_req, res) => {
  try {
    const pool = getPool();
    const [[uTotal]] = await pool.query('SELECT COUNT(*) AS c FROM users');
    const [[uPlus]] = await pool.query("SELECT COUNT(*) AS c FROM users WHERE plan = 'plus'");
    const [[uCouples]] = await pool.query('SELECT COUNT(*) AS c FROM users WHERE partner_id IS NOT NULL');
    const [[uFlagged]] = await pool.query('SELECT COUNT(*) AS c FROM users WHERE block_count > 0');
    const [[mTotal]] = await pool.query('SELECT COUNT(*) AS c FROM memories');
    const [[sTotal]] = await pool.query('SELECT COUNT(*) AS c FROM stories WHERE expires_at > CURRENT_TIMESTAMP');
    const [[snTotal]] = await pool.query('SELECT COUNT(*) AS c FROM snaps');
    return res.json({
      totalUsers: Number(uTotal?.c || 0),
      plusUsers: Number(uPlus?.c || 0),
      linkedUsers: Number(uCouples?.c || 0),
      flaggedUsers: Number(uFlagged?.c || 0),
      memories: Number(mTotal?.c || 0),
      activeStories: Number(sTotal?.c || 0),
      snaps: Number(snTotal?.c || 0),
      liveRooms: typeof rooms !== 'undefined' ? rooms.size : 0,
      blindQueue: typeof blindQueue !== 'undefined' ? blindQueue.length : 0,
    });
  } catch (err) {
    console.error('Admin stats error:', err);
    return res.status(500).json({ error: 'Failed to load stats' });
  }
});

app.get('/api/admin/users', requireAdmin, async (req, res) => {
  try {
    const q = String(req.query.q || '').trim().toLowerCase();
    const filter = String(req.query.filter || 'all');
    const pool = getPool();
    const [rows] = await pool.query(
      'SELECT id, name, email, avatar, partner_id, streak, dates_played, block_count, plan, plan_cycle, plan_expires_at, created_at FROM users ORDER BY id DESC LIMIT 250'
    );
    const filtered = rows.filter((u) => {
      if (filter === 'plus' && u.plan !== 'plus') return false;
      if (filter === 'free' && u.plan === 'plus') return false;
      if (filter === 'flagged' && Number(u.block_count || 0) === 0) return false;
      if (q) {
        const match =
          String(u.name || '').toLowerCase().includes(q) ||
          String(u.email || '').toLowerCase().includes(q);
        if (!match) return false;
      }
      return true;
    });
    return res.json({ users: filtered });
  } catch (err) {
    console.error('Admin users error:', err);
    return res.status(500).json({ error: 'Failed to load users' });
  }
});

app.patch('/api/admin/users/:id/plan', requireAdmin, async (req, res) => {
  try {
    const id = Number(req.params.id);
    const nextPlan = req.body.plan === 'plus' ? 'plus' : 'free';
    const cycle = nextPlan === 'plus' ? (req.body.cycle === 'yearly' ? 'yearly' : 'monthly') : null;
    const expiresAt = nextPlan === 'plus'
      ? new Date(Date.now() + (cycle === 'yearly' ? 365 : 30) * 86400000)
      : null;
    const pool = getPool();
    await pool.query(
      'UPDATE users SET plan = ?, plan_cycle = ?, plan_expires_at = ? WHERE id = ?',
      [nextPlan, cycle, expiresAt, id]
    );
    io.to(`user:${id}`).emit('user:sync', { reason: 'plan_updated' });
    return res.json({ ok: true });
  } catch (err) {
    console.error('Admin plan error:', err);
    return res.status(500).json({ error: 'Failed to update plan' });
  }
});

app.patch('/api/admin/users/:id/reset-blocks', requireAdmin, async (req, res) => {
  try {
    const id = Number(req.params.id);
    const pool = getPool();
    await pool.query('UPDATE users SET block_count = 0 WHERE id = ?', [id]);
    io.to(`user:${id}`).emit('user:sync', { reason: 'safety_updated' });
    return res.json({ ok: true });
  } catch (err) {
    console.error('Admin reset blocks error:', err);
    return res.status(500).json({ error: 'Failed to reset blocks' });
  }
});

app.delete('/api/admin/users/:id', requireAdmin, async (req, res) => {
  try {
    const userId = Number(req.params.id);
    const pool = getPool();
    await pool.query('UPDATE users SET partner_id = NULL WHERE partner_id = ?', [userId]);
    await pool.query('DELETE FROM partner_requests WHERE sender_id = ? OR receiver_id = ?', [userId, userId]);
    await pool.query('DELETE FROM user_blocks WHERE blocker_id = ? OR blocked_id = ?', [userId, userId]);
    await pool.query('DELETE FROM memories WHERE user_id = ?', [userId]);
    await pool.query('DELETE FROM snaps WHERE sender_id = ? OR receiver_id = ?', [userId, userId]);
    await pool.query('DELETE FROM stories WHERE user_id = ?', [userId]);
    await pool.query('DELETE FROM custom_cards WHERE user_id = ?', [userId]);
    await pool.query('DELETE FROM users WHERE id = ?', [userId]);
    return res.json({ ok: true });
  } catch (err) {
    console.error('Admin delete user error:', err);
    return res.status(500).json({ error: 'Failed to delete user' });
  }
});

app.get('/api/admin/stories', requireAdmin, async (_req, res) => {
  try {
    const pool = getPool();
    const [stories] = await pool.query(
      `SELECT s.id, s.user_id, s.image_data, s.caption, s.created_at, s.expires_at, u.name AS userName
       FROM stories s
       JOIN users u ON u.id = s.user_id
       WHERE s.expires_at > CURRENT_TIMESTAMP
       ORDER BY s.created_at DESC
       LIMIT 60`
    );
    return res.json({ stories });
  } catch (err) {
    console.error('Admin stories error:', err);
    return res.status(500).json({ error: 'Failed to load stories' });
  }
});

app.delete('/api/admin/stories/:id', requireAdmin, async (req, res) => {
  try {
    const pool = getPool();
    await pool.query('DELETE FROM stories WHERE id = ?', [Number(req.params.id)]);
    return res.json({ ok: true });
  } catch (err) {
    console.error('Admin delete story error:', err);
    return res.status(500).json({ error: 'Failed to delete story' });
  }
});

app.get('/admin', (_req, res) => {
  res.type('html').send(`<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>Admin Panel — Date Night Board</title>
  <style>
    *{box-sizing:border-box}
    body{margin:0;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;background:#110c21;color:#f5f0ff;min-height:100vh}
    .container{max-width:1100px;margin:0 auto;padding:24px 16px}
    .card{background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.12);border-radius:18px;padding:18px}
    .row{display:flex;gap:12px;flex-wrap:wrap;align-items:center}
    .grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:12px;margin:16px 0}
    .stat{background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.1);border-radius:14px;padding:14px}
    .stat b{display:block;font-size:1.5rem;color:#FFD166;margin-top:4px}
    .stat span{font-size:0.78rem;color:#b8b0d0}
    input,select{background:#1b1433;border:1px solid rgba(255,255,255,0.18);color:#fff;padding:10px 12px;border-radius:10px;font-size:0.9rem}
    button{cursor:pointer;border:0;border-radius:10px;padding:9px 14px;font-weight:700;font-size:0.82rem}
    .btn-gold{background:linear-gradient(135deg,#FFD166,#FF9F68);color:#161129}
    .btn-pink{background:#FF4D6D;color:#fff}
    .btn-soft{background:rgba(255,255,255,0.1);color:#fff}
    table{width:100%;border-collapse:collapse;margin-top:12px;font-size:0.85rem}
    th,td{text-align:left;padding:10px 8px;border-bottom:1px solid rgba(255,255,255,0.08)}
    th{color:#FFD166;font-size:0.75rem;text-transform:uppercase}
    .badge{display:inline-block;padding:3px 8px;border-radius:999px;font-size:0.72rem;font-weight:700}
    .b-plus{background:rgba(255,209,102,0.2);color:#FFD166}
    .b-free{background:rgba(255,255,255,0.1);color:#ccc}
    .b-flag{background:rgba(255,77,109,0.22);color:#FF9EBB}
    .stories{display:grid;grid-template-columns:repeat(auto-fill,minmax(160px,1fr));gap:12px;margin-top:12px}
    .story-card{background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.1);border-radius:12px;overflow:hidden}
    .story-card img{width:100%;height:140px;object-fit:cover;display:block}
    .story-meta{padding:8px;font-size:0.78rem}
  </style>
</head>
<body>
  <div class="container">
    <div id="loginBox" class="card" style="max-width:400px;margin:70px auto;display:none">
      <h2 style="margin-top:0;color:#FFD166">Date Night Board Admin</h2>
      <p style="font-size:0.85rem;color:#c2b9dc">Sign in with your admin password to manage users, plans, and stories.</p>
      <div class="row" style="margin-top:12px">
        <input id="adminPwd" type="password" placeholder="Admin Password" style="flex:1" />
        <button class="btn-gold" onclick="doLogin()">Sign In</button>
      </div>
      <p id="loginErr" style="color:#FF6B8B;font-size:0.82rem"></p>
    </div>

    <div id="dashBox" style="display:none">
      <div class="row" style="justify-content:space-between;margin-bottom:14px">
        <div>
          <h1 style="margin:0;font-size:1.5rem;color:#FFD166">Date Night Board — Admin</h1>
          <span style="font-size:0.82rem;color:#b8b0d0">Live Users, Subscriptions & Safety Moderation</span>
        </div>
        <div class="row">
          <button class="btn-soft" onclick="loadAll()">Refresh</button>
          <button class="btn-pink" onclick="logout()">Logout</button>
        </div>
      </div>

      <div id="statsGrid" class="grid"></div>

      <div class="card" style="overflow-x:auto">
        <div class="row" style="justify-content:space-between">
          <h3 style="margin:0">Users Management</h3>
          <div class="row">
            <input id="searchQ" placeholder="Search name or email..." oninput="loadUsers()" />
            <select id="filterSel" onchange="loadUsers()">
              <option value="all">All Users</option>
              <option value="plus">Plus Only</option>
              <option value="free">Free Only</option>
              <option value="flagged">Flagged (Blocked &gt; 0)</option>
            </select>
          </div>
        </div>
        <table>
          <thead>
            <tr>
              <th>ID</th><th>User</th><th>Plan</th><th>Streak / Dates</th><th>Blocks</th><th>Actions</th>
            </tr>
          </thead>
          <tbody id="usersBody"></tbody>
        </table>
      </div>

      <div class="card" style="margin-top:16px">
        <h3 style="margin:0">Active 24h Stories Moderation</h3>
        <div id="storiesBox" class="stories"></div>
      </div>
    </div>
  </div>

  <script>
    const KEY = 'dnb_admin_token';
    const token = () => localStorage.getItem(KEY) || '';
    async function api(url, opts = {}) {
      const res = await fetch(url, {
        ...opts,
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token(), ...(opts.headers || {}) }
      });
      if (res.status === 401 || res.status === 403) { logout(); throw new Error('Unauthorized'); }
      return res.json();
    }
    async function doLogin() {
      const pwd = document.getElementById('adminPwd').value;
      const res = await fetch('/api/admin/login', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password: pwd })
      });
      const data = await res.json();
      if (!res.ok) { document.getElementById('loginErr').textContent = data.error || 'Wrong password'; return; }
      localStorage.setItem(KEY, data.token);
      init();
    }
    function logout() { localStorage.removeItem(KEY); init(); }
    async function loadStats() {
      const s = await api('/api/admin/stats');
      const items = [
        ['Total Users', s.totalUsers], ['Plus Users', s.plusUsers], ['Linked Users', s.linkedUsers],
        ['Flagged Users', s.flaggedUsers], ['Live Rooms', s.liveRooms], ['Active Stories', s.activeStories],
        ['Snaps Sent', s.snaps], ['Saved Memories', s.memories]
      ];
      document.getElementById('statsGrid').innerHTML = items.map(([k, v]) =>
        '<div class="stat"><span>' + k + '</span><b>' + v + '</b></div>'
      ).join('');
    }
    async function loadUsers() {
      const q = encodeURIComponent(document.getElementById('searchQ').value || '');
      const f = encodeURIComponent(document.getElementById('filterSel').value || 'all');
      const data = await api('/api/admin/users?q=' + q + '&filter=' + f);
      document.getElementById('usersBody').innerHTML = (data.users || []).map(u => {
        const isPlus = u.plan === 'plus';
        const blocks = Number(u.block_count || 0);
        return '<tr>' +
          '<td>#' + u.id + '</td>' +
          '<td><b>' + esc(u.name) + '</b><br><small style="color:#b8b0d0">' + esc(u.email) + '</small></td>' +
          '<td><span class="badge ' + (isPlus ? 'b-plus' : 'b-free') + '">' + (isPlus ? 'PLUS (' + (u.plan_cycle || 'mo') + ')' : 'FREE') + '</span></td>' +
          '<td>' + (u.streak || 0) + '🔥 / ' + (u.dates_played || 0) + '🎲</td>' +
          '<td>' + (blocks > 0 ? '<span class="badge b-flag">' + blocks + ' blocks</span>' : '0') + '</td>' +
          '<td class="row">' +
            '<button class="btn-gold" onclick="setPlan(' + u.id + ',\\'' + (isPlus ? 'free' : 'plus') + '\\')">' + (isPlus ? 'Set Free' : 'Give Plus') + '</button>' +
            (blocks > 0 ? '<button class="btn-soft" onclick="resetBlocks(' + u.id + ')">Reset Blocks</button>' : '') +
            '<button class="btn-pink" onclick="delUser(' + u.id + ')">Delete</button>' +
          '</td>' +
        '</tr>';
      }).join('') || '<tr><td colspan="6" style="text-align:center;color:#999">No users found</td></tr>';
    }
    async function loadStories() {
      const data = await api('/api/admin/stories');
      document.getElementById('storiesBox').innerHTML = (data.stories || []).map(s =>
        '<div class="story-card"><img src="' + s.image_data + '" /><div class="story-meta"><b>' + esc(s.userName) + '</b><div style="color:#ccc;margin:4px 0">' + esc(s.caption || '') + '</div><button class="btn-pink" style="width:100%" onclick="delStory(' + s.id + ')">Remove Story</button></div></div>'
      ).join('') || '<p style="color:#999;font-size:0.85rem">No active stories right now.</p>';
    }
    async function setPlan(id, plan) { await api('/api/admin/users/' + id + '/plan', { method: 'PATCH', body: JSON.stringify({ plan, cycle: 'monthly' }) }); loadAll(); }
    async function resetBlocks(id) { await api('/api/admin/users/' + id + '/reset-blocks', { method: 'PATCH' }); loadAll(); }
    async function delUser(id) { if (!confirm('Permanently delete user #' + id + '?')) return; await api('/api/admin/users/' + id, { method: 'DELETE' }); loadAll(); }
    async function delStory(id) { await api('/api/admin/stories/' + id, { method: 'DELETE' }); loadStories(); }
    function esc(s) { return String(s || '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
    async function loadAll() { await Promise.all([loadStats(), loadUsers(), loadStories()]); }
    function init() {
      const has = !!token();
      document.getElementById('loginBox').style.display = has ? 'none' : 'block';
      document.getElementById('dashBox').style.display = has ? 'block' : 'none';
      if (has) loadAll();
    }
    init();
  </script>
</body>
</html>`);
});

// Serve built React frontend (dist/) in production (e.g., cPanel Node.js App)
const distDir = path.resolve(__dirname, '../dist');
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.get('/{*splat}', (req, res, next) => {
    if (req.path.startsWith('/api') || req.path.startsWith('/socket.io')) {
      return next();
    }
    return res.sendFile(path.join(distDir, 'index.html'));
  });
}

initDb()
  .then(() => {
    httpServer.listen(PORT, () => {
      console.log(`Date Night Board Auth & WebRTC Server listening on http://localhost:${PORT}`);
    });
  })
  .catch((err) => {
    console.error('Failed to connect to MySQL:', err.message);
    process.exit(1);
  });
