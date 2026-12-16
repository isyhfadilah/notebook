# Analisis Sentimen Ulasan Aplikasi Threads

Repositori dataset, notebook eksperimen, dan presentasi HTML untuk tugas **Artificial Intelligence** mengenai analisis sentimen ulasan aplikasi **Threads** (`com.instagram.barcelona`).

## Daftar Isi

- [Ringkasan Dataset](#ringkasan-dataset)
- [Struktur Direktori](#struktur-direktori)
- [Membuka Presentasi](#membuka-presentasi)
- [Memperbarui Presentasi](#memperbarui-presentasi)
- [Menjalankan Notebook & Data](#menjalankan-notebook--data)
- [Skrip Utilitas](#skrip-utilitas)

---

## Ringkasan Dataset

| Atribut | Keterangan |
| :--- | :--- |
| **Aplikasi Target** | Threads (`com.instagram.barcelona`) |
| **Tanggal Pengambilan Data** | 16 Desember 2026 |
| **Dataset Bersih** | [`data/reviews_clean.csv`](data/reviews_clean.csv) |
| **Catatan Penamaan** | Tugas **Week 9** menggunakan notebook **Pertemuan 10** sesuai file sumber yang diberikan |

---

## Struktur Direktori

```text
.
├── data/
│   └── reviews_clean.csv                                        # Dataset hasil preprocessing
├── notebooks/
│   ├── Threads_Pertemuan10_Scraping_sampai_Preprocessing.ipynb  # Scraping hingga preprocessing (Week 9)
│   ├── Threads_Pertemuan11_Machine_Learning_all_models.ipynb    # Pemodelan & evaluasi ML
│   └── Threads_Pertemuan12_Error_Analysis_Drop_Neutral.ipynb    # Error analysis & eksperimen drop neutral
├── planning/
│   └── Pembagian_Tugas_Week9_Week11.xlsx                        # Workbook pembagian tugas kelompok
├── presentations/
│   ├── Week9_Threads_Presentasi.html                            # Presentasi Week 9 (siap buka, offline)
│   └── Week11_Threads_Presentasi.html                           # Presentasi Week 11 (siap buka, offline)
├── scripts/
│   ├── build-week9.cjs                                          # Builder HTML presentasi Week 9
│   ├── build-week11.cjs                                         # Builder HTML presentasi Week 11
│   ├── export-final-confusion.py                                # Helper ekspor confusion matrix dari Colab
│   └── auto-commit.ts                                           # Utilitas auto-commit
└── src/
    ├── assets/
    │   └── threads-logo.svg                                     # Logo Threads (Simple Icons)
    └── presentation/
        ├── week9-design.css                                     # Stylesheet desain presentasi
        └── week9-interactive.js                                 # Skrip interaksi presentasi
```

---

## Membuka Presentasi

Buka salah satu file berikut langsung di browser tanpa memerlukan server lokal maupun koneksi internet (seluruh CSS, JavaScript, dan aset gambar sudah tersemat di dalam file HTML):

- [`presentations/Week9_Threads_Presentasi.html`](presentations/Week9_Threads_Presentasi.html)
- [`presentations/Week11_Threads_Presentasi.html`](presentations/Week11_Threads_Presentasi.html)

### Pintasan & Navigasi

| Aksi | Cara |
| :--- | :--- |
| Navigasi slide | Tombol panah (`←` / `→`) |
| Mode layar penuh | Tekan `F` |
| Ekspor ke PDF | Gunakan fitur **Cetak / Print to PDF** dari browser |

---

## Memperbarui Presentasi

**Prasyarat:** [Node.js](https://nodejs.org/) terpasang di sistem.

Jalankan perintah berikut dari root proyek:

```sh
node scripts/build-week9.cjs
node scripts/build-week11.cjs
```

> [!IMPORTANT]
> **Urutan eksekusi wajib dipertahankan.** Skrip `build-week11.cjs` mengambil gaya tampilan dari hasil HTML Week 9, sehingga `build-week9.cjs` harus dijalankan terlebih dahulu.

**Catatan pengelolaan:**
- Konten slide dikelola di dalam masing-masing skrip builder pada folder [`scripts/`](scripts/).
- CSS tambahan dan logika interaksi Week 9 berada di [`src/presentation/`](src/presentation/).
- Hasil build akan menimpa file HTML di [`presentations/`](presentations/).
- Path di dalam skrip bersifat independen terhadap direktori aktif terminal saat dijalankan.

---

## Menjalankan Notebook & Data

Seluruh notebook di folder [`notebooks/`](notebooks/) disimpan beserta output eksekusi aslinya sebagai referensi.

### Konfigurasi Path Dataset

| Lingkungan Eksekusi | Pengaturan `CSV_PATH` / Langkah |
| :--- | :--- |
| **Google Colab** | Unggah [`data/reviews_clean.csv`](data/reviews_clean.csv) saat sel input meminta file. |
| **Lokal (kernel di `notebooks/`)** | `CSV_PATH = "../data/reviews_clean.csv"` |
| **Lokal (kernel di root proyek)** | `CSV_PATH = "data/reviews_clean.csv"` |

> [!NOTE]
> Notebook preprocessing mengekspor file CSV ke direktori kerja kernel. Jika ingin memakai data hasil scraping terbaru, periksa hasilnya terlebih dahulu lalu perbarui file di folder [`data/`](data/) secara manual agar perubahan tetap terkontrol.

---

## Skrip Utilitas

- **`scripts/export-final-confusion.py`** — Dijalankan di Google Colab setelah sel `final_preds` untuk mengekspor *confusion matrix*, *accuracy*, dan *macro F1* ke `confusion_matrices_final.json`.
- **`npm run commit`** (`bun run scripts/auto-commit.ts`) — Skrip bantu untuk melakukan commit otomatis.
