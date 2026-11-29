import { useEffect, useState } from 'react';
import BatasTotal from '../components/BatasTotal.jsx';
import UnduhLaporan from '../components/UnduhLaporan.jsx';

const API_URL = '';
const rupiah = (nilai) => `Rp ${Number(nilai).toLocaleString('id-ID')}`;
const GRUP = ['Harian', 'Urgent', 'Lainnya'];

async function bacaJson(respons) {
  const isi = await respons.json().catch(() => ({}));
  if (!respons.ok) throw new Error(isi.pesan || 'Permintaan gagal');
  return isi;
}

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [pesan, setPesan] = useState('');
  const [memuat, setMemuat] = useState(true);

  useEffect(() => {
    fetch(`${API_URL}/api/dashboard`, { credentials: 'include' })
      .then(bacaJson)
      .then(setData)
      .catch((error) => setPesan(error.message))
      .finally(() => setMemuat(false));
  }, []);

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

      <BatasTotal />

      <div className="ringkasan">
        <div className="card card-lavender">
          <span style={{ fontSize: 11, color: 'var(--lavText)', fontWeight: 600 }}>Pemasukan</span>
          <strong style={{ fontSize: 16 }}>{rupiah(data.total_masuk || 0)}</strong>
        </div>
        <div className="card card-pink">
          <span style={{ fontSize: 11, color: 'var(--pinkText)', fontWeight: 600 }}>Pengeluaran</span>
          <strong style={{ fontSize: 16 }}>{rupiah(data.total_keluar || 0)}</strong>
        </div>
        <div className="card card-soft">
          <span style={{ fontSize: 11, color: 'var(--gray2)', fontWeight: 600 }}>Saldo</span>
          <strong style={{ fontSize: 16 }}>{rupiah(data.saldo || 0)}</strong>
        </div>
      </div>

      <div className="card">
        <h3>Pengeluaran per Grup</h3>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginTop: 12 }}>
          <div style={{
            width: 96, height: 96, borderRadius: '50%',
            background: `conic-gradient(var(--ink) 0% ${terpakai}%, var(--input) ${terpakai}% 100%)`,
            display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
          }}>
            <div style={{ width: 64, height: 64, borderRadius: '50%', background: 'var(--white)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, fontWeight: 700 }}>
              {terpakai}%
            </div>
          </div>
          <div style={{ flex: 1, display: 'grid', gap: 8 }}>
            {GRUP.map((grup) => (
              <div key={grup} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
                <span style={{ color: 'var(--gray)' }}>{grup}</span>
                <strong>{rupiah(data.per_grup?.[grup] || 0)}</strong>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="card">
        <h3>Pengeluaran per Kategori</h3>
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
                <td>{rupiah(item.total)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {data.per_kategori.length === 0 && (
          <p style={{ marginTop: 12 }}>Belum ada pengeluaran pada bulan ini.</p>
        )}
      </div>

      {pesan && <p className="pesan">{pesan}</p>}

      <UnduhLaporan bulan={data.bulan} />
    </section>
  );
}