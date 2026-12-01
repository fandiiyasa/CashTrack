import { useState } from 'react';
import logoCashTrack from '../assets/cashtrack-logo.svg';

const API_URL = '';

export default function Login({ onLogin, onSwitchToRegister }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [pesan, setPesan] = useState('');
  const [memuat, setMemuat] = useState(false);

  async function tanganiSubmit(event) {
    event.preventDefault();
    setPesan('');
    setMemuat(true);

    try {
      const respons = await fetch(`${API_URL}/api/auth/login`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await respons.json();

      if (!respons.ok) {
        setPesan(data.pesan || 'Login gagal');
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
    <section className="card panel-login">
      <div className="brand-login">
        <img className="logo-login" src={logoCashTrack} alt="Logo Cash Track" />
        <h1 className="nama-website">Cash Track</h1>
      </div>
      <h2 style={{ margin: '0 0 4px' }}>Masuk ke akunmu</h2>
      <p style={{ margin: '0 0 16px' }}>Catat pemasukan dan pengeluaran dengan rapi.</p>
      <form className="form" onSubmit={tanganiSubmit}>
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
            placeholder="••••••••"
            required
          />
        </label>
        <p style={{ margin: 0, fontSize: 11, color: 'var(--gray)' }}>Minimal 6 karakter</p>
        <button type="submit" disabled={memuat}>
          {memuat ? 'Memproses...' : 'Login'}
        </button>
      </form>
      {pesan && <p className="pesan">{pesan}</p>}
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, margin: '16px 0' }}>
        <div style={{ flex: 1, height: 1, background: 'var(--border)' }} />
        <span style={{ fontSize: 11, color: 'var(--gray)' }}>atau</span>
        <div style={{ flex: 1, height: 1, background: 'var(--border)' }} />
      </div>
      <button type="button" className="secondary" onClick={onSwitchToRegister}>
        Daftar Akun
      </button>
      <p className="tautan-auth" style={{ textAlign: 'center', marginTop: 16 }}>
        © 2026 CashTrack · Keuangan Pribadi
      </p>
    </section>
  );
}