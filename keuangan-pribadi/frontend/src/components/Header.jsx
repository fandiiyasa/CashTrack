import ikonKeluar from '../assets/logout.jpg';

// Komponen header: menampilkan avatar, sapaan, dan aksi cepat.
export default function Header({ judul, pengguna, onLogout }) {
  const inisial = pengguna?.nama
    ? pengguna.nama
        .split(' ')
        .map((s) => s[0])
        .join('')
        .slice(0, 2)
        .toUpperCase()
    : 'C';

  if (pengguna) {
    return (
      <header className="header">
        <div className="avatar">{inisial}</div>
        <div className="greeting">
          <p className="hello">Selamat datang,</p>
          <p className="name">{pengguna.nama}</p>
        </div>
        <div className="actions">
          <button type="button" aria-label="Keluar" onClick={onLogout}>
            <img src={ikonKeluar} alt="" aria-hidden="true" />
          </button>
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