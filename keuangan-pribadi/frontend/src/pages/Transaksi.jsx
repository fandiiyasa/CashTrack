import { useEffect, useRef, useState } from 'react';
import Modal from '../components/Modal.jsx';
import { kelasWarnaIkon } from '../utils/warnaKategori.js';

const API_URL = '';
const KATEGORI_UTAMA = ['Makan', 'Jajan', 'Belanja Harian', 'Hiburan', 'Kebutuhan Urgent', 'Transportasi'];
const LAINNYA = 'Lainnya (tulis sendiri…)';
const FORM_KOSONG = {
  kategori_pilihan: '',
  kategori_kustom: '',
  tipe: 'keluar',
  nominal: '',
  tanggal: '',
  catatan: '',
};
const FILTER_KOSONG = { tipe: 'semua', kategori: 'semua', dari: '', sampai: '' };
const rp = (nilai) => `Rp ${Number(nilai || 0).toLocaleString('id-ID')}`;
const hariIniIso = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

// Perkecil foto struk di browser agar hemat kuota & cepat dikirim ke backend.
function bacaGambarStruk(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const gambar = new Image();
    gambar.onload = () => {
      try {
        const sisiMaks = 1280;
        const skala = Math.min(1, sisiMaks / Math.max(gambar.width, gambar.height));
        const lebar = Math.max(1, Math.round(gambar.width * skala));
        const tinggi = Math.max(1, Math.round(gambar.height * skala));
        const kanvas = document.createElement('canvas');
        kanvas.width = lebar;
        kanvas.height = tinggi;
        const ctx = kanvas.getContext('2d');
        if (!ctx) throw new Error('Browser tidak mendukung pemrosesan gambar');
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, lebar, tinggi);
        ctx.drawImage(gambar, 0, 0, lebar, tinggi);
        const dataUrl = kanvas.toDataURL('image/jpeg', 0.82);
        resolve(dataUrl.split(',')[1]);
      } catch (error) {
        reject(error);
      } finally {
        URL.revokeObjectURL(url);
      }
    };
    gambar.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Gambar tidak dapat dibaca. Coba foto lain dengan format JPG/PNG.'));
    };
    gambar.src = url;
  });
}

async function ambilApi(path, opsi = {}) {
  const respons = await fetch(`${API_URL}${path}`, {
    credentials: 'include',
    ...opsi,
  });
  const data = await respons.json().catch(() => ({}));
  if (!respons.ok) {
    const error = new Error(data.pesan || 'Permintaan gagal');
    error.status = respons.status;
    error.data = data;
    throw error;
  }
  return data;
}

const namaBulan = (ym) => {
  const [y, m] = ym.split('-');
  const date = new Date(Number(y), Number(m) - 1, 1);
  return date.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' });
};

const labelTanggal = (tgl) => {
  const date = new Date(`${tgl}T00:00:00`);
  return date
    .toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })
    .toUpperCase();
};

