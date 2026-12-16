# Skrip Presentasi Week 9 & Week 11 — Threads

Dokumen ini menjadi panduan bicara untuk kedua presentasi. Pakai kalimatnya sebagai pegangan; tidak perlu dibaca persis. Semua anggota sebaiknya memahami kedua bagian agar bisa menjawab tanya jawab.

## Angka dan batasan yang perlu diingat

- Week 9: 20.000 ulasan mentah; 11.449 tersisa; 8.551 dibuang secara gabungan karena teks kosong atau duplikat. Notebook tidak memisahkan jumlah masing-masing.
- Label mentah: 15.161 positif, 3.635 negatif, 1.204 netral. Label akhir: 7.289 positif, 3.260 negatif, 900 netral.
- Week 11: 11.449 ulasan; train 9.159, test 2.290; DROP_NEUTRAL=False. Baseline accuracy 0,637 dan macro F1 0,259.
- Confusion matrix slide 10 Week 11 adalah hasil model awal. Hitungan manual slide 12 juga memakai hasil awal. Matrix slide 11 berasal dari notebook lanjutan Pertemuan 12; Random Forest memakai 100 pohon, sementara Week 11 memakai 200.
- Notebook Week 11 mengevaluasi test sebelum dan sesudah tuning. Jangan mengatakan test hanya disentuh sekali.

## Week 9 — Data dan preprocessing

Pembagian bicara: Orang 1 slide 1–4; Orang 2 slide 5–7; Orang 3 slide 8–12; Orang 4 slide 13–19.

### Slide 1 — Dari ulasan menjadi data
“Kami mengambil ulasan Threads dari Google Play dan menyiapkannya untuk analisis sentimen. Dari 20.000 ulasan awal, 11.449 tersisa setelah preprocessing.”

### Slide 2 — Mengapa Threads?
“Kami memilih Threads untuk melihat pengalaman pengguna, termasuk keluhan dan apresiasi. Data diambil dari Google Play, APP_ID com.instagram.barcelona, dengan bahasa dan negara Indonesia, pada 16 Desember 2026.”

### Slide 3 — Suara positif mendominasi
“Grafik ini menunjukkan distribusi bintang dan label pada 20.000 ulasan mentah. Positif berjumlah 15.161, negatif 3.635, dan netral 1.204; kelasnya tidak seimbang.”

### Slide 4 — Bintang adalah label lemah
“Bintang 1–2 diberi label negatif, 3 netral, dan 4–5 positif. Ini label lemah karena rating hanya pendekatan sentimen dan belum tentu sesuai dengan isi teks.”

### Slide 5 — Satu urutan yang konsisten
“Alurnya mencakup anonimisasi, pelabelan, cleaning, normalisasi, stopwords, penyaringan, lalu BoW dan TF-IDF. Nama pengguna dan kolom identitas tidak disimpan, walau teks ulasan sendiri masih bisa memuat informasi pribadi.”

### Slide 6 — Satu ulasan, langkah demi langkah
“Ini contoh ulasan asli dari notebook. Teks diproses dengan menghapus HTML dan URL, lowercase, hanya huruf, lalu merapikan spasi. Contoh ini tidak mengandung HTML atau URL.”

### Slide 7 — Mengapa cleaning harus berurutan?
“URL dibuang sebelum simbol dihapus, karena simbol membantu mengenali alamatnya. Lowercase dilakukan sebelum pencocokan kamus agar variasi huruf besar dan kecil dianggap sama.”

### Slide 8 — Kamus dibuat dari kosakata data
“Kami melihat kata yang sering muncul, lalu membuat kamus slang sendiri. Misalnya gak, gk, dan ga diseragamkan menjadi tidak.”

### Slide 9 — Daftar normalisasi yang digunakan (1)
“Bagian ini menunjukkan kata seperti yg menjadi yang, udah menjadi sudah, dan gw menjadi saya. Huruf identik berulang dipadatkan sebelum kamus diterapkan.”

### Slide 10 — Daftar normalisasi yang digunakan (2)
“Ini lanjutan kamus, termasuk apk menjadi aplikasi dan komen menjadi komentar. Kata yang tidak ada di kamus, termasuk sebagian typo, dapat tetap tersisa.”

### Slide 11 — Negasi harus tetap hidup
“Negasi seperti tidak, bukan, dan belum dipertahankan. Jika tidak dihapus dari tidak bagus, hasilnya menjadi bagus dan makna berbalik. Ada 2.627 ulasan yang mengandung negasi yang diperiksa.”

