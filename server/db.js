import mysql from 'mysql2/promise';
import pg from 'pg';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(__dirname, '.env') });

const DB_CONFIG = {
  host: process.env.DB_HOST || '127.0.0.1',
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
};

const DB_NAME = process.env.DB_NAME || 'date_night_board';
const DATABASE_URL = process.env.DATABASE_URL || '';

let pool = null;

const PG_KEY_MAP = {
  p1id: 'p1Id',
  p1name: 'p1Name',
  p1avatar: 'p1Avatar',
  p1avatarurl: 'p1AvatarUrl',
  p2id: 'p2Id',
  p2name: 'p2Name',
  p2avatar: 'p2Avatar',
  p2avatarurl: 'p2AvatarUrl',
  totaldates: 'totalDates',
  memoriescount: 'memoriesCount',
  createdat: 'createdAt',
  senderid: 'senderId',
  receiverid: 'receiverId',
  userid: 'userId',
  cardtype: 'cardType',
  authorname: 'authorName',
  partnername: 'partnerName',
  imagedata: 'imageData',
  sendername: 'senderName',
  senderavatar: 'senderAvatar',
  expiresat: 'expiresAt',
  authoravatar: 'authorAvatar',
};

function normalizePgRow(row) {
  const out = {};
  for (const [k, v] of Object.entries(row)) {
    out[PG_KEY_MAP[k] || k] = v;
  }
  return out;
}

function createPgCompatPool(connectionString) {
  const pgPool = new pg.Pool({
    connectionString,
    ssl: connectionString.includes('localhost') || connectionString.includes('127.0.0.1')
      ? false
      : { rejectUnauthorized: false },
  });

  return {
    async query(sql, params = []) {
      let idx = 0;
      let pgSql = sql.replace(/\?/g, () => `$${++idx}`);
      const trimmed = pgSql.trim();
      const isInsert = /^INSERT\s+INTO/i.test(trimmed);

      if (isInsert && !/RETURNING\s+/i.test(trimmed)) {
        pgSql = `${trimmed} RETURNING id`;
      }

      const res = await pgPool.query(pgSql, params);
      if (isInsert) {
        return [{ insertId: res.rows[0]?.id }, res.fields];
      }
      return [res.rows.map(normalizePgRow), res.fields];
    },
  };
}

