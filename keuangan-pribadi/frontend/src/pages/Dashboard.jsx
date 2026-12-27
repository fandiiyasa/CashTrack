import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import BatasTotal from '../components/BatasTotal.jsx';
import BatasHarian from '../components/BatasHarian.jsx';
import UnduhLaporan from '../components/UnduhLaporan.jsx';
import { kelasWarnaIkon } from '../utils/warnaKategori.js';
import { unduhLaporanPdf } from '../utils/unduhLaporan.js';
import { ymd, labelTanggalRelatif } from '../utils/tanggal.js';
import { useTataLetakAktif } from '../utils/tataLetak.js';

const API_URL = '';

const namaBulan = (ym) => {
  const [y, m] = ym.split('-');
  const date = new Date(Number(y), Number(m) - 1, 1);
  return date.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' });
};

const namaBulanPendek = (ym) => {
  const [y, m] = ym.split('-');
  return new Date(Number(y), Number(m) - 1, 1).toLocaleDateString('id-ID', {
    month: 'short',
    year: 'numeric',
  });
};

const GRUP = ['Harian', 'Urgent', 'Lainnya'];
const MODE_GRAFIK = [
  { id: 'bulan', label: 'Bulan ini' },
  { id: 'minggu', label: 'Mingguan' },
  { id: 'kategori', label: 'Kategori' },
];
const JUDUL_GRAFIK = {
  bulan: 'Arus kas 7 hari',
  minggu: 'Arus kas mingguan',
  kategori: 'Pengeluaran per kategori',
};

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

const rupiah = (nilai) => `Rp ${Number(nilai || 0).toLocaleString('id-ID')}`;
const pad2 = (n) => String(n).padStart(2, '0');

// Data batang grafik: 7 hari terakhir, per minggu, atau per kategori.
function hitungGrafik(mode, bulan, transaksi) {
  const [y, m] = bulan.split('-').map(Number);
  const jumlahHari = new Date(y, m, 0).getDate();
  const sekarang = new Date();
  const bulanSekarang = `${sekarang.getFullYear()}-${pad2(sekarang.getMonth() + 1)}`;
  const hariTerakhir = bulan === bulanSekarang ? Math.max(1, sekarang.getDate()) : jumlahHari;
  const keluarBulan = transaksi.filter((t) => t.tipe === 'keluar' && t.tanggal?.startsWith(bulan));

  if (mode === 'minggu') {
    const data = [];
    for (let i = 0; i < Math.ceil(jumlahHari / 7); i += 1) {
      const awal = i * 7 + 1;
      const akhir = Math.min(jumlahHari, awal + 6);
      const nilai = keluarBulan
        .filter((t) => {
          const hari = Number(t.tanggal.slice(8, 10));
          return hari >= awal && hari <= akhir;
        })
        .reduce((sum, t) => sum + Number(t.nominal), 0);
      data.push({ label: `M${i + 1}`, nilai });
    }
    return data;
  }

  if (mode === 'kategori') {
    const peta = {};
    keluarBulan.forEach((t) => {
      const nama = t.kategori_nama || 'Lainnya';
      peta[nama] = (peta[nama] || 0) + Number(t.nominal);
    });
    return Object.entries(peta)
      .map(([nama, nilai]) => ({
        label: nama.length > 8 ? `${nama.slice(0, 7)}…` : nama,
        nilai,
      }))
      .sort((a, b) => b.nilai - a.nilai)
      .slice(0, 6);
  }

  const data = [];
  for (let i = 6; i >= 0; i -= 1) {
    const tanggal = new Date(y, m - 1, hariTerakhir - i);
    const kunci = ymd(tanggal);
    const nilai = transaksi
      .filter((t) => t.tipe === 'keluar' && t.tanggal === kunci)
      .reduce((sum, t) => sum + Number(t.nominal), 0);
    data.push({
      label: tanggal.toLocaleDateString('id-ID', { weekday: 'short' }).replace('.', ''),
      nilai,
    });
  }
  return data;
}

