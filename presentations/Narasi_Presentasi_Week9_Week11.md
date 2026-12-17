# Naskah Narasi Presentasi Week 9 & Week 11

Naskah ini membantu presenter menjelaskan alasan, hubungan, dan makna hasil—bukan membaca ulang teks slide. Gunakan dengan bahasa sendiri. Estimasi: Week 9 sekitar 8 menit; Week 11 sekitar 10–12 menit.

## Pembuka bersama

“Dua presentasi ini menceritakan satu proses. Pertama, bagaimana ulasan pengguna diubah menjadi dataset yang bisa dibaca model. Kedua, bagaimana model belajar dari dataset itu dan bagaimana kita memeriksa apakah skornya dapat dipercaya. Jadi, angka akhir tidak berdiri sendiri: angka itu dipengaruhi label, cara membersihkan teks, dan cara menguji model.”

# Week 9 — Dari ulasan menjadi dataset

## Slide 1–4 · Mengapa data perlu disiapkan?

“Bayangkan kita ingin mengetahui pengalaman pengguna Threads dari 20.000 komentar. Membaca satu per satu akan lama dan penilaiannya bisa tidak konsisten. Karena itu kami menyiapkan data agar model bisa mencari pola secara sistematis.

Kami memilih Threads karena beberapa dari kami memang sering buka aplikasinya buat lihat obrolan yang lagi ramai. Kami jadi penasaran, pengguna lain juga nyaman memakainya atau malah punya keluhan. Ulasan diambil dari Google Play, APP_ID com.instagram.barcelona, dalam bahasa dan negara Indonesia, pada 16 Desember 2026. Dari ulasan awal, 15.161 berlabel positif, 3.635 negatif, dan 1.204 netral. Grafik memperlihatkan bahwa kelas positif jauh lebih besar daripada netral.

Label dibuat dari bintang: satu-dua negatif, tiga netral, empat-lima positif. Ini membantu menyediakan label untuk belajar, tetapi rating bukan kebenaran mutlak tentang isi teks. Orang bisa memberi rating yang kurang selaras dengan kalimatnya. Jadi sejak awal kita tahu bahwa model belajar dari label yang mungkin bising.”

Transisi: “Sesudah mengetahui bentuk data dan batas labelnya, kami membersihkan teks tanpa mengubah makna yang penting.”

## Slide 5–7 · Cleaning sebagai urutan, bukan penghapusan acak

“Cleaning dilakukan berurutan: hapus HTML dan URL, ubah ke huruf kecil, pertahankan huruf, lalu rapikan spasi. Urutan ini penting. URL dikenali melalui simbol seperti titik dua dan garis miring; jika simbol dibuang dulu, potongan alamat bisa tertinggal. Lowercase dilakukan sebelum pencocokan kamus agar bentuk seperti GK dan gk diperlakukan sama.

[Klik tombol langkah berikutnya.] Perhatikan satu ulasan asli berubah tahap demi tahap. Pada contoh ini tidak ada URL atau HTML, sehingga bagian tersebut tidak mengubah tampilannya. Pemeriksaan seluruh data juga menemukan nol teks dengan pola URL atau HTML. Nama pengguna dan kolom identitas dibuang, walaupun teks ulasan sendiri masih mungkin mengandung informasi pribadi.”

## Slide 8–12 · Menormalkan bahasa, menjaga makna

“Pengguna menulis kata yang sama dengan variasi berbeda. Kami melihat kosakata yang benar-benar muncul lalu membuat kamus sendiri. Contohnya gak, ga, dan gk diseragamkan menjadi tidak; huruf yang berulang dipadatkan sebelum kamus dipakai. Ini mengurangi variasi yang tidak perlu, tetapi kamus hanya menangani kata yang kami masukkan. Typo baru bisa lolos.

Hal terpenting adalah negasi. [Klik tombol negasi.] Jika kata tidak dihapus dari tidak bagus, maknanya berubah menjadi bagus. Karena itu tidak, bukan, belum, dan beberapa negasi lain dipertahankan. Sebanyak 2.627 ulasan terdeteksi mengandung negasi yang diperiksa.

Kami mencoba stemming Sastrawi pada contoh seperti pengaturan menjadi atur, tetapi tidak mengaktifkannya pada dataset akhir. Alasannya menjaga bentuk kata dan menghemat waktu. Ini keputusan metode, bukan klaim bahwa tanpa stemming terbukti menghasilkan skor lebih baik; kami tidak membandingkan kedua pilihan lewat eksperimen.”

