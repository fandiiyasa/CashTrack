import { useEffect, useRef } from 'react';

// Dialog konfirmasi/peringatan: Escape menutup, fokus terjebak di dalam dialog,
// dan fokus dikembalikan ke elemen pemicu saat dialog ditutup.
export default function Modal({ judulId, kelas = '', onTutup, children }) {
  const dialogRef = useRef(null);
  const tutupRef = useRef(onTutup);
  useEffect(() => {
    tutupRef.current = onTutup;
  });

  useEffect(() => {
    const sebelumnya = document.activeElement;
    const dialog = dialogRef.current;
    const fokusable = () =>
      Array.from(
        dialog?.querySelectorAll(
          'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
        ) || []
      );

    const awal = dialog?.querySelector('[data-fokus-awal]') || fokusable()[0] || dialog;
    awal?.focus();

    function tanganiTombol(event) {
      if (event.key === 'Escape') {
        event.preventDefault();
        tutupRef.current?.();
        return;
      }
      if (event.key !== 'Tab' || !dialog) return;
      const daftar = fokusable();
      if (daftar.length === 0) {
        event.preventDefault();
        dialog.focus();
        return;
      }
      const pertama = daftar[0];
      const terakhir = daftar[daftar.length - 1];
      const aktif = document.activeElement;
      if (event.shiftKey && (aktif === pertama || aktif === dialog)) {
        event.preventDefault();
        terakhir.focus();
      } else if (!event.shiftKey && (aktif === terakhir || aktif === dialog)) {
        event.preventDefault();
        pertama.focus();
      }
    }

    document.addEventListener('keydown', tanganiTombol);
    return () => {
      document.removeEventListener('keydown', tanganiTombol);
      if (sebelumnya && typeof sebelumnya.focus === 'function') sebelumnya.focus();
    };
  }, []);

  return (
    <div
      className="modal-tutup"
      role="presentation"
      onClick={(event) => {
        if (event.target === event.currentTarget) tutupRef.current?.();
      }}
    >
      <div
        ref={dialogRef}
        className={`modal-konfirmasi ${kelas}`.trim()}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={judulId}
        tabIndex={-1}
        onClick={(event) => event.stopPropagation()}
      >
        {children}
      </div>
    </div>
  );
}
