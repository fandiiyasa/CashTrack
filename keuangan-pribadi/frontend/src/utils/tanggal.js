export const ymd = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export function labelTanggalRelatif(tgl) {
  const hariIni = new Date();
  const kemarin = new Date(hariIni);
  kemarin.setDate(hariIni.getDate() - 1);
  const tanggal = new Date(`${tgl}T00:00:00`);
  const sama = (a, b) =>
    a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();

  if (sama(tanggal, hariIni)) return 'Hari ini';
  if (sama(tanggal, kemarin)) return 'Kemarin';
  const teks = tanggal.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
  return teks.charAt(0).toUpperCase() + teks.slice(1);
}
