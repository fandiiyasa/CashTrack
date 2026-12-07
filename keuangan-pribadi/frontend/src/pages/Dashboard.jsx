import { useCallback, useEffect, useState } from 'react';
import BatasTotal from '../components/BatasTotal.jsx';
import UnduhLaporan from '../components/UnduhLaporan.jsx';

const API_URL = '';

const namaBulan = (ym) => {
  const [y, m] = ym.split('-');
  const date = new Date(Number(y), Number(m) - 1, 1);
  return date.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' });
};
const GRUP = ['Harian', 'Urgent', 'Lainnya'];

async function bacaJson(respons) {
  const isi = await respons.json().catch(() => ({}));
  if (!respons.ok) throw new Error(isi.pesan || 'Permintaan gagal');
  return isi;
}

// Warna tiap grup pengeluaran pada donut statistik.
const WARNA_GRUP = {
  Harian: 'var(--grup-harian)',
  Urgent: 'var(--grup-urgent)',
  Lainnya: 'var(--grup-lainnya)',
};
const WARNA_SISA = 'var(--grup-sisa)';

// Susun conic-gradient dari bagian-bagian pengeluaran (skala bisa batas atau total).
function buatGradien(bagian, skala) {
  if (!skala) return `conic-gradient(${WARNA_SISA} 0% 100%)`;

  let awal = 0;
  const berhenti = [];
  bagian.forEach(({ nilai, warna }) => {
    const persen = (nilai / skala) * 100;
    if (persen <= 0) return;
    berhenti.push(`${warna} ${awal.toFixed(2)}% ${(awal + persen).toFixed(2)}%`);
    awal += persen;
  });

  if (berhenti.length === 0) return `conic-gradient(${WARNA_SISA} 0% 100%)`;
  if (awal < 100) berhenti.push(`${WARNA_SISA} ${awal.toFixed(2)}% 100%`);
  return `conic-gradient(${berhenti.join(', ')})`;
}

// Rp dan angka dipisah agar rata dan tidak bergeser saat nominal berubah.
function Rupiah({ nilai }) {
  return (
    <span className="nilai-rupiah">
      <span className="rp">Rp</span>
      <span className="angka">{Number(nilai || 0).toLocaleString('id-ID')}</span>
    </span>
  );
}

