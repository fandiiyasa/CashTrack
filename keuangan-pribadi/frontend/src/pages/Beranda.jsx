import { useEffect, useState } from 'react';
import Modal from '../components/Modal.jsx';
import { kelasWarnaIkon } from '../utils/warnaKategori.js';
import { unduhLaporanPdf } from '../utils/unduhLaporan.js';
import { ymd, labelTanggalRelatif } from '../utils/tanggal.js';
import { useTataLetakAktif } from '../utils/tataLetak.js';

const API_URL = '';
const GRUP = ['Harian', 'Urgent'];
const rupiah = (nilai) => `Rp ${Number(nilai || 0).toLocaleString('id-ID')}`;

async function bacaJson(respons) {
  const isi = await respons.json().catch(() => ({}));
  if (!respons.ok) throw new Error(isi.pesan || 'Permintaan gagal');
  return isi;
}

function labelSaldo() {
  const d = new Date();
  const bulan = d.toLocaleDateString('id-ID', { month: 'short' }).toUpperCase();
  return `SALDO ${bulan} ${d.getFullYear()}`;
}

export default function Beranda({ pengguna, onKeDashboard, onKeTransaksi, onKeTransaksiBaru, onAlert }) {
  const tataLetak = useTataLetakAktif();
  const [grup, setGrup] = useState('Harian');
  const [namaKategori, setNamaKategori] = useState('');
  const [daftarKategori, setDaftarKategori] = useState([]);
  const [ringkasan, setRingkasan] = useState(null);
  const [semuaTransaksi, setSemuaTransaksi] = useState([]);
  const [pesan, setPesan] = useState('');
  const [sukses, setSukses] = useState('');
  const [memuat, setMemuat] = useState(true);
  const [menyimpan, setMenyimpan] = useState(false);
  const [menghapusId, setMenghapusId] = useState(null);
  const [konfirmasiHapus, setKonfirmasiHapus] = useState(null);
  const [duplikat, setDuplikat] = useState(null);
  const [mengunduh, setMengunduh] = useState(false);

  const bulanBerjalan = (() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  })();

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

    fetch(`${API_URL}/api/dashboard?bulan=${bulanBerjalan}`, { credentials: 'include', cache: 'no-store' })
      .then(bacaJson)
      .then(setRingkasan)
      .catch(() => setRingkasan(null));
    fetch(`${API_URL}/api/transaksi`, { credentials: 'include', cache: 'no-store' })
      .then(bacaJson)
      .then((data) => setSemuaTransaksi(Array.isArray(data) ? data : []))
      .catch(() => setSemuaTransaksi([]));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const kategoriKeluar = daftarKategori.filter((item) => item.tipe === 'keluar');
  const kategoriTanpaGrup = daftarKategori.filter((item) => !item.grup);

  async function kirimKategori(nama, grupTujuan, pesanSukses) {
    const namaBaru = nama.trim();
    if (!namaBaru) {
      setPesan('Nama kategori wajib diisi');
      return;
    }

    setMenyimpan(true);
    setPesan('');
    setDuplikat(null);
    try {
      const respons = await fetch(`${API_URL}/api/kategori`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nama: namaBaru, grup: grupTujuan }),
      });
      const hasil = await respons.json().catch(() => ({}));

      if (!respons.ok) {
        // Kategori dengan nama sama (tanpa beda huruf besar/kecil) tidak boleh
        // masuk ke daftar Harian maupun Urgent; tampilkan pop-up.
        if (respons.status === 409) {
          setDuplikat(hasil.pesan || `Kategori "${namaBaru}" sudah ada.`);
          return;
        }
        throw new Error(hasil.pesan || 'Permintaan gagal');
      }

      setNamaKategori('');
      await muatKategori();
      setSukses(pesanSukses(hasil.nama));
      // Langsung arahkan ke input nominal pengeluaran dengan kategori terpilih.
      if (onKeTransaksiBaru) onKeTransaksiBaru(hasil.nama);
    } catch (error) {
      setPesan(error.message);
    } finally {
      setMenyimpan(false);
    }
  }

  async function simpanKategori(event) {
    event.preventDefault();
    setPesan('');
    setSukses('');
    await kirimKategori(namaKategori, grup, (nama) => `Kategori "${nama}" dimasukkan ke grup ${grup}.`);
  }

  // Form cepat desktop: nama kategori + grup yang dipilih.
  async function tambahKategoriCepat(event) {
    event.preventDefault();
    setPesan('');
    setSukses('');
    await kirimKategori(namaKategori, grup, (nama) => `Kategori "${nama}" ditambahkan ke grup ${grup}.`);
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
      await muatKategori();
      setSukses(hasil.pesan);
    } catch (error) {
      setPesan(error.message);
    } finally {
      setMenghapusId(null);
    }
  }

  function daftarItem(isi, denganGrup) {
    if (isi.length === 0) {
      return <p className="kartu-kosong">Belum ada kategori.</p>;
    }
    return (
      <ul>
        {isi.map((item) => (
          <li key={item.id} className="baris-kategori">
            <span>
              {item.nama}
              {denganGrup && item.grup ? <em className="tag-grup"> · {item.grup}</em> : null}
            </span>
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
              {menghapusId === item.id ? '…' : 'Hapus'}
            </button>
          </li>
        ))}
      </ul>
    );
  }

  async function unduh() {
    setPesan('');
    setMengunduh(true);
    try {
      await unduhLaporanPdf(bulanBerjalan);
    } catch (error) {
      setPesan(error.message);
    } finally {
      setMengunduh(false);
    }
  }

  const totalMasuk = Number(ringkasan?.total_masuk || 0);
  const totalKeluar = Number(ringkasan?.total_keluar || 0);
  const saldo = Number(ringkasan?.saldo || 0);
  const batas = ringkasan?.batas_total?.batas ?? null;
  const persenBatas = batas ? Math.round((totalKeluar / batas) * 100) : 0;
  const batasTerlampaui = batas !== null && totalKeluar > batas;
  const batasMendekati = batas !== null && !batasTerlampaui && persenBatas >= 80;

  // Tandai badge notifikasi di header saat anggaran mendekati/melewati batas.
  useEffect(() => {
    if (onAlert) onAlert(batasTerlampaui || batasMendekati ? 1 : 0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [batasTerlampaui, batasMendekati, onAlert]);

  const bannerPeringatan = batas !== null && (batasTerlampaui || batasMendekati) ? (
    <div className={`alert${batasTerlampaui ? '' : ' peringatan'}`} role="status">
      <strong>
        {batasTerlampaui
          ? 'Peringatan anggaran terlampaui:'
          : 'Peringatan: pengeluaran mendekati batas:'}
      </strong>
      <p>
        {batasTerlampaui
          ? `Pengeluaran ${rupiah(totalKeluar)} melebihi batas ${rupiah(batas)}.`
          : `Pengeluaran sudah ${persenBatas}% dari batas. Sisa ${rupiah(batas - totalKeluar)}.`}
      </p>
    </div>
  ) : null;

  const hariIni = ymd(new Date());
  const transaksiHariIni = semuaTransaksi.filter((item) => item.tanggal === hariIni);
  const totalHariIni = transaksiHariIni.reduce((sum, item) => sum + Number(item.nominal), 0);
  const transaksiTerbaru = semuaTransaksi.slice(0, 4);

  return (
    <section className="halaman halaman-beranda">
      <h2 className="sr-only">Beranda</h2>
      {tataLetak !== 'desktop' && (
      <div className="beranda-mobile">
        <section className="hero-saldo">
          <div className="hero-top">
            <span className="chip chip-dark">{labelSaldo()}</span>
            <span className="chip chip-white">{pengguna.nama?.split(' ')[0] || 'Kamu'}</span>
          </div>
          <p className="hero-label">Total saldo</p>
          <p className="hero-amount">{ringkasan ? rupiah(saldo) : '—'}</p>
          <div className="hero-mini">
            <div>
              <span>Pemasukan</span>
              <strong>{ringkasan ? rupiah(totalMasuk) : '—'}</strong>
            </div>
            <div>
              <span>Pengeluaran</span>
              <strong>{ringkasan ? rupiah(totalKeluar) : '—'}</strong>
            </div>
          </div>
        </section>

        {bannerPeringatan}

        <div className="card">
          <h3>Tambah kategori</h3>
          <p>Ketik nama kategori, lalu pilih grupnya.</p>

          <div className="pilih-grup" role="group" aria-label="Grup kategori">
            {GRUP.map((item) => (
              <button
                type="button"
                key={item}
                className={grup === item ? 'grup-aktif' : ''}
                aria-pressed={grup === item}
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
              Nama kategori untuk grup {grup}
              <input
                type="text"
                name="nama_kategori"
                value={namaKategori}
                onChange={(event) => setNamaKategori(event.target.value)}
                placeholder="Mis. Kesehatan"
                maxLength={50}
                autoComplete="off"
                spellCheck={false}
                required
              />
            </label>

            <button type="submit" disabled={menyimpan}>
              {menyimpan ? 'Menyimpan…' : 'Simpan Kategori'}
            </button>
          </form>

          {pesan && <p className="pesan" role="alert">{pesan}</p>}
          {sukses && <p className="status-aman" role="status">{sukses}</p>}

          {memuat ? (
            <p>Memuat kategori…</p>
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
        </div>

        <div className="tombol-dashboard">
          <button type="button" onClick={onKeDashboard}>Lihat dashboard →</button>
        </div>
      </div>
      )}

      {tataLetak === 'desktop' && (
      <div className="beranda-desktop">
        <div className="beranda-kiri">
          {bannerPeringatan}
          <section className="hero-saldo hero-desk">
            <span className="hero-bintang" aria-hidden="true" />
            <div className="hero-top">
              <span className="chip chip-dark">★ {labelSaldo()}</span>
              {onKeDashboard && (
                <button type="button" className="hero-panah" onClick={onKeDashboard} aria-label="Buka dashboard">
                  ↗
                </button>
              )}
            </div>
            <p className="hero-label">Total saldo</p>
            <p className="hero-amount">{ringkasan ? rupiah(saldo) : '—'}</p>
            {batas ? (
              <span className="chip chip-white hero-chip-batas">
                +{persenBatas}% terpakai dari batas
              </span>
            ) : null}
            <div className="hero-mini">
              <div>
                <span>Pemasukan</span>
                <strong>{ringkasan ? rupiah(totalMasuk) : '—'}</strong>
                <small>bulan ini</small>
              </div>
              <div>
                <span>Pengeluaran</span>
                <strong>{ringkasan ? rupiah(totalKeluar) : '—'}</strong>
                <small>bulan ini</small>
              </div>
            </div>
          </section>

          <div className="card kartu-trx-desk">
            <div className="desk-kepala">
              <h3>Transaksi terbaru</h3>
              <button type="button" className="tautan" onClick={onKeTransaksi}>Lihat semua</button>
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
            {onKeDashboard && (
              <button type="button" className="tombol-lebar" onClick={onKeDashboard}>
                Lihat dashboard →
              </button>
            )}
          </div>
        </div>

        <div className="beranda-kanan">
          <div className="card kartu-kategori-desk">
            <div className="desk-kepala">
              <h3>Tambah kategori</h3>
            </div>
            <p className="sub-kartu">Catat pengeluaran lebih cepat</p>
            <div className="pilih-grup" role="group" aria-label="Grup kategori">
              {GRUP.map((item) => (
                <button
                  type="button"
                  key={item}
                  className={grup === item ? 'grup-aktif' : ''}
                  aria-pressed={grup === item}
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
            <form className="form form-kategori-cepat" onSubmit={tambahKategoriCepat}>
              <input
                type="text"
                name="kategori_cepat"
                aria-label="Nama kategori baru"
                value={namaKategori}
                onChange={(event) => setNamaKategori(event.target.value)}
                placeholder="cth. Kopi & jajan"
                maxLength={50}
                autoComplete="off"
              />
              <button type="submit" className="lime" disabled={menyimpan}>
                {menyimpan ? 'Menyimpan…' : '+ Tambah kategori'}
              </button>
            </form>
            {pesan && <p className="pesan" role="alert">{pesan}</p>}
            {sukses && <p className="status-aman" role="status">{sukses}</p>}
            <div className="pengaturan-garis" />
            <p className="label-kecil">Kategori pengeluaran</p>
            <div className="daftar-kategori-desk">
              {memuat ? (
                <p className="kartu-kosong">Memuat kategori…</p>
              ) : kategoriKeluar.length === 0 ? (
                <p className="kartu-kosong">Belum ada kategori.</p>
              ) : (
                daftarItem(kategoriKeluar, true)
              )}
            </div>
            <div className="pengaturan-garis" />
            <p className="label-kecil">Hari ini</p>
            <p className="kategori-hari">
              <strong>{transaksiHariIni.length} transaksi</strong> · {rupiah(totalHariIni)}
            </p>
            {onKeDashboard && (
              <button type="button" className="tautan" onClick={onKeDashboard}>Buka dashboard →</button>
            )}
          </div>

          <div className="card kartu-ringkas-desk">
            <div className="desk-kepala">
              <h3>Ringkasan cepat</h3>
            </div>
            <div className="ringkas-baris">
              <span className="label-grup"><i className="titik-ringkas" style={{ background: 'var(--green)' }} />Pemasukan</span>
              <strong>{rupiah(totalMasuk)}</strong>
            </div>
            <div className="ringkas-baris">
              <span className="label-grup"><i className="titik-ringkas" style={{ background: 'var(--red)' }} />Pengeluaran</span>
              <strong>{rupiah(totalKeluar)}</strong>
            </div>
            <div className="ringkas-baris">
              <span className="label-grup"><i className="titik-ringkas" style={{ background: 'var(--lime-soft)' }} />Sisa</span>
              <strong>{rupiah(saldo)}</strong>
            </div>
            <div className="pengaturan-garis" />
            <div className="ringkas-batas-atas">
              <span>Batas bulan ini</span>
              <span>{rupiah(totalKeluar)} / {batas ? rupiah(batas) : 'Belum diatur'}</span>
            </div>
            <div className="progress">
              <div
                className="progress-bar"
                style={{
                  width: `${batas ? Math.min(100, persenBatas) : 0}%`,
                  background: persenBatas > 100 ? 'var(--red)' : 'var(--lime)',
                }}
              />
            </div>
            <p className="label-kecil">{batas ? `${persenBatas}% terpakai` : 'Tentukan batas di dashboard'}</p>
            <button type="button" className="unduh-desk" onClick={unduh} disabled={mengunduh}>
              {mengunduh ? 'Menyiapkan…' : 'Unduh laporan PDF ↓'}
            </button>
          </div>
        </div>
      </div>
      )}

      {duplikat && (
        <Modal judulId="judul-duplikat" kelas="modal-peringatan" onTutup={() => setDuplikat(null)}>
          <h3 id="judul-duplikat">Kategori sudah ada</h3>
          <p>{duplikat}</p>
          <p className="modal-catatan">
            Gunakan nama lain atau pilih kategori yang sudah ada dari daftar.
          </p>
          <div className="modal-aksi">
            <button type="button" data-fokus-awal onClick={() => setDuplikat(null)}>Mengerti</button>
          </div>
        </Modal>
      )}

      {konfirmasiHapus && (
        <Modal judulId="judul-konfirmasi" onTutup={() => setKonfirmasiHapus(null)}>
          <h3 id="judul-konfirmasi">Konfirmasi penghapusan</h3>
          <p>
            Hapus kategori <strong>{konfirmasiHapus.nama}</strong> secara permanen?
            Kategori ini akan hilang dan transaksi yang memakainya direset tanpa kategori.
          </p>
          <div className="modal-aksi">
            <button type="button" data-fokus-awal onClick={() => setKonfirmasiHapus(null)}>Batal</button>
            <button
              type="button"
              className="modal-hapus"
              disabled={menghapusId === konfirmasiHapus.id}
              onClick={hapusKategori}
            >
              {menghapusId === konfirmasiHapus.id ? 'Menghapus…' : 'Ya, hapus'}
            </button>
          </div>
        </Modal>
      )}
    </section>
  );
}