export default function Dashboard({ onKeTransaksi, onTambah, onAlert }) {
  const bulanIni = (() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  })();
  const [bulanTerpilih, setBulanTerpilih] = useState(bulanIni);
  const [data, setData] = useState(null);
  const [transaksi, setTransaksi] = useState([]);
  const [pesan, setPesan] = useState('');
  const [memuat, setMemuat] = useState(true);
  const [modeGrafik, setModeGrafik] = useState('bulan');
  const [sembunyiSaldo, setSembunyiSaldo] = useState(false);
  const [mengunduh, setMengunduh] = useState(false);
  const tataLetak = useTataLetakAktif();
  const tabRefs = useRef({});

  // Navigasi keyboard panah untuk tab mode grafik (pola WAI-ARIA tablist).
  function tanganiTombolTab(event, indeks) {
    const total = MODE_GRAFIK.length;
    let tujuan = null;
    if (event.key === 'ArrowRight') tujuan = (indeks + 1) % total;
    else if (event.key === 'ArrowLeft') tujuan = (indeks - 1 + total) % total;
    else if (event.key === 'Home') tujuan = 0;
    else if (event.key === 'End') tujuan = total - 1;
    if (tujuan === null) return;
    event.preventDefault();
    const mode = MODE_GRAFIK[tujuan];
    setModeGrafik(mode.id);
    tabRefs.current[mode.id]?.focus();
  }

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

  // Transaksi dipakai untuk grafik, rincian pemasukan, dan daftar terbaru.
  useEffect(() => {
    fetch(`${API_URL}/api/transaksi`, { credentials: 'include', cache: 'no-store' })
      .then(bacaJson)
      .then((hasil) => setTransaksi(Array.isArray(hasil) ? hasil : []))
      .catch(() => setTransaksi([]));
  }, []);

  useEffect(() => {
    if (onAlert) onAlert(data?.alert ? data.alert.length : 0);
  }, [data, onAlert]);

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

  async function unduh() {
    setPesan('');
    setMengunduh(true);
    try {
      await unduhLaporanPdf(data.bulan);
    } catch (error) {
      setPesan(error.message);
    } finally {
      setMengunduh(false);
    }
  }

  const grafik = useMemo(
    () => hitungGrafik(modeGrafik, bulanTerpilih, transaksi),
    [modeGrafik, bulanTerpilih, transaksi]
  );

  const pemasukanKategori = useMemo(() => {
    const peta = {};
    transaksi
      .filter((t) => t.tipe === 'masuk' && t.tanggal?.startsWith(bulanTerpilih))
      .forEach((t) => {
        const nama = t.kategori_nama || 'Lainnya';
        peta[nama] = (peta[nama] || 0) + Number(t.nominal);
      });
    return Object.entries(peta)
      .map(([nama, nilai]) => ({ nama, nilai }))
      .sort((a, b) => b.nilai - a.nilai)
      .slice(0, 3);
  }, [transaksi, bulanTerpilih]);

  const pemasukanSebelumnya = useMemo(() => {
    const [y, m] = bulanTerpilih.split('-').map(Number);
    const d = new Date(y, m - 2, 1);
    const kunci = `${d.getFullYear()}-${pad2(d.getMonth() + 1)}`;
    return transaksi
      .filter((t) => t.tipe === 'masuk' && t.tanggal?.startsWith(kunci))
      .reduce((sum, t) => sum + Number(t.nominal), 0);
  }, [transaksi, bulanTerpilih]);

  if (memuat) {
    return <section className="halaman"><p>Memuat dashboard...</p></section>;
  }

  if (!data) {
    return (
      <section className="halaman">
        <p className="pesan" role="alert">{pesan || 'Dashboard belum tersedia.'}</p>
      </section>
    );
  }

  const batas = data.batas_total?.batas;
  const totalKeluar = Number(data.total_keluar || 0);
  const totalMasuk = Number(data.total_masuk || 0);
  const terpakai = batas ? Math.min(100, Math.round((totalKeluar / batas) * 100)) : 0;

  // Donut menampilkan komposisi pengeluaran per grup + sisa batas.
  const skala = Math.max(Number(batas || 0), totalKeluar, 1);
  const bagian = GRUP.map((grup) => ({
    nama: grup,
    nilai: Number(data.per_grup?.[grup] || 0),
    warna: WARNA_GRUP[grup],
  }));
  const sisaBatas = batas ? Math.max(0, Number(batas) - totalKeluar) : 0;
  const bagianDonut = sisaBatas > 0
    ? [...bagian, { nama: 'Sisa batas', nilai: sisaBatas, warna: WARNA_SISA }]
    : bagian;
  const gradienDonut = buatGradien(bagianDonut, skala);

  const [tahun, nomorBulan] = bulanTerpilih.split('-').map(Number);
  const jumlahHari = new Date(tahun, nomorBulan, 0).getDate();
  const hariBerjalan = bulanTerpilih === bulanIni ? new Date().getDate() : jumlahHari;
  const maksBar = Math.max(...grafik.map((item) => item.nilai), 1);
  const indeksPuncak = grafik.reduce(
    (puncak, item, index) => (item.nilai > (grafik[puncak]?.nilai || 0) ? index : puncak),
    0
  );
  const rataHarian = totalMasuk / Math.max(1, hariBerjalan);
  const deltaMasuk = pemasukanSebelumnya > 0
    ? Math.round(((totalMasuk - pemasukanSebelumnya) / pemasukanSebelumnya) * 100)
    : null;
  const maksPemasukan = Math.max(...pemasukanKategori.map((item) => item.nilai), 1);
  const transaksiTerbaru = transaksi.slice(0, 5);
  const tambah = onTambah || onKeTransaksi;

  return (
    <section className="halaman halaman-dashboard">
      {tataLetak !== 'desktop' && (
      <div className="dash-mobile">
        <div className="judul-halaman">
          <h2>Dashboard</h2>
        </div>

        <div className="month-sel">
          <button type="button" onClick={() => geserBulan(-1)} aria-label="Bulan sebelumnya">‹</button>
          <span>{namaBulan(bulanTerpilih)}</span>
          <button type="button" onClick={() => geserBulan(1)} aria-label="Bulan berikutnya">›</button>
        </div>

        <div className="card saldo-card">
          <div className="hero-top">
            <span className="chip chip-soft">{namaBulan(bulanTerpilih)}</span>
          </div>
          <p className="saldo-total">{rupiah(data.saldo)}</p>
          <p className="saldo-sub">
            {rupiah(totalMasuk)} masuk · {rupiah(totalKeluar)} keluar
          </p>
          {tambah && (
            <div className="saldo-aksi">
              <button type="button" onClick={tambah}>+ Transaksi</button>
            </div>
          )}
        </div>

        <BatasTotal bulan={bulanTerpilih} onSimpan={tanganiPerubahanBatas} />
        <BatasHarian />

        <div className="card grafik-card">
          <div className="judul-halaman">
            <h3>Pengeluaran</h3>
            <span className="chip chip-soft">{namaBulan(bulanTerpilih).split(' ')[0]}</span>
          </div>
          <div className="grafik-grup">
            <div className="donut" style={{ background: gradienDonut }} role="img" aria-label="Komposisi pengeluaran per grup">
              <div className="donut-tengah">
                <strong>{batas ? `${terpakai}%` : '100%'}</strong>
                <span>{batas ? 'dari batas' : 'pengeluaran'}</span>
              </div>
            </div>
            <div className="grafik-legenda">
              {bagianDonut.map(({ nama, nilai, warna }) => (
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
          {batas ? (
            <span className="chip chip-soft">Terpakai {terpakai}% dari batas</span>
          ) : null}
        </div>

        <div className="card kategori-card">
          <h3>Pengeluaran per kategori</h3>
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
            <p className="kartu-kosong">Belum ada pengeluaran pada bulan ini.</p>
          )}
        </div>

        <div className="card saldo-card pemasukan-card">
          <div className="hero-top">
            <span className="chip chip-soft">Pemasukan</span>
          </div>
          <p className="saldo-total pemasukan-saldo">{rupiah(totalMasuk)}</p>
          <p className="saldo-sub">Total pemasukan {namaBulan(bulanTerpilih)}</p>
        </div>

        <UnduhLaporan bulan={data.bulan} />
      </div>
      )}

      {tataLetak === 'desktop' && (
      <div className="dash-desktop">
        <h2 className="sr-only">Dashboard</h2>
        <div className="dash-hero">
          <div className="dash-hero-atas">
            <div className="tab-periode" role="tablist" aria-label="Mode grafik">
              {MODE_GRAFIK.map((mode, indeks) => {
                const aktif = modeGrafik === mode.id;
                return (
                  <button
                    key={mode.id}
                    ref={(el) => { tabRefs.current[mode.id] = el; }}
                    id={`tab-${mode.id}`}
                    type="button"
                    role="tab"
                    aria-selected={aktif}
                    aria-controls="panel-grafik-desk"
                    tabIndex={aktif ? 0 : -1}
                    className={aktif ? 'aktif' : ''}
                    onClick={() => setModeGrafik(mode.id)}
                    onKeyDown={(event) => tanganiTombolTab(event, indeks)}
                  >
                    {mode.label}
                  </button>
                );
              })}
            </div>
            <div className="periode-desk">
              <div className="periode-teks">
                <span>Periode</span>
                <strong>1–{jumlahHari} {namaBulanPendek(bulanTerpilih)}</strong>
              </div>
              <div className="periode-nav">
                <button type="button" onClick={() => geserBulan(-1)} aria-label="Bulan sebelumnya">‹</button>
                <button type="button" onClick={() => geserBulan(1)} aria-label="Bulan berikutnya">›</button>
              </div>
            </div>
          </div>

          <div className="dash-hero-isi">
            <div className="saldo-blok">
              <p className="label-kecil">Saldo bulan ini</p>
              <div className="saldo-angka-baris">
                <strong className="saldo-angka">
                  {sembunyiSaldo ? 'Rp ••••••' : rupiah(data.saldo)}
                </strong>
                <button
                  type="button"
                  className="mata"
                  onClick={() => setSembunyiSaldo((lama) => !lama)}
                  aria-label={sembunyiSaldo ? 'Tampilkan saldo' : 'Sembunyikan saldo'}
                >
                  <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z" />
                    <circle cx="12" cy="12" r="3" />
                    {sembunyiSaldo && <path d="m4 4 16 16" />}
                  </svg>
                </button>
              </div>
              <p className="saldo-ket">
                {rupiah(totalMasuk)} masuk · {rupiah(totalKeluar)} keluar
              </p>
              <div className="hero-aksi-desk">
                {tambah && (
                  <button type="button" className="tombol-utama" onClick={tambah}>
                    ↗ Tambah Transaksi
                  </button>
                )}
                <button type="button" className="tombol-kedua" onClick={unduh} disabled={mengunduh}>
                  {mengunduh ? 'Menyiapkan...' : 'Lihat Laporan'}
                </button>
                {onKeTransaksi && (
                  <button type="button" className="ikon-bulat" onClick={onKeTransaksi} aria-label="Buka semua transaksi">
                    →
                  </button>
                )}
              </div>
            </div>

            <div
              className="chart-blok"
              id="panel-grafik-desk"
              role="tabpanel"
              aria-labelledby={`tab-${modeGrafik}`}
            >
              <p className="label-kecil">{JUDUL_GRAFIK[modeGrafik]}</p>
              <div className="chart-bars">
                {grafik.length === 0 && <p className="chart-kosong">Belum ada pengeluaran.</p>}
                {grafik.map((item, index) => (
                  <div className="bar-kolom" key={`${item.label}-${index}`}>
                    <div
                      className={`bar${index === indeksPuncak && item.nilai > 0 ? ' bar-aktif' : ''}`}
                      style={{ height: item.nilai ? `${Math.max(10, Math.round((item.nilai / maksBar) * 100))}%` : '4%' }}
                      role="img"
                      aria-label={`${item.label}: ${rupiah(item.nilai)}`}
                    />
                    <span>{item.label}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        <BatasTotal bulan={bulanTerpilih} onSimpan={tanganiPerubahanBatas} />
        <BatasHarian />

        <div className="card desk-kartu">
          <div className="desk-kepala">
            <span className="desk-ikon" aria-hidden="true">
              <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 4v16M6 14l6 6 6-6" />
              </svg>
            </span>
            <h3>Pengeluaran</h3>
            {batas ? <span className="chip chip-lime">{terpakai}% terpakai</span> : null}
          </div>
          <div className="donut donut-desk" style={{ background: gradienDonut }} role="img" aria-label="Komposisi pengeluaran">
            <div className="donut-tengah donut-desk-tengah">
              <strong>{rupiah(totalKeluar)}</strong>
              <span>pengeluaran</span>
            </div>
          </div>
          <div className="grafik-legenda legenda-desk">
            {bagianDonut.map(({ nama, nilai, warna }) => (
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

        <div className="card desk-kartu">
          <div className="desk-kepala">
            <span className="desk-ikon" aria-hidden="true">
              <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 20V4M6 10l6-6 6 6" />
              </svg>
            </span>
            <h3>Pemasukan</h3>
            {deltaMasuk !== null && (
              <span className={`chip ${deltaMasuk >= 0 ? 'chip-lime' : 'chip-merah'}`}>
                {deltaMasuk >= 0 ? '+' : ''}{deltaMasuk}% vs bulan lalu
              </span>
            )}
          </div>
          <p className="label-kecil">Total masuk</p>
          <p className="pemasukan-total">{rupiah(totalMasuk)}</p>
          {pemasukanKategori.length === 0 ? (
            <p className="kartu-kosong">Belum ada pemasukan bulan ini.</p>
          ) : (
            <div className="daftar-pemasukan">
              {pemasukanKategori.map((item) => (
                <div key={item.nama} className="baris-pemasukan">
                  <div className="baris-pemasukan-atas">
                    <span>{item.nama}</span>
                    <strong>{rupiah(item.nilai)}</strong>
                  </div>
                  <div className="bar-track">
                    <i style={{ width: `${Math.max(6, Math.round((item.nilai / maksPemasukan) * 100))}%` }} />
                  </div>
                </div>
              ))}
            </div>
          )}
          <div className="pemasukan-kaki">
            <span>Rata-rata harian</span>
            <strong>{rupiah(Math.round(rataHarian))}</strong>
          </div>
        </div>

        <div className="card desk-kartu">
          <div className="desk-kepala">
            <h3>Transaksi</h3>
            {onKeTransaksi && (
              <button type="button" className="tautan" onClick={onKeTransaksi}>Lihat semua</button>
            )}
          </div>
          {transaksiTerbaru.length === 0 ? (
            <p className="kartu-kosong">Belum ada transaksi.</p>
          ) : (
            <ul className="daftar-transaksi-desk">
              {transaksiTerbaru.map((item) => {
                return (
                  <li key={item.id}>
                    <span className={`ikon-kategori ${kelasWarnaIkon(item.kategori_nama)}`} aria-hidden="true">
                      {(item.kategori_nama || '?').charAt(0).toUpperCase()}
                    </span>
                    <div className="info-transaksi">
                      <strong>{item.kategori_nama}</strong>
                      <span>{item.catatan || (item.tipe === 'masuk' ? 'Pemasukan' : 'Pengeluaran')} · {labelTanggalRelatif(item.tanggal)}</span>
                    </div>
                    <span className={`nominal ${item.tipe === 'masuk' ? 'masuk' : 'keluar'}`}>
                      {item.tipe === 'masuk' ? '+' : '-'} {rupiah(item.nominal)}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
          {onKeTransaksi && (
            <button type="button" className="tombol-lebar" onClick={onKeTransaksi}>
              Lihat semua transaksi →
            </button>
          )}
        </div>
      </div>
      )}

      {pesan && <p className="pesan" role="alert">{pesan}</p>}
    </section>
  );
}
