# Analisis Sentimen Ulasan Aplikasi Threads

Proyek **Artificial Intelligence** (*SATU University / BINUS Higher Education*) yang membangun alur **analisis sentimen end-to-end** terhadap ulasan berbahasa Indonesia pengguna aplikasi **Threads** (`com.instagram.barcelona`) di Google Play Store — mulai dari scraping dan preprocessing teks, perbandingan serta tuning lima model *Machine Learning*, validasi statistik (*Trust the Score*), hingga *error analysis* dan eksperimen *drop neutral*.

> **Fokus utama proyek:** Tidak sekadar mengejar *accuracy* tinggi pada data yang timpang (63,7% positif), melainkan mengevaluasi performa model secara adil antar-kelas menggunakan **Macro F1**, menguji stabilitas dan kebocoran data, serta memahami akar kesalahan prediksi (khususnya ambiguitas kelas **Netral** / bintang 3).

## Daftar Isi

- [Alur Proyek](#alur-proyek)
- [Ringkasan Dataset](#ringkasan-dataset)
- [Ringkasan Hasil Eksperimen](#ringkasan-hasil-eksperimen)
- [Keterbatasan yang Diidentifikasi](#keterbatasan-yang-diidentifikasi)
- [Struktur Direktori](#struktur-direktori)
- [Cara Menggunakan Repositori](#cara-menggunakan-repositori)
  - [1. Membuka Presentasi HTML](#1-membuka-presentasi-html)
  - [2. Memperbarui (Build) Presentasi](#2-memperbarui-build-presentasi)
  - [3. Menjalankan Notebook](#3-menjalankan-notebook)
  - [4. Skrip Utilitas](#4-skrip-utilitas)

---

## Alur Proyek

```text
[1. Scraping & Preprocessing]     [2. Pemodelan & Validasi]         [3. Error Analysis]
   (Week 9 / Pertemuan 10)           (Week 11 / Pertemuan 11)          (Pertemuan 12)
             │                                  │                             │
  20.000 ulasan Google Play         5 model ML + Baseline            OOF Error Analysis
  Cleaning + kamus slang            TF-IDF (1,2)-gram in Pipeline    Evaluasi 3 kelas vs
  Jaga kata negasi                  5-fold Stratified GridSearch     2 kelas (Drop Neutral)
  Deduplikasi -> 11.449 ulasan      Uji Friedman/Wilcoxon & leak     Analisis kata & panjang teks
```

1. **Pengumpulan & Preprocessing Data** ([`Threads_Pertemuan10_Scraping_sampai_Preprocessing.ipynb`](notebooks/Threads_Pertemuan10_Scraping_sampai_Preprocessing.ipynb))
   Mengumpulkan 20.000 ulasan terbaru berbahasa Indonesia, memetakan skor bintang ke label sentimen, membersihkan teks secara berurutan, menormalisasi slang dengan kamus berbasis kosakata data, menghapus *stopwords* **tanpa membuang kata negasi** (`tidak`, `bukan`, `belum`, `jangan`, `tanpa`), lalu menyaring teks kosong dan duplikat hingga tersisa **11.449 ulasan bersih**.
2. **Pemodelan, Tuning & Validasi (*Trust the Score*)** ([`Threads_Pertemuan11_Machine_Learning_all_models.ipynb`](notebooks/Threads_Pertemuan11_Machine_Learning_all_models.ipynb))
   Melatih dan membandingkan **Linear SVM, Naive Bayes, Random Forest, KNN, Decision Tree**, dan **Baseline (`most_frequent`)** dengan fitur TF-IDF unigram + bigram `(1, 2)` di dalam *Pipeline*. Dilengkapi uji stabilitas (5-fold × 3 ulangan), uji signifikansi statistik (Friedman & Wilcoxon-Holm), pemeriksaan kebocoran duplikat lintas *train–test*, serta evaluasi *time split*.
3. **Error Analysis & Eksperimen Drop Neutral** ([`Threads_Pertemuan12_Error_Analysis_Drop_Neutral.ipynb`](notebooks/Threads_Pertemuan12_Error_Analysis_Drop_Neutral.ipynb))
   Menganalisis kesalahan prediksi *out-of-fold* (OOF) pada data latih untuk semua model, menelusuri pasangan kesalahan dan bobot kata pada Linear SVM, serta membandingkan skenario **3 kelas** vs **2 kelas (tanpa netral)** secara metodologis.

---

## Ringkasan Dataset

- **Sumber:** Google Play Store — Aplikasi **Threads** (`com.instagram.barcelona`)
- **Pengambilan Data:** 16 Desember 2026 (`lang="id"`, `country="id"`, `Sort.NEWEST`)
- **Aturan Pelabelan:** Bintang `1–2` → **Negatif**, Bintang `3` → **Netral**, Bintang `4–5` → **Positif**
- **File Bersih:** [`data/reviews_clean.csv`](data/reviews_clean.csv) (`content`, `clean_text`, `score`, `label`, `at`)

| Label | Mentah (20.000) | Setelah Penyaringan (11.449) | Proporsi Akhir |
| :--- | ---: | ---: | ---: |
| **Positif** (4–5 ★) | 15.161 (75,81%) | 7.289 | 63,66% |
| **Negatif** (1–2 ★) | 3.635 (18,18%) | 3.260 | 28,47% |
| **Netral** (3 ★) | 1.204 (6,02%) | 900 | 7,86% |
| **Total** | **20.000** | **11.449** *(57,25% bertahan)* | **100%** |

> [!NOTE]
> Sebanyak **8.551 baris** dibuang karena `clean_text` kosong atau duplikat. *Stemming* (Sastrawi) hanya didemonstrasikan pada contoh dan **tidak diaktifkan** (`USE_STEMMING = False`) pada dataset akhir.

---

## Ringkasan Hasil Eksperimen

### 1. Evaluasi 3 Kelas — Data Test (Week 11, *n* = 2.290)

Split 80/20 *stratified* (`random_state=42`): 9.159 latih, 2.290 uji (1.458 positif, 652 negatif, 180 netral). Seluruh model di-tuning menggunakan 5-fold Stratified GridSearchCV dengan target **Macro F1**.

| Model | Accuracy | **Macro F1** | Recall Negatif | Recall Netral | Recall Positif | Parameter Terpilih |
| :--- | ---: | ---: | ---: | ---: | ---: | :--- |
| **Linear SVM** *(Terpilih)* | 0,786 | **0,604** | 0,730 | 0,178 | 0,886 | `C=0.1`, `class_weight="balanced"` |
| Naive Bayes | **0,799** | 0,572 | 0,768 | 0,061 | 0,903 | `alpha=0.1`, `fit_prior=True` |
| Random Forest | 0,762 | 0,564 | 0,672 | 0,117 | 0,883 | `max_depth=30`, `class_weight="balanced"` |
| KNN | 0,775 | 0,541 | 0,669 | 0,044 | 0,913 | `n_neighbors=11`, `weights="uniform"` |
| Decision Tree | 0,718 | 0,539 | 0,612 | 0,156 | 0,835 | `max_depth=None`, `class_weight=None` |
| Baseline (`most_frequent`) | 0,637 | 0,259 | 0,000 | 0,000 | 1,000 | Selalu menebak Positif |

**Temuan kunci Week 11:**
- **Linear SVM** dipilih sebagai model terbaik karena memiliki **Macro F1 tertinggi (0,604)** dan paling stabil di CV pembanding (`0,595 ± 0,012`), unggul atas Naive Bayes pada 14/15 fold (*Wilcoxon-Holm* `p ≈ 0,0006`).
- **Pemeriksaan *Trust the Score*:** 0 duplikat lintas *train–test*, dan uji *time split* (latih ulasan lama → uji ulasan terbaru) mencatat Macro F1 `0,567` (konsisten dengan CV acak `0,569`).

### 2. Error Analysis & Eksperimen Drop Neutral (Pertemuan 12)

- **Dominasi error kelas Netral:** Pada prediksi *out-of-fold* (OOF) 3 kelas, **36,6% – 48,2%** total kesalahan tiap model melibatkan kelas **Netral** (48,2% pada Linear SVM). Sebanyak **1.084 dari 9.159** ulasan latih salah diprediksi oleh kelima model sekaligus.
- **Skenario 2 Kelas (*drop* 900 ulasan netral, *n* = 10.549):** Pada data uji (*n* = 2.110), **Naive Bayes** mencapai Macro F1 `0,844` (Accuracy `0,868`) dan **Linear SVM** mencapai Macro F1 `0,837` (Accuracy `0,858`), jauh melampaui Baseline 2 kelas (Macro F1 `0,409`, Accuracy `0,691`).
- **Catatan metodologis:** Skor 3 kelas dan 2 kelas **tidak *apple-to-apple*** karena tugas dan data ujinya berbeda. Membuang kelas netral membuat model tidak memiliki jawaban untuk ulasan bintang 3 di dunia nyata.

---

## Keterbatasan yang Diidentifikasi

- **Label lemah (*weak label*):** Skor bintang tidak selalu selaras dengan isi teks (sarkasme, pujian + keluhan dalam satu ulasan, atau pertanyaan).
- **Ketimpangan kelas & kelas Netral:** Kelas netral hanya 7,86% data; *recall* netral terbaik pada skenario 3 kelas masih rendah (`0,178`).
- **Cakupan data & bahasa:** Berasal dari satu aplikasi (Threads), mengandung bahasa campuran/slang yang belum seluruhnya tercakup kamus normalisasi.
- **Evaluasi CV & test:** Fold CV saling bergantung (p-value perlu ditafsirkan hati-hati), dan di notebook Week 11 metrik test sempat ditampilkan sebelum tuning (diperbaiki pada protokol *single-touch test* di Pertemuan 12).

---

## Struktur Direktori

```text
.
├── data/
│   └── reviews_clean.csv                                        # Dataset bersih (11.449 ulasan)
├── notebooks/
│   ├── Threads_Pertemuan10_Scraping_sampai_Preprocessing.ipynb  # Tahap 1: Scraping & preprocessing (Week 9)
│   ├── Threads_Pertemuan11_Machine_Learning_all_models.ipynb    # Tahap 2: 5 model ML, tuning & validasi (Week 11)
│   └── Threads_Pertemuan12_Error_Analysis_Drop_Neutral.ipynb    # Tahap 3: Error analysis & drop neutral
├── presentations/
│   ├── Week9_Threads_Presentasi.html                            # Deck HTML interaktif Week 9 (offline)
│   └── Week11_Threads_Presentasi.html                           # Deck HTML interaktif Week 11 (offline)
├── planning/
│   └── Pembagian_Tugas_Week9_Week11.xlsx                        # Pembagian tugas kelompok
├── scripts/
│   ├── build-week9.cjs                                          # Generator HTML presentasi Week 9
│   ├── build-week11.cjs                                         # Generator HTML presentasi Week 11
│   ├── export-final-confusion.py                                # Helper ekspor confusion matrix dari Colab
│   └── auto-commit.ts                                           # Utilitas auto-commit
└── src/
    ├── assets/
    │   └── threads-logo.svg                                     # Logo Threads (Simple Icons)
    └── presentation/
        ├── week9-design.css                                     # Stylesheet presentasi
        └── week9-interactive.js                                 # Interaksi slide presentasi
```

> [!NOTE]
> Tugas **Week 9** menggunakan file notebook bernama **Pertemuan 10** mengikuti penamaan file sumber yang diberikan.

---

## Cara Menggunakan Repositori

### 1. Membuka Presentasi HTML

Buka langsung file berikut di browser — seluruh CSS, JavaScript, grafik, dan logo sudah tersemat di dalam file (*self-contained*, tidak butuh server lokal maupun internet):

- [`presentations/Week9_Threads_Presentasi.html`](presentations/Week9_Threads_Presentasi.html) — Preprocessing & persiapan dataset
- [`presentations/Week11_Threads_Presentasi.html`](presentations/Week11_Threads_Presentasi.html) — Pemodelan, evaluasi & *Trust the Score*

| Aksi | Pintasan / Cara |
| :--- | :--- |
| Pindah slide | Tombol panah (`←` / `→`) atau Spasi |
| Layar penuh | Tekan `F` |
| Ekspor PDF | Klik tombol **Cetak / PDF** atau `Ctrl+P` |

### 2. Memperbarui (Build) Presentasi

**Prasyarat:** [Node.js](https://nodejs.org/)

Jalankan dari root proyek:

```sh
node scripts/build-week9.cjs
node scripts/build-week11.cjs
```

> [!IMPORTANT]
> **Urutan eksekusi wajib dipertahankan.** `build-week11.cjs` mengambil stylesheet dasar dari hasil HTML Week 9, sehingga `build-week9.cjs` harus dijalankan terlebih dahulu.

- Isi slide dan pembacaan grafik langsung dari notebook dikelola di [`scripts/`](scripts/).
- Gaya tambahan dan skrip interaksi berada di [`src/presentation/`](src/presentation/).
- Hasil build menimpa file di [`presentations/`](presentations/) dan tidak bergantung pada direktori aktif terminal saat dijalankan.

### 3. Menjalankan Notebook

Seluruh notebook di [`notebooks/`](notebooks/) menyimpan output eksekusi asli sebagai referensi. Jika ingin menjalankan ulang:

| Lingkungan | Pengaturan `CSV_PATH` / Langkah |
| :--- | :--- |
| **Google Colab** | Unggah [`data/reviews_clean.csv`](data/reviews_clean.csv) saat sel input meminta file. |
| **Lokal (kernel di `notebooks/`)** | `CSV_PATH = "../data/reviews_clean.csv"` |
| **Lokal (kernel di root proyek)** | `CSV_PATH = "data/reviews_clean.csv"` |

Notebook preprocessing mengekspor CSV ke folder kerja kernel. Jika melakukan scraping ulang, tinjau hasilnya terlebih dahulu sebelum mengganti file di [`data/`](data/).

### 4. Skrip Utilitas

- [`scripts/export-final-confusion.py`](scripts/export-final-confusion.py) — Dijalankan di Colab setelah sel `final_preds` untuk mengekspor *confusion matrix*, *accuracy*, dan *macro F1* ke `confusion_matrices_final.json`.
- `npm run commit` (`bun run scripts/auto-commit.ts`) — Utilitas bantu untuk commit otomatis.
