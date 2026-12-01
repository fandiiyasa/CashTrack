import { useEffect, useState } from 'react';
import Header from './components/Header.jsx';
import ikonNavigasi from './assets/navigasi.jpg';
import Beranda from './pages/Beranda.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Login from './pages/Login.jsx';
import Pengaturan from './pages/Pengaturan.jsx';
import Register from './pages/Register.jsx';
import Transaksi from './pages/Transaksi.jsx';

const API_URL = '';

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
  const [halaman, setHalaman] = useState('beranda');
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

  // Setelah login/register berhasil, arahkan ke beranda.
  function tanganiLogin(data) {
    setPengguna(data);
    setHalaman('beranda');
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
      setHalaman('beranda');
      setModeAuth('login');
    }
  }

  if (memuat) {
    return (
      <div className="app">
        <p>Memuat aplikasi...</p>
      </div>
    );
  }

  return (
    <div className="app">
      {pengguna && (
        <Header
          judul="CashTrack"
          pengguna={pengguna}
          onBukaPengaturan={() => setHalaman('pengaturan')}
        />
      )}
      <main>
        {pengguna ? (
          <>
            <nav className="nav">
              <button
                type="button"
                className={halaman === 'beranda' ? 'aktif' : ''}
                onClick={() => setHalaman('beranda')}
              >
                <img src={ikonNavigasi} alt="" aria-hidden="true" />
                Beranda
              </button>
              <button
                type="button"
                className={halaman === 'dashboard' ? 'aktif' : ''}
                onClick={() => setHalaman('dashboard')}
              >
                <img src={ikonNavigasi} alt="" aria-hidden="true" />
                Dashboard
              </button>
              <button
                type="button"
                className={halaman === 'transaksi' ? 'aktif' : ''}
                onClick={() => setHalaman('transaksi')}
              >
                <img src={ikonNavigasi} alt="" aria-hidden="true" />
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
              <Beranda pengguna={pengguna} onKeDashboard={() => setHalaman('dashboard')} />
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
