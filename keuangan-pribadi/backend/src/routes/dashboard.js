import { Router } from 'express';
import pool from '../db.js';
import { bulanBerjalan, rentangBulan } from '../utils/bulan.js';
import { NAMA_KATEGORI_TOTAL, ringkasanBatasTotal } from '../utils/batasTotal.js';

const router = Router();
const rupiah = (nilai) => `Rp ${Number(nilai).toLocaleString('id-ID')}`;
// Pengeluaran dianggap mendekati batas saat mencapai 80% dari anggaran.
const AMBANG_PERINGATAN = 80;

// GET /api/dashboard — ringkasan, total per grup, dan batas total bulan ini.
router.get('/', async (req, res) => {
  const bulan = req.query.bulan || bulanBerjalan();
  if (!/^\d{4}-\d{2}$/.test(bulan)) {
    return res.status(400).json({ pesan: 'Format bulan harus YYYY-MM' });
  }
  const { awal, akhir } = rentangBulan(bulan);

  try {
    const [ringkasan, kategori, batasTotal] = await Promise.all([
      pool.query(
        `SELECT COALESCE(SUM(nominal) FILTER (WHERE tipe = 'masuk'), 0) AS total_masuk,
                COALESCE(SUM(nominal) FILTER (WHERE tipe = 'keluar'), 0) AS total_keluar
         FROM transaksi
         WHERE user_id = $1 AND tanggal >= $2::date AND tanggal < $3::date`,
        [req.user_id, awal, akhir]
      ),
      // Total pengeluaran per kategori; transaksi tanpa kategori masuk "Lainnya".
      pool.query(
        `WITH pengeluaran AS (
           SELECT kategori_id, SUM(nominal) AS total
           FROM transaksi
           WHERE user_id = $1 AND tipe = 'keluar'
             AND tanggal >= $2::date AND tanggal < $3::date
           GROUP BY kategori_id
         ), gabungan AS (
           SELECT k.id AS kategori_id, k.nama, k.grup, p.total
           FROM kategori k
           INNER JOIN pengeluaran p ON p.kategori_id = k.id
           WHERE k.tipe = 'keluar' AND k.nama <> $4
           UNION ALL
           SELECT NULL::int AS kategori_id, 'Tanpa kategori'::varchar AS nama,
                  'Lainnya'::varchar AS grup, p.total
           FROM pengeluaran p
           WHERE p.kategori_id IS NULL
         )
         SELECT kategori_id, nama, grup, total
         FROM gabungan
         ORDER BY kategori_id NULLS LAST`,
        [req.user_id, awal, akhir, NAMA_KATEGORI_TOTAL]
      ),
      ringkasanBatasTotal(req.user_id, bulan),
    ]);

    const totalMasuk = Number(ringkasan.rows[0].total_masuk);
    const totalKeluar = Number(ringkasan.rows[0].total_keluar);

    const perKategori = kategori.rows.map((baris) => ({
      kategori_id: baris.kategori_id,
      nama: baris.nama,
      grup: baris.grup || 'Lainnya',
      total: Number(baris.total),
    }));

    // Total pengeluaran per grup Harian/Urgent; kategori tanpa grup masuk "Lainnya".
    const perGrup = { Harian: 0, Urgent: 0, Lainnya: 0 };
    perKategori.forEach((baris) => {
      perGrup[baris.grup] = (perGrup[baris.grup] || 0) + baris.total;
    });

    // Alert berdasarkan batas total: terlampaui atau sudah mendekati batas.
    const alert = [];
    if (batasTotal.batas !== null) {
      const persen = Math.round((totalKeluar / batasTotal.batas) * 100);
      if (batasTotal.terlampaui) {
        alert.push(
          `Total pengeluaran ${rupiah(totalKeluar)} melebihi batas ${rupiah(batasTotal.batas)}`
        );
      } else if (persen >= AMBANG_PERINGATAN) {
        alert.push(
          `Pengeluaran sudah ${persen}% dari batas. Sisa ${rupiah(batasTotal.sisa)}`
        );
      }
    }

    res.json({
      bulan,
      total_masuk: totalMasuk,
      total_keluar: totalKeluar,
      saldo: totalMasuk - totalKeluar,
      batas_total: batasTotal,
      per_kategori: perKategori,
      per_grup: perGrup,
      alert,
    });
  } catch (error) {
    console.error('Gagal mengambil dashboard:', error.message);
    res.status(500).json({ pesan: 'Gagal mengambil dashboard' });
  }
});

export default router;
