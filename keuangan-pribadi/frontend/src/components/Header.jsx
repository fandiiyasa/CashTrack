// Komponen header: menampilkan avatar, sapaan, dan aksi cepat.
export default function Header({ judul, judulDesktop, pengguna, onLogout, jumlahNotif = 0, onCari, onNotif, onProfil }) {
  const inisial = pengguna?.nama
    ? pengguna.nama
        .split(' ')
        .map((s) => s[0])
        .join('')
        .slice(0, 2)
        .toUpperCase()
    : 'C';

  if (pengguna) {
    const sapaan = pengguna.nama?.split(' ')[0] || 'Kamu';

    return (
      <header className="header">
        <button type="button" className="avatar" onClick={onProfil} aria-label="Buka pengaturan" title="Pengaturan">
          {inisial}
        </button>
        <div className="greeting">
          <h1 className="name">
            <span className="nama-mobile">Halo, {sapaan}</span>
            <span className="nama-desktop">{judulDesktop || `Halo, ${pengguna.nama}`}</span>
          </h1>
        </div>
        <div className="actions">
          <button type="button" className="ikon-aksi" onClick={onCari} aria-label="Cari transaksi" title="Cari transaksi">
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-3.5-3.5" />
            </svg>
          </button>
          <button type="button" className="ikon-aksi" onClick={onNotif} aria-label="Notifikasi anggaran" title="Notifikasi anggaran">
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M18 8a6 6 0 1 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" />
              <path d="M10 21h4" />
            </svg>
            {jumlahNotif > 0 && <span className="notif-badge">{jumlahNotif}</span>}
          </button>
          <button type="button" onClick={onLogout}>Keluar</button>
        </div>
      </header>
    );
  }

  return (
    <header className="header">
      <div className="avatar">{inisial}</div>
      <div className="greeting">
        <p className="hello">{judul}</p>
        <p className="name">Keuangan Pribadi</p>
      </div>
    </header>
  );
}