## Slide 13–19 · Hasil dan apa yang dipelajari

“Contoh ulasan diikuti dari teks mentah sampai clean_text. Kita dapat melihat kata slang yang dikenal berubah, negasi tetap ada, dan typo yang tidak tercakup kamus masih mungkin tertinggal.

Dari 20.000 ulasan awal, 11.449 tersisa setelah teks kosong dan duplikat clean_text dibuang. Jadi 8.551 baris dihapus secara gabungan. Notebook tidak mencatat jumlah kosong dan duplikat secara terpisah, maka kita tidak membagi angka itu tanpa bukti. Setelah penyaringan, kelas positif tetap terbesar: 7.289, disusul 3.260 negatif dan 900 netral.

Teks lalu diubah menjadi angka. Bag of Words menghitung kemunculan kata; TF-IDF memberi bobot pada kata berdasarkan kemunculan di ulasan dan kelangkaannya di kumpulan data. Bigram membantu mempertahankan frasa seperti tidak bagus. Keputusan label, cleaning, kamus, stopwords, stemming, dan parameter fitur dirangkum supaya proses dapat diulang.

Jadi keluaran Week 9 bukan sekadar teks yang lebih rapi. Kita sekarang punya dataset dengan aturan yang diketahui, siap dipakai di Week 11. Namun label berasal dari bintang, kelas tetap tidak seimbang, dan satu aplikasi saja belum mewakili semua pengguna aplikasi.”

Transisi: “Dataset sudah siap. Berikutnya kita uji apakah model benar-benar belajar membedakan sentimen, terutama kelas yang jumlahnya sedikit.”

# Week 11 — Dari skor ke bukti

## Slide 1–4 · Pembanding sebelum model

“Di Week 11 pertanyaannya bukan sekadar model mana yang menang, tetapi apakah skor itu adil untuk semua kelas. Kami mempertahankan tiga kelas karena DROP_NEUTRAL bernilai False. Data dibagi secara stratifikasi: 9.159 train dan 2.290 test. TF-IDF dipelajari dari train, supaya test tidak ikut membentuk fitur.

Sebelum model, kami memakai baseline: selalu menebak kelas terbanyak, positif. Baseline mendapat accuracy 0,637, tetapi macro F1 hanya 0,259 karena tidak mengenali negatif dan netral. Ini contoh nyata accuracy yang tampak lumayan akibat kelas positif mendominasi. Macro F1 memberi bobot setara ke setiap kelas sehingga kegagalan pada kelas kecil terlihat.”

## Slide 5–9 · Lima model, hasil yang menjawab pertanyaan berbeda

“Kami membandingkan lima pendekatan. KNN melihat tetangga yang mirip; SVM mencari batas pemisah; Naive Bayes menghitung peluang kata; Decision Tree membuat keputusan bertahap; Random Forest menggabungkan banyak pohon. GridSearchCV mencoba parameter menggunakan macro F1 pada lima fold train, dengan TF-IDF di dalam Pipeline.

Pada contoh ulasan, SVM awal berhasil mengenali keluhan negatif. Demo KNN memilih positif karena tetangga yang ditampilkan positif. Ini menunjukkan intuisi voting dan kemungkinan salah. Demo jarak memakai Euclidean, sedangkan model KNN eksperimen memakai cosine, jadi ini ilustrasi konsep, bukan rekonstruksi prediksi persis.

Setelah tuning, SVM memiliki macro F1 test tertinggi, 0,604. Naive Bayes memiliki accuracy tertinggi, 0,799, tetapi macro F1 0,572. Jadi ‘paling akurat’ belum tentu ‘paling seimbang’. Recall netral masih rendah pada semua model.”

## Slide 10–14 · Membaca kesalahan dan risiko model

“Confusion matrix menunjukkan label yang benar dan yang tertukar. Slide 10 dan hitungan manual memakai model awal sebelum tuning. Slide 11 berasal dari evaluasi lanjutan Pertemuan 12; Random Forest di sana memakai 100 pohon, sedangkan Week 11 memakai 200. Sebutkan perbedaan ini agar audiens tidak mengira semua angka berasal dari konfigurasi identik.

