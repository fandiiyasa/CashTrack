import { useState } from 'react';
import Modal from '../components/Modal.jsx';
import { useTataLetakAktif } from '../utils/tataLetak.js';

const inisialDari = (nama) =>
  nama
    ? nama
        .split(' ')
        .map((bagian) => bagian[0])
        .join('')
        .slice(0, 2)
        .toUpperCase()
    : 'C';

function Pilihan({ nilai, opsi, onPilih, label }) {
  return (
    <div className="toggle" role="radiogroup" aria-label={label}>
      {opsi.map(({ nilai: isi, label: teks }) => (
        <button
          key={isi}
          type="button"
          role="radio"
          aria-checked={nilai === isi}
          className={nilai === isi ? 'active' : ''}
          onClick={() => onPilih(isi)}
        >
          {teks}
        </button>
      ))}
    </div>
  );
}

function Saklar({ aktif, label, onUbah }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={aktif}
      aria-label={label}
      className={`saklar ${aktif ? 'aktif' : ''}`}
      onClick={() => onUbah(!aktif)}
    >
      <span />
    </button>
  );
}

export default function Pengaturan({ pengguna, pengaturan, onUbah, onLogout }) {
  const tataLetak = useTataLetakAktif();
  const [konfirmasiKeluar, setKonfirmasiKeluar] = useState(false);

  const opsiTema = [
    { nilai: 'terang', label: 'Terang' },
    { nilai: 'gelap', label: 'Gelap' },
    { nilai: 'sistem', label: 'Sistem' },
  ];

  const opsiTataLetak = [
    { nilai: 'otomatis', label: 'Otomatis' },
    { nilai: 'mobile', label: 'Mobile' },
    { nilai: 'desktop', label: 'Desktop' },
  ];

  function keluar() {
    setKonfirmasiKeluar(false);
    onLogout();
  }

  return (
    <section className="halaman halaman-pengaturan">
      {tataLetak !== 'desktop' && (
      <div className="pengaturan-mobile">
        <div className="judul-halaman">
          <h2>Pengaturan</h2>
        </div>

        <div className="card profil-card">
          <div className="avatar avatar-besar">{inisialDari(pengguna.nama)}</div>
          <div className="profil-info">
            <strong>{pengguna.nama}</strong>
            <span>{pengguna.email}</span>
          </div>
          <span className="chip chip-soft">Akun aktif</span>
        </div>

        <div className="card tampilan-card">
          <h3>Tampilan</h3>
          <p>Atur tema dan tata letak aplikasi. Pilihan tersimpan di perangkat ini.</p>

          <div className="pengaturan-baris">
            <div className="pengaturan-label">
              <strong>Tema aplikasi</strong>
              <span>Terang, gelap, atau ikuti sistem.</span>
            </div>
            <Pilihan
              nilai={pengaturan.tema}
              onPilih={(tema) => onUbah({ tema })}
              opsi={opsiTema}
              label="Tema aplikasi"
            />
          </div>

          <div className="pengaturan-garis" />

          <div className="pengaturan-baris">
            <div className="pengaturan-label">
              <strong>Tata letak</strong>
              <span>Otomatis mengikuti lebar layar, atau pilih manual.</span>
            </div>
            <Pilihan
              nilai={pengaturan.tataLetak}
              onPilih={(tataLetak) => onUbah({ tataLetak })}
              opsi={opsiTataLetak}
              label="Tata letak"
            />
          </div>

          <div className="pengaturan-garis" />

          <div className="pengaturan-baris pengaturan-saklar">
            <div className="pengaturan-label">
              <strong>Pengingat mencatat</strong>
              <span>Notifikasi tiap malam pukul 20.00.</span>
            </div>
            <Saklar
              aktif={pengaturan.pengingat !== false}
              label="Pengingat mencatat"
              onUbah={(pengingat) => onUbah({ pengingat })}
            />
          </div>
        </div>

        <div className="card tentang-card">
          <h3>Tentang</h3>
          <div className="pengaturan-info">
            <span>Versi aplikasi</span>
            <strong>1.0.0</strong>
          </div>
          <div className="pengaturan-garis" />
          <div className="pengaturan-info">
            <span>Aplikasi</span>
            <strong>CashTrack · Keuangan Pribadi</strong>
          </div>
        </div>

        <button type="button" className="keluar-akun" onClick={() => setKonfirmasiKeluar(true)}>
          Keluar akun
        </button>
      </div>
      )}

      {tataLetak === 'desktop' && (
      <div className="pengaturan-desktop">
        <h2 className="sr-only">Pengaturan</h2>
        <div className="pengaturan-kiri">
          <div className="card profil-desk">
            <div className="desk-kepala">
              <h3>Profil</h3>
              <button type="button" className="tautan" disabled title="Belum tersedia di versi ini">
                Ubah foto
              </button>
            </div>

            <div className="profil-baris">
              <div className="avatar avatar-besar">{inisialDari(pengguna.nama)}</div>
              <div className="profil-identitas">
                <strong>{pengguna.nama}</strong>
                <span>{pengguna.email}</span>
                <small className="akun-aktif">
                  <i /> Akun aktif
                </small>
              </div>
            </div>

            <div className="profil-form">
              <label>
                Nama
                <input type="text" name="nama" autoComplete="name" value={pengguna.nama || ''} readOnly />
              </label>
              <label>
                Email
                <input type="email" name="email" autoComplete="email" value={pengguna.email || ''} readOnly />
              </label>
            </div>

            <div className="profil-aksi">
              <button type="button" className="simpan-desk" disabled title="Belum tersedia di versi ini">
                Simpan perubahan
              </button>
              <span>Ubah data akun belum tersedia.</span>
            </div>

            <div className="pengaturan-garis" />
            <p className="label-kecil">Data akun hanya bisa diubah oleh pemilik akun.</p>
          </div>

          <div className="card tampilan-desk">
            <h3>Tampilan</h3>
            <p className="sub-kartu">Atur mode dan tata letak aplikasi.</p>

            <div className="tampilan-baris">
              <div className="pengaturan-label">
                <strong>Mode gelap</strong>
                <span>Ikuti sistem atau pilih manual.</span>
              </div>
              <Pilihan
                nilai={pengaturan.tema}
                onPilih={(tema) => onUbah({ tema })}
                opsi={opsiTema}
                label="Mode gelap"
              />
            </div>

            <div className="pengaturan-garis" />

            <div className="tampilan-baris tata-letak-baris">
              <div className="pengaturan-label">
                <strong>Tata letak</strong>
                <span>Otomatis mengikuti lebar layar, atau pilih manual.</span>
              </div>
              <Pilihan
                nilai={pengaturan.tataLetak}
                onPilih={(tataLetak) => onUbah({ tataLetak })}
                opsi={opsiTataLetak}
                label="Tata letak"
              />
            </div>

            <div className="pengaturan-garis" />

            <div className="tampilan-baris">
              <div className="pengaturan-label">
                <strong>Pengingat mencatat</strong>
                <span>Notifikasi tiap malam pukul 20.00.</span>
              </div>
              <Saklar
                aktif={pengaturan.pengingat !== false}
                label="Pengingat mencatat"
                onUbah={(pengingat) => onUbah({ pengingat })}
              />
            </div>
          </div>
        </div>

        <div className="pengaturan-kanan">
          <div className="card keamanan-card">
            <h3>Keamanan</h3>

            <div className="keamanan-baris">
              <div>
                <strong>Kata sandi</strong>
                <span>Kelola kata sandi akun kamu.</span>
              </div>
              <span className="segera-teks">Belum tersedia</span>
            </div>

            <div className="pengaturan-garis" />

            <div className="keamanan-baris">
              <div>
                <strong>Sesi aktif</strong>
                <span>Sesi ini aktif di perangkat ini.</span>
              </div>
              <span className="segera-teks">Belum tersedia</span>
            </div>

            <div className="pengaturan-garis" />

            <div className="keamanan-baris">
              <div>
                <strong>Email akun</strong>
                <span>{pengguna.email}</span>
              </div>
              <span className="terverifikasi">Aktif</span>
            </div>
          </div>

          <div className="bantuan-card">
            <span className="bantuan-bintang" aria-hidden="true" />
            <h3>Butuh bantuan?</h3>
            <p>Panduan cepat dan kontak dukungan.</p>
            <button type="button" className="lime" disabled title="Belum tersedia di versi ini">
              Pusat bantuan segera hadir
            </button>
          </div>

          <div className="card tentang-desk">
            <h3>Tentang CashTrack</h3>
            <p className="sub-kartu">Versi 1.0.0 · Desember 2026</p>

            <div className="tentang-tautan tentang-segera">
              <span>Syarat &amp; kebijakan privasi</span>
              <span className="tag-segera">Segera</span>
            </div>

            <div className="pengaturan-garis" />

            <div className="tentang-tautan tentang-segera">
              <span>Panduan penggunaan</span>
              <span className="tag-segera">Segera</span>
            </div>

            <button type="button" className="keluar-desk" onClick={() => setKonfirmasiKeluar(true)}>
              Keluar akun
            </button>
          </div>
        </div>
      </div>
      )}

      {konfirmasiKeluar && (
        <Modal judulId="judul-keluar" onTutup={() => setKonfirmasiKeluar(false)}>
          <h3 id="judul-keluar">Keluar dari akun?</h3>
          <p>Kamu perlu masuk lagi untuk melihat catatan keuanganmu.</p>
          <div className="modal-aksi">
            <button type="button" data-fokus-awal onClick={() => setKonfirmasiKeluar(false)}>
              Batal
            </button>
            <button type="button" className="modal-hapus" onClick={keluar}>
              Keluar
            </button>
          </div>
        </Modal>
      )}
    </section>
  );
}
