# Camera Timestamp, Weather, Location

Aplikasi kamera berbasis Expo & React Native untuk menempelkan informasi **waktu, lokasi, koordinat, temperatur, dan kondisi cuaca** langsung ke dalam hasil foto sebelum disimpan ke galeri. Proyek ini membantu dokumentasi lapangan, laporan survei, atau bukti kunjungan agar konteks tempat dan waktu tidak terpisah dari file gambar.

## Fitur Utama

* Mengambil foto menggunakan `expo-camera` (`CameraView`) dengan opsi ganti kamera depan/belakang dan refresh metadata.
* Mengambil koordinat GPS serta nama lokasi (jalan, kecamatan/distrik, kota/wilayah) melalui `expo-location` dan reverse geocoding.
* Mengambil temperatur dan kondisi cuaca secara gratis (tanpa API key) dari Open-Meteo, lalu memetakannya ke label cuaca Bahasa Indonesia.
* Menampilkan pratinjau overlay badge informasi (`stampCard`) di atas kamera maupun hasil foto.
* Membungkus foto dan badge di dalam `<View ref={stampedPhotoRef}>` lalu menyimpannya sebagai satu gambar utuh ke galeri menggunakan `react-native-view-shot` dan `expo-media-library`.

## Teknologi yang Digunakan

* **Framework & Bahasa:** React Native, Expo, TypeScript (`App.tsx`)
* **Kamera & Media:** `expo-camera`, `react-native-view-shot`, `expo-media-library`
* **Lokasi & Cuaca:** `expo-location`, Open-Meteo Forecast API (tanpa API key)
* **Kontrol Versi & Alur Kerja:** Git, GitHub, Conventional Commits, Feature Branch + Pull Request

## Cara Instalasi & Menjalankan

1. **Kloning repositori**
   ```bash
   git clone [https://github.com/](https://github.com/)<username>/<nama-repo>.git
   cd <nama-repo>
   ```

2. **Instal dependensi proyek**
   ```bash
   npm install
   npx expo install expo-camera expo-location expo-media-library react-native-view-shot
   ```

3. **Pastikan izin plugin di `app.json` (atau `app.config.ts`)**
   Tambahkan konfigurasi plugin `expo-camera`, `expo-location`, dan `expo-media-library` (sesuai izin kamera, lokasi saat digunakan, serta baca/simpan galeri).

4. **Jalankan aplikasi**
   ```bash
   npx expo start
   ```
   * Untuk pengujian izin penuh pada SDK terbaru (terutama Android/penyimpanan galeri), gunakan **Development Build**:
     ```bash
     npx expo run:android
     # atau
     npx expo run:ios
     ```

5. **Catatan konfigurasi tambahan**
   * Akurasi lokasi: `Location.Accuracy.Balanced` lebih cepat di dalam ruangan; ubah ke `Location.Accuracy.High` jika membutuhkan presisi lebih tinggi di luar ruangan.
   * Kustomisasi stamp: posisi dan gaya `<View style={styles.stampCard}>` dapat disesuaikan (misalnya pojok kiri atas/bawah atau transparansi) sesuai kebutuhan laporan.

## Tangkapan Layar / Demo

| Pratinjau Kamera & Metadata | Hasil Foto / Tampilan Aplikasi |
| :---: | :---: |
| <img src="https://github.com/user-attachments/assets/986610eb-3744-4940-896e-5ebace670537" alt="Pratinjau kamera dengan overlay metadata" height="380" /> | <img src="https://github.com/user-attachments/assets/239ed111-1edb-43d2-bfc0-7215d244fa82" alt="Tangkapan layar hasil aplikasi" height="380" /> |




