const TEMA_IKON = [
  { bg: '#FDEEE3', fg: '#C2410C' },
  { bg: '#E8F0FE', fg: '#1D4ED8' },
  { bg: '#FFF4E5', fg: '#B45309' },
  { bg: '#FCE7F3', fg: '#BE185D' },
  { bg: '#EFE9FE', fg: '#7C3AED' },
  { bg: '#E6F6EA', fg: '#2F9E44' },
];

export function warnaIkon(nama) {
  let hash = 0;
  for (const karakter of String(nama || '')) hash = (hash * 31 + karakter.charCodeAt(0)) % 9973;
  return TEMA_IKON[hash % TEMA_IKON.length];
}
