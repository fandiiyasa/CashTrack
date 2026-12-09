import { Router } from 'express';
import pool from '../db.js';
import { idKategoriTotal, NAMA_KATEGORI_TOTAL } from '../utils/batasTotal.js';
import { cekBatasHarian, tanggalJakarta } from '../utils/batasHarian.js';

const router = Router();

// Query detail dipakai GET satu dan daftar; selalu difilter oleh user_id dari session.
const PILIH_DETAIL = `SELECT t.id, t.kategori_id, k.nama AS kategori_nama,
  t.tipe, t.nominal, t.tanggal::text AS tanggal, t.catatan
  FROM transaksi t
  LEFT JOIN kategori k ON k.id = t.kategori_id
  WHERE t.id = $1 AND t.user_id = $2`;

const GRUP_KATEGORI = {
  Makan: 'Harian',
  Jajan: 'Harian',
  'Belanja Harian': 'Harian',
  Hiburan: 'Urgent',
  'Kebutuhan Urgent': 'Urgent',
  Transportasi: 'Harian',
};

// Cari atau buat kategori berdasarkan nama; menolak kategori khusus batas total.
async function resolveKategori(namaInput, tipe) {
  const nama = String(namaInput || '').trim();
  if (!nama) return { error: 'Kategori wajib dipilih' };
  if (nama.length > 50) return { error: 'Nama kategori maksimal 50 karakter' };
  if (nama === NAMA_KATEGORI_TOTAL) {
    return { error: 'Kategori khusus batas total tidak boleh dipakai transaksi' };
  }

  const ada = await pool.query(
    'SELECT id, nama FROM kategori WHERE LOWER(nama) = LOWER($1) LIMIT 1',
    [nama]
  );
  if (ada.rowCount > 0) return { id: ada.rows[0].id, nama: ada.rows[0].nama };

  const grup = GRUP_KATEGORI[nama] || null;
  const dibuat = await pool.query(
    'INSERT INTO kategori (nama, tipe, grup) VALUES ($1, $2, $3) RETURNING id, nama',
    [nama, tipe, grup]
  );
  return { id: dibuat.rows[0].id, nama: dibuat.rows[0].nama };
}

// Validasi bersama untuk POST dan PUT; mengembalikan data siap simpan atau null.
async function validasiTransaksi(req, res) {
  const { kategori_id, kategori_nama, tipe, nominal, tanggal, catatan } = req.body || {};

  if (!tipe || !nominal || !tanggal) {
    res.status(400).json({ pesan: 'tipe, nominal, dan tanggal wajib diisi' });
    return null;
  }
  if (!['masuk', 'keluar'].includes(tipe)) {
    res.status(400).json({ pesan: "tipe harus 'masuk' atau 'keluar'" });
    return null;
  }
  if (!Number.isFinite(Number(nominal)) || Number(nominal) <= 0) {
    res.status(400).json({ pesan: 'nominal harus lebih dari 0' });
    return null;
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(tanggal)) {
    res.status(400).json({ pesan: 'tanggal harus berformat YYYY-MM-DD' });
    return null;
  }
  const hariIni = tanggalJakarta();
  if (tanggal > hariIni) {
    res.status(400).json({ pesan: 'Tanggal tidak boleh melebihi hari ini' });
    return null;
  }

  let kategori;
  if (kategori_nama !== undefined && kategori_nama !== null && String(kategori_nama).trim() !== '') {
    kategori = await resolveKategori(kategori_nama, tipe);
  } else if (kategori_id) {
    if (Number(kategori_id) === (await idKategoriTotal())) {
      res.status(400).json({ pesan: 'Kategori khusus batas total tidak boleh dipakai transaksi' });
      return null;
    }
    const ada = await pool.query('SELECT id, nama FROM kategori WHERE id = $1', [kategori_id]);
    if (ada.rowCount === 0) {
      res.status(400).json({ pesan: 'Kategori tidak ditemukan' });
      return null;
    }
    kategori = { id: ada.rows[0].id, nama: ada.rows[0].nama };
  } else {
    res.status(400).json({ pesan: 'Kategori wajib dipilih' });
    return null;
  }

  if (kategori.error) {
    res.status(400).json({ pesan: kategori.error });
    return null;
  }

  return {
    kategori_id: kategori.id,
    tipe,
    nominal: Number(nominal),
    tanggal,
    catatan: catatan || null,
  };
}

