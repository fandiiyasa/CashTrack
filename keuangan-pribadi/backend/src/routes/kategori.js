import { Router } from 'express';
import pool from '../db.js';
import { NAMA_KATEGORI_TOTAL } from '../utils/batasTotal.js';

const router = Router();
const GRUP_VALID = ['Harian', 'Urgent'];

// GET /api/kategori — daftar kategori untuk form transaksi dan pengelompokan.
// Kategori khusus batas total disembunyikan.
router.get('/', async (_req, res) => {
  try {
    const hasil = await pool.query(
      `SELECT id, nama, tipe, grup
       FROM kategori
       WHERE nama <> $1
       ORDER BY id`,
      [NAMA_KATEGORI_TOTAL]
    );
    res.json(hasil.rows);
  } catch (error) {
    console.error('Gagal mengambil kategori:', error.message);
    res.status(500).json({ pesan: 'Gagal mengambil kategori' });
  }
});

// POST /api/kategori — masukkan kategori ke grup Harian/Urgent.
// Menerima { kategori_id, grup } untuk kategori lama, atau { nama, grup } untuk baru.
router.post('/', async (req, res) => {
  const { kategori_id, nama, grup } = req.body || {};

  if (!GRUP_VALID.includes(grup)) {
    return res.status(400).json({ pesan: "grup harus 'Harian' atau 'Urgent'" });
  }

  try {
    if (kategori_id) {
      const hasil = await pool.query(
        `UPDATE kategori
         SET grup = $1
         WHERE id = $2 AND tipe = 'keluar' AND nama <> $3
         RETURNING id, nama, tipe, grup`,
        [grup, Number(kategori_id), NAMA_KATEGORI_TOTAL]
      );
      if (hasil.rowCount === 0) {
        return res.status(404).json({ pesan: 'Kategori tidak ditemukan' });
      }
      return res.json(hasil.rows[0]);
    }

    const bersih = String(nama || '').trim();
    if (!bersih || bersih === NAMA_KATEGORI_TOTAL) {
      return res.status(400).json({ pesan: 'nama kategori tidak valid' });
    }

    // Nama kategori bersifat global dan case-insensitive.
    // Duplikat ditolak agar tidak muncul lagi di daftar Harian maupun Urgent.
    const cari = await pool.query(
      `SELECT id, nama, tipe, grup FROM kategori
       WHERE LOWER(nama) = LOWER($1) AND nama <> $2`,
      [bersih, NAMA_KATEGORI_TOTAL]
    );

    if (cari.rowCount > 0) {
      return res.status(409).json({
        pesan: `Kategori "${cari.rows[0].nama}" sudah ada.`,
        duplikat: true,
        kategori: cari.rows[0],
      });
    }

    const buat = await pool.query(
      `INSERT INTO kategori (nama, tipe, grup)
       VALUES ($1, 'keluar', $2)
       RETURNING id, nama, tipe, grup`,
      [bersih, grup]
    );
    res.status(201).json(buat.rows[0]);
  } catch (error) {
    console.error('Gagal menyimpan kategori:', error.message);
    res.status(500).json({ pesan: 'Gagal menyimpan kategori' });
  }
});

// DELETE /api/kategori/:id — hapus kategori permanen tanpa membuat pengganti.
// Transaksi yang memakainya direset (kategori_id = NULL) agar tidak ada kategori baru muncul.
router.delete('/:id', async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ pesan: 'id kategori tidak valid' });
  }

  const klien = await pool.connect();
  try {
    await klien.query('BEGIN');

    // Kunci baris agar tidak ada transaksi baru yang memakai kategori saat penghapusan.
    const cari = await klien.query(
      'SELECT id, nama, tipe, grup FROM kategori WHERE id = $1 FOR UPDATE',
      [id]
    );
    if (cari.rowCount === 0) {
      await klien.query('ROLLBACK');
      return res.status(404).json({ pesan: 'Kategori tidak ditemukan' });
    }
    if (cari.rows[0].nama === NAMA_KATEGORI_TOTAL) {
      await klien.query('ROLLBACK');
      return res.status(400).json({ pesan: 'Kategori batas total tidak boleh dihapus' });
    }

    // Reset transaksi lebih dulu agar FK tidak menghalangi penghapusan kategori.
    const direset = await klien.query(
      'UPDATE transaksi SET kategori_id = NULL WHERE kategori_id = $1',
      [id]
    );
    // Anggaran per kategori adalah fitur lama; barisnya ikut dibersihkan.
    const hapusAnggaran = await klien.query('DELETE FROM anggaran WHERE kategori_id = $1', [id]);

    const hapus = await klien.query(
      'DELETE FROM kategori WHERE id = $1 RETURNING id, nama, tipe, grup',
      [id]
    );
    await klien.query('COMMIT');
    res.json({
      pesan: `Kategori "${hapus.rows[0].nama}" dihapus permanen. ${direset.rowCount} transaksi direset tanpa kategori.`,
      kategori: hapus.rows[0],
      transaksiDireset: direset.rowCount,
      anggaranDihapus: hapusAnggaran.rowCount,
    });
  } catch (error) {
    await klien.query('ROLLBACK').catch(() => {});
    console.error('Gagal menghapus kategori:', error.message);
    res.status(500).json({ pesan: 'Gagal menghapus kategori' });
  } finally {
    klien.release();
  }
});

export default router;
