import { Router } from 'express';
import { config } from '../config.js';
import pool from '../db.js';
import { NAMA_KATEGORI_TOTAL } from '../utils/batasTotal.js';
import { tanggalJakarta } from '../utils/batasHarian.js';

const router = Router();

const MIME_VALID = new Set(['image/jpeg', 'image/png', 'image/webp']);
const BATAS_GAMBAR = 6 * 1024 * 1024; // 6 MB setelah decode
const BATAS_BASE64 = Math.ceil((BATAS_GAMBAR * 4) / 3) + 1024;
const TIMEOUT_MS = 25000;

const SKEMA_STRUK = {
  type: 'OBJECT',
  properties: {
    merchant: { type: 'STRING', description: 'Nama toko/merchant pada struk' },
    tanggal: {
      type: 'STRING',
      description: 'Tanggal transaksi format YYYY-MM-DD, atau string kosong jika tidak terbaca',
    },
    tipe: {
      type: 'STRING',
      enum: ['keluar', 'masuk'],
      description: 'keluar untuk struk belanja/pembayaran, masuk hanya untuk bukti penerimaan uang',
    },
    total: { type: 'NUMBER', description: 'Grand total yang dibayar dalam rupiah' },
    kategori_saran: { type: 'STRING', description: 'Nama kategori yang paling cocok' },
    catatan: { type: 'STRING', description: 'Ringkasan singkat transaksi' },
    items: {
      type: 'ARRAY',
      description: 'Daftar barang yang terbaca pada struk',
      items: {
        type: 'OBJECT',
        properties: {
          nama: { type: 'STRING' },
          qty: { type: 'NUMBER' },
          harga: { type: 'NUMBER' },
        },
        required: ['nama', 'harga'],
      },
    },
    yakin: { type: 'NUMBER', description: 'Tingkat keyakinan total data, 0 sampai 1' },
  },
  required: ['total', 'tipe', 'kategori_saran', 'yakin'],
};

const PROMPT_ATURAN = `Kamu membaca foto struk/bukti transaksi dari Indonesia.
Ekstrak data transaksi keuangan mengikuti skema JSON yang diminta.

Aturan:
- total: grand total yang dibayar (bukan subtotal, bukan kembalian), angka rupiah tanpa titik.
- tipe: "keluar" untuk struk belanja/pembayaran; "masuk" hanya untuk bukti penerimaan uang.
- tanggal: format YYYY-MM-DD. Jika tidak terbaca/kurang yakin, isi string kosong.
- kategori_saran: pilih nama yang paling cocok dari daftar kategori berikut: {{KATEGORI}}. Jika tidak ada yang cocok, tulis nama kategori singkat (maks 50 karakter).
- catatan: ringkasan singkat maks 80 karakter, misalnya nama merchant atau keperluan.
- merchant: nama toko/merchant jika terbaca.
- items: daftar barang {nama, qty, harga}. Harga satuan atau subtotal baris sesuai struk. Boleh array kosong.
- yakin: angka 0 sampai 1 seberapa yakin kamu dengan hasil pembacaan, terutama total dan tanggal.
Jawab HANYA JSON sesuai skema.`;