// Pesan penolakan saat pengeluaran akan melewati batas harian.
function tolakBatasHarian(res, cek) {
  const rupiah = (nilai) => `Rp ${Number(nilai).toLocaleString('id-ID')}`;
  return res.status(409).json({
    pesan: `Pengeluaran ditolak. Batas harian ${rupiah(cek.batas_harian)} sudah tercapai; sisa ${rupiah(cek.sisa)}.`,
    batas_harian: cek.batas_harian,
    pengeluaran: cek.pengeluaran,
    sisa: cek.sisa,
  });
}

// GET /api/transaksi — semua transaksi milik pengguna yang login.
router.get('/', async (req, res) => {
  try {
    const hasil = await pool.query(
      `SELECT t.id, t.kategori_id, k.nama AS kategori_nama,
        t.tipe, t.nominal, t.tanggal::text AS tanggal, t.catatan
       FROM transaksi t
       LEFT JOIN kategori k ON k.id = t.kategori_id
       WHERE t.user_id = $1
       ORDER BY t.tanggal DESC, t.id DESC`,
      [req.user_id]
    );
    res.json(hasil.rows);
  } catch (error) {
    console.error('Gagal mengambil transaksi:', error.message);
    res.status(500).json({ pesan: 'Gagal mengambil transaksi' });
  }
});

// GET /api/transaksi/:id — satu transaksi, tetap dibatasi oleh user_id.
router.get('/:id', async (req, res) => {
  try {
    const hasil = await pool.query(PILIH_DETAIL, [req.params.id, req.user_id]);
    if (hasil.rowCount === 0) {
      return res.status(404).json({ pesan: 'Transaksi tidak ditemukan' });
    }
    res.json(hasil.rows[0]);
  } catch (error) {
    console.error('Gagal mengambil transaksi:', error.message);
    res.status(500).json({ pesan: 'Gagal mengambil transaksi' });
  }
});

// POST /api/transaksi — user_id diambil dari session, bukan dari body.
router.post('/', async (req, res) => {
  const data = await validasiTransaksi(req, res);
  if (!data) return;

  try {
    if (data.tipe === 'keluar') {
      const cek = await cekBatasHarian(req.user_id, data.tanggal, data.nominal);
      if (!cek.boleh) return tolakBatasHarian(res, cek);
    }

    const hasil = await pool.query(
      `INSERT INTO transaksi (user_id, kategori_id, tipe, nominal, tanggal, catatan)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING id`,
      [req.user_id, data.kategori_id, data.tipe, data.nominal, data.tanggal, data.catatan]
    );
    const detail = await pool.query(PILIH_DETAIL, [hasil.rows[0].id, req.user_id]);
    res.status(201).json(detail.rows[0]);
  } catch (error) {
    console.error('Gagal membuat transaksi:', error.message);
    res.status(500).json({ pesan: 'Gagal membuat transaksi' });
  }
});

// PUT /api/transaksi/:id — hanya transaksi milik sendiri yang boleh diubah.
router.put('/:id', async (req, res) => {
  const data = await validasiTransaksi(req, res);
  if (!data) return;

  try {
    if (data.tipe === 'keluar') {
      const cek = await cekBatasHarian(req.user_id, data.tanggal, data.nominal, req.params.id);
      if (!cek.boleh) return tolakBatasHarian(res, cek);
    }

    const hasil = await pool.query(
      `UPDATE transaksi
       SET kategori_id = $1, tipe = $2, nominal = $3, tanggal = $4, catatan = $5
       WHERE id = $6 AND user_id = $7
       RETURNING id`,
      [data.kategori_id, data.tipe, data.nominal, data.tanggal, data.catatan, req.params.id, req.user_id]
    );
    if (hasil.rowCount === 0) {
      return res.status(404).json({ pesan: 'Transaksi tidak ditemukan' });
    }
    const detail = await pool.query(PILIH_DETAIL, [req.params.id, req.user_id]);
    res.json(detail.rows[0]);
  } catch (error) {
    console.error('Gagal mengubah transaksi:', error.message);
    res.status(500).json({ pesan: 'Gagal mengubah transaksi' });
  }
});

// DELETE /api/transaksi/:id — hanya transaksi milik sendiri yang boleh dihapus.
router.delete('/:id', async (req, res) => {
  try {
    const hasil = await pool.query(
      'DELETE FROM transaksi WHERE id = $1 AND user_id = $2 RETURNING id',
      [req.params.id, req.user_id]
    );
    if (hasil.rowCount === 0) {
      return res.status(404).json({ pesan: 'Transaksi tidak ditemukan' });
    }
    res.json({ pesan: 'Transaksi dihapus', id: hasil.rows[0].id });
  } catch (error) {
    console.error('Gagal menghapus transaksi:', error.message);
    res.status(500).json({ pesan: 'Gagal menghapus transaksi' });
  }
});

export default router;
