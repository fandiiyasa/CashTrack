import { useEffect, useState } from 'react';

const API_URL = '';

export default function Login({ onLogin, onSwitchToRegister }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [pesan, setPesan] = useState('');
  const [memuat, setMemuat] = useState(false);
  const [captchaSoal, setCaptchaSoal] = useState('');
  const [captchaJawab, setCaptchaJawab] = useState('');
  const [captchaMemuat, setCaptchaMemuat] = useState(false);

  async function muatCaptcha() {
    setCaptchaMemuat(true);
    setCaptchaJawab('');
    try {
      const respons = await fetch(`${API_URL}/api/auth/captcha`, {
        credentials: 'include',
        cache: 'no-store',
      });
      const data = await respons.json().catch(() => ({}));
      if (!respons.ok) throw new Error(data.pesan || 'Gagal memuat captcha');
      setCaptchaSoal(data.pertanyaan);
    } catch (error) {
      setCaptchaSoal('');
      setPesan(error.message);
    } finally {
      setCaptchaMemuat(false);
    }
  }

  useEffect(() => {
    muatCaptcha();
  }, []);

  async function tanganiSubmit(event) {
    event.preventDefault();
    setPesan('');

    if (!captchaSoal) {
      setPesan('Captcha belum siap. Muat ulang captcha.');
      return;
    }
    if (captchaJawab.trim() === '') {
      setPesan('Jawaban captcha wajib diisi');
      return;
    }

    setMemuat(true);

    try {
      const respons = await fetch(`${API_URL}/api/auth/login`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, captcha: captchaJawab }),
      });
      const data = await respons.json();

      if (!respons.ok) {
        setPesan(data.pesan || 'Login gagal');
        // Captcha sekali pakai, jadi selalu minta soal baru setelah gagal.
        await muatCaptcha();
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
              name="email"
              inputMode="email"
              autoComplete="email"
              autoCapitalize="none"
              spellCheck={false}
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
              name="password"
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="••••••••"
              required
            />
          </label>
          <p className="bantuan-input">Minimal 6 karakter</p>
          <label>
            Verifikasi captcha
            <div className="captcha-baris">
              <span className="captcha-soal" aria-live="polite">
                {captchaMemuat ? 'Memuat…' : captchaSoal ? `${captchaSoal} = ?` : '—'}
              </span>
              <input
                type="text"
                name="captcha"
                inputMode="numeric"
                pattern="[0-9]*"
                value={captchaJawab}
                onChange={(event) => setCaptchaJawab(event.target.value)}
                placeholder="Jawaban"
                autoComplete="off"
                disabled={!captchaSoal || captchaMemuat}
                required
              />
              <button
                type="button"
                className="secondary"
                onClick={muatCaptcha}
                disabled={captchaMemuat}
                aria-label="Ganti soal captcha"
                title="Ganti soal captcha"
              >
                ↻
              </button>
            </div>
          </label>
          <button type="submit" disabled={memuat || !captchaSoal}>
            {memuat ? 'Memproses…' : 'Masuk →'}
          </button>
          <p className="auth-syarat">
            Dengan masuk, kamu menyetujui Syarat Layanan dan Kebijakan Privasi CashTrack.
          </p>
        </form>

        {pesan && <p className="pesan" role="alert">{pesan}</p>}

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
