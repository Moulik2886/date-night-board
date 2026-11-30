import mysql from 'mysql2/promise';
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

let pool = null;

export async function initDb() {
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

  // Ensure new stats & partner-link columns exist if users table was created earlier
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
  ]) {
    try {
      await pool.query(colSql);
    } catch {
      // Column already exists
    }
  }

  await pool.query(`
    CREATE TABLE IF NOT EXISTS memories (
      id INT AUTO_INCREMENT PRIMARY KEY,
      user_id INT NOT NULL,
      badge VARCHAR(50) NOT NULL DEFAULT 'MEMORY',
      prompt_text TEXT NOT NULL,
      partner_name VARCHAR(60) NOT NULL DEFAULT 'Partner',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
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
