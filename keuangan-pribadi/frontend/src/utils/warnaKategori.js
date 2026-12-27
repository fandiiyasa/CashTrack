// Warna ikon kategori dipilih dari hash nama agar konsisten.
// Nilai bg/fg dipakai sebagai cadangan; komponen memakai kelasWarnaIkon agar
// tema gelap bisa mengganti warnanya lewat CSS.
const TEMA_IKON = [
  { bg: '#FDEEE3', fg: '#C2410C' },
  { bg: '#E8F0FE', fg: '#1D4ED8' },
  { bg: '#FFF4E5', fg: '#B45309' },
  { bg: '#FCE7F3', fg: '#BE185D' },
  { bg: '#EFE9FE', fg: '#7C3AED' },
  { bg: '#E6F6EA', fg: '#2F9E44' },
];

function indeksIkon(nama) {
  let hash = 0;
  for (const karakter of String(nama || '')) hash = (hash * 31 + karakter.charCodeAt(0)) % 9973;
  return hash % TEMA_IKON.length;
}

export function warnaIkon(nama) {
  return TEMA_IKON[indeksIkon(nama)];
}

export function kelasWarnaIkon(nama) {
  return `warna-ikon-${indeksIkon(nama)}`;
}
