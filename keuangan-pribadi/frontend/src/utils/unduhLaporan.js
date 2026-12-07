async function ambilPdf(path, namaFile) {
  const respons = await fetch(path);
  if (!respons.ok) {
    const isi = await respons.json().catch(() => ({}));
    throw new Error(isi.pesan || 'Gagal membuat laporan PDF');
  }

  const blob = await respons.blob();
  const url = URL.createObjectURL(blob);
  const tautan = document.createElement('a');
  tautan.href = url;
  tautan.download = namaFile;
  document.body.appendChild(tautan);
  tautan.click();
  tautan.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function unduhLaporanPdf(bulan) {
  await ambilPdf(`/api/laporan/pdf?bulan=${encodeURIComponent(bulan)}`, `laporan-${bulan}.pdf`);
}

export async function unduhLaporanMingguanPdf(minggu) {
  await ambilPdf(
    `/api/laporan/mingguan/pdf?minggu=${encodeURIComponent(minggu)}`,
    `laporan-minggu-${minggu}.pdf`
  );
}
