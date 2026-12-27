import { useEffect, useState } from 'react';
import AlertAnggaran from './AlertAnggaran.jsx';
import { useTataLetakAktif } from '../utils/tataLetak.js';

const API_URL = '';
const rupiah = (nilai) => `Rp ${Number(nilai).toLocaleString('id-ID')}`;
const labelBulan = (ym) => {
  const [y, m] = ym.split('-');
  return new Date(Number(y), Number(m) - 1, 1).toLocaleDateString('id-ID', {
    month: 'long',
    year: 'numeric',
  });
};

async function bacaJson(respons) {
  const isi = await respons.json().catch(() => ({}));
  if (!respons.ok) throw new Error(isi.pesan || 'Permintaan gagal');
  return isi;
}

export default function BatasTotal({ bulan, onBatas, onSimpan }) {
  const bulanAktif = bulan || (() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  })();

  const [data, setData] = useState(null);
  const [sedangEdit, setSedangEdit] = useState(false);
  const [nilai, setNilai] = useState('');
  const [pesan, setPesan] = useState('');
  const [memuat, setMemuat] = useState(true);
  const tataLetak = useTataLetakAktif();

  async function muat() {
    const hasil = await fetch(`${API_URL}/api/anggaran/total?bulan=${bulanAktif}`, {
      credentials: 'include',
    }).then(bacaJson);
    setData(hasil);
    if (onBatas) onBatas(hasil);
    return hasil;
  }

  useEffect(() => {
    setMemuat(true);
    muat()
      .catch((error) => setPesan(error.message))
      .finally(() => setMemuat(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bulanAktif]);

  async function simpan(event) {
    event.preventDefault();
    setPesan('');
    try {
      await fetch(`${API_URL}/api/anggaran/total`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ batas: nilai, bulan: bulanAktif }),
      }).then(bacaJson);
      setSedangEdit(false);
      await muat();
      // Beri tahu induk agar grafik/ringkasan ikut dihitung ulang.
      if (onSimpan) onSimpan();
    } catch (error) {
      setPesan(error.message);
    }
  }

  if (memuat) {
    return (
      <section className="batas-total">
        <p>Memuat batas total...</p>
      </section>
    );
  }

  if (!data) {
    return (
      <section className="batas-total">
        <p className="pesan" role="alert">{pesan || 'Batas total belum tersedia.'}</p>
      </section>
    );
  }

  const belumAda = data.batas === null;
  const persenBatas = data.batas ? Math.round((data.pengeluaran / data.batas) * 100) : 0;
  // Sama dengan ambang di backend: 80% dari batas sudah perlu diperingatkan.
  const mendekati = data.batas !== null && !data.terlampaui && persenBatas >= 80;
  const daftarAlert = data.terlampaui
    ? [`Total pengeluaran ${rupiah(data.pengeluaran)} melebihi batas ${rupiah(data.batas)}`]
    : mendekati
      ? [`Pengeluaran sudah ${persenBatas}% dari batas. Sisa ${rupiah(data.sisa)}`]
      : [];
  const jenisAlert = data.terlampaui ? 'bahaya' : mendekati ? 'peringatan' : 'aman';

  function bukaEdit() {
    setNilai(String(data.batas));
    setSedangEdit(true);
  }

  return (
    <section className="batas-total">
      {tataLetak !== 'desktop' && (
      <div className="batas-mobile">
        <span className="chip chip-dark">Batas total</span>
        <h3>{belumAda ? 'Tentukan Batas Total' : 'Batas Total'}</h3>
        <p className="sub">Batas pengeluaran bulan {labelBulan(data.bulan)}</p>

        {!belumAda && !sedangEdit && (
          <>
            <div className="batas-ringkas">
              <div>
                <span>Batas</span>
                <strong>{rupiah(data.batas)}</strong>
              </div>
              <div>
                <span>{data.terlampaui ? 'Kelebihan' : 'Sisa batas'}</span>
                <strong className={data.terlampaui ? 'teks-bahaya' : mendekati ? 'teks-peringatan' : 'teks-aman'}>
                  {rupiah(Math.abs(data.sisa))}
                </strong>
              </div>
              <button type="button" className="secondary" onClick={bukaEdit}>
                Edit Batas
              </button>
            </div>
            <div className="batas-progress-mobile">
              <div
                className="progress"
                role="progressbar"
                aria-label="Terpakai dari batas total"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Math.min(100, Math.max(0, persenBatas))}
              >
                <div
                  className={`progress-bar${data.terlampaui ? ' bar-bahaya' : mendekati ? ' bar-peringatan' : ''}`}
                  style={{ width: `${Math.min(100, (data.pengeluaran / data.batas) * 100)}%` }}
                />
              </div>
              <p className="batas-progress-ket">Terpakai {persenBatas}%</p>
            </div>
            <AlertAnggaran daftar={daftarAlert} jenis={jenisAlert} />
          </>
        )}
      </div>
      )}

      {tataLetak === 'desktop' && (
      <div className="batas-desktop">
        <div className="batas-kepala">
          <span className="chip chip-dark">★ Batas total</span>
          {!belumAda && !sedangEdit && (
            <button type="button" className="batas-edit" onClick={bukaEdit} aria-label="Edit batas total">
              …
            </button>
          )}
        </div>

        {!belumAda && !sedangEdit && (
          <>
            <p className="batas-label">Sisa anggaran</p>
            <div className="batas-besar">
              <strong className={data.terlampaui ? 'teks-bahaya' : mendekati ? 'teks-peringatan' : ''}>
                {rupiah(Math.abs(data.sisa))}
              </strong>
              <span className="chip chip-white">{persenBatas > 0 ? '+' : ''}{persenBatas}% terpakai</span>
            </div>
            <div
              className="progress"
              role="progressbar"
              aria-label="Terpakai dari batas total"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.min(100, Math.max(0, persenBatas))}
            >
              <div
                className={`progress-bar${data.terlampaui ? ' bar-bahaya' : mendekati ? ' bar-peringatan' : ''}`}
                style={{ width: `${Math.min(100, (data.pengeluaran / data.batas) * 100)}%` }}
              />
            </div>
            <div className="batas-dua">
              <div>
                <span>Batas total</span>
                <strong>{rupiah(data.batas)}</strong>
                <small>anggaran bulan ini</small>
              </div>
              <div>
                <span>Terpakai</span>
                <strong>{rupiah(data.pengeluaran)}</strong>
                <small>{persenBatas}% dari batas total</small>
              </div>
            </div>
            <AlertAnggaran daftar={daftarAlert} jenis={jenisAlert} />
          </>
        )}
      </div>
      )}

      {(belumAda || sedangEdit) && (
        <form className="form form-batas" onSubmit={simpan}>
          <label>
            {belumAda ? 'Tentukan batas total (Rp)' : 'Batas total baru (Rp)'}
            <input
              className="input-batas"
              name="batas_total"
              type="number"
              inputMode="decimal"
              autoComplete="off"
              min="1"
              step="0.01"
              value={nilai}
              onChange={(event) => setNilai(event.target.value)}
              placeholder="Mis. 1000000"
              required
            />
          </label>
          <div className="tombol-form">
            <button type="submit">{belumAda ? 'Simpan Batas' : 'Perbarui Batas'}</button>
            {sedangEdit && (
              <button
                type="button"
                className="secondary"
                onClick={() => {
                  setSedangEdit(false);
                  setPesan('');
                }}
              >
                Batal
              </button>
            )}
          </div>
        </form>
      )}

      {belumAda && (
        <p className="batas-hint">
          Pengeluaran bulan ini: {rupiah(data.pengeluaran)}. Tentukan batas agar bisa memantau sisa anggaran.
        </p>
      )}
      {pesan && <p className="pesan" role="alert">{pesan}</p>}
    </section>
  );
}