export default function Transaksi({ bukaFormAwal, onFormDibuka, transaksiAwal, onTransaksiAwalDipakai }) {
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
  const [tampilFilter, setTampilFilter] = useState(false);
  const [filter, setFilter] = useState(FILTER_KOSONG);
  const [idHapus, setIdHapus] = useState(null);
  const [notif, setNotif] = useState('');
  const [anggaran, setAnggaran] = useState(null);
  const [infoHarian, setInfoHarian] = useState(null);
  const [peringatanHarian, setPeringatanHarian] = useState('');
  const [asalEdit, setAsalEdit] = useState(null);
  const [scanMemuat, setScanMemuat] = useState(false);
  const [scanHasil, setScanHasil] = useState(null);
  const [idTersorot, setIdTersorot] = useState(null);
  const [pilihSumberScan, setPilihSumberScan] = useState(false);
  const [kameraBuka, setKameraBuka] = useState(false);
  const [kameraSiap, setKameraSiap] = useState(false);
  const [kameraError, setKameraError] = useState('');
  const [kameraFacing, setKameraFacing] = useState('environment');
  const inputKustomRef = useRef(null);
  const inputNominalRef = useRef(null);
  const inputScanKameraRef = useRef(null);
  const inputScanGaleriRef = useRef(null);
  const videoKameraRef = useRef(null);
  const canvasKameraRef = useRef(null);
  const streamKameraRef = useRef(null);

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

  // Tombol "Tambah Transaksi" di dashboard membuka formulir ini langsung.
  useEffect(() => {
    if (!bukaFormAwal) return;
    setIdEdit(null);
    setAsalEdit(null);
    setPeringatanHarian('');
    setScanHasil(null);
    setForm({ ...FORM_KOSONG, tanggal: hariIniIso() });
    setTampilForm(true);
    if (onFormDibuka) onFormDibuka();
  }, [bukaFormAwal, onFormDibuka]);

  // Alur dari Beranda: kategori baru langsung dipilih dan fokus ke nominal.
  useEffect(() => {
    if (!transaksiAwal || memuat) return;
    const nama = transaksiAwal.kategori;
    const pilihanUtama = pilihanKategori.includes(nama);
    setIdEdit(null);
    setAsalEdit(null);
    setPeringatanHarian('');
    setScanHasil(null);
    setForm({
      ...FORM_KOSONG,
      kategori_pilihan: pilihanUtama ? nama : LAINNYA,
      kategori_kustom: pilihanUtama ? '' : nama,
      tipe: transaksiAwal.tipe || 'keluar',
      tanggal: hariIniIso(),
    });
    setTampilForm(true);
    if (onTransaksiAwalDipakai) onTransaksiAwalDipakai();
    requestAnimationFrame(() => inputNominalRef.current?.focus());
    // pilihanKategori mengikuti daftarKategori yang sudah dimuat.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [transaksiAwal, memuat, daftarKategori]);

  // Notifikasi singkat setelah aksi berhasil.
  useEffect(() => {
    if (!notif) return undefined;
    const timer = setTimeout(() => setNotif(''), 2500);
    return () => clearTimeout(timer);
  }, [notif]);

  // Batas total ikut berganti saat bulan digeser.
  useEffect(() => {
    let batal = false;
    ambilApi(`/api/anggaran/total?bulan=${bulanTerpilih}`)
      .then((hasil) => { if (!batal) setAnggaran(hasil); })
      .catch(() => { if (!batal) setAnggaran(null); });
    return () => { batal = true; };
  }, [bulanTerpilih]);

  // Ringkasan batas harian untuk tanggal yang sedang diisi (hanya pengeluaran).
  useEffect(() => {
    if (!tampilForm || form.tipe !== 'keluar' || !form.tanggal) {
      setInfoHarian(null);
      return undefined;
    }
    let batal = false;
    ambilApi(`/api/anggaran/harian?tanggal=${form.tanggal}`)
      .then((hasil) => { if (!batal) setInfoHarian(hasil); })
      .catch(() => { if (!batal) setInfoHarian(null); });
    return () => { batal = true; };
  }, [tampilForm, form.tanggal, form.tipe]);

  async function muatUlang(bulan = bulanTerpilih) {
    const bulanMuat = bulan || bulanTerpilih;
    const [data, ringkasan] = await Promise.all([
      ambilApi('/api/transaksi'),
      ambilApi(`/api/anggaran/total?bulan=${bulanMuat}`).catch(() => null),
    ]);
    setDaftar(data);
    if (ringkasan) setAnggaran(ringkasan);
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
    setAsalEdit(null);
    setPeringatanHarian('');
    setScanHasil(null);
    setForm({ ...FORM_KOSONG, tanggal: hariIniIso() });
    setTampilForm(true);
  }

  function tutupForm() {
    setTampilForm(false);
    setIdEdit(null);
    setForm(FORM_KOSONG);
    setScanHasil(null);
    setPeringatanHarian('');
  }

  async function tanganiScan(event) {
    const file = event.target.files?.[0];
    event.target.value = '';
    await prosesFileStruk(file);
  }

  async function prosesFileStruk(file) {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setPesan('File harus berupa gambar struk (JPG, PNG, atau WebP).');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setPesan('Ukuran foto terlalu besar (maksimal 10 MB).');
      return;
    }

    setPesan('');
    setScanMemuat(true);
    try {
      const gambar = await bacaGambarStruk(file);
      const hasil = await ambilApi('/api/struk/scan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ gambar, mimeType: 'image/jpeg' }),
      });
      const kategoriSaran = String(hasil.kategori_saran || '').trim();
      const kategoriCocok = pilihanKategori.find(
        (nama) => nama.toLowerCase() === kategoriSaran.toLowerCase()
      );
      setIdEdit(null);
      setAsalEdit(null);
      setPeringatanHarian('');
      setForm({
        kategori_pilihan: kategoriCocok ? kategoriCocok : kategoriSaran ? LAINNYA : '',
        kategori_kustom: kategoriCocok ? '' : kategoriSaran,
        tipe: hasil.tipe === 'masuk' ? 'masuk' : 'keluar',
        nominal: hasil.total ? String(hasil.total) : '',
        tanggal: hasil.tanggal || hariIniIso(),
        catatan: hasil.catatan || hasil.merchant || '',
      });
      setScanHasil({ items: hasil.items || [], yakin: hasil.yakin });
      setTampilForm(true);
    } catch (error) {
      setPesan(error.message || 'Gagal membaca struk. Coba lagi.');
    } finally {
      setScanMemuat(false);
    }
  }

  function hentikanKamera() {
    if (streamKameraRef.current) {
      streamKameraRef.current.getTracks().forEach((track) => track.stop());
      streamKameraRef.current = null;
    }
    if (videoKameraRef.current) {
      videoKameraRef.current.srcObject = null;
    }
    setKameraSiap(false);
  }

  async function bukaKamera(facing = kameraFacing) {
    setPilihSumberScan(false);
    setKameraError('');
    setKameraSiap(false);
    setKameraBuka(true);
    if (!navigator.mediaDevices?.getUserMedia) {
      setKameraError('Kamera tidak didukung browser ini. Gunakan pilihan galeri/file.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: facing } },
        audio: false,
      });
      streamKameraRef.current = stream;
      if (videoKameraRef.current) {
        videoKameraRef.current.srcObject = stream;
        await videoKameraRef.current.play().catch(() => {});
      }
      setKameraFacing(facing);
      setKameraSiap(true);
    } catch (error) {
      hentikanKamera();
      setKameraError('Gagal membuka kamera. Periksa izin kamera atau gunakan pilihan galeri/file.');
    }
  }

  async function gantiKamera() {
    const berikutnya = kameraFacing === 'environment' ? 'user' : 'environment';
    hentikanKamera();
    await bukaKamera(berikutnya);
  }

  function ambilFotoKamera() {
    const video = videoKameraRef.current;
    const canvas = canvasKameraRef.current;
    if (!video || !canvas || !kameraSiap) return;
    const lebar = video.videoWidth || 1280;
    const tinggi = video.videoHeight || 720;
    canvas.width = lebar;
    canvas.height = tinggi;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(video, 0, 0, lebar, tinggi);
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          setPesan('Gagal mengambil foto kamera.');
          return;
        }
        const file = new File([blob], 'struk-kamera.jpg', { type: 'image/jpeg' });
        hentikanKamera();
        setKameraBuka(false);
        prosesFileStruk(file);
      },
      'image/jpeg',
      0.92
    );
  }

  useEffect(() => {
    return () => hentikanKamera();
  }, []);

  function mulaiEdit(item) {
    const nama = item.kategori_nama || '';
    const pilihanUtama = pilihanKategori.includes(nama);
    setIdEdit(item.id);
    setAsalEdit({ tanggal: item.tanggal, tipe: item.tipe, nominal: item.nominal });
    setPeringatanHarian('');
    setScanHasil(null);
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
    if (!form.tanggal) {
      setPesan('Tanggal wajib diisi');
      return;
    }
    if (form.tanggal > hariIniIso()) {
      setPesan('Tanggal tidak boleh melebihi hari ini');
      return;
    }
    if (kunciNominal) {
      setPeringatanHarian(
        `Batas harian ${rp(infoHarian?.batas_harian)} sudah tercapai. Pengeluaran tidak dapat disimpan; pemasukan tetap bisa dicatat.`
      );
      return;
    }
    if (form.tipe === 'keluar' && sisaHarian !== null && Number(form.nominal) > sisaHarian + 0.0001) {
      setPeringatanHarian(
        `Pengeluaran ditolak. Batas harian ${rp(infoHarian?.batas_harian)}, sisa ${rp(Math.max(0, sisaHarian))}.`
      );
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
      const pesanSukses = idEdit ? 'Perubahan disimpan' : 'Transaksi ditambahkan';
      const hasil = await ambilApi(idEdit ? `/api/transaksi/${idEdit}` : '/api/transaksi', {
        method: idEdit ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const idBaru = idEdit ? null : (hasil?.id ?? null);
      const bulanTersimpan = form.tanggal?.slice(0, 7);
      setForm(FORM_KOSONG);
      setIdEdit(null);
      setAsalEdit(null);
      setTampilForm(false);
      setScanHasil(null);
      setFilter(FILTER_KOSONG);
      setCari('');
      if (bulanTersimpan) setBulanTerpilih(bulanTersimpan);
      if (idBaru) setIdTersorot(idBaru);
      setNotif(pesanSukses);
      await muatUlang(bulanTersimpan);
      if (idBaru) {
        setTimeout(() => setIdTersorot(null), 2600);
      }
    } catch (error) {
      if (error.status === 409) {
        setPeringatanHarian(error.message);
        ambilApi(`/api/anggaran/harian?tanggal=${form.tanggal}`)
          .then(setInfoHarian)
          .catch(() => {});
      } else {
        setPesan(error.message);
      }
    }
  }

  async function hapus(id) {
    try {
      await ambilApi(`/api/transaksi/${id}`, { method: 'DELETE' });
      setIdHapus(null);
      setNotif('Transaksi dihapus');
      await muatUlang();
    } catch (error) {
      setPesan(error.message);
    }
  }

  const daftarBulan = daftar.filter((item) => item.tanggal?.startsWith(bulanTerpilih));
  const adaFilter =
    filter.tipe !== 'semua' || filter.kategori !== 'semua' || Boolean(filter.dari) || Boolean(filter.sampai);
  const daftarFilter = daftarBulan.filter((item) => {
    if (filter.tipe !== 'semua' && item.tipe !== filter.tipe) return false;
    if (filter.kategori !== 'semua' && item.kategori_nama !== filter.kategori) return false;
    if (filter.dari && item.tanggal < filter.dari) return false;
    if (filter.sampai && item.tanggal > filter.sampai) return false;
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

  const totalKeluar = daftarBulan
    .filter((item) => item.tipe === 'keluar')
    .reduce((sum, item) => sum + Number(item.nominal), 0);
  const totalMasuk = daftarBulan
    .filter((item) => item.tipe === 'masuk')
    .reduce((sum, item) => sum + Number(item.nominal), 0);

  // Saat mengedit, nominal lama pada tanggal yang sama tidak dihitung dua kali.
  const dikurangiEdit =
    idEdit && asalEdit?.tipe === 'keluar' && asalEdit.tanggal === form.tanggal
      ? Number(asalEdit.nominal)
      : 0;
  const terpakaiHarian =
    infoHarian?.batas_harian != null
      ? Math.max(0, Number(infoHarian.pengeluaran || 0) - dikurangiEdit)
      : null;
  const sisaHarian =
    infoHarian?.batas_harian != null
      ? Number(infoHarian.batas_harian) - terpakaiHarian
      : null;
  const kunciNominal =
    form.tipe === 'keluar' && idEdit === null && sisaHarian !== null && sisaHarian <= 0;

  if (tampilForm) {
    return (
      <section className="halaman halaman-form">
        <div className="judul-form">
          <button type="button" className="ghost" onClick={tutupForm} aria-label="Kembali">
            ←
          </button>
          <h2>{idEdit ? 'Edit Transaksi' : 'Tambah Transaksi'}</h2>
          <span aria-hidden="true" />
        </div>

        <div className="card">
          {scanHasil && (
            <div className="scan-hasil" role="status">
              <div className="scan-hasil-kepala">
                <strong>Hasil scan struk</strong>
                {typeof scanHasil.yakin === 'number' && (
                  <span>Keyakinan {Math.round(scanHasil.yakin * 100)}%</span>
                )}
              </div>
              <p>Data sudah diisi otomatis. Periksa dan sesuaikan sebelum menyimpan.</p>
              <button
                type="submit"
                form="form-transaksi"
                className="tombol-simpan-scan"
                disabled={kunciNominal}
              >
                Simpan ke Transaksi
              </button>
              {scanHasil.items?.length > 0 && (
                <ul className="scan-hasil-items">
                  {scanHasil.items.map((item, indeks) => (
                    <li key={`${item.nama}-${indeks}`}>
                      <span>
                        {item.nama}
                        {item.qty ? ` ×${item.qty}` : ''}
                      </span>
                      <span>{item.harga != null ? rp(item.harga) : ''}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
          <form id="form-transaksi" className="form" onSubmit={simpan}>
          <div className="form-label">
            <span id="label-tipe-transaksi">Tipe Transaksi</span>
            <div className="toggle" role="radiogroup" aria-labelledby="label-tipe-transaksi">
              <button
                type="button"
                role="radio"
                aria-checked={form.tipe === 'masuk'}
                className={form.tipe === 'masuk' ? 'active' : ''}
                onClick={() => setForm((l) => ({ ...l, tipe: 'masuk' }))}
              >
                Masuk
              </button>
              <button
                type="button"
                role="radio"
                aria-checked={form.tipe === 'keluar'}
                className={form.tipe === 'keluar' ? 'active' : ''}
                onClick={() => setForm((l) => ({ ...l, tipe: 'keluar' }))}
              >
                Keluar
              </button>
            </div>
          </div>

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
                placeholder="Masukkan nama kategori…"
                maxLength={50}
                autoComplete="off"
                spellCheck={false}
                required
              />
            </label>
          )}

          <label>
            Nominal
            <input
              ref={inputNominalRef}
              name="nominal"
              type="number"
              inputMode="decimal"
              autoComplete="off"
              min="1"
              step="0.01"
              value={form.nominal}
              onChange={ubahForm}
              className="input-nominal"
              placeholder="0"
              disabled={kunciNominal}
              required
            />
          </label>

          {form.tipe === 'keluar' && infoHarian?.batas_harian != null && (
            <div className={`info-batas-harian${kunciNominal ? ' penuh' : ''}`} role="status">
              <div>
                <span>Batas harian</span>
                <strong>{rp(infoHarian.batas_harian)}</strong>
              </div>
              <div>
                <span>Terpakai</span>
                <strong>{rp(terpakaiHarian)}</strong>
              </div>
              <div>
                <span>Sisa</span>
                <strong className={kunciNominal ? 'teks-bahaya' : ''}>{rp(Math.max(0, sisaHarian))}</strong>
              </div>
              {kunciNominal && (
                <p className="catatan-batas">
                  Batas harian sudah tercapai. Nominal dikunci; pemasukan tetap bisa dicatat.
                </p>
              )}
            </div>
          )}

          <label>
            Tanggal
            <input
              name="tanggal"
              type="date"
              autoComplete="off"
              value={form.tanggal}
              onChange={ubahForm}
              max={hariIniIso()}
              required
            />
            <span className="bantuan-input">Tidak boleh melebihi hari ini.</span>
          </label>

          <label>
            Catatan
            <input name="catatan" type="text" autoComplete="off" value={form.catatan} onChange={ubahForm} placeholder="Makan siang" />
          </label>

          <button type="submit">{idEdit ? 'Simpan Perubahan' : 'Simpan Transaksi'}</button>
          <button
            type="button"
            className="secondary"
            onClick={tutupForm}
          >
            Batal
          </button>
          </form>
        </div>

        {pesan && <p className="pesan" role="alert">{pesan}</p>}

        {peringatanHarian && (
          <Modal judulId="judul-batas-harian" kelas="modal-peringatan" onTutup={() => setPeringatanHarian('')}>
            <h3 id="judul-batas-harian">Batas harian tercapai</h3>
            <p>{peringatanHarian}</p>
            <div className="modal-aksi">
              <button type="button" data-fokus-awal onClick={() => setPeringatanHarian('')}>Mengerti</button>
            </div>
          </Modal>
        )}
      </section>
    );
  }

  return (
    <section className="halaman halaman-transaksi">
      <div className="judul-halaman">
        <h2>Transaksi</h2>
        <button
          type="button"
          className="tombol-scan"
          onClick={() => setPilihSumberScan(true)}
          disabled={scanMemuat}
          aria-busy={scanMemuat}
        >
          {scanMemuat ? 'Membaca struk…' : 'Scan struk'}
        </button>
        <input
          ref={inputScanKameraRef}
          type="file"
          accept="image/*"
          capture="environment"
          className="sr-only"
          aria-label="Ambil foto struk dari kamera"
          tabIndex={-1}
          onChange={tanganiScan}
        />
        <input
          ref={inputScanGaleriRef}
          type="file"
          accept="image/*"
          className="sr-only"
          aria-label="Pilih foto struk dari galeri atau file"
          tabIndex={-1}
          onChange={tanganiScan}
        />
      </div>

      {kameraBuka && (
        <Modal judulId="judul-kamera-scan" onTutup={() => { hentikanKamera(); setKameraBuka(false); }}>
          <h3 id="judul-kamera-scan">Ambil foto struk</h3>
          {kameraError ? (
            <p className="pesan" role="alert">{kameraError}</p>
          ) : (
            <>
              <div className="kamera-preview">
                <video
                  ref={videoKameraRef}
                  autoPlay
                  playsInline
                  muted
                  className="kamera-video"
                />
                {!kameraSiap && <p>Memuat kamera…</p>}
              </div>
              <canvas ref={canvasKameraRef} className="sr-only" aria-hidden="true" />
            </>
          )}
          <div className="modal-aksi">
            <button
              type="button"
              data-fokus-awal
              onClick={ambilFotoKamera}
              disabled={!kameraSiap || scanMemuat}
            >
              {scanMemuat ? 'Membaca struk…' : 'Ambil foto'}
            </button>
            <button
              type="button"
              className="secondary"
              onClick={gantiKamera}
              disabled={!kameraSiap || scanMemuat}
            >
              Ganti kamera
            </button>
            <button
              type="button"
              className="secondary"
              onClick={() => { hentikanKamera(); setKameraBuka(false); }}
            >
              Batal
            </button>
          </div>
        </Modal>
      )}

      {pilihSumberScan && (
        <Modal judulId="judul-sumber-scan" onTutup={() => setPilihSumberScan(false)}>
          <h3 id="judul-sumber-scan">Scan struk</h3>
          <p>Pilih sumber foto struk.</p>
          <div className="modal-aksi">
            <button
              type="button"
              data-fokus-awal
              onClick={() => {
                setPilihSumberScan(false);
                bukaKamera();
              }}
            >
              Ambil foto (kamera)
            </button>
            <button
              type="button"
              onClick={() => {
                setPilihSumberScan(false);
                inputScanGaleriRef.current?.click();
              }}
            >
              Pilih dari galeri/file
            </button>
          </div>
        </Modal>
      )}

      <div className="kolom-utama-transaksi">
        <div className="search-bar">
          <input
            type="search"
            name="cari"
            aria-label="Cari transaksi"
            placeholder="Cari transaksi…"
            value={cari}
            onChange={(e) => setCari(e.target.value)}
          />
          <button
            type="button"
            className={adaFilter ? 'filter-aktif' : 'secondary'}
            onClick={() => setTampilFilter((lama) => !lama)}
            aria-expanded={tampilFilter}
            aria-controls="panel-filter"
          >
            Filter
          </button>
        </div>

        {tampilFilter && (
          <div className="form filter-panel" id="panel-filter">
            <label>
              Tipe
              <select
                name="filter_tipe"
                value={filter.tipe}
                onChange={(e) => setFilter({ ...filter, tipe: e.target.value })}
              >
                <option value="semua">Semua</option>
                <option value="masuk">Pemasukan</option>
                <option value="keluar">Pengeluaran</option>
              </select>
            </label>
            <label>
              Kategori
              <select
                name="filter_kategori"
                value={filter.kategori}
                onChange={(e) => setFilter({ ...filter, kategori: e.target.value })}
              >
                <option value="semua">Semua kategori</option>
                {pilihanKategori.map((nama) => (
                  <option key={nama} value={nama}>{nama}</option>
                ))}
              </select>
            </label>
            <div className="filter-rentang">
              <label>
                Dari
                <input
                  type="date"
                  name="filter_dari"
                  autoComplete="off"
                  value={filter.dari}
                  max={filter.sampai || undefined}
                  onChange={(e) => setFilter({ ...filter, dari: e.target.value })}
                />
              </label>
              <label>
                Sampai
                <input
                  type="date"
                  name="filter_sampai"
                  autoComplete="off"
                  value={filter.sampai}
                  min={filter.dari || undefined}
                  onChange={(e) => setFilter({ ...filter, sampai: e.target.value })}
                />
              </label>
            </div>
            <button type="button" className="secondary" onClick={() => setFilter(FILTER_KOSONG)}>
              Reset filter
            </button>
          </div>
        )}

        <div className="month-sel">
          <button type="button" onClick={() => geserBulan(-1)} aria-label="Bulan sebelumnya">‹</button>
          <span>{namaBulan(bulanTerpilih)}</span>
          <button type="button" onClick={() => geserBulan(1)} aria-label="Bulan berikutnya">›</button>
        </div>

        {memuat ? (
          <p>Memuat transaksi…</p>
        ) : (
          <>
            {tanggalUrut.map((tgl) => (
              <div key={tgl} className="grup-transaksi">
                <p className="tanggal-grup">{labelTanggal(tgl)}</p>
                {grup[tgl].map((item) => (
                  <div className={`list-item${idTersorot === item.id ? ' tersorot' : ''}`} key={item.id}>
                    <div
                      className={`icon ${
                        item.tipe === 'masuk' ? 'warna-ikon-masuk' : kelasWarnaIkon(item.kategori_nama)
                      }`}
                    >
                      {item.kategori_nama?.[0] || '?'}
                    </div>
                    <div className="info">
                      <p className="title">{item.kategori_nama}</p>
                      <p className="sub">{item.catatan || item.tipe}</p>
                    </div>
                    <div className="rincian-nominal">
                      <p className="jenis">{item.tipe === 'masuk' ? 'Pemasukan' : 'Pengeluaran'}</p>
                      <p className={item.tipe === 'masuk' ? 'nominal masuk' : 'nominal keluar'}>
                        {item.tipe === 'masuk' ? '+' : '-'}{'\u00A0'}Rp{'\u00A0'}{Number(item.nominal).toLocaleString('id-ID')}
                      </p>
                    </div>
                    <div className="aksi-transaksi">
                      {idHapus === item.id ? (
                        <>
                          <span className="teks-konfirmasi">Hapus?</span>
                          <button type="button" className="ghost bahaya" onClick={() => hapus(item.id)}>Ya, hapus</button>
                          <button type="button" className="ghost" onClick={() => setIdHapus(null)}>Batal</button>
                        </>
                      ) : (
                        <>
                          <button type="button" className="ghost" onClick={() => mulaiEdit(item)}>Edit</button>
                          <button type="button" className="ghost bahaya" onClick={() => setIdHapus(item.id)}>Hapus</button>
                        </>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ))}

            {daftarBulan.length === 0 && <p>Belum ada transaksi pada bulan ini.</p>}
            {daftarBulan.length > 0 && daftarFilter.length === 0 && (
              <p>Tidak ada transaksi yang cocok dengan pencarian/filter.</p>
            )}
          </>
        )}
      </div>

      {!memuat && (
        <div className="kolom-ringkas-transaksi">
          <div className="card card-soft ringkas-bulan">
            <p className="label-ringkasan">Total Pengeluaran Bulan Ini</p>
            <p className="angka-ringkasan keluar"><span className="rp">Rp</span> {Number(totalKeluar).toLocaleString('id-ID')}</p>
            {anggaran?.batas != null && (
              <p className="catatan-ringkasan">
                dari batas {rp(anggaran.batas)} · terpakai {Math.round((totalKeluar / anggaran.batas) * 100)}%
              </p>
            )}
            <p className="label-ringkasan">Total Pemasukan Bulan Ini</p>
            <p className="angka-ringkasan hijau"><span className="rp">Rp</span> {Number(totalMasuk).toLocaleString('id-ID')}</p>
          </div>
        </div>
      )}

      {!memuat && (
        <button type="button" className="fab-lingkar" onClick={mulaiTambah} aria-label="Tambah transaksi">
          +
        </button>
      )}

      {pesan && <p className="pesan" role="alert">{pesan}</p>}
      {notif && <div className="toast" role="status">{notif}</div>}
    </section>
  );
}