export default function Dashboard() {
  const bulanIni = (() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  })();
  const [bulanTerpilih, setBulanTerpilih] = useState(bulanIni);
  const [data, setData] = useState(null);
  const [pesan, setPesan] = useState('');
  const [memuat, setMemuat] = useState(true);

  const muatDashboard = useCallback((bulan) => {
    const b = bulan || bulanIni;
    return fetch(`${API_URL}/api/dashboard?bulan=${b}`, { credentials: 'include', cache: 'no-store' })
      .then(bacaJson)
      .then((hasil) => {
        setData(hasil);
        return hasil;
      });
  }, [bulanIni]);

  useEffect(() => {
    setMemuat(true);
    muatDashboard(bulanTerpilih)
      .catch((error) => setPesan(error.message))
      .finally(() => setMemuat(false));
  }, [bulanTerpilih, muatDashboard]);

  function geserBulan(delta) {
    const [y, m] = bulanTerpilih.split('-').map(Number);
    const d = new Date(y, m - 1 + delta, 1);
    setBulanTerpilih(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`);
  }

  // Batas total berubah -> hitung ulang grafik dan ringkasan.
  function tanganiPerubahanBatas() {
    setPesan('');
    muatDashboard(bulanTerpilih).catch((error) => setPesan(error.message));
  }

  if (memuat) {
    return <section className="halaman"><p>Memuat dashboard...</p></section>;
  }

  if (!data) {
    return (
      <section className="halaman">
        <p className="pesan">{pesan || 'Dashboard belum tersedia.'}</p>
      </section>
    );
  }

  const batas = data.batas_total?.batas;
  const totalKeluar = Number(data.total_keluar || 0);
  const terpakai = batas ? Math.min(100, Math.round((totalKeluar / batas) * 100)) : 0;

  // Donut menampilkan komposisi pengeluaran per grup + sisa batas.
  const skala = Math.max(Number(batas || 0), totalKeluar, 1);
  const bagian = GRUP.map((grup) => ({
    nama: grup,
    nilai: Number(data.per_grup?.[grup] || 0),
    warna: WARNA_GRUP[grup],
  }));
  const sisaBatas = batas ? Math.max(0, Number(batas) - totalKeluar) : 0;
  if (sisaBatas > 0) bagian.push({ nama: 'Sisa batas', nilai: sisaBatas, warna: WARNA_SISA });
  const gradienDonut = buatGradien(bagian, skala);

  return (
    <section className="halaman">
      <div>
        <h2>Dashboard</h2>
        <p>Bulan {data.bulan}</p>
      </div>

      <div className="month-sel">
        <button type="button" onClick={() => geserBulan(-1)} aria-label="Bulan sebelumnya">‹</button>
        <span>{namaBulan(bulanTerpilih)}</span>
        <button type="button" onClick={() => geserBulan(1)} aria-label="Bulan berikutnya">›</button>
      </div>

      <BatasTotal bulan={bulanTerpilih} onSimpan={tanganiPerubahanBatas} ringkas />

      <div className="ringkasan">
        <div className="card card-lavender">
          <span style={{ fontSize: 11, color: 'var(--lavText)', fontWeight: 600 }}>Pemasukan</span>
          <strong style={{ fontSize: 16 }}><Rupiah nilai={data.total_masuk || 0} /></strong>
        </div>
        <div className="card card-pink">
          <span style={{ fontSize: 11, color: 'var(--pinkText)', fontWeight: 600 }}>Pengeluaran</span>
          <strong style={{ fontSize: 16 }}><Rupiah nilai={data.total_keluar || 0} /></strong>
        </div>
        <div className="card card-soft">
          <span style={{ fontSize: 11, color: 'var(--gray2)', fontWeight: 600 }}>Saldo</span>
          <strong style={{ fontSize: 16 }}><Rupiah nilai={data.saldo || 0} /></strong>
        </div>
      </div>

      <div className="card">
        <h3>Pengeluaran per Grup</h3>
        <div className="grafik-grup">
          <div className="donut" style={{ background: gradienDonut }} role="img" aria-label="Komposisi pengeluaran per grup">
            <div className="donut-tengah">
              <strong>{batas ? `${terpakai}%` : '100%'}</strong>
              <span>{batas ? 'dari batas' : 'pengeluaran'}</span>
            </div>
          </div>
          <div className="grafik-legenda">
            {bagian.map(({ nama, nilai, warna }) => (
              <div key={nama} className="legenda-baris">
                <span className="label-grup">
                  <i className="titik-warna" style={{ background: warna }} aria-hidden="true" />
                  {nama}
                </span>
                <strong><Rupiah nilai={nilai} /></strong>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="card">
        <h3>Pengeluaran per Kategori</h3>
        <div className="tabel-wrap">
          <table className="tabel">
            <thead>
              <tr>
                <th>Kategori</th>
                <th>Grup</th>
                <th>Total</th>
              </tr>
            </thead>
            <tbody>
              {data.per_kategori.filter((item) => item.total > 0).map((item) => (
                <tr key={item.kategori_id ?? 'tanpa-kategori'}>
                  <td>{item.nama}</td>
                  <td>{item.grup}</td>
                  <td><Rupiah nilai={item.total} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {data.per_kategori.filter((item) => item.total > 0).length === 0 && (
          <p style={{ marginTop: 12 }}>Belum ada pengeluaran pada bulan ini.</p>
        )}
      </div>

      {pesan && <p className="pesan">{pesan}</p>}

      <UnduhLaporan bulan={data.bulan} />
    </section>
  );
}
