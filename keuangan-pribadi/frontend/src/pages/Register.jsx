import { useState } from 'react';

const API_URL = '';

export default function Register({ onLogin, onSwitchToLogin }) {
  const [nama, setNama] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [konfirmasi, setKonfirmasi] = useState('');
  const [pesan, setPesan] = useState('');
  const [memuat, setMemuat] = useState(false);

  async function tanganiSubmit(event) {
    event.preventDefault();
    setPesan('');

    if (password !== konfirmasi) {
      setPesan('Konfirmasi password tidak cocok');
      return;
    }
    if (password.length < 6) {
      setPesan('Password minimal 6 karakter');
      return;
    }

    setMemuat(true);

    try {
      const respons = await fetch(`${API_URL}/api/auth/register`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nama, email, password }),
      });
      const data = await respons.json();

      if (!respons.ok) {
        setPesan(data.pesan || 'Registrasi gagal');
        return;
      }
      onLogin(data);
    } catch (error) {
      setPesan('Tidak dapat terhubung ke server');
    } finally {
      setMemuat(false);
    }
  }

  return (
    <section className="card">
      <button type="button" className="ghost" onClick={onSwitchToLogin} style={{ alignSelf: 'flex-start', padding: 0, marginBottom: 8 }}>
        ←
      </button>
      <h2 style={{ margin: '0 0 4px' }}>Daftar Akun</h2>
      <p style={{ margin: '0 0 16px' }}>Buat akun untuk mulai mencatat.</p>
      <form className="form" onSubmit={tanganiSubmit}>
        <label>
          Nama
          <input
            type="text"
            value={nama}
            onChange={(event) => setNama(event.target.value)}
            placeholder="Nama lengkap"
            required
          />
        </label>
        <label>
          Email
          <input
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="nama@example.com"
            required
          />
        </label>
        <label>
          Password
          <input
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="Minimal 6 karakter"
            required
          />
        </label>
        <label>
          Konfirmasi Password
          <input
            type="password"
            value={konfirmasi}
            onChange={(event) => setKonfirmasi(event.target.value)}
            placeholder="Ulangi password"
            required
          />
        </label>
        <p style={{ margin: 0, fontSize: 11, color: 'var(--gray)' }}>Password minimal 6 karakter</p>
        <button type="submit" disabled={memuat}>
          {memuat ? 'Memproses...' : 'Daftar'}
        </button>
      </form>
      {pesan && <p className="pesan">{pesan}</p>}
      <p className="tautan-auth" style={{ textAlign: 'center' }}>
        Sudah punya akun?{' '}
        <button type="button" className="tautan" onClick={onSwitchToLogin}>
          Login
        </button>
      </p>
      <div className="card-soft" style={{ padding: 16, borderRadius: 'var(--radius-md)', marginTop: 16 }}>
        <p style={{ margin: '0 0 8px', fontSize: 12, fontWeight: 700 }}>Kenapa CashTrack?</p>
        <p style={{ margin: '2px 0', fontSize: 12 }}>✓  Catat transaksi harian</p>
        <p style={{ margin: '2px 0', fontSize: 12 }}>✓  Atur batas total bulanan</p>
        <p style={{ margin: '2px 0', fontSize: 12 }}>✓  Unduh laporan PDF</p>
      </div>
      <p className="tautan-auth" style={{ textAlign: 'center', marginTop: 16 }}>
        © 2026 CashTrack · Keuangan Pribadi
      </p>
    </section>
  );
}