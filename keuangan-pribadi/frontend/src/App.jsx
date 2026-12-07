import { useEffect, useState } from 'react';
import Header from './components/Header.jsx';
import Beranda from './pages/Beranda.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Login from './pages/Login.jsx';
import Pengaturan from './pages/Pengaturan.jsx';
import Register from './pages/Register.jsx';
import Transaksi from './pages/Transaksi.jsx';

const API_URL = '';
const HALAMAN_VALID = ['beranda', 'dashboard', 'transaksi', 'pengaturan'];

// Halaman disimpan di hash URL agar refresh dan tombol back tetap konsisten.
function halamanDariHash() {
  const nama = window.location.hash.replace(/^#\/?/, '');
  return HALAMAN_VALID.includes(nama) ? nama : 'beranda';
}

// Baca preferensi yang tersimpan, dengan nilai bawah aman jika localStorage gagal.
function bacaPreferensi(kunci, nilaiAwal, pilihan) {
  try {
    const nilai = localStorage.getItem(kunci);
    return pilihan.includes(nilai) ? nilai : nilaiAwal;
  } catch {
    return nilaiAwal;
  }
}

// App menyimpan status login, halaman, tema, dan mode tampilan.
export default function App() {
  const [pengguna, setPengguna] = useState(null);
  const [halaman, setHalaman] = useState(halamanDariHash);
  const [modeAuth, setModeAuth] = useState('login');
  const [memuat, setMemuat] = useState(true);
  const [tema, setTema] = useState(() => bacaPreferensi('cashtrack-tema', 'terang', ['terang', 'gelap']));
  const [tampilan, setTampilan] = useState(() => bacaPreferensi('cashtrack-tampilan', 'mobile', ['mobile', 'desktop']));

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

  // Simpan preferensi tampilan ke localStorage dan terapkan ke elemen root.
  useEffect(() => {
    document.documentElement.dataset.tema = tema;
    document.documentElement.dataset.tampilan = tampilan;
    try {
      localStorage.setItem('cashtrack-tema', tema);
      localStorage.setItem('cashtrack-tampilan', tampilan);
    } catch {
      // Abaikan jika penyimpanan lokal tidak tersedia.
    }
  }, [tema, tampilan]);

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

  async function keluar() {
    try {
      await fetch(`${API_URL}/api/auth/logout`, {
        method: 'POST',
        credentials: 'include',
      });
    } finally {
      setPengguna(null);
      bukaHalaman('beranda');
      setModeAuth('login');
    }
  }

  if (memuat) {
    return (
      <div className="app app-auth">
        <p>Memuat aplikasi...</p>
      </div>
    );
  }

  return (
    <div className={`app${pengguna ? '' : ' app-auth'}`}>
      {pengguna && (
        <Header
          judul="CashTrack"
          pengguna={pengguna}
          onBukaPengaturan={() => bukaHalaman('pengaturan')}
        />
      )}
      <main>
        {pengguna ? (
          <>
            <nav className="nav">
              <button
                type="button"
                className={halaman === 'beranda' ? 'aktif' : ''}
                onClick={() => bukaHalaman('beranda')}
              >
                Beranda
              </button>
              <button
                type="button"
                className={halaman === 'dashboard' ? 'aktif' : ''}
                onClick={() => bukaHalaman('dashboard')}
              >
                Dashboard
              </button>
              <button
                type="button"
                className={halaman === 'transaksi' ? 'aktif' : ''}
                onClick={() => bukaHalaman('transaksi')}
              >
                Transaksi
              </button>
            </nav>
            {halaman === 'pengaturan' ? (
              <Pengaturan
                pengguna={pengguna}
                tema={tema}
                onUbahTema={setTema}
                tampilan={tampilan}
                onUbahTampilan={setTampilan}
                onLogout={keluar}
              />
            ) : halaman === 'transaksi' ? (
              <Transaksi />
            ) : halaman === 'beranda' ? (
              <Beranda pengguna={pengguna} onKeDashboard={() => bukaHalaman('dashboard')} />
            ) : (
              <Dashboard />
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
