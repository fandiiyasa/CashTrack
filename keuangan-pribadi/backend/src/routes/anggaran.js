import { Router } from 'express';
import { bulanBerjalan } from '../utils/bulan.js';
import { ringkasanBatasTotal, simpanBatasTotal } from '../utils/batasTotal.js';
import {
  mingguBerjalanJakarta,
  ringkasanBatasHarian,
  simpanBatasHarian,
} from '../utils/batasHarian.js';

const router = Router();
const POLA_BULAN = /^\d{4}-\d{2}$/;
const POLA_MINGGU = /^\d{4}-W\d{2}$/;
const POLA_TANGGAL = /^\d{4}-\d{2}-\d{2}$/;

// GET /api/anggaran/total — ringkasan batas total pengeluaran bulan ini.
router.get('/total', async (req, res) => {
  const bulan = req.query.bulan || bulanBerjalan();
  if (!POLA_BULAN.test(bulan)) {
    return res.status(400).json({ pesan: 'bulan harus berformat YYYY-MM' });
  }

  try {
    res.json(await ringkasanBatasTotal(req.user_id, bulan));
  } catch (error) {
    console.error('Gagal mengambil batas total:', error.message);
    res.status(500).json({ pesan: 'Gagal mengambil batas total' });
  }
});

// POST /api/anggaran/total — tentukan atau ubah batas total bulan ini.
router.post('/total', async (req, res) => {
  const { batas, bulan = bulanBerjalan() } = req.body || {};

  if (!POLA_BULAN.test(bulan)) {
    return res.status(400).json({ pesan: 'bulan harus berformat YYYY-MM' });
  }
  if (!Number.isFinite(Number(batas)) || Number(batas) <= 0) {
    return res.status(400).json({ pesan: 'batas harus lebih dari 0' });
  }

  try {
    const hasil = await simpanBatasTotal(req.user_id, bulan, Number(batas));
    res.json(hasil);
  } catch (error) {
    console.error('Gagal menyimpan batas total:', error.message);
    res.status(500).json({ pesan: 'Gagal menyimpan batas total' });
  }
});

// GET /api/anggaran/harian — ringkasan batas harian (batas mingguan / 7).
router.get('/harian', async (req, res) => {
  const { tanggal, minggu } = req.query;
  if (tanggal && !POLA_TANGGAL.test(tanggal)) {
    return res.status(400).json({ pesan: 'tanggal harus berformat YYYY-MM-DD' });
  }
  if (minggu && !POLA_MINGGU.test(minggu)) {
    return res.status(400).json({ pesan: 'minggu harus berformat YYYY-Www' });
  }

  try {
    res.json(await ringkasanBatasHarian(req.user_id, { tanggal, minggu }));
  } catch (error) {
    console.error('Gagal mengambil batas harian:', error.message);
    res.status(500).json({ pesan: 'Gagal mengambil batas harian' });
  }
});

// POST /api/anggaran/harian — isi batas mingguan; batas harian dihitung otomatis.
router.post('/harian', async (req, res) => {
  const { batas_mingguan, minggu = mingguBerjalanJakarta() } = req.body || {};

  if (!POLA_MINGGU.test(minggu)) {
    return res.status(400).json({ pesan: 'minggu harus berformat YYYY-Www' });
  }
  if (!Number.isFinite(Number(batas_mingguan)) || Number(batas_mingguan) <= 0) {
    return res.status(400).json({ pesan: 'batas mingguan harus lebih dari 0' });
  }

  try {
    const hasil = await simpanBatasHarian(req.user_id, minggu, Number(batas_mingguan));
    res.json(hasil);
  } catch (error) {
    console.error('Gagal menyimpan batas harian:', error.message);
    res.status(500).json({ pesan: 'Gagal menyimpan batas harian' });
  }
});

export default router;