### Slide 12 — Dicontohkan, tidak diaktifkan
“Stemming Sastrawi dicontohkan, misalnya pengaturan menjadi atur. Namun stemming tidak diaktifkan pada dataset akhir; pertimbangannya menjaga bentuk kata dan menghemat proses. Kami tidak menguji dampaknya pada skor model.”

### Slide 13 — Dari mentah sampai siap dipakai
“Slide ini mengikuti satu ulasan yang sama dari teks mentah sampai clean_text. Slang yang dikenal dinormalisasi, negasi dijaga, dan typo yang tidak dikenal bisa tertinggal.”

### Slide 14 — 20.000 menjadi 11.449
“Dari 20.000 ulasan, 11.449 atau sekitar 57,25 persen digunakan. Sebanyak 8.551 baris dibuang karena teks kosong atau duplikat clean_text; notebook tidak mencatat rincian masing-masing.”

### Slide 15 — Komposisi kelas ikut berubah
“Setelah penyaringan, kelas positif tetap terbesar: 7.289, lalu negatif 3.260, dan netral 900. Ketimpangan ini perlu diingat ketika menilai model.”

### Slide 16 — Kata diubah menjadi fitur numerik
“Bag of Words menghitung kemunculan kata. TF-IDF memberi bobot menurut frekuensi kata di ulasan dan kelangkaannya di seluruh kumpulan data.”

### Slide 17 — Unigram + bigram menjaga konteks
“Unigram memakai satu kata; bigram memakai dua kata berurutan, sehingga frasa seperti tidak bagus tetap terlihat. Parameter utamanya ngram 1–2, min_df 2, dan maksimal 30.000 fitur.”

### Slide 18 — Ringkasan yang dapat direproduksi
“Tabel ini merangkum label, cleaning, slang, stopwords, stemming, penyaringan, fitur, dan kolom CSV. Ini membantu orang lain mengulang preprocessing yang sama.”

### Slide 19 — Dataset siap
“Dataset akhir berisi 11.449 ulasan untuk pemodelan Week 11. Batasannya mencakup label bintang yang lemah, kelas tidak seimbang, slang belum lengkap, satu aplikasi, dan teks campuran bahasa.”

## Week 11 — Model dan kepercayaan terhadap skor

Pembagian bicara: Orang 1 slide 1–4; Orang 2 slide 5–9; Orang 3 slide 10–14; Orang 4 slide 15–21.

### Slide 1 — Skornya tinggi. Bisa dipercaya?
“Kami membandingkan lima model untuk sentimen Threads. Pertanyaannya bukan hanya siapa yang skornya tinggi, tetapi apakah skor itu mewakili semua kelas dan dapat dipercaya.”

### Slide 2 — Dataset yang digunakan
“Kami memakai 11.449 ulasan dan mempertahankan tiga kelas karena DROP_NEUTRAL=False. Positif 7.289, negatif 3.260, netral 900.”

### Slide 3 — Pembagian data & fitur
“Data dibagi secara stratifikasi: 9.159 train dan 2.290 test. TF-IDF dipelajari dari train saja. Pada cross-validation, Pipeline mengulang aturan itu di setiap fold.”

### Slide 4 — Baseline
“Baseline selalu menebak positif, kelas terbanyak. Accuracy-nya 0,637, tetapi macro F1 hanya 0,259; recall negatif dan netral nol. Accuracy tampak baik karena didominasi kelas positif.”

### Slide 5 — Lima cara membaca sentimen
“KNN melakukan voting tetangga; SVM mencari batas pemisah; Naive Bayes menghitung peluang; Decision Tree membuat keputusan bertahap; Random Forest menggabungkan banyak pohon.”

### Slide 6 — Satu ulasan asli, dua prediksi
“Ulasan ini berlabel negatif. SVM awal memprediksi negatif dengan kontribusi kata tidak yang kuat. Demo KNN memilih positif dari lima tetangga. Catatan: demo memakai Euclidean, sedangkan model KNN memakai cosine, jadi ini ilustrasi voting, bukan penjelasan persis prediksi model.”

### Slide 7 — Bagaimana tuning dilakukan?
“GridSearchCV memakai 5-fold stratified cross-validation dan macro F1. TF-IDF diletakkan di Pipeline agar setiap fold belajar dari bagian train-nya.”

### Slide 8 — Parameter terbaik tiap model
“Tabel ini mencatat parameter dengan skor CV macro F1 tertinggi. Contohnya SVM memilih C 0,1 dan class_weight balanced.”

