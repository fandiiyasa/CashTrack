import { useEffect, useState } from 'react';

export const KUERI_DESKTOP = '(min-width: 901px)';
export const EVENT_TATA_LETAK = 'cashtrack-tata-letak';

// Pilihan 'otomatis' mengikuti lebar layar, 'mobile' memaksa satu kolom,
// dan 'desktop' memakai tata letak lebar bila layar cukup (>= 901px).
export function selesaikanTataLetak(pilihan, cocokDesktop) {
  return pilihan !== 'mobile' && cocokDesktop ? 'desktop' : 'mobile';
}

// Tata letak efektif dibaca dari data-tata-letak yang sudah diselesaikan App.
function hitungTataLetak() {
  if (typeof window === 'undefined') return 'mobile';
  const terpasang = document.documentElement.dataset.tataLetak;
  return terpasang === 'desktop' && window.matchMedia(KUERI_DESKTOP).matches ? 'desktop' : 'mobile';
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
