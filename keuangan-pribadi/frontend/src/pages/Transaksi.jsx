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

// Pembantu fetch: cookie session ikut dikirim dan error API dilempar sebagai Error.
async function ambilApi(path, opsi = {}) {
  const respons = await fetch(`${API_URL}${path}`, {
    credentials: 'include',
    ...opsi,
  });
  const data = await respons.json().catch(() => ({}));
  if (!respons.ok) {
    throw new Error(data.pesan || 'Permintaan gagal');
  }
  return data;
}

// Halaman CRUD transaksi: useEffect mengambil data, map merender daftar.
export default function Transaksi() {
  const [daftar, setDaftar] = useState([]);
  const [form, setForm] = useState(FORM_KOSONG);
  const [idEdit, setIdEdit] = useState(null);
  const [pesan, setPesan] = useState('');
  const [memuat, setMemuat] = useState(true);
  const inputKustomRef = useRef(null);

  // Ambil daftar transaksi sekali saat halaman dibuka.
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

  // Fokuskan input kustom saat opsi "Lainnya" dipilih.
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

  // Saat kategori dipilih, reset input kustom bila bukan "Lainnya".
  function pilihKategori(event) {
    const pilihan = event.target.value;
    setForm((lama) => ({
      ...lama,
      kategori_pilihan: pilihan,
      kategori_kustom: pilihan === LAINNYA ? lama.kategori_kustom : '',
    }));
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
      await muatUlang();
    } catch (error) {
      setPesan(error.message);
    }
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
  }

  async function hapus(id) {
    try {
      await ambilApi(`/api/transaksi/${id}`, { method: 'DELETE' });
      await muatUlang();
    } catch (error) {
      setPesan(error.message);
    }
  }


  return (
    <section className="halaman">
      <h2>Transaksi</h2>

      <form className="form" onSubmit={simpan}>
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
            />
          </label>
        )}
        <label>
          Tipe
          <select name="tipe" value={form.tipe} onChange={ubahForm} required>
            <option value="masuk">masuk</option>
            <option value="keluar">keluar</option>
          </select>
        </label>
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
          />
        </label>
        <label>
          Tanggal
          <input name="tanggal" type="date" value={form.tanggal} onChange={ubahForm} required />
        </label>
        <label>
          Catatan
          <input name="catatan" type="text" value={form.catatan} onChange={ubahForm} />
        </label>
        <div className="tombol-form">
          <button type="submit">{idEdit ? 'Simpan Perubahan' : 'Tambah Transaksi'}</button>
          {idEdit && (
            <button type="button" onClick={() => { setIdEdit(null); setForm(FORM_KOSONG); }}>
              Batal
            </button>
          )}
        </div>
      </form>

      {pesan && <p className="pesan">{pesan}</p>}
      {memuat ? (
        <p>Memuat transaksi...</p>
      ) : (
        <table className="tabel">
          <thead>
            <tr>
              <th>Tanggal</th>
              <th>Kategori</th>
              <th>Tipe</th>
              <th>Nominal</th>
              <th>Catatan</th>
              <th>Aksi</th>
            </tr>
          </thead>
          <tbody>
            {daftar.map((item) => (
              <tr key={item.id}>
                <td>{item.tanggal}</td>
                <td>{item.kategori_nama}</td>
                <td>{item.tipe}</td>
                <td>{Number(item.nominal).toLocaleString('id-ID')}</td>
                <td>{item.catatan || '-'}</td>
                <td>
                  <button type="button" onClick={() => mulaiEdit(item)}>Edit</button>
                  <button type="button" onClick={() => hapus(item.id)}>Hapus</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {!memuat && daftar.length === 0 && <p>Belum ada transaksi.</p>}
    </section>
  );
}
