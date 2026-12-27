import { useEffect, useState } from 'react';

const API_URL = '';

const rupiah = (nilai) => `Rp ${Number(nilai || 0).toLocaleString('id-ID')}`;

async function bacaJson(respons) {
  const isi = await respons.json().catch(() => ({}));
  if (!respons.ok) throw new Error(isi.pesan || 'Permintaan gagal');
  return isi;
}

// Tampilkan rentang Senin–Minggu dari kode minggu ISO (YYYY-Www).
function labelMinggu(minggu) {
  if (!/^\d{4}-W\d{2}$/.test(minggu || '')) return minggu || '';
  const [tahun, nomor] = minggu.split('-W').map(Number);
  const senin = new Date(Date.UTC(tahun, 0, 4));
  const hari = senin.getUTCDay() || 7;
  senin.setUTCDate(senin.getUTCDate() + 1 - hari + (nomor - 1) * 7);
  const akhir = new Date(senin);
  akhir.setUTCDate(senin.getUTCDate() + 6);
  const format = (tanggal, denganTahun) =>
    tanggal.toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'short',
      year: denganTahun ? 'numeric' : undefined,
      timeZone: 'UTC',
    });
  return `${format(senin, false)} – ${format(akhir, true)}`;
}

export default function BatasHarian({ onSimpan }) {
  const [data, setData] = useState(null);
  const [sedangEdit, setSedangEdit] = useState(false);
  const [nilai, setNilai] = useState('');
  const [pesan, setPesan] = useState('');
  const [memuat, setMemuat] = useState(true);

  async function muat() {
    const hasil = await fetch(`${API_URL}/api/anggaran/harian`, {
      credentials: 'include',
      cache: 'no-store',
    }).then(bacaJson);
    setData(hasil);
    return hasil;
  }

  useEffect(() => {
    setMemuat(true);
    muat()
      .catch((error) => setPesan(error.message))
      .finally(() => setMemuat(false));
  }, []);

  async function simpan(event) {
    event.preventDefault();
    setPesan('');
    try {
      const hasil = await fetch(`${API_URL}/api/anggaran/harian`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ batas_mingguan: nilai, minggu: data?.minggu }),
      }).then(bacaJson);
      setData(hasil);
      setSedangEdit(false);
      if (onSimpan) onSimpan();
    } catch (error) {
      setPesan(error.message);
    }
  }

  if (memuat) {
    return (
      <section className="card batas-harian">
        <p>Memuat batas harian...</p>
      </section>
    );
  }

  if (!data) {
    return (
      <section className="card batas-harian">
        <p className="pesan" role="alert">{pesan || 'Batas harian belum tersedia.'}</p>
      </section>
    );
  }

  const belumAda = data.batas_mingguan === null;
  const persen = data.batas_harian ? Math.round((data.pengeluaran / data.batas_harian) * 100) : 0;

  function bukaEdit() {
    setNilai(String(data.batas_mingguan));
    setSedangEdit(true);
    setPesan('');
  }

  return (
    <section className="card batas-harian">
      <div className="batas-harian-kepala">
        <div>
          <span className="chip chip-soft">Batas harian</span>
          <h3>{belumAda ? 'Tentukan Batas Harian' : 'Batas Harian'}</h3>
          <p className="sub">Minggu {labelMinggu(data.minggu)} · batas mingguan ÷ 7</p>
        </div>
        {!belumAda && !sedangEdit && (
          <button type="button" className="secondary batas-harian-edit" onClick={bukaEdit}>
            Edit
          </button>
        )}
      </div>

      {!belumAda && !sedangEdit && (
        <>
          <div className="batas-harian-angka">
            <div>
              <span>Batas harian</span>
              <strong>{rupiah(data.batas_harian)}</strong>
            </div>
            <div>
              <span>Terpakai hari ini</span>
              <strong>{rupiah(data.pengeluaran)}</strong>
            </div>
            <div>
              <span>Sisa hari ini</span>
              <strong className={data.tercapai ? 'teks-bahaya' : 'teks-aman'}>
                {rupiah(Math.max(0, data.sisa))}
              </strong>
            </div>
            <div>
              <span>Batas mingguan</span>
              <strong>{rupiah(data.batas_mingguan)}</strong>
            </div>
          </div>
          <div
            className="progress"
            role="progressbar"
            aria-label="Terpakai dari batas harian"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.min(100, Math.max(0, persen))}
          >
            <div
              className={`progress-bar${data.tercapai ? ' bar-bahaya' : ''}`}
              style={{ width: `${Math.min(100, persen)}%` }}
            />
          </div>
          <p className="catatan-batas-harian">
            {data.tercapai
              ? 'Batas harian sudah tercapai. Pengeluaran baru akan ditolak sampai besok.'
              : `Terpakai ${persen}% dari batas harian.`}
          </p>
        </>
      )}

      {(belumAda || sedangEdit) && (
        <form className="form" onSubmit={simpan}>
          <label>
            {belumAda ? 'Batas mingguan (Rp)' : 'Batas mingguan baru (Rp)'}
            <input
              name="batas_mingguan"
              type="number"
              inputMode="decimal"
              autoComplete="off"
              min="1"
              step="0.01"
              value={nilai}
              onChange={(event) => setNilai(event.target.value)}
              placeholder="Mis. 700000"
              required
            />
            <span className="bantuan-input">Batas harian otomatis = batas mingguan ÷ 7.</span>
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
        <p className="catatan-batas-harian">
          Pengeluaran hari ini: {rupiah(data.pengeluaran)}. Isi batas mingguan agar pengeluaran
          harian ikut dibatasi.
        </p>
      )}
      {pesan && <p className="pesan" role="alert">{pesan}</p>}
    </section>
  );
}