Untuk SVM awal, kelas negatif punya TP 473, FP 176, dan FN 179. Dari sini precision 0,729, recall 0,725, dan F1 0,727. Macro F1 merata-ratakan F1 ketiga kelas; karena F1 netral rendah, skor keseluruhan ikut turun.

Tabel nilai C menunjukkan underfitting saat train dan CV sama-sama rendah. Saat C besar, train naik tinggi tetapi CV tertinggal—indikasi overfitting. Untuk imbalance, class_weight memberi macro F1 CV terbaik pada percobaan ini; oversampling tidak otomatis membantu. Oversampling harus hanya terjadi di bagian train pada tiap fold, supaya salinan ulasan tidak bocor ke validasi atau test.”

## Slide 15–18 · Kestabilan dan kepercayaan skor

“Cross-validation diulang 15 kali, dari lima fold dan tiga ulangan. SVM memperoleh macro F1 0,595 dengan standar deviasi 0,012. Mean menggambarkan skor rata-rata; std menunjukkan variasi antar-fold, bukan janji untuk data baru. Skor CV dan test berdekatan pada eksperimen ini, tetapi itu belum membuktikan generalisasi ke semua kondisi.

Friedman menguji perbedaan keseluruhan; Wilcoxon membandingkan pasangan; Holm mengoreksi banyak perbandingan. Pada macro F1, notebook menemukan perbedaan antarmodel dan model-model mengungguli baseline. Untuk accuracy, SVM dan KNN tidak terbukti berbeda signifikan. Tidak signifikan berarti bukti belum cukup untuk membedakan, bukan berarti keduanya pasti sama.

Pemeriksaan trust menemukan tidak ada teks identik di train dan test. Test hanya berisi 180 ulasan netral, jadi beberapa prediksi dapat mengubah recall kelas itu. Split waktu mendapat macro F1 0,567, dekat dengan CV acak 0,569. Ini indikasi pada data ini, bukan bukti bahwa time drift tidak ada.”

## Slide 19–21 · Kesimpulan yang jujur

“Label bintang bisa keliru, data hanya dari Threads, dan fold CV saling tumpang tindih sehingga uji statistik perlu dibaca hati-hati. Notebook juga mengevaluasi test sebelum tuning dan kembali sesudah tuning. Karena itu aturan test hanya sekali di akhir belum sepenuhnya dipenuhi; kita harus menyebutkannya sebagai keterbatasan.

Kami memilih Linear SVM karena macro F1 test dan rata-rata CV-nya tertinggi pada hasil utama. Naive Bayes unggul pada accuracy, tetapi lebih rendah pada macro F1. SVM pun belum menyelesaikan masalah netral: recall netralnya masih rendah. Kesimpulan akhirnya, kelima model mengalahkan baseline pada macro F1, tetapi langkah berikutnya adalah memeriksa ulasan yang salah diprediksi, meninjau kualitas label, dan menguji data baru dengan pemisahan test yang benar-benar terjaga.”

## Cue presentasi interaktif

- Week 9 slide cleaning: klik langkah berikutnya, beri audiens waktu membandingkan teks.
- Week 9 slide negasi: tampilkan bagaimana “tidak bagus” berubah makna jika negasi dibuang.
- Week 11 tabel: gunakan pengurutan macro F1 dan accuracy untuk menunjukkan mengapa peringkat model dapat berubah.
- Week 11 metrik: klik precision, recall, dan F1; tunjukkan bahwa rumus memakai komponen confusion matrix yang sama.
- Jangan membaca semua tabel angka. Pilih satu perbedaan penting, minta audiens melihat pola, lalu jelaskan maknanya.

## Pertanyaan audiens yang mungkin muncul

**Mengapa baseline accuracy 63,7 persen?** Karena mayoritas data test positif dan baseline selalu memilih positif.

**Mengapa macro F1 dipakai?** Karena bobot tiap kelas setara, sehingga kelas positif tidak menutupi kegagalan pada netral atau negatif.

**Apakah oversampling dilakukan sebelum split?** Tidak. Ia ditempatkan dalam Pipeline dan hanya diterapkan pada bagian train di tiap fold.

**Apakah terbukti tidak ada time drift?** Belum. Hasil split waktu hanya satu pemeriksaan dan perlu dianggap indikasi.

**Apakah model ini berlaku untuk aplikasi lain?** Belum diketahui. Dataset hanya berasal dari Threads.

