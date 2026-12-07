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
    <section className="auth-shell">
      <div className="auth-hero">
        <div className="auth-brand">
          <span className="auth-logo">C</span>
          <span>CashTrack</span>
        </div>
        <h1>Daftar sekali, catat tiap hari.</h1>
        <p>Gratis, tanpa iklan, dan datamu tetap milikmu.</p>
        <ul className="auth-fitur">
          <li>Catat pemasukan &amp; pengeluaran</li>
          <li>Atur batas anggaran bulanan</li>
          <li>Laporan PDF siap diunduh</li>
        </ul>
        <div className="auth-chips">
          <span className="chip chip-white">Gratis selamanya</span>
        </div>
        <p className="auth-copyright">© 2026 CashTrack · Keuangan Pribadi</p>
      </div>

      <div className="auth-sheet">
        <span className="auth-badge">Daftar</span>
        <h2>Buat akun</h2>
        <p className="auth-sub">Isi data di bawah untuk mulai mencatat.</p>

        <form className="form" onSubmit={tanganiSubmit}>
          <label>
            Nama lengkap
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
            Kata sandi
            <input
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="Minimal 6 karakter"
              required
            />
          </label>
          <label>
            Konfirmasi kata sandi
            <input
              type="password"
              value={konfirmasi}
              onChange={(event) => setKonfirmasi(event.target.value)}
              placeholder="Ulangi password"
              required
            />
          </label>
          <p style={{ margin: 0, fontSize: 10, color: 'var(--gray)' }}>Password minimal 6 karakter</p>
          <button type="submit" disabled={memuat}>
            {memuat ? 'Memproses...' : 'Buat akun →'}
          </button>
          <p className="auth-syarat">
            Dengan mendaftar, kamu menyetujui Syarat Layanan dan Kebijakan Privasi CashTrack.
          </p>
        </form>

        {pesan && <p className="pesan" style={{ marginTop: 12 }}>{pesan}</p>}

        <div className="card card-soft kenapa-card" style={{ padding: 16, borderRadius: 16, marginTop: 16 }}>
          <p style={{ margin: '0 0 6px', fontSize: 11, fontWeight: 700, color: 'var(--green-dark)' }}>
            Kenapa CashTrack?
          </p>
          <p style={{ margin: '2px 0', fontSize: 11, color: 'var(--gray2)' }}>✓ Catat transaksi harian</p>
          <p style={{ margin: '2px 0', fontSize: 11, color: 'var(--gray2)' }}>✓ Atur batas total bulanan</p>
          <p style={{ margin: '2px 0', fontSize: 11, color: 'var(--gray2)' }}>✓ Unduh laporan PDF</p>
        </div>

        <p className="auth-foot">
          Sudah punya akun?{' '}
          <button type="button" className="tautan" onClick={onSwitchToLogin}>
            Masuk
          </button>
        </p>
      </div>
    </section>
  );
}
