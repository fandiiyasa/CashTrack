import { useState } from 'react';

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
    <section className="auth-shell">
      <div className="auth-hero">
        <div className="auth-brand">
          <span className="auth-logo">C</span>
          <span>CashTrack</span>
        </div>
        <h1>Uang rapi, hidup ringan.</h1>
        <p>Catat pemasukan dan pengeluaran harian dalam satu tempat.</p>
        <ul className="auth-fitur">
          <li>Catat transaksi harian tanpa ribet</li>
          <li>Pantau sisa anggaran bulanan</li>
          <li>Unduh laporan bulanan dalam PDF</li>
        </ul>
        <div className="auth-chips">
          <span className="chip chip-white">Gratis selamanya</span>
          <span className="chip chip-outline">Tanpa iklan</span>
        </div>
        <p className="auth-copyright">© 2026 CashTrack · Keuangan Pribadi</p>
      </div>

      <div className="auth-sheet">
        <span className="auth-badge">Masuk</span>
        <h2>Selamat datang</h2>
        <p className="auth-sub">Masuk untuk melanjutkan catatanmu.</p>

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
            Kata sandi
            <input
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="••••••••"
              required
            />
          </label>
          <p style={{ margin: 0, fontSize: 10, color: 'var(--gray)' }}>Minimal 6 karakter</p>
          <button type="submit" disabled={memuat}>
            {memuat ? 'Memproses...' : 'Masuk →'}
          </button>
          <p className="auth-syarat">
            Dengan masuk, kamu menyetujui Syarat Layanan dan Kebijakan Privasi CashTrack.
          </p>
        </form>

        {pesan && <p className="pesan" style={{ marginTop: 12 }}>{pesan}</p>}

        <p className="auth-foot">
          Belum punya akun?{' '}
          <button type="button" className="tautan" onClick={onSwitchToRegister}>
            Daftar gratis
          </button>
        </p>
      </div>
    </section>
  );
}
