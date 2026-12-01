import { useEffect, useRef, useState } from 'react';

const API_URL = '';
const KATEGORI_UTAMA = ['Makan', 'Jajan', 'Belanja Harian', 'Hiburan', 'Kebutuhan Urgent', 'Transportasi'];
const LAINNYA = 'Lainnya (Tulis Sendiri...)';
const FORM_KOSONG = {
  kategori_pilihan: '',
  kategori_kustom: '',
  tipe: 'keluar',
  nominal: '',
  tanggal: '',
  catatan: '',
};

async function ambilApi(path, opsi = {}) {
  const respons = await fetch(`${API_URL}${path}`, {
    credentials: 'include',
    ...opsi,
  });
  const data = await respons.json().catch(() => ({}));
  if (!respons.ok) throw new Error(data.pesan || 'Permintaan gagal');
  return data;
}

const namaBulan = (ym) => {
  const [y, m] = ym.split('-');
  const date = new Date(Number(y), Number(m) - 1, 1);
  return date.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' });
};

export default function Transaksi() {
  const bulanIni = (() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  })();
  const [daftar, setDaftar] = useState([]);
  const [daftarKategori, setDaftarKategori] = useState([]);
  const [form, setForm] = useState(FORM_KOSONG);
  const [idEdit, setIdEdit] = useState(null);
  const [pesan, setPesan] = useState('');
  const [memuat, setMemuat] = useState(true);
  const [tampilForm, setTampilForm] = useState(false);
  const [cari, setCari] = useState('');
  const [bulanTerpilih, setBulanTerpilih] = useState(bulanIni);
  const inputKustomRef = useRef(null);

  function geserBulan(delta) {
    const [y, m] = bulanTerpilih.split('-').map(Number);
    const d = new Date(y, m - 1 + delta, 1);
    setBulanTerpilih(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`);
  }

  // Kategori buatan Beranda ikut tampil sebagai opsi, bukan hanya bawaan.
  const pilihanKategori = Array.from(new Set([
    ...KATEGORI_UTAMA,
    ...daftarKategori.map((item) => item.nama).filter(Boolean),
  ]));

  useEffect(() => {
    async function muatAwal() {
      try {
        const [transaksi, kategori] = await Promise.all([
          ambilApi('/api/transaksi'),
          ambilApi('/api/kategori').catch(() => []),
        ]);
        setDaftar(transaksi);
        setDaftarKategori(Array.isArray(kategori) ? kategori : []);
      } catch (error) {
        setPesan(error.message);
      } finally {
        setMemuat(false);
      }
    }
    muatAwal();
  }, []);

  useEffect(() => {
    if (form.kategori_pilihan === LAINNYA) {
      inputKustomRef.current?.focus();
    }
  }, [form.kategori_pilihan]);

  async function muatUlang() {
    setDaftar(await ambilApi('/api/transaksi'));
  }

  function ubahForm(event) {
    const { name, value } = event.target;
    setForm((lama) => ({ ...lama, [name]: value }));
  }

  function pilihKategori(event) {
    const pilihan = event.target.value;
    setForm((lama) => ({
      ...lama,
      kategori_pilihan: pilihan,
      kategori_kustom: pilihan === LAINNYA ? lama.kategori_kustom : '',
    }));
  }

  function mulaiTambah() {
    setIdEdit(null);
    setForm(FORM_KOSONG);
    setTampilForm(true);
  }

  function mulaiEdit(item) {
    const nama = item.kategori_nama || '';
    const pilihanUtama = pilihanKategori.includes(nama);
    setPesan(!nama ? 'Pilih kategori baru untuk transaksi ini.' : '');
    setIdEdit(item.id);
    setForm({
      kategori_pilihan: !nama ? '' : pilihanUtama ? nama : LAINNYA,
      kategori_kustom: !nama || pilihanUtama ? '' : nama,
      tipe: item.tipe,
      nominal: String(item.nominal),
      tanggal: item.tanggal,
      catatan: item.catatan || '',
    });
    setTampilForm(true);
  }

  async function simpan(event) {
    event.preventDefault();
    setPesan('');

    const pilihan = form.kategori_pilihan;
    if (!pilihan) {
      setPesan('Kategori wajib dipilih');
      return;
    }
    const kategoriNama =
      pilihan === LAINNYA ? form.kategori_kustom.trim() : pilihan;
    if (pilihan === LAINNYA && !kategoriNama) {
      setPesan('Nama kategori kustom wajib diisi');
      return;
    }

    const payload = {
      kategori_nama: kategoriNama,
      tipe: form.tipe,
      nominal: form.nominal,
      tanggal: form.tanggal,
      catatan: form.catatan,
    };

    try {
      await ambilApi(idEdit ? `/api/transaksi/${idEdit}` : '/api/transaksi', {
        method: idEdit ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      setForm(FORM_KOSONG);
      setIdEdit(null);
      setTampilForm(false);
      await muatUlang();
    } catch (error) {
      setPesan(error.message);
    }
  }

  async function hapus(id) {
    try {
      await ambilApi(`/api/transaksi/${id}`, { method: 'DELETE' });
      await muatUlang();
    } catch (error) {
      setPesan(error.message);
    }
  }

  const daftarBulan = daftar.filter((item) => item.tanggal?.startsWith(bulanTerpilih));
  const daftarFilter = daftarBulan.filter((item) => {
    if (!cari) return true;
    const q = cari.toLowerCase();
    return (
      item.kategori_nama?.toLowerCase().includes(q) ||
      (!item.kategori_nama && 'tanpa kategori'.includes(q)) ||
      item.catatan?.toLowerCase().includes(q) ||
      item.tanggal?.includes(q)
    );
  });

  const grup = daftarFilter.reduce((acc, item) => {
    const key = item.tanggal;
    if (!acc[key]) acc[key] = [];
    acc[key].push(item);
    return acc;
  }, {});
  const tanggalUrut = Object.keys(grup).sort((a, b) => (a < b ? 1 : -1));

  const totalKeluar = daftarBulan
    .filter((item) => item.tipe === 'keluar')
    .reduce((sum, item) => sum + Number(item.nominal), 0);
  const totalMasuk = daftarBulan
    .filter((item) => item.tipe === 'masuk')
    .reduce((sum, item) => sum + Number(item.nominal), 0);

  if (tampilForm) {
    return (
      <section className="halaman">
        <div className="judul-form">
          <button type="button" className="ghost" onClick={() => { setTampilForm(false); setIdEdit(null); setForm(FORM_KOSONG); }} aria-label="Kembali">
            ←
          </button>
          <h2>{idEdit ? 'Edit Transaksi' : 'Tambah Transaksi'}</h2>
          <button type="button" className="ghost teks-simpan" onClick={() => { setTampilForm(false); setIdEdit(null); setForm(FORM_KOSONG); }}>
            Simpan
          </button>
        </div>

        <form className="form" onSubmit={simpan} style={{ marginTop: 8 }}>
          <label>
            Tipe Transaksi
            <div className="toggle">
              <button
                type="button"
                className={form.tipe === 'masuk' ? 'active' : ''}
                onClick={() => setForm((l) => ({ ...l, tipe: 'masuk' }))}
              >
                Masuk
              </button>
              <button
                type="button"
                className={form.tipe === 'keluar' ? 'active' : ''}
                onClick={() => setForm((l) => ({ ...l, tipe: 'keluar' }))}
              >
                Keluar
              </button>
            </div>
          </label>

          <label>
            Kategori
            <select name="kategori_pilihan" value={form.kategori_pilihan} onChange={pilihKategori} required>
              <option value="" disabled>Pilih kategori</option>
              {pilihanKategori.map((nama) => (
                <option key={nama} value={nama}>{nama}</option>
              ))}
              <option value={LAINNYA}>{LAINNYA}</option>
            </select>
          </label>

          {form.kategori_pilihan === LAINNYA && (
            <label>
              Kategori kustom
              <input
                ref={inputKustomRef}
                name="kategori_kustom"
                type="text"
                value={form.kategori_kustom}
                onChange={ubahForm}
                placeholder="Masukkan nama kategori..."
                maxLength={50}
                required
              />
            </label>
          )}

          <label>
            Nominal
            <input
              name="nominal"
              type="number"
              min="1"
              step="0.01"
              value={form.nominal}
              onChange={ubahForm}
              className="input-nominal"
              required
            />
          </label>

          <label>
            Tanggal
            <input name="tanggal" type="date" value={form.tanggal} onChange={ubahForm} required />
          </label>

          <label>
            Catatan
            <input name="catatan" type="text" value={form.catatan} onChange={ubahForm} placeholder="Makan siang" />
          </label>

          <button type="submit">{idEdit ? 'Simpan Perubahan' : 'Simpan Transaksi'}</button>
          <button
            type="button"
            className="secondary"
            onClick={() => { setTampilForm(false); setIdEdit(null); setForm(FORM_KOSONG); }}
          >
            Batal
          </button>
        </form>

        {pesan && <p className="pesan">{pesan}</p>}
      </section>
    );
  }

  return (
    <section className="halaman">
      <div className="judul-halaman">
        <h2>Transaksi</h2>
      </div>

      <div className="search-bar">
        <input
          type="text"
          placeholder="Cari transaksi..."
          value={cari}
          onChange={(e) => setCari(e.target.value)}
        />
        <button type="button" className="secondary">Filter</button>
      </div>

      <div className="month-sel">
        <button type="button" onClick={() => geserBulan(-1)} aria-label="Bulan sebelumnya">‹</button>
        <span>{namaBulan(bulanTerpilih)}</span>
        <button type="button" onClick={() => geserBulan(1)} aria-label="Bulan berikutnya">›</button>
      </div>

      {memuat ? (
        <p>Memuat transaksi...</p>
      ) : (
        <>
          {tanggalUrut.map((tgl) => (
            <div key={tgl} className="grup-transaksi">
              <p className="tanggal-grup">{tgl}</p>
              {grup[tgl].map((item) => (
                <div className="list-item" key={item.id}>
                  <div className="icon" style={{ background: item.tipe === 'masuk' ? 'var(--lavender)' : 'var(--pink)' }}>
                    {item.kategori_nama ? item.kategori_nama[0] : '?'}
                  </div>
                  <div className="info">
                    <p className="title">{item.kategori_nama || 'Tanpa kategori'}</p>
                    <p className="sub">{item.catatan || item.tipe}</p>
                  </div>
                  <div className="rincian-nominal">
                    <p className="jenis">{item.tipe === 'masuk' ? 'Pemasukan' : 'Pengeluaran'}</p>
                    <p className={item.tipe === 'masuk' ? 'nominal masuk' : 'nominal keluar'}>
                      {item.tipe === 'masuk' ? '+' : '-'}{'\u00A0'}Rp{'\u00A0'}{Number(item.nominal).toLocaleString('id-ID')}
                    </p>
                  </div>
                  <div className="aksi-transaksi">
                    <button type="button" className="ghost" onClick={() => mulaiEdit(item)}>Edit</button>
                    <button type="button" className="ghost bahaya" onClick={() => hapus(item.id)}>Hapus</button>
                  </div>
                </div>
              ))}
            </div>
          ))}

          <div className="card card-soft" style={{ marginTop: 8 }}>
            <p className="label-ringkasan">Total Pengeluaran Bulan Ini</p>
            <p className="angka-ringkasan"><span className="rp">Rp</span> {Number(totalKeluar).toLocaleString('id-ID')}</p>
            <p className="label-ringkasan">Total Pemasukan Bulan Ini</p>
            <p className="angka-ringkasan hijau"><span className="rp">Rp</span> {Number(totalMasuk).toLocaleString('id-ID')}</p>
            <p className="catatan-ringkasan">dari batas total</p>
          </div>

          <button type="button" className="fab" onClick={mulaiTambah}>
            +  Tambah Transaksi
          </button>
        </>
      )}

      {!memuat && daftarBulan.length === 0 && <p>Belum ada transaksi pada bulan ini.</p>}
      {pesan && <p className="pesan">{pesan}</p>}
    </section>
  );
}
