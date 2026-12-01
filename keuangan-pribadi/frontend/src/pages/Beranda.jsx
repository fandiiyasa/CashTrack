import { useEffect, useRef, useState } from 'react';
import BatasTotal from '../components/BatasTotal.jsx';

const API_URL = '';
const GRUP = ['Harian', 'Urgent'];

async function bacaJson(respons) {
  const isi = await respons.json().catch(() => ({}));
  if (!respons.ok) throw new Error(isi.pesan || 'Permintaan gagal');
  return isi;
}

export default function Beranda({ pengguna, onKeDashboard }) {
  const [grup, setGrup] = useState('Harian');
  const [kategoriId, setKategoriId] = useState('');
  const [kategoriBaru, setKategoriBaru] = useState('');
  const [daftarKategori, setDaftarKategori] = useState([]);
  const [batas, setBatas] = useState(null);
  const [pesan, setPesan] = useState('');
  const [sukses, setSukses] = useState('');
  const [memuat, setMemuat] = useState(true);
  const [menyimpan, setMenyimpan] = useState(false);
  const [menghapusId, setMenghapusId] = useState(null);
  const [konfirmasiHapus, setKonfirmasiHapus] = useState(null);
  const inputBaruRef = useRef(null);

  useEffect(() => {
    if (kategoriId === '__baru__') {
      inputBaruRef.current?.focus();
    }
  }, [kategoriId]);

  async function muatKategori() {
    const data = await fetch(`${API_URL}/api/kategori`, {
      credentials: 'include',
    }).then(bacaJson);
    setDaftarKategori(data);
  }

  useEffect(() => {
    muatKategori()
      .catch((error) => setPesan(error.message))
      .finally(() => setMemuat(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const kategoriKeluar = daftarKategori.filter((item) => item.tipe === 'keluar');
  const kategoriTanpaGrup = daftarKategori.filter((item) => !item.grup);

  async function simpanKategori(event) {
    event.preventDefault();
    setPesan('');
    setSukses('');

    const baru = kategoriId === '__baru__';
    const namaBaru = kategoriBaru.trim();
    if (baru ? !namaBaru : !kategoriId) {
      setPesan('Pilih kategori atau ketik nama kategori baru');
      return;
    }

    setMenyimpan(true);
    try {
      const body = baru
        ? { nama: namaBaru, grup }
        : { kategori_id: Number(kategoriId), grup };

      const hasil = await fetch(`${API_URL}/api/kategori`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      }).then(bacaJson);

      setKategoriId('');
      setKategoriBaru('');
      await muatKategori();
      setSukses(`Kategori "${hasil.nama}" dimasukkan ke grup ${grup}.`);
    } catch (error) {
      setPesan(error.message);
    } finally {
      setMenyimpan(false);
    }
  }

  async function hapusKategori() {
    if (!konfirmasiHapus) return;
    const item = konfirmasiHapus;
    setPesan('');
    setSukses('');
    setMenghapusId(item.id);
    try {
      const hasil = await fetch(`${API_URL}/api/kategori/${item.id}`, {
        method: 'DELETE',
        credentials: 'include',
      }).then(bacaJson);
      setKonfirmasiHapus(null);
      if (String(kategoriId) === String(item.id)) {
        setKategoriId('');
        setKategoriBaru('');
      }
      await muatKategori();
      setSukses(hasil.pesan);
    } catch (error) {
      setPesan(error.message);
    } finally {
      setMenghapusId(null);
    }
  }

  function daftarItem(isi) {
    if (isi.length === 0) {
      return <p style={{ fontSize: 12, color: 'var(--gray)' }}>Belum ada kategori.</p>;
    }
    return (
      <ul>
        {isi.map((item) => (
          <li key={item.id} className="baris-kategori">
            <span>{item.nama}</span>
            <button
              type="button"
              className="hapus-kategori"
              disabled={menghapusId === item.id}
              onClick={() => {
                setPesan('');
                setSukses('');
                setKonfirmasiHapus(item);
              }}
              aria-label={`Hapus kategori ${item.nama}`}
            >
              {menghapusId === item.id ? '...' : 'Hapus'}
            </button>
          </li>
        ))}
      </ul>
    );
  }

  const batasAda = batas?.batas !== null && batas?.batas !== undefined;

  return (
    <section className="halaman">
      <div>
        <h2>Halo, {pengguna.nama}</h2>
        <p>Tentukan batas total pengeluaran bulan ini, lalu kelompokkan kategori pengeluaran ke Harian atau Urgent.</p>
      </div>

      <BatasTotal onBatas={setBatas} />

      <div className="card">
        <h3>Kelompok Kategori Pengeluaran</h3>
        <p>Pilih grup untuk tiap kategori.</p>

        <div className="pilih-grup">
          {GRUP.map((item) => (
            <button
              type="button"
              key={item}
              className={grup === item ? 'grup-aktif' : ''}
              onClick={() => {
                setGrup(item);
                setPesan('');
                setSukses('');
              }}
            >
              {item}
            </button>
          ))}
        </div>

        <form className="form" onSubmit={simpanKategori}>
          <label>
            Kategori untuk grup {grup}
            <select
              value={kategoriId}
              onChange={(event) => setKategoriId(event.target.value)}
              required
            >
              <option value="">Pilih kategori</option>
              {kategoriKeluar.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.nama}{item.grup ? ` (${item.grup})` : ''}
                </option>
              ))}
              <option value="__baru__">Lainnya (ketik sendiri)</option>
            </select>
          </label>

          {kategoriId === '__baru__' && (
            <label>
              Nama kategori baru
              <input
                ref={inputBaruRef}
                type="text"
                value={kategoriBaru}
                onChange={(event) => setKategoriBaru(event.target.value)}
                placeholder="Mis. Kesehatan"
                required
              />
            </label>
          )}

          <button type="submit" disabled={menyimpan}>
            {menyimpan ? 'Menyimpan...' : 'Simpan Kategori'}
          </button>
        </form>

        {pesan && <p className="pesan">{pesan}</p>}
        {sukses && <p className="status-aman">{sukses}</p>}

        {memuat ? (
          <p>Memuat kategori...</p>
        ) : (
          <div className="grup-kategori">
            {GRUP.map((namaGrup) => {
              const isi = kategoriKeluar.filter((item) => item.grup === namaGrup);
              return (
                <div className="kartu-grup" key={namaGrup}>
                  <h4>{namaGrup}</h4>
                  {daftarItem(isi)}
                </div>
              );
            })}
          </div>
        )}

        {kategoriTanpaGrup.length > 0 && (
          <div className="kartu-grup kartu-tanpa-grup">
            <h4>Belum dikelompokkan</h4>
            {daftarItem(kategoriTanpaGrup)}
          </div>
        )}

        <button
          type="button"
          className="fab"
          style={{ marginTop: 12, background: 'var(--white)', color: 'var(--ink)', border: '1px dashed var(--border)' }}
          onClick={() => {
            setKategoriId('__baru__');
            setKategoriBaru('');
          }}
        >
          + Tambah Kategori
        </button>
      </div>

      {batasAda && (
        <div className="tombol-dashboard">
          <button type="button" onClick={onKeDashboard}>Lihat Dashboard</button>
        </div>
      )}

      {konfirmasiHapus && (
        <div className="modal-tutup" role="presentation" onClick={() => setKonfirmasiHapus(null)}>
          <div
            className="modal-konfirmasi"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="judul-konfirmasi"
            onClick={(event) => event.stopPropagation()}
          >
            <h3 id="judul-konfirmasi">Konfirmasi penghapusan</h3>
            <p>
              Hapus kategori <strong>{konfirmasiHapus.nama}</strong> secara permanen?
              Kategori ini akan hilang dan transaksi yang memakainya direset tanpa kategori.
            </p>
            <div className="modal-aksi">
              <button type="button" onClick={() => setKonfirmasiHapus(null)}>Batal</button>
              <button
                type="button"
                className="modal-hapus"
                disabled={menghapusId === konfirmasiHapus.id}
                onClick={hapusKategori}
              >
                {menghapusId === konfirmasiHapus.id ? 'Menghapus...' : 'Hapus'}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}