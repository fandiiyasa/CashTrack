import { useEffect, useState } from 'react';
import Header from './components/Header.jsx';
import Beranda from './pages/Beranda.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Login from './pages/Login.jsx';
import Pengaturan from './pages/Pengaturan.jsx';
import Register from './pages/Register.jsx';
import Transaksi from './pages/Transaksi.jsx';
import { KUERI_DESKTOP, selesaikanTataLetak } from './utils/tataLetak.js';

const API_URL = '';
const HALAMAN_VALID = ['beranda', 'dashboard', 'transaksi', 'pengaturan'];
const KUNCI_PENGATURAN = 'cashtrack-pengaturan';
const TEMA_VALID = ['terang', 'gelap', 'sistem'];
const TATA_LETAK_VALID = ['otomatis', 'mobile', 'desktop'];

// Halaman disimpan di hash URL agar refresh dan tombol back tetap konsisten.
function halamanDariHash() {
  const nama = window.location.hash.replace(/^#\/?/, '');
  return HALAMAN_VALID.includes(nama) ? nama : 'beranda';
}

// Baca preferensi tampilan; tetap membaca kunci lama agar tidak reset.
function bacaPengaturan() {
  try {
    const simpan = JSON.parse(localStorage.getItem(KUNCI_PENGATURAN) || '{}');
    const temaLama = localStorage.getItem('cashtrack-tema');
    const tampilanLama = localStorage.getItem('cashtrack-tampilan');
    const tema = TEMA_VALID.includes(simpan.tema)
      ? simpan.tema
      : TEMA_VALID.includes(temaLama)
        ? temaLama
        : 'terang';
    // Versi lama selalu menyimpan 'mobile' sebagai default; anggap itu
    // 'otomatis' sampai pengguna memilih manual di versi baru.
    const tersimpan =
      simpan.tataLetakOtomatis === true
        ? simpan.tataLetak
        : simpan.tataLetak === 'desktop' || tampilanLama === 'desktop'
          ? 'desktop'
          : 'otomatis';
    return {
      tema,
      tataLetak: TATA_LETAK_VALID.includes(tersimpan) ? tersimpan : 'otomatis',
      pengingat: simpan.pengingat !== false,
    };
  } catch (error) {
    return { tema: 'terang', tataLetak: 'otomatis', pengingat: true };
  }
}

// App menyimpan status login dan halaman yang sedang dibuka.
export default function App() {
  const [pengguna, setPengguna] = useState(null);
  const [halaman, setHalaman] = useState(halamanDariHash);
  const [modeAuth, setModeAuth] = useState('login');
  const [memuat, setMemuat] = useState(true);
  const [pengaturan, setPengaturan] = useState(bacaPengaturan);
  const [jumlahNotif, setJumlahNotif] = useState(0);
  const [mintaTambah, setMintaTambah] = useState(false);
  const [transaksiAwal, setTransaksiAwal] = useState(null);

  // Terapkan tema (termasuk mode "sistem") & tata letak ke <html>.
  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const terapkanTema = () => {
      const gelap = pengaturan.tema === 'gelap' || (pengaturan.tema === 'sistem' && media.matches);
      document.documentElement.dataset.tema = gelap ? 'gelap' : 'terang';
      document
        .querySelector('meta[name="theme-color"]')
        ?.setAttribute('content', gelap ? '#0f110f' : '#e5e5e3');
    };
    terapkanTema();
    if (pengaturan.tema !== 'sistem') return undefined;
    media.addEventListener('change', terapkanTema);
    return () => media.removeEventListener('change', terapkanTema);
  }, [pengaturan.tema]);

  // Selesaikan tata letak (otomatis mengikuti lebar layar) dan terapkan ke <html>.
  useEffect(() => {
    const media = window.matchMedia(KUERI_DESKTOP);
    const terapkanTataLetak = () => {
      const aktif = selesaikanTataLetak(pengaturan.tataLetak, media.matches);
      document.documentElement.dataset.tataLetak = aktif;
      // Alias lama agar preferensi dari versi sebelumnya tetap kompatibel.
      document.documentElement.dataset.tampilan = aktif;
      // Beri tahu komponen (hook useTataLetakAktif) agar memilih versi markup yang tampil.
      window.dispatchEvent(new Event('cashtrack-tata-letak'));
    };
    terapkanTataLetak();
    if (pengaturan.tataLetak !== 'otomatis') return undefined;
    media.addEventListener('change', terapkanTataLetak);
    return () => media.removeEventListener('change', terapkanTataLetak);
  }, [pengaturan.tataLetak]);

  useEffect(() => {
    try {
      // tataLetakOtomatis menandai skema baru: 'mobile' tersimpan berarti pilihan sadar.
      const { tataLetak, ...lain } = pengaturan;
      localStorage.setItem(KUNCI_PENGATURAN, JSON.stringify({ ...lain, tataLetak, tataLetakOtomatis: true }));
      localStorage.setItem('cashtrack-tema', pengaturan.tema);
      localStorage.setItem(
        'cashtrack-tampilan',
        selesaikanTataLetak(pengaturan.tataLetak, window.matchMedia(KUERI_DESKTOP).matches)
      );
    } catch {
      // Abaikan jika penyimpanan lokal tidak tersedia.
    }
  }, [pengaturan]);

  // Pulihkan sesi dari cookie saat halaman dibuka (termasuk tab/mobile baru).
  useEffect(() => {
    fetch(`${API_URL}/api/auth/me`, { credentials: 'include' })
      .then((respons) => {
        if (!respons.ok) throw new Error('Belum login');
        return respons.json();
      })
      .then((data) => setPengguna(data))
      .catch(() => setPengguna(null))
      .finally(() => setMemuat(false));
  }, []);

  // Sinkronkan state halaman dengan hash, termasuk tombol back/forward browser.
  useEffect(() => {
    const tanganiHash = () => setHalaman(halamanDariHash());
    window.addEventListener('hashchange', tanganiHash);
    return () => window.removeEventListener('hashchange', tanganiHash);
  }, []);

  function bukaHalaman(nama) {
    setHalaman(nama);
    const hash = `#/${nama}`;
    if (window.location.hash !== hash) window.location.hash = hash;
  }

  // Setelah login/register berhasil, arahkan ke beranda.
  function tanganiLogin(data) {
    setPengguna(data);
    bukaHalaman('beranda');
    setModeAuth('login');
  }

  function ubahPengaturan(patch) {
    setPengaturan((lama) => ({ ...lama, ...patch }));
  }

  // Buka formulir transaksi baru langsung dari tombol di dashboard.
  function bukaTambahTransaksi() {
    setTransaksiAwal(null);
    setMintaTambah(true);
    bukaHalaman('transaksi');
  }

  // Setelah kategori ditambahkan, langsung isi nominal pengeluaran di form transaksi.
  function bukaTransaksiDenganKategori(nama) {
    setMintaTambah(false);
    setTransaksiAwal({ kategori: nama, tipe: 'keluar', kunci: Date.now() });
    bukaHalaman('transaksi');
  }

  async function keluar() {
    try {
      await fetch(`${API_URL}/api/auth/logout`, {
        method: 'POST',
        credentials: 'include',
      });
    } finally {
      setPengguna(null);
      setJumlahNotif(0);
      setMintaTambah(false);
      setTransaksiAwal(null);
      bukaHalaman('beranda');
      setModeAuth('login');
    }
  }

  if (memuat) {
    return (
      <div className="app app-auth">
        <p>Memuat aplikasi…</p>
      </div>
    );
  }

  return (
    <div className={`app${pengguna ? '' : ' app-auth'}`}>
      {pengguna && (
        <a className="lewati-konten" href="#konten-utama">
          Lewati ke konten utama
        </a>
      )}
      {pengguna && (
        <Header
          judul="CashTrack"
          judulDesktop={halaman === 'pengaturan' ? 'Pengaturan' : undefined}
          pengguna={pengguna}
          onLogout={keluar}
          jumlahNotif={jumlahNotif}
          onCari={() => bukaHalaman('transaksi')}
          onNotif={() => bukaHalaman('dashboard')}
          onProfil={() => bukaHalaman('pengaturan')}
        />
      )}
      {pengguna && (
        <nav className="nav" aria-label="Navigasi utama">
          <button
            type="button"
            className={halaman === 'beranda' ? 'aktif' : ''}
            aria-current={halaman === 'beranda' ? 'page' : undefined}
            onClick={() => bukaHalaman('beranda')}
          >
            Beranda
          </button>
          <button
            type="button"
            className={halaman === 'dashboard' ? 'aktif' : ''}
            aria-current={halaman === 'dashboard' ? 'page' : undefined}
            onClick={() => bukaHalaman('dashboard')}
          >
            Dashboard
          </button>
          <button
            type="button"
            className={halaman === 'transaksi' ? 'aktif' : ''}
            aria-current={halaman === 'transaksi' ? 'page' : undefined}
            onClick={() => bukaHalaman('transaksi')}
          >
            Transaksi
          </button>
          <button
            type="button"
            className={`nav-atur ${halaman === 'pengaturan' ? 'aktif' : ''}`}
            aria-current={halaman === 'pengaturan' ? 'page' : undefined}
            onClick={() => bukaHalaman('pengaturan')}
          >
            Atur
          </button>
        </nav>
      )}
      <main id="konten-utama" tabIndex={-1}>
        {pengguna ? (
          <>
            {halaman === 'transaksi' ? (
              <Transaksi
                bukaFormAwal={mintaTambah}
                onFormDibuka={() => setMintaTambah(false)}
                transaksiAwal={transaksiAwal}
                onTransaksiAwalDipakai={() => setTransaksiAwal(null)}
              />
            ) : halaman === 'beranda' ? (
              <Beranda
                pengguna={pengguna}
                onKeDashboard={() => bukaHalaman('dashboard')}
                onKeTransaksi={() => bukaHalaman('transaksi')}
                onKeTransaksiBaru={bukaTransaksiDenganKategori}
                onAlert={setJumlahNotif}
              />
            ) : halaman === 'pengaturan' ? (
              <Pengaturan
                pengguna={pengguna}
                pengaturan={pengaturan}
                onUbah={ubahPengaturan}
                onLogout={keluar}
              />
            ) : (
              <Dashboard
                onKeTransaksi={() => bukaHalaman('transaksi')}
                onTambah={bukaTambahTransaksi}
                onAlert={setJumlahNotif}
              />
            )}
          </>
        ) : modeAuth === 'register' ? (
          <Register
            onLogin={tanganiLogin}
            onSwitchToLogin={() => setModeAuth('login')}
          />
        ) : (
          <Login
            onLogin={tanganiLogin}
            onSwitchToRegister={() => setModeAuth('register')}
          />
        )}
      </main>
    </div>
  );
}
