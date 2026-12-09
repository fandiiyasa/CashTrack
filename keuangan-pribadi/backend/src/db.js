import pg from 'pg';
import { config } from './config.js';

// Satu pool koneksi dipakai bersama seluruh rute API.
const pool = new pg.Pool(config.db);

// Pemeriksaan koneksi untuk health check (tanpa input pengguna).
export async function cekKoneksi() {
  const hasil = await pool.query('SELECT 1 AS ok');
  return hasil.rows[0].ok === 1;
}

// Migrasi ringan agar database lama tetap kompatibel dengan fitur baru.
export async function pastikanSkema() {
  await pool.query(
    `ALTER TABLE kategori
     ADD COLUMN IF NOT EXISTS grup VARCHAR(10) CHECK (grup IN ('Harian','Urgent'))`
  );
  await pool.query(
    `INSERT INTO kategori (nama, tipe, grup)
     SELECT '__BATAS_TOTAL__', 'keluar', NULL
     WHERE NOT EXISTS (SELECT 1 FROM kategori WHERE nama = '__BATAS_TOTAL__')`
  );
  // Batas harian disimpan per minggu (YYYY-Www); batas harian = batas mingguan / 7.
  await pool.query(
    `CREATE TABLE IF NOT EXISTS batas_harian (
       id SERIAL PRIMARY KEY,
       user_id INT REFERENCES users(id) ON DELETE CASCADE,
       minggu CHAR(8) NOT NULL,
       batas_mingguan NUMERIC(15,2) NOT NULL CHECK (batas_mingguan > 0),
       UNIQUE (user_id, minggu)
     )`
  );
}

export default pool;
