# Analisis Sentimen Threads

Data, notebook, dan presentasi tugas Artificial Intelligence.

## Struktur

```text
data/                 Dataset reviews_clean.csv
notebooks/            Notebook Pertemuan 10, 11, dan 12 beserta output tersimpan
presentations/        Presentasi HTML Week 9 dan Week 11 yang siap dibuka
planning/             Workbook pembagian tugas kelompok
scripts/              Script Node.js untuk menghasilkan presentasi
src/presentation/     CSS desain dan interaksi presentasi
src/assets/           Logo Threads (SVG dari Simple Icons)
```

## Membuka presentasi

Buka `presentations/Week9_Threads_Presentasi.html` atau
`presentations/Week11_Threads_Presentasi.html` langsung di browser.
Keduanya sudah menyertakan CSS, JavaScript, dan gambar; tidak perlu server atau internet.
Gunakan tombol panah untuk navigasi, F untuk fullscreen, dan Cetak/PDF untuk ekspor.

## Memperbarui presentasi

Dengan Node.js, jalankan dari root proyek:

```sh
node scripts/build-week9.cjs
node scripts/build-week11.cjs
```

Urutan ini penting: pembuat Week 11 mengambil gaya dari HTML Week 9.
Isi slide dikelola dalam masing-masing script pembuat. CSS tambahan dan interaksi
Week 9 berada di `src/presentation/`. Hasil build menimpa HTML di `presentations/`.
Path script tidak bergantung pada folder terminal saat dijalankan.

## Notebook dan data

Notebook asli beserta outputnya dipertahankan. Di Colab, unggah CSV dari `data/`
ketika diminta. Jika menjalankan notebook Week 11/12 secara lokal dari folder
`notebooks/`, isi `CSV_PATH = "../data/reviews_clean.csv"`; jika kernel berjalan
dari root proyek, gunakan `CSV_PATH = "data/reviews_clean.csv"`.

Notebook preprocessing mengekspor CSV ke folder kerja kernel. Untuk memakai hasil
pengambilan baru, perbarui file dalam `data/` secara sengaja setelah memeriksa hasilnya.

Tugas Week 9 memakai notebook bernama Pertemuan 10 sesuai file sumber yang diberikan.
Pengambilan data: 16 Desember 2026, APP_ID `com.instagram.barcelona`.
