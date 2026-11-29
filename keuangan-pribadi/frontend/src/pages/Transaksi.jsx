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
  const [daftar, setDaftar] = useState([]);
  const [form, setForm] = useState(FORM_KOSONG);
  const [idEdit, setIdEdit] = useState(null);
  const [pesan, setPesan] = useState('');
  const [memuat, setMemuat] = useState(true);
  const [tampilForm, setTampilForm] = useState(false);
  const [cari, setCari] = useState('');
  const inputKustomRef = useRef(null);

  useEffect(() => {
    async function muatAwal() {
      try {
        setDaftar(await ambilApi('/api/transaksi'));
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
    const pilihanUtama = KATEGORI_UTAMA.includes(nama);
    setIdEdit(item.id);
    setForm({
      kategori_pilihan: pilihanUtama ? nama : LAINNYA,
      kategori_kustom: pilihanUtama ? '' : nama,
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

  const bulanIni = new Date().toISOString().slice(0, 7);
  const daftarFilter = daftar.filter((item) => {
    if (!cari) return true;
    const q = cari.toLowerCase();
    return (
      item.kategori_nama?.toLowerCase().includes(q) ||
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

  const totalKeluar = daftar
    .filter((item) => item.tipe === 'keluar')
    .reduce((sum, item) => sum + Number(item.nominal), 0);
  const totalMasuk = daftar
    .filter((item) => item.tipe === 'masuk')
    .reduce((sum, item) => sum + Number(item.nominal), 0);

  const rupiah = (n) => `Rp ${Number(n).toLocaleString('id-ID')}`;

  if (tampilForm) {
    return (
      <section className="halaman">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <button type="button" className="ghost" onClick={() => { setTampilForm(false); setIdEdit(null); setForm(FORM_KOSONG); }} style={{ padding: 0 }}>
            ←
          </button>
          <h2 style={{ margin: 0 }}>{idEdit ? 'Edit Transaksi' : 'Tambah Transaksi'}</h2>
          <button type="button" className="ghost" onClick={() => { setTampilForm(false); setIdEdit(null); setForm(FORM_KOSONG); }} style={{ padding: 0, color: 'var(--gray2)' }}>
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
              {KATEGORI_UTAMA.map((nama) => (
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
                style={{ fontSize: 14 }}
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
              required
              style={{ fontSize: 20, fontWeight: 700, textAlign: 'center' }}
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
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <h2 style={{ margin: 0 }}>Transaksi</h2>
        <button type="button" className="ghost" style={{ padding: 0 }}>≡</button>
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
        <button type="button">‹</button>
        <span>{namaBulan(bulanIni)}</span>
        <button type="button">›</button>
      </div>

      {memuat ? (
        <p>Memuat transaksi...</p>
      ) : (
        <>
          {tanggalUrut.map((tgl) => (
            <div key={tgl} style={{ display: 'grid', gap: 8 }}>
              <p style={{ margin: '8px 0 0', fontSize: 11, color: 'var(--gray)', fontWeight: 600 }}>{tgl}</p>
              {grup[tgl].map((item) => (
                <div className="list-item" key={item.id}>
                  <div className="icon" style={{ background: item.tipe === 'masuk' ? 'var(--lavender)' : 'var(--pink)' }}>
                    {item.kategori_nama?.[0] || '?'}
                  </div>
                  <div className="info">
                    <p className="title">{item.kategori_nama}</p>
                    <p className="sub">{item.catatan || item.tipe}</p>
                  </div>
                  <div style={{ textAlign: 'right', minWidth: 90, whiteSpace: 'nowrap', display: 'inline-block' }}>
                    <p style={{ margin: 0, fontSize: 10, color: 'var(--gray)', fontWeight: 600, whiteSpace: 'nowrap' }}>
                      {item.tipe === 'masuk' ? 'Pemasukan' : 'Pengeluaran'}
                    </p>
                    <p style={{ margin: '2px 0 0', fontSize: 12, fontWeight: 700, color: item.tipe === 'masuk' ? 'var(--green)' : 'var(--red)', whiteSpace: 'nowrap', display: 'inline-block' }}>
                      {item.tipe === 'masuk' ? '+' : '-'}{'\u00A0'}Rp{'\u00A0'}{Number(item.nominal).toLocaleString('id-ID')}
                    </p>
                  </div>
                  <div style={{ display: 'flex', gap: 4 }}>
                    <button type="button" className="ghost" style={{ padding: '4px 8px', fontSize: 11 }} onClick={() => mulaiEdit(item)}>Edit</button>
                    <button type="button" className="ghost" style={{ padding: '4px 8px', fontSize: 11, color: 'var(--red)' }} onClick={() => hapus(item.id)}>Hapus</button>
                  </div>
                </div>
              ))}
            </div>
          ))}

          <div className="card card-soft" style={{ marginTop: 8 }}>
            <p style={{ margin: 0, fontSize: 11, color: 'var(--gray2)', fontWeight: 600 }}>Total Pengeluaran Bulan Ini</p>
            <p style={{ margin: '4px 0 0', fontSize: 20, fontWeight: 700, whiteSpace: 'nowrap' }}>{rupiah(totalKeluar)}</p>
            <p style={{ margin: '8px 0 0', fontSize: 11, color: 'var(--gray2)', fontWeight: 600 }}>Total Pemasukan Bulan Ini</p>
            <p style={{ margin: '4px 0 0', fontSize: 20, fontWeight: 700, whiteSpace: 'nowrap', color: 'var(--green)' }}>{rupiah(totalMasuk)}</p>
            <p style={{ margin: '4px 0 0', fontSize: 11, color: 'var(--gray)' }}>dari batas total</p>
          </div>

          <button type="button" className="fab" onClick={mulaiTambah}>
            +  Tambah Transaksi
          </button>
        </>
      )}

      {!memuat && daftar.length === 0 && <p>Belum ada transaksi.</p>}
      {pesan && <p className="pesan">{pesan}</p>}
    </section>
  );
}