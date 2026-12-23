# Morfologi Lab

Aplikasi web Pengolahan Citra Digital (PCD) dengan fokus morfologi citra untuk NPM berakhiran 2. Dibangun menggunakan HTML, CSS, JavaScript, dan Canvas API. Pemrosesan berlangsung di browser tanpa backend.

## Fitur
- Konversi warna: grayscale, biner, kanal HSV dan YCbCr.
- Operasi piksel: aritmetika, logika, intensitas, dan thresholding.
- Histogram: grayscale, RGB, normalisasi, matching, dan stretching.
- Transformasi geometri: translasi, rotasi, scaling, dan flipping.
- Morfologi: erosion, dilation, opening, dan closing.
- Pemampatan: JPEG, simulasi DCT dan kuantisasi, RLE, dan Huffman.

## Morfologi
Citra dikonversi menjadi mask biner terlebih dahulu. Structuring element berbentuk Square dengan pilihan ukuran 3×3, 5×5, atau 7×7 diterapkan pada mask. Mode perbandingan menampilkan keempat operasi menggunakan input dan parameter yang sama beserta jumlah piksel objek yang bertambah atau hilang.

## Menjalankan
Buka `index.html` lewat browser atau gunakan Live Server. Pengujian algoritma dapat dijalankan dengan `node test.js` (opsional).
