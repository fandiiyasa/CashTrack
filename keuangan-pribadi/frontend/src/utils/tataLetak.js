import { useEffect, useState } from 'react';

const KUERI_DESKTOP = '(min-width: 901px)';
export const EVENT_TATA_LETAK = 'cashtrack-tata-letak';

// Tata letak desktop hanya aktif jika dipilih pengguna DAN layar cukup lebar
// (sesuai breakpoint CSS 901px). Selain itu versi mobile yang dirender.
function hitungTataLetak() {
  if (typeof window === 'undefined') return 'mobile';
  const pilihan = document.documentElement.dataset.tataLetak;
  return pilihan === 'desktop' && window.matchMedia(KUERI_DESKTOP).matches ? 'desktop' : 'mobile';
}

export function useTataLetakAktif() {
  const [tataLetak, setTataLetak] = useState(hitungTataLetak);

  useEffect(() => {
    const media = window.matchMedia(KUERI_DESKTOP);
    const perbarui = () => setTataLetak(hitungTataLetak());
    media.addEventListener('change', perbarui);
    window.addEventListener(EVENT_TATA_LETAK, perbarui);
    perbarui();
    return () => {
      media.removeEventListener('change', perbarui);
      window.removeEventListener(EVENT_TATA_LETAK, perbarui);
    };
  }, []);

  return tataLetak;
}
