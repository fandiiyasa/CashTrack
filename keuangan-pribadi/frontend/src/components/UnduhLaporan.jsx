import { useState } from 'react';
import { unduhLaporanPdf, unduhLaporanMingguanPdf } from '../utils/unduhLaporan.js';

const labelBulan = (ym) => {
  const [y, m] = ym.split('-');
  return new Date(Number(y), Number(m) - 1, 1).toLocaleDateString('id-ID', {
    month: 'long',
    year: 'numeric',
  });
};

// Bentuk minggu ISO berjalan sebagai YYYY-Www (Senin sampai Minggu).
function mingguBerjalan() {
  const sekarang = new Date();
  const hari = new Date(Date.UTC(sekarang.getFullYear(), sekarang.getMonth(), sekarang.getDate()));
  const hariMinggu = hari.getUTCDay() || 7;
  hari.setUTCDate(hari.getUTCDate() + 4 - hariMinggu);
  const tahun = hari.getUTCFullYear();
  const awalTahun = new Date(Date.UTC(tahun, 0, 1));
  const nomor = Math.ceil((((hari - awalTahun) / 86400000) + 1) / 7);
  return `${tahun}-W${String(nomor).padStart(2, '0')}`;
}

// Komponen unduh laporan: PDF bulanan dan mingguan diambil dari API memakai cookie session.
export default function UnduhLaporan({ bulan }) {
  const [minggu, setMinggu] = useState(mingguBerjalan);
  const [pesan, setPesan] = useState('');
  const [memuatBulanan, setMemuatBulanan] = useState(false);
  const [memuatMingguan, setMemuatMingguan] = useState(false);

  async function unduhBulanan() {
    setPesan('');
    setMemuatBulanan(true);
    try {
      await unduhLaporanPdf(bulan);
    } catch (error) {
      setPesan(error.message);
    } finally {
      setMemuatBulanan(false);
    }
  }

  async function unduhMingguan() {
    setPesan('');
    if (!/^\d{4}-W\d{2}$/.test(minggu)) {
      setPesan('Minggu harus berformat YYYY-Www');
      return;
    }
    setMemuatMingguan(true);
    try {
      await unduhLaporanMingguanPdf(minggu);
    } catch (error) {
      setPesan(error.message);
    } finally {
      setMemuatMingguan(false);
    }
  }

  return (
    <section className="unduh">
      <h3>Unduh Laporan</h3>
      <p>Laporan transaksi bulan {labelBulan(bulan)} dan mingguan dalam bentuk PDF bertabel.</p>
      <div className="form-unduh">
        <div className="baris-unduh">
          <label>
            Bulan
            <input type="month" name="bulan_laporan" value={bulan} readOnly />
          </label>
          <button type="button" onClick={unduhBulanan} disabled={memuatBulanan}>
            {memuatBulanan ? 'Menyiapkan…' : 'Unduh Bulanan'}
          </button>
        </div>
        <div className="baris-unduh">
          <label>
            Minggu
            <input
              type="week"
              name="minggu_laporan"
              value={minggu}
              onChange={(event) => setMinggu(event.target.value)}
            />
          </label>
          <button type="button" onClick={unduhMingguan} disabled={memuatMingguan}>
            {memuatMingguan ? 'Menyiapkan…' : 'Unduh Mingguan'}
          </button>
        </div>
      </div>
      {pesan && <p className="pesan" role="alert">{pesan}</p>}
    </section>
  );
}
