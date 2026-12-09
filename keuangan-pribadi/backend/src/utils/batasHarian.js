import pool from '../db.js';
import { mingguDariTanggal } from './bulan.js';

// Hari ini menurut zona waktu pengguna (WIB), bukan zona waktu container.
export function tanggalJakarta(sekarang = new Date()) {
  const bagian = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(sekarang);
  const ambil = (tipe) => bagian.find((butir) => butir.type === tipe)?.value;
  return `${ambil('year')}-${ambil('month')}-${ambil('day')}`;
}

// Minggu ISO (Senin–Minggu) dari tanggal YYYY-MM-DD.
export function mingguDariTanggalIso(tanggal) {
  const [tahun, bulan, hari] = String(tanggal).split('-').map(Number);
  return mingguDariTanggal(new Date(Date.UTC(tahun, bulan - 1, hari)));
}

export function mingguBerjalanJakarta() {
  return mingguDariTanggalIso(tanggalJakarta());
}

// Ringkasan batas harian untuk satu tanggal.
// Batas mingguan hanya diisi sekali per minggu; batas harian = batas mingguan / 7.
export async function ringkasanBatasHarian(user_id, { minggu, tanggal } = {}) {
  const tgl = tanggal || tanggalJakarta();
  const mgg = minggu || mingguDariTanggalIso(tgl);

  const [batas, pengeluaran] = await Promise.all([
    pool.query(
      'SELECT batas_mingguan FROM batas_harian WHERE user_id = $1 AND minggu = $2',
      [user_id, mgg]
    ),
    pool.query(
      `SELECT COALESCE(SUM(nominal), 0) AS total
       FROM transaksi
       WHERE user_id = $1 AND tipe = 'keluar' AND tanggal = $2::date`,
      [user_id, tgl]
    ),
  ]);

  const total = Number(pengeluaran.rows[0].total);
  const batasMingguan = batas.rowCount > 0 ? Number(batas.rows[0].batas_mingguan) : null;
  const batasHarian = batasMingguan === null ? null : batasMingguan / 7;
  const sisa = batasHarian === null ? null : batasHarian - total;

  return {
    minggu: mgg,
    tanggal: tgl,
    batas_mingguan: batasMingguan,
    batas_harian: batasHarian,
    pengeluaran: total,
    sisa,
    tercapai: sisa !== null && sisa <= 0,
  };
}

// Simpan batas mingguan (bukan batas harian) untuk minggu tertentu.
export async function simpanBatasHarian(user_id, minggu, batasMingguan) {
  await pool.query(
    `INSERT INTO batas_harian (user_id, minggu, batas_mingguan)
     VALUES ($1, $2, $3)
     ON CONFLICT (user_id, minggu)
     DO UPDATE SET batas_mingguan = EXCLUDED.batas_mingguan`,
    [user_id, minggu, batasMingguan]
  );
  return ringkasanBatasHarian(user_id, { minggu, tanggal: tanggalJakarta() });
}

// Periksa apakah pengeluaran baru masih muat dalam batas harian tanggal tersebut.
// kecualiId dipakai saat mengubah transaksi agar nominal lama tidak dihitung dua kali.
export async function cekBatasHarian(user_id, tanggal, nominalTambahan, kecualiId = null) {
  const minggu = mingguDariTanggalIso(tanggal);
  const batas = await pool.query(
    'SELECT batas_mingguan FROM batas_harian WHERE user_id = $1 AND minggu = $2',
    [user_id, minggu]
  );

  // Belum ada batas untuk minggu ini: pengeluaran tidak dibatasi.
  if (batas.rowCount === 0) {
    return { boleh: true, minggu, batas_harian: null, pengeluaran: null, sisa: null };
  }

  const parameter = [user_id, tanggal];
  let kecuali = '';
  if (kecualiId) {
    parameter.push(Number(kecualiId));
    kecuali = ` AND id <> $3`;
  }
  const pengeluaran = await pool.query(
    `SELECT COALESCE(SUM(nominal), 0) AS total
     FROM transaksi
     WHERE user_id = $1 AND tipe = 'keluar' AND tanggal = $2::date${kecuali}`,
    parameter
  );

  const total = Number(pengeluaran.rows[0].total);
  const batasHarian = Number(batas.rows[0].batas_mingguan) / 7;
  const totalBaru = total + Number(nominalTambahan);
  // Toleransi kecil untuk pembulatan pecahan (batas mingguan / 7).
  const boleh = totalBaru <= batasHarian + 0.0001;

  return {
    boleh,
    minggu,
    batas_harian: batasHarian,
    pengeluaran: total,
    sisa: Math.max(0, batasHarian - total),
  };
}
