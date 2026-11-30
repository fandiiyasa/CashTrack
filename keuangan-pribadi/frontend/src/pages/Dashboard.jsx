import { useCallback, useEffect, useState } from 'react';
import BatasTotal from '../components/BatasTotal.jsx';
import UnduhLaporan from '../components/UnduhLaporan.jsx';

const API_URL = '';
const GRUP = ['Harian', 'Urgent', 'Lainnya'];

async function bacaJson(respons) {
  const isi = await respons.json().catch(() => ({}));
  if (!respons.ok) throw new Error(isi.pesan || 'Permintaan gagal');
  return isi;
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
  const [data, setData] = useState(null);
  const [pesan, setPesan] = useState('');
  const [memuat, setMemuat] = useState(true);

  const muatDashboard = useCallback(() => {
    return fetch(`${API_URL}/api/dashboard`, { credentials: 'include' })
      .then(bacaJson)
      .then((hasil) => {
        setData(hasil);
        return hasil;
      });
  }, []);

  useEffect(() => {
    muatDashboard()
      .catch((error) => setPesan(error.message))
      .finally(() => setMemuat(false));
  }, [muatDashboard]);

  // Batas total berubah -> hitung ulang grafik dan ringkasan.
  function tanganiPerubahanBatas() {
    setPesan('');
    muatDashboard().catch((error) => setPesan(error.message));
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
  const terpakai = batas ? Math.min(100, Math.round((data.total_keluar / batas) * 100)) : 0;

  return (
    <section className="halaman">
      <div>
        <h2>Dashboard</h2>
        <p>Bulan {data.bulan}</p>
      </div>

      <BatasTotal onSimpan={tanganiPerubahanBatas} />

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
          <div className="donut" style={{
            background: `conic-gradient(var(--ink) 0% ${terpakai}%, var(--input) ${terpakai}% 100%)`,
          }}>
            <div className="donut-tengah">{terpakai}%</div>
          </div>
          <div className="grafik-legenda">
            {GRUP.map((grup) => (
              <div key={grup} className="legenda-baris">
                <span>{grup}</span>
                <strong><Rupiah nilai={data.per_grup?.[grup] || 0} /></strong>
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
              {data.per_kategori.map((item) => (
                <tr key={item.kategori_id}>
                  <td>{item.nama}</td>
                  <td>{item.grup}</td>
                  <td><Rupiah nilai={item.total} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {data.per_kategori.length === 0 && (
          <p style={{ marginTop: 12 }}>Belum ada pengeluaran pada bulan ini.</p>
        )}
      </div>

      {pesan && <p className="pesan">{pesan}</p>}

      <UnduhLaporan bulan={data.bulan} />
    </section>
  );
}
