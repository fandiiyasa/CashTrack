// Bentuk bulan berjalan sebagai YYYY-MM sesuai kolom anggaran.bulan.
export function bulanBerjalan() {
  const sekarang = new Date();
  const tahun = sekarang.getUTCFullYear();
  const bulan = String(sekarang.getUTCMonth() + 1).padStart(2, '0');
  return `${tahun}-${bulan}`;
}

// Awal dan akhir bulan dipakai sebagai filter rentang tanggal transaksi.
export function rentangBulan(bulan) {
  const [tahun, bulanAngka] = bulan.split('-').map(Number);
  const awal = `${bulan}-01`;
  const akhir = new Date(Date.UTC(tahun, bulanAngka, 1)).toISOString().slice(0, 10);
  return { awal, akhir };
}

// Bentuk minggu ISO berjalan sebagai YYYY-Www (Senin sampai Minggu).
export function mingguBerjalan() {
  return mingguDariTanggal(new Date());
}

// Ubah tanggal apa pun ke minggu ISO tempat tanggal itu berada.
export function mingguDariTanggal(tanggal) {
  const hari = new Date(Date.UTC(tanggal.getUTCFullYear(), tanggal.getUTCMonth(), tanggal.getUTCDate()));
  const hariMinggu = hari.getUTCDay() || 7;
  hari.setUTCDate(hari.getUTCDate() + 4 - hariMinggu);
  const tahun = hari.getUTCFullYear();
  const awalTahun = new Date(Date.UTC(tahun, 0, 1));
  const nomor = Math.ceil((((hari - awalTahun) / 86400000) + 1) / 7);
  return `${tahun}-W${String(nomor).padStart(2, '0')}`;
}

// Awal (Senin) dan akhir (Minggu) dari minggu ISO YYYY-Www.
export function rentangMinggu(minggu) {
  if (!/^\d{4}-W\d{2}$/.test(minggu)) {
    throw new Error('minggu harus berformat YYYY-Www');
  }
  const [tahun, nomor] = minggu.split('-W').map(Number);
  if (nomor < 1 || nomor > 53) {
    throw new Error('nomor minggu tidak valid');
  }

  // Kamis pertama menentukan tahun ISO, lalu mundur ke Senin minggu ke-1.
  const seninPertama = new Date(Date.UTC(tahun, 0, 4));
  const hari = seninPertama.getUTCDay() || 7;
  seninPertama.setUTCDate(seninPertama.getUTCDate() + 1 - hari);

  const awal = new Date(seninPertama);
  awal.setUTCDate(awal.getUTCDate() + (nomor - 1) * 7);
  const akhir = new Date(awal);
  akhir.setUTCDate(awal.getUTCDate() + 6);

  // Tolak minggu ke-53 pada tahun yang hanya punya 52 minggu ISO.
  if (mingguDariTanggal(awal) !== minggu) {
    throw new Error('minggu tidak ditemukan pada tahun tersebut');
  }

  return { awal: awal.toISOString().slice(0, 10), akhir: akhir.toISOString().slice(0, 10) };
}
