import { useState } from 'react';

// Halaman pengaturan: profil, tema, mode tampilan, dan keluar akun.
export default function Pengaturan({
  pengguna,
  tema,
  onUbahTema,
  tampilan,
  onUbahTampilan,
  onLogout,
}) {
  const [lihatProfil, setLihatProfil] = useState(false);
  const [konfirmasiKeluar, setKonfirmasiKeluar] = useState(false);

  const inisial = (pengguna?.nama || 'C')
    .split(' ')
    .map((s) => s[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <section className="halaman">
      <div>
        <h2>Pengaturan</h2>
        <p>Atur profil, warna latar, dan mode tampilan aplikasi.</p>
      </div>

      <div className="card">
        <h3>Profil Akun</h3>
        <div className="profil-ringkas">
          <div className="avatar">{inisial}</div>
          <div className="profil-teks">
            <strong>{pengguna?.nama || '-'}</strong>
            <span>{pengguna?.email || '-'}</span>
          </div>
        </div>
        <button
          type="button"
          className="secondary tombol-profil"
          onClick={() => setLihatProfil((nilai) => !nilai)}
        >
          {lihatProfil ? 'Sembunyikan Profil' : 'Lihat Profil'}
        </button>
        {lihatProfil && (
          <div className="profil-detail">
            <div><span>ID Pengguna</span><strong>{pengguna?.id ?? '-'}</strong></div>
            <div><span>Nama</span><strong>{pengguna?.nama || '-'}</strong></div>
            <div><span>Email</span><strong>{pengguna?.email || '-'}</strong></div>
          </div>
        )}
      </div>

      <div className="card">
        <h3>Warna Latar</h3>
        <p>Pilih tampilan terang (putih) atau gelap (hitam).</p>
        <div className="opsi-pengaturan">
          <button
            type="button"
            className={tema === 'terang' ? 'opsi-aktif' : 'secondary'}
            onClick={() => onUbahTema('terang')}
          >
            ☀ Putih
          </button>
          <button
            type="button"
            className={tema === 'gelap' ? 'opsi-aktif' : 'secondary'}
            onClick={() => onUbahTema('gelap')}
          >
            ◐ Hitam
          </button>
        </div>
      </div>

      <div className="card">
        <h3>Mode Tampilan</h3>
        <p>Pilih lebar tampilan mobile atau desktop.</p>
        <div className="opsi-pengaturan">
          <button
            type="button"
            className={tampilan === 'mobile' ? 'opsi-aktif' : 'secondary'}
            onClick={() => onUbahTampilan('mobile')}
          >
            Mobile
          </button>
          <button
            type="button"
            className={tampilan === 'desktop' ? 'opsi-aktif' : 'secondary'}
            onClick={() => onUbahTampilan('desktop')}
          >
            Desktop
          </button>
        </div>
      </div>

      <div className="card">
        <h3>Akun</h3>
        <p>Keluar dari akun ini.</p>
        <button type="button" className="danger" onClick={() => setKonfirmasiKeluar(true)}>
          Keluar Akun
        </button>
      </div>

      {konfirmasiKeluar && (
        <div className="modal-tutup">
          <div className="modal-konfirmasi" role="dialog" aria-modal="true">
            <h3>Konfirmasi keluar</h3>
            <p>Keluar dari akun <strong>{pengguna?.nama}</strong>?</p>
            <div className="modal-aksi">
              <button type="button" onClick={() => setKonfirmasiKeluar(false)}>Batal</button>
              <button type="button" className="modal-hapus" onClick={onLogout}>Keluar</button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
