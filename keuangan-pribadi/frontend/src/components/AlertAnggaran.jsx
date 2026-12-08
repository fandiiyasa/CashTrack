// Komponen presentasional: menerima daftar alert lewat props.
export default function AlertAnggaran({ daftar, jenis = 'bahaya' }) {
  if (!daftar || daftar.length === 0) {
    return <p className="status-aman">Pengeluaran masih di bawah batas total.</p>;
  }

  const mendekati = jenis === 'peringatan';

  return (
    <div className={`alert${mendekati ? ' peringatan' : ''}`} role="status">
      <strong>
        {mendekati
          ? 'Peringatan: pengeluaran mendekati batas:'
          : 'Peringatan anggaran terlampaui:'}
      </strong>
      {daftar.map((teks, index) => (
        <p key={index}>{teks}</p>
      ))}
    </div>
  );
}