### Slide 9 — Hasil test setelah tuning
“Linear SVM memiliki macro F1 test tertinggi, 0,604. Naive Bayes memiliki accuracy tertinggi, 0,799. Recall netral tetap rendah pada semua model.”

### Slide 10 — Confusion matrix sebelum tuning
“Matrix ini berasal dari model awal. Baris adalah label sebenarnya, kolom prediksi; diagonal adalah benar dan sel lain adalah kesalahan. Ini bukan matrix setelah tuning.”

### Slide 11 — Confusion matrix evaluasi lanjutan
“Notebook Pertemuan 12 adalah lanjutan dan menampilkan matrix setelah tuning. Random Forest di sana memakai 100 pohon, sedangkan Week 11 memakai 200, jadi hasilnya bisa sedikit berbeda.”

### Slide 12 — Hitung metrik dari jumlah prediksi
“Untuk SVM awal, kelas negatif memiliki TP 473, FP 176, FN 179. Precision 0,729, recall 0,725, F1 0,727. Macro F1 merata-ratakan ketiga kelas; kelas netral yang lemah ikut terlihat.”

### Slide 13 — Parameter C dan gap train–CV
“C 0,01 memberi skor train dan CV rendah, tanda underfitting. C besar menaikkan skor train tetapi CV tidak ikut naik, tanda overfitting. Jangan memilih parameter berdasarkan test.”

### Slide 14 — Menangani kelas tidak seimbang
“Class_weight memberi macro F1 CV tertinggi di perbandingan ini; oversampling tidak otomatis membantu. Oversampling harus dilakukan hanya pada bagian train di setiap fold agar salinan data tidak bocor ke validasi atau test.”

### Slide 15 — Seberapa stabil skor CV?
“Tabel menunjukkan mean dan standar deviasi 15 skor dari 5 fold dikali 3 ulangan. SVM memiliki macro F1 0,595 ± 0,012. Std menunjukkan variasi antar-fold, bukan jaminan skor masa depan.”

### Slide 16 — CV dan test
“Skor CV tuning dan test cukup berdekatan pada pembagian ini. Itu mendukung konsistensi, tetapi tidak menjamin kinerja pada aplikasi atau periode lain.”

### Slide 17 — Apakah selisihnya signifikan?
“Friedman menguji perbedaan keseluruhan, Wilcoxon membandingkan pasangan, dan Holm mengoreksi banyak pengujian. Pada macro F1 ada perbedaan antarmodel; model-model mengungguli baseline. Tidak signifikan bukan berarti sama.”

### Slide 18 — Trust the score
“Tidak ditemukan teks identik di train dan test. Test hanya punya 180 ulasan netral, jadi sedikit prediksi mengubah recall cukup terasa. Skor split waktu 0,567 mendekati CV acak 0,569, tetapi ini hanya indikasi dan memakai SVM dasar.”

### Slide 19 — Keterbatasan
“Label bintang bisa salah, data hanya dari satu aplikasi, fold CV saling tumpang tindih, dan test sudah diperiksa sebelum tuning selesai. Jadi notebook belum sepenuhnya mengikuti aturan test hanya sekali di akhir.”

### Slide 20 — Pilihan model: Linear SVM
“Kami memilih SVM karena macro F1 test dan mean CV-nya tertinggi di tabel. Naive Bayes unggul pada accuracy, tetapi macro F1-nya lebih rendah. Recall netral SVM tetap perlu diperbaiki.”

### Slide 21 — Skor adalah awal
“Semua model melampaui baseline pada macro F1, tetapi kelas netral tetap sulit. Langkah lanjutnya adalah memeriksa salah prediksi, meninjau kualitas label, dan menguji data baru dengan test yang benar-benar terpisah.”

## Tanya jawab singkat

- **Kenapa accuracy baseline tinggi?** Karena mayoritas test berlabel positif dan baseline selalu memilih positif.
- **Kenapa pakai macro F1?** Karena setiap kelas mendapat bobot sama; kelas kecil tidak tertutup oleh kelas positif.
- **Apakah oversampling dilakukan sebelum split?** Tidak. Ia harus berada di Pipeline dan hanya diterapkan pada fold train.
- **Kenapa dua confusion matrix?** Slide 10 dan hitungan manual membahas model awal; slide 11 adalah matrix lanjutan setelah tuning dengan catatan konfigurasi RF berbeda.
- **Apakah terbukti tidak ada time drift?** Tidak. Hasil split waktu hanya indikasi untuk dataset ini.
- **Apakah berlaku untuk aplikasi lain?** Belum diketahui; data hanya berasal dari Threads.