async function initPostgres() {
  pool = createPgCompatPool(DATABASE_URL);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      id SERIAL PRIMARY KEY,
      name VARCHAR(60) NOT NULL,
      email VARCHAR(120) NOT NULL UNIQUE,
      password_hash VARCHAR(255) NOT NULL,
      avatar VARCHAR(20) NOT NULL DEFAULT 'bear',
      dates_played INT NOT NULL DEFAULT 0,
      streak INT NOT NULL DEFAULT 1,
      partner_code VARCHAR(16) UNIQUE,
      partner_id INT NULL,
      anniversary_date DATE NULL,
      next_meet_date DATE NULL,
      next_meet_city VARCHAR(80) NULL,
      last_played_date DATE NULL,
      avatar_url TEXT NULL,
      latest_note TEXT NULL,
      latest_note_from VARCHAR(60) NULL,
      latest_note_at TIMESTAMP NULL,
      gender VARCHAR(20) NOT NULL DEFAULT 'unspecified',
      looking_for VARCHAR(20) NOT NULL DEFAULT 'any',
      block_count INT NOT NULL DEFAULT 0,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);

  for (const colSql of [
    'ALTER TABLE users ADD COLUMN IF NOT EXISTS latest_note TEXT NULL',
    'ALTER TABLE users ADD COLUMN IF NOT EXISTS latest_note_from VARCHAR(60) NULL',
    'ALTER TABLE users ADD COLUMN IF NOT EXISTS latest_note_at TIMESTAMP NULL',
    "ALTER TABLE users ADD COLUMN IF NOT EXISTS gender VARCHAR(20) NOT NULL DEFAULT 'unspecified'",
    "ALTER TABLE users ADD COLUMN IF NOT EXISTS looking_for VARCHAR(20) NOT NULL DEFAULT 'any'",
    'ALTER TABLE users ADD COLUMN IF NOT EXISTS block_count INT NOT NULL DEFAULT 0',
    "ALTER TABLE users ADD COLUMN IF NOT EXISTS plan VARCHAR(16) NOT NULL DEFAULT 'free'",
    'ALTER TABLE users ADD COLUMN IF NOT EXISTS plan_cycle VARCHAR(16) NULL',
    'ALTER TABLE users ADD COLUMN IF NOT EXISTS plan_expires_at TIMESTAMP NULL',
  ]) {
    await pool.query(colSql);
  }

  await pool.query(`
    CREATE TABLE IF NOT EXISTS user_blocks (
      id SERIAL PRIMARY KEY,
      blocker_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      blocked_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      reason VARCHAR(120) NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      UNIQUE (blocker_id, blocked_id)
    )
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS memories (
      id SERIAL PRIMARY KEY,
      user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      badge VARCHAR(50) NOT NULL DEFAULT 'MEMORY',
      prompt_text TEXT NOT NULL,
      partner_name VARCHAR(60) NOT NULL DEFAULT 'Partner',
      image_data TEXT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);
  await pool.query('ALTER TABLE memories ADD COLUMN IF NOT EXISTS image_data TEXT NULL');

  await pool.query(`
    CREATE TABLE IF NOT EXISTS snaps (
      id SERIAL PRIMARY KEY,
      sender_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      receiver_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      image_data TEXT NOT NULL,
      caption VARCHAR(140) NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS stories (
      id SERIAL PRIMARY KEY,
      user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      image_data TEXT NOT NULL,
      caption VARCHAR(140) NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      expires_at TIMESTAMP NOT NULL
    )
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS partner_requests (
      id SERIAL PRIMARY KEY,
      sender_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      receiver_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      status VARCHAR(20) NOT NULL DEFAULT 'pending',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS custom_cards (
      id SERIAL PRIMARY KEY,
      user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      card_type VARCHAR(20) NOT NULL DEFAULT 'talk',
      prompt_text TEXT NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);

  console.log('PostgreSQL connected & schema ready (users, memories, partner_requests, custom_cards)');
  return pool;
}

export async function initDb() {
  if (DATABASE_URL) {
    return initPostgres();
  }

  // Ensure database exists when running locally; on cPanel shared hosting the DB is pre-created
  try {
    const bootstrapConn = await mysql.createConnection(DB_CONFIG);
    await bootstrapConn.query(
      `CREATE DATABASE IF NOT EXISTS \`${DB_NAME}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`
    );
    await bootstrapConn.end();
  } catch {
    // Shared hosting users typically don't have global CREATE DATABASE privilege; proceed directly
  }

  pool = mysql.createPool({
    ...DB_CONFIG,
    database: DB_NAME,
    waitForConnections: true,
    connectionLimit: 10,
  });

  await pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      id INT AUTO_INCREMENT PRIMARY KEY,
      name VARCHAR(60) NOT NULL,
      email VARCHAR(120) NOT NULL UNIQUE,
      password_hash VARCHAR(255) NOT NULL,
      avatar ENUM('bear', 'bunny', 'fox', 'cat') NOT NULL DEFAULT 'bear',
      dates_played INT NOT NULL DEFAULT 0,
      streak INT NOT NULL DEFAULT 1,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    )
  `);

  for (const colSql of [
    'ALTER TABLE users ADD COLUMN dates_played INT NOT NULL DEFAULT 0',
    'ALTER TABLE users ADD COLUMN streak INT NOT NULL DEFAULT 1',
    'ALTER TABLE users ADD COLUMN partner_code VARCHAR(16) UNIQUE',
    'ALTER TABLE users ADD COLUMN partner_id INT NULL',
    'ALTER TABLE users ADD COLUMN anniversary_date DATE NULL',
    'ALTER TABLE users ADD COLUMN next_meet_date DATE NULL',
    'ALTER TABLE users ADD COLUMN next_meet_city VARCHAR(80) NULL',
    'ALTER TABLE users ADD COLUMN last_played_date DATE NULL',
    'ALTER TABLE users ADD COLUMN avatar_url MEDIUMTEXT NULL',
    'ALTER TABLE users ADD COLUMN latest_note TEXT NULL',
    'ALTER TABLE users ADD COLUMN latest_note_from VARCHAR(60) NULL',
    'ALTER TABLE users ADD COLUMN latest_note_at TIMESTAMP NULL',
    "ALTER TABLE users ADD COLUMN gender VARCHAR(20) NOT NULL DEFAULT 'unspecified'",
    "ALTER TABLE users ADD COLUMN looking_for VARCHAR(20) NOT NULL DEFAULT 'any'",
    'ALTER TABLE users ADD COLUMN block_count INT NOT NULL DEFAULT 0',
    "ALTER TABLE users ADD COLUMN plan VARCHAR(16) NOT NULL DEFAULT 'free'",
    'ALTER TABLE users ADD COLUMN plan_cycle VARCHAR(16) NULL',
    'ALTER TABLE users ADD COLUMN plan_expires_at TIMESTAMP NULL',
  ]) {
    try {
      await pool.query(colSql);
    } catch {
      // Column already exists
    }
  }

  await pool.query(`
    CREATE TABLE IF NOT EXISTS user_blocks (
      id INT AUTO_INCREMENT PRIMARY KEY,
      blocker_id INT NOT NULL,
      blocked_id INT NOT NULL,
      reason VARCHAR(120) NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      UNIQUE KEY unique_block (blocker_id, blocked_id),
      FOREIGN KEY (blocker_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (blocked_id) REFERENCES users(id) ON DELETE CASCADE
    )
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS memories (
      id INT AUTO_INCREMENT PRIMARY KEY,
      user_id INT NOT NULL,
      badge VARCHAR(50) NOT NULL DEFAULT 'MEMORY',
      prompt_text TEXT NOT NULL,
      partner_name VARCHAR(60) NOT NULL DEFAULT 'Partner',
      image_data MEDIUMTEXT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    )
  `);
  try {
    await pool.query('ALTER TABLE memories ADD COLUMN image_data MEDIUMTEXT NULL');
  } catch {
    // Column already exists
  }

  await pool.query(`
    CREATE TABLE IF NOT EXISTS snaps (
      id INT AUTO_INCREMENT PRIMARY KEY,
      sender_id INT NOT NULL,
      receiver_id INT NOT NULL,
      image_data MEDIUMTEXT NOT NULL,
      caption VARCHAR(140) NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (sender_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (receiver_id) REFERENCES users(id) ON DELETE CASCADE
    )
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS stories (
      id INT AUTO_INCREMENT PRIMARY KEY,
      user_id INT NOT NULL,
      image_data MEDIUMTEXT NOT NULL,
      caption VARCHAR(140) NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      expires_at TIMESTAMP NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    )
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS partner_requests (
      id INT AUTO_INCREMENT PRIMARY KEY,
      sender_id INT NOT NULL,
      receiver_id INT NOT NULL,
      status ENUM('pending', 'accepted', 'rejected') NOT NULL DEFAULT 'pending',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (sender_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (receiver_id) REFERENCES users(id) ON DELETE CASCADE
    )
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS custom_cards (
      id INT AUTO_INCREMENT PRIMARY KEY,
      user_id INT NOT NULL,
      card_type ENUM('talk', 'dare') NOT NULL DEFAULT 'talk',
      prompt_text TEXT NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    )
  `);

  console.log(`MySQL connected & schema ready (${DB_NAME}.users, memories, partner_requests, custom_cards)`);
  return pool;
}

export function getPool() {
  if (!pool) {
    throw new Error('Database pool not initialized. Call initDb() first.');
  }
  return pool;
}