function bersihkanTeks(nilai, maks) {
  return String(nilai ?? '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maks);
}

function keAngka(nilai) {
  if (typeof nilai === 'number') return Number.isFinite(nilai) ? nilai : NaN;
  const teks = String(nilai ?? '').replace(/[^\d.,-]/g, '');
  if (!teks) return NaN;
  // Format Indonesia: titik ribuan, koma desimal.
  const normal = teks.includes(',')
    ? teks.replace(/\./g, '').replace(',', '.')
    : teks.replace(/\.(?=\d{3}(?:\D|$))/g, '');
  const angka = Number(normal);
  return Number.isFinite(angka) ? angka : NaN;
}

function normalTanggal(nilai) {
  let teks = bersihkanTeks(nilai, 20);
  const hariIni = tanggalJakarta();
  if (/^\d{1,2}[/-]\d{1,2}[/-]\d{4}$/.test(teks)) {
    const [hari, bulan, tahun] = teks.split(/[/-]/);
    teks = `${tahun}-${bulan.padStart(2, '0')}-${hari.padStart(2, '0')}`;
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(teks)) return hariIni;
  const tanggal = new Date(`${teks}T00:00:00Z`);
  if (Number.isNaN(tanggal.getTime())) return hariIni;
  if (teks > hariIni || teks < '2000-01-01') return hariIni;
  return teks;
}

function ambilJson(teks) {
  try {
    return JSON.parse(teks);
  } catch {
    const mulai = teks.indexOf('{');
    const akhir = teks.lastIndexOf('}');
    if (mulai >= 0 && akhir > mulai) {
      return JSON.parse(teks.slice(mulai, akhir + 1));
    }
    throw new Error('Balasan model bukan JSON');
  }
}

async function panggilGemini({ gambar, mimeType, prompt }) {
  const pengendali = new AbortController();
  const timer = setTimeout(() => pengendali.abort(), TIMEOUT_MS);
  try {
    const respons = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
        config.geminiModel
      )}:generateContent`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': config.geminiApiKey,
        },
        signal: pengendali.signal,
        body: JSON.stringify({
          contents: [
            {
              role: 'user',
              parts: [{ inlineData: { mimeType, data: gambar } }, { text: prompt }],
            },
          ],
          generationConfig: {
            temperature: 0.1,
            responseMimeType: 'application/json',
            responseSchema: SKEMA_STRUK,
          },
        }),
      }
    );

    const data = await respons.json().catch(() => ({}));
    if (!respons.ok) {
      const error = new Error(data?.error?.message || `Layanan AI membalas ${respons.status}`);
      error.status = respons.status;
      throw error;
    }
    const bagian = data?.candidates?.[0]?.content?.parts || [];
    const teks = bagian.map((p) => p.text || '').join('');
    if (!teks) {
      const error = new Error('Layanan AI tidak mengembalikan data');
      error.status = 502;
      throw error;
    }
    return teks;
  } finally {
    clearTimeout(timer);
  }
}

// POST /api/struk/scan — baca foto struk menjadi data transaksi (tidak menyimpan transaksi).
router.post('/scan', async (req, res) => {
  if (!config.geminiApiKey) {
    return res.status(503).json({
      pesan: 'Fitur scan struk belum aktif. Isi GEMINI_API_KEY di file .env backend lalu jalankan ulang backend.',
    });
  }

  const { gambar: gambarMentah, mimeType: mimeMentah } = req.body || {};
  if (typeof gambarMentah !== 'string' || !gambarMentah.trim()) {
    return res.status(400).json({ pesan: 'Gambar struk wajib dikirim' });
  }

  let mimeType = String(mimeMentah || '').toLowerCase().split(';')[0].trim();
  let gambar = gambarMentah.trim();
  const dataUrl = gambar.match(/^data:([^;]+);base64,(.*)$/s);
  if (dataUrl) {
    mimeType = mimeType || dataUrl[1].toLowerCase();
    gambar = dataUrl[2];
  }
  if (!MIME_VALID.has(mimeType)) {
    return res.status(400).json({ pesan: 'Format gambar harus JPG, PNG, atau WebP' });
  }
  gambar = gambar.replace(/\s+/g, '');
  if (gambar.length > BATAS_BASE64) {
    return res.status(413).json({ pesan: 'Ukuran gambar terlalu besar (maksimal 6 MB)' });
  }

  let buffer;
  try {
    buffer = Buffer.from(gambar, 'base64');
  } catch {
    return res.status(400).json({ pesan: 'Data gambar tidak valid' });
  }
  if (buffer.length < 64) {
    return res.status(400).json({ pesan: 'Data gambar tidak valid' });
  }
  if (buffer.length > BATAS_GAMBAR) {
    return res.status(413).json({ pesan: 'Ukuran gambar terlalu besar (maksimal 6 MB)' });
  }

  try {
    const hasilKategori = await pool.query(
      'SELECT nama FROM kategori WHERE nama <> $1 ORDER BY id',
      [NAMA_KATEGORI_TOTAL]
    );
    const daftarKategori = hasilKategori.rows.map((baris) => baris.nama);
    const prompt = PROMPT_ATURAN.replace(
      '{{KATEGORI}}',
      daftarKategori.length ? daftarKategori.join(', ') : 'Makan, Transportasi, Belanja Harian, Hiburan'
    );

    const teks = await panggilGemini({ gambar, mimeType, prompt });
    let mentah;
    try {
      mentah = ambilJson(teks);
    } catch {
      return res.status(502).json({ pesan: 'Balasan layanan AI tidak dapat dibaca. Coba lagi.' });
    }

    const total = Math.round(keAngka(mentah.total) * 100) / 100;
    if (!Number.isFinite(total) || total <= 0) {
      return res.status(422).json({
        pesan: 'Total pada struk tidak terbaca. Coba foto lebih jelas dan pastikan bagian total terlihat.',
      });
    }

    const tipe = mentah.tipe === 'masuk' ? 'masuk' : 'keluar';
    const kategoriMentah = bersihkanTeks(mentah.kategori_saran, 50);
    const cocok = daftarKategori.find(
      (nama) => nama.toLowerCase() === kategoriMentah.toLowerCase()
    );
    const kategoriSaran =
      kategoriMentah && kategoriMentah !== NAMA_KATEGORI_TOTAL
        ? cocok || kategoriMentah
        : '';

    const items = Array.isArray(mentah.items)
      ? mentah.items
          .slice(0, 50)
          .map((item) => ({
            nama: bersihkanTeks(item?.nama, 80),
            qty: Number.isFinite(keAngka(item?.qty)) ? keAngka(item.qty) : null,
            harga: Number.isFinite(keAngka(item?.harga)) ? keAngka(item.harga) : null,
          }))
          .filter((item) => item.nama)
      : [];

    let yakin = keAngka(mentah.yakin);
    if (!Number.isFinite(yakin)) yakin = 0;
    if (yakin > 1) yakin = yakin / 100;
    yakin = Math.min(1, Math.max(0, yakin));

    const merchant = bersihkanTeks(mentah.merchant, 80);
    const catatan = bersihkanTeks(mentah.catatan, 100) || merchant;

    res.json({
      merchant,
      tanggal: normalTanggal(mentah.tanggal),
      tipe,
      total,
      kategori_saran: kategoriSaran,
      catatan,
      items,
      yakin: Math.round(yakin * 100) / 100,
    });
  } catch (error) {
    if (error?.name === 'AbortError') {
      return res.status(504).json({ pesan: 'Waktu memproses struk habis. Coba lagi.' });
    }
    const status = error?.status;
    if (status === 429) {
      return res.status(429).json({
        pesan: 'Kuota layanan AI sedang penuh. Coba lagi beberapa saat lagi.',
      });
    }
    if (status === 400 || status === 401 || status === 403) {
      console.error('Gemini menolak permintaan:', error.message);
      return res.status(502).json({
        pesan: 'Layanan AI menolak permintaan. Periksa GEMINI_API_KEY dan model di backend.',
      });
    }
    console.error('Gagal scan struk:', error.message);
    return res.status(502).json({
      pesan: 'Gagal membaca struk dari layanan AI. Coba lagi beberapa saat lagi.',
    });
  }
});

export default router;
