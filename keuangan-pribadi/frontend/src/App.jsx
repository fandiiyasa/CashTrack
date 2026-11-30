import { useEffect, useState } from 'react';
import Header from './components/Header.jsx';
import Beranda from './pages/Beranda.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Login from './pages/Login.jsx';
import Register from './pages/Register.jsx';
import Transaksi from './pages/Transaksi.jsx';

const API_URL = '';

// App menyimpan status login dan halaman yang sedang dibuka.
export default function App() {
  const [pengguna, setPengguna] = useState(null);
  const [halaman, setHalaman] = useState('beranda');
  const [modeAuth, setModeAuth] = useState('login');
  const [memuat, setMemuat] = useState(true);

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
      {pengguna && <Header judul="CashTrack" pengguna={pengguna} onLogout={keluar} />}
      <main>
        {pengguna ? (
          <>
            <nav className="nav">
              <button type="button" onClick={() => setHalaman('beranda')}>Beranda</button>
              <button type="button" onClick={() => setHalaman('dashboard')}>Dashboard</button>
              <button type="button" onClick={() => setHalaman('transaksi')}>Transaksi</button>
            </nav>
            {halaman === 'transaksi' ? (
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
