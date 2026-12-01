import { useState } from 'react';

const API_URL = '';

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

function simpanFile(blob, namaFile) {
  const url = URL.createObjectURL(blob);
  const tautan = document.createElement('a');
  tautan.href = url;
  tautan.download = namaFile;
  document.body.appendChild(tautan);
  tautan.click();
  tautan.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// Komponen unduh laporan: PDF bulanan dan mingguan diambil dari API memakai cookie session.
export default function UnduhLaporan({ bulan }) {
  const [minggu, setMinggu] = useState(mingguBerjalan);
  const [pesan, setPesan] = useState('');
  const [memuatBulanan, setMemuatBulanan] = useState(false);
  const [memuatMingguan, setMemuatMingguan] = useState(false);

  async function ambihPdf(path, namaFile) {
    const respons = await fetch(`${API_URL}${path}`, { credentials: 'include' });
    if (!respons.ok) {
      const isi = await respons.json().catch(() => ({}));
      throw new Error(isi.pesan || 'Gagal mengunduh laporan');
    }
    simpanFile(await respons.blob(), namaFile);
  }

  async function unduhBulanan() {
    setPesan('');
    setMemuatBulanan(true);
    try {
      await ambihPdf(
        `/api/laporan/pdf?bulan=${encodeURIComponent(bulan)}`,
        `laporan-transaksi-${bulan}.pdf`
      );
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
      await ambihPdf(
        `/api/laporan/mingguan/pdf?minggu=${encodeURIComponent(minggu)}`,
        `laporan-transaksi-minggu-${minggu}.pdf`
      );
    } catch (error) {
      setPesan(error.message);
    } finally {
      setMemuatMingguan(false);
    }
  }

  return (
    <section className="unduh">
      <h3>Unduh Laporan</h3>
      <p>Laporan transaksi bulanan dan mingguan dalam bentuk PDF bertabel.</p>
      <div className="form-unduh">
        <div className="baris-unduh">
          <label>
            Bulan
            <input type="month" value={bulan} readOnly />
          </label>
          <button type="button" onClick={unduhBulanan} disabled={memuatBulanan}>
            {memuatBulanan ? 'Menyiapkan...' : 'Unduh Bulanan'}
          </button>
        </div>
        <div className="baris-unduh">
          <label>
            Minggu
            <input
              type="week"
              value={minggu}
              onChange={(event) => setMinggu(event.target.value)}
            />
          </label>
          <button type="button" onClick={unduhMingguan} disabled={memuatMingguan}>
            {memuatMingguan ? 'Menyiapkan...' : 'Unduh Mingguan'}
          </button>
        </div>
      </div>
      {pesan && <p className="pesan">{pesan}</p>}
    </section>
  );
}
