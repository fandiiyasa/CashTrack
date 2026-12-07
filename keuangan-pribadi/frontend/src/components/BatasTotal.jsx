import { useEffect, useState } from 'react';
import AlertAnggaran from './AlertAnggaran.jsx';

const API_URL = '';
const rupiah = (nilai) => `Rp ${Number(nilai).toLocaleString('id-ID')}`;

async function bacaJson(respons) {
  const isi = await respons.json().catch(() => ({}));
  if (!respons.ok) throw new Error(isi.pesan || 'Permintaan gagal');
  return isi;
}

export default function BatasTotal({ bulan, onBatas, onSimpan, ringkas = false }) {
  const bulanAktif = bulan || (() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  })();

  const [data, setData] = useState(null);
  const [sedangEdit, setSedangEdit] = useState(false);
  const [nilai, setNilai] = useState('');
  const [pesan, setPesan] = useState('');
  const [memuat, setMemuat] = useState(true);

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
        <p className="pesan">{pesan || 'Batas total belum tersedia.'}</p>
      </section>
    );
  }

  const belumAda = data.batas === null;
  const daftarAlert = data.terlampaui
    ? [`Total pengeluaran ${rupiah(data.pengeluaran)} melebihi batas ${rupiah(data.batas)}`]
    : [];

  return (
    <section className="batas-total">
      {!ringkas && <p className="sub">Langkah 1 dari 2</p>}
      <h3>{belumAda ? 'Tentukan Batas Total' : 'Batas Total'}</h3>
      <p className="sub">Batas pengeluaran bulan {data.bulan}</p>

      {!belumAda && !sedangEdit && (
        <>
          <div className="batas-ringkas">
            <div>
              <span>Batas</span>
              <strong>{rupiah(data.batas)}</strong>
            </div>
            <div>
              <span>{data.terlampaui ? 'Kelebihan' : 'Sisa batas'}</span>
              <strong className={data.terlampaui ? 'teks-bahaya' : 'teks-aman'}>
                {rupiah(Math.abs(data.sisa))}
              </strong>
            </div>
            <button
              type="button"
              className="secondary"
              onClick={() => {
                setNilai(String(data.batas));
                setSedangEdit(true);
              }}
            >
              Edit Batas
            </button>
          </div>
          <div style={{ marginTop: 12 }}>
            <div className="progress">
              <div
                className="progress-bar"
                style={{
                  width: `${Math.min(100, (data.pengeluaran / data.batas) * 100)}%`,
                  background: data.terlampaui ? 'var(--bar-kuning-bahaya)' : 'var(--bar-kuning)',
                }}
              />
            </div>
            <p style={{ margin: '6px 0 0', fontSize: 11, color: 'var(--teks-kuning-lembut)' }}>
              Terpakai {Math.round((data.pengeluaran / data.batas) * 100)}%
            </p>
          </div>
          {!belumAda && <AlertAnggaran daftar={daftarAlert} />}
        </>
      )}

      {(belumAda || sedangEdit) && (
        <form className="form" onSubmit={simpan} style={{ marginTop: 12 }}>
          <label>
            {belumAda ? 'Tentukan batas total (Rp)' : 'Batas total baru (Rp)'}
            <input
              type="number"
              min="1"
              step="0.01"
              value={nilai}
              onChange={(event) => setNilai(event.target.value)}
              placeholder="Mis. 1000000"
              required
              style={{ fontSize: 18, fontWeight: 700, textAlign: 'center' }}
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
        <p style={{ marginTop: 12, fontSize: 12 }}>
          Pengeluaran bulan ini: {rupiah(data.pengeluaran)}. Tentukan batas agar bisa memantau sisa anggaran.
        </p>
      )}
      {pesan && <p className="pesan">{pesan}</p>}
    </section>
  );
}