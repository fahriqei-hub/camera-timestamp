import React, { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  SafeAreaView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { CameraView, useCameraPermissions } from "expo-camera";
import * as Location from "expo-location";
import * as MediaLibrary from "expo-media-library/legacy";
import { captureRef } from "react-native-view-shot";
import { Ionicons } from "@expo/vector-icons";

interface WeatherInfo {
  temperature: number;
  weatherLabel: string;
  iconName: keyof typeof Ionicons.glyphMap;
}

function mapWeather(code: number): {
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
} {
  if (code === 0) return { label: "Cerah", icon: "sunny" };
  if ([1, 2].includes(code))
    return { label: "Cerah Berawan", icon: "partly-sunny" };
  if (code === 3) return { label: "Berawan", icon: "cloudy" };
  if ([45, 48].includes(code)) return { label: "Berkabut", icon: "cloud" };
  if ([51, 53, 55, 56, 57].includes(code))
    return { label: "Gerimis", icon: "rainy-outline" };
  if ([61, 63, 65, 66, 67, 80, 81, 82].includes(code))
    return { label: "Hujan", icon: "rainy" };
  if ([71, 73, 75, 77, 85, 86].includes(code))
    return { label: "Salju", icon: "snow" };
  if ([95, 96, 99].includes(code))
    return { label: "Badai Petir", icon: "thunderstorm" };
  return { label: "Tidak Diketahui", icon: "cloud-offline" };
}

function formatTimeOnly(date: Date): string {
  return new Intl.DateTimeFormat("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  })
    .format(date)
    .replace(/\./g, ":");
}

function formatDateOnly(date: Date): string {
  return new Intl.DateTimeFormat("id-ID", {
    weekday: "long",
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
}

export default function App() {
  const cameraRef = useRef<CameraView | null>(null);
  const stampedPhotoRef = useRef<View | null>(null);

  const [cameraPermission, requestCameraPermission] = useCameraPermissions();

  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [capturedAt, setCapturedAt] = useState<Date>(new Date());
  const [locationText, setLocationText] =
    useState<string>("Mencari lokasi...");
  const [coordsText, setCoordsText] = useState<string>("");
  const [weather, setWeather] = useState<WeatherInfo | null>(null);
  const [loadingMeta, setLoadingMeta] = useState<boolean>(true);
  const [saving, setSaving] = useState<boolean>(false);
  const [facing, setFacing] = useState<"back" | "front">("back");
  const [flash, setFlash] = useState<"off" | "on">("off");

  const fetchLocationAndWeather = async () => {
    setLoadingMeta(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") {
        setLocationText("Izin lokasi ditolak");
        setLoadingMeta(false);
        return;
      }

      const pos = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
      const { latitude, longitude } = pos.coords;
      setCoordsText(`${latitude.toFixed(5)}°, ${longitude.toFixed(5)}°`);

      const places = await Location.reverseGeocodeAsync({
        latitude,
        longitude,
      });
      if (places.length > 0) {
        const p = places[0];
        const parts = [p.street, p.district || p.subregion, p.city || p.region]
          .filter(Boolean)
          .slice(0, 3);
        setLocationText(parts.join(", ") || "Lokasi Terdeteksi");
      } else {
        setLocationText("Lokasi Terdeteksi");
      }

      const url = `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,weather_code&timezone=auto`;
      const res = await fetch(url);
      const data = await res.json();

      if (data?.current) {
        const mapped = mapWeather(data.current.weather_code);
        setWeather({
          temperature: Math.round(data.current.temperature_2m),
          weatherLabel: mapped.label,
          iconName: mapped.icon,
        });
      }
    } catch (err) {
      console.error(err);
      setLocationText("Gagal memuat lokasi");
    } finally {
      setLoadingMeta(false);
    }
  };

  useEffect(() => {
    fetchLocationAndWeather();
    const timer = setInterval(() => {
      if (!photoUri) {
        setCapturedAt(new Date());
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [photoUri]);

  const handleTakePhoto = async () => {
    if (!cameraRef.current) return;
    try {
      setCapturedAt(new Date());
      const picture = await cameraRef.current.takePictureAsync({
        quality: 0.9,
        skipProcessing: false,
      });
      if (picture?.uri) {
        setPhotoUri(picture.uri);
      }
    } catch (e) {
      Alert.alert("Error", "Gagal mengambil foto.");
    }
  };

  const handleSaveStampedPhoto = async () => {
    if (!stampedPhotoRef.current) return;
    try {
      setSaving(true);
      try {
        const res = await MediaLibrary.requestPermissionsAsync(true);
        if (!res.granted) {
          Alert.alert(
            "Izin Diperlukan",
            "Izinkan akses galeri untuk menyimpan foto."
          );
          return;
        }
      } catch (permErr) {
        console.warn("Skip permission check:", permErr);
      }

      const uri = await captureRef(stampedPhotoRef, {
        format: "jpg",
        quality: 0.95,
      });

      await MediaLibrary.saveToLibraryAsync(uri);
      Alert.alert("Tersimpan", "Foto berhasil disimpan ke galeri.");
    } catch (e) {
      console.error(e);
      Alert.alert("Error", "Gagal menyimpan foto ke galeri.");
    } finally {
      setSaving(false);
    }
  };

  // Komponen Watermark Modern (dipakai di live preview & hasil foto)
  const renderStampOverlay = (isLive: boolean) => (
    <View style={styles.stampCard}>
      {/* Bagian Atas: Jam Besar & Cuaca */}
      <View style={styles.stampHeader}>
        <View>
          <View style={styles.timeRow}>
            <Text style={styles.stampTimeBig}>
              {formatTimeOnly(capturedAt)}
            </Text>
            {isLive && (
              <View style={styles.liveBadge}>
                <View style={styles.liveDot} />
                <Text style={styles.liveText}>LIVE</Text>
              </View>
            )}
          </View>
          <Text style={styles.stampDate}>{formatDateOnly(capturedAt)}</Text>
        </View>

        <View style={styles.weatherBox}>
          {loadingMeta && !weather ? (
            <ActivityIndicator size="small" color="#38bdf8" />
          ) : weather ? (
            <>
              <View style={styles.weatherTempRow}>
                <Ionicons name={weather.iconName} size={20} color="#fbbf24" />
                <Text style={styles.weatherTemp}>{weather.temperature}°C</Text>
              </View>
              <Text style={styles.weatherDesc}>{weather.weatherLabel}</Text>
            </>
          ) : (
            <Text style={styles.weatherDesc}>Cuaca N/A</Text>
          )}
        </View>
      </View>

      {/* Garis Pemisah */}
      <View style={styles.divider} />

      {/* Bagian Bawah: Alamat & Koordinat GPS */}
      <View style={styles.locationRow}>
        <Ionicons
          name="location"
          size={16}
          color="#38bdf8"
          style={styles.locIcon}
        />
        <View style={styles.locTextGroup}>
          <Text style={styles.stampLocation} numberOfLines={2}>
            {locationText}
          </Text>
          {!!coordsText && (
            <Text style={styles.stampCoords}>GPS: {coordsText}</Text>
          )}
        </View>
      </View>
    </View>
  );

  if (!cameraPermission) {
    return (
      <View style={styles.center}>
        <StatusBar barStyle="light-content" backgroundColor="#090d16" />
        <ActivityIndicator size="large" color="#38bdf8" />
      </View>
    );
  }

  if (!cameraPermission.granted) {
    return (
      <View style={styles.center}>
        <StatusBar barStyle="light-content" backgroundColor="#090d16" />
        <View style={styles.permIconCircle}>
          <Ionicons name="camera" size={40} color="#38bdf8" />
        </View>
        <Text style={styles.permTitle}>Akses Kamera Diperlukan</Text>
        <Text style={styles.permText}>
          Izinkan aplikasi menggunakan kamera untuk mengambil foto dengan cap
          waktu, lokasi, dan cuaca otomatis.
        </Text>
        <TouchableOpacity
          style={styles.primaryBtn}
          onPress={requestCameraPermission}
        >
          <Text style={styles.primaryBtnText}>Izinkan Kamera</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#000" />

      {!photoUri ? (
        <View style={styles.cameraWrapper}>
          {/* Viewport Kamera */}
          <View style={styles.cameraContainer}>
            <CameraView
              ref={cameraRef}
              style={StyleSheet.absoluteFill}
              facing={facing}
              flash={flash}
            />

            <View style={styles.cameraOverlay}>
              {/* Top Bar Minimalis */}
              <View style={styles.topBar}>
                <TouchableOpacity
                  style={styles.glassIconBtn}
                  onPress={() =>
                    setFlash((prev) => (prev === "off" ? "on" : "off"))
                  }
                >
                  <Ionicons
                    name={flash === "on" ? "flash" : "flash-off"}
                    size={20}
                    color={flash === "on" ? "#fbbf24" : "#fff"}
                  />
                </TouchableOpacity>

                <View style={styles.gpsStatusPill}>
                  <Ionicons
                    name={loadingMeta ? "sync" : "navigate"}
                    size={13}
                    color="#38bdf8"
                  />
                  <Text style={styles.gpsStatusText}>
                    {loadingMeta ? "Memperbarui GPS..." : "GPS Aktif"}
                  </Text>
                </View>
              </View>

              {/* Kartu Watermark Live */}
              {renderStampOverlay(true)}
            </View>
          </View>

          {/* Bottom Control Deck */}
          <View style={styles.controlDeck}>
            <TouchableOpacity
              style={styles.deckSideBtn}
              onPress={fetchLocationAndWeather}
              disabled={loadingMeta}
            >
              <Ionicons name="refresh" size={24} color="#f8fafc" />
              <Text style={styles.deckSideLabel}>Refresh</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.shutterOuter}
              onPress={handleTakePhoto}
              activeOpacity={0.75}
            >
              <View style={styles.shutterInner} />
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.deckSideBtn}
              onPress={() =>
                setFacing((prev) => (prev === "back" ? "front" : "back"))
              }
            >
              <Ionicons name="camera-reverse" size={24} color="#f8fafc" />
              <Text style={styles.deckSideLabel}>Balik</Text>
            </TouchableOpacity>
          </View>
        </View>
      ) : (
        <View style={styles.previewContainer}>
          {/* Frame Foto Hasil yang akan di-render */}
          <View
            ref={stampedPhotoRef}
            collapsable={false}
            style={styles.stampedFrame}
          >
            <Image
              source={{ uri: photoUri }}
              style={styles.previewImage}
              resizeMode="cover"
            />
            {renderStampOverlay(false)}
          </View>

          {/* Tombol Aksi Bawah */}
          <View style={styles.actionRow}>
            <TouchableOpacity
              style={[styles.actionBtn, styles.retakeBtn]}
              onPress={() => setPhotoUri(null)}
              disabled={saving}
            >
              <Ionicons name="arrow-undo" size={20} color="#f8fafc" />
              <Text style={styles.actionBtnText}>Foto Ulang</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.actionBtn, styles.saveBtn]}
              onPress={handleSaveStampedPhoto}
              disabled={saving}
            >
              {saving ? (
                <ActivityIndicator size="small" color="#fff" />
              ) : (
                <Ionicons name="download-outline" size={20} color="#fff" />
              )}
              <Text style={styles.actionBtnText}>
                {saving ? "Menyimpan..." : "Simpan Foto"}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#000",
  },
  center: {
    flex: 1,
    backgroundColor: "#090d16",
    alignItems: "center",
    justifyContent: "center",
    padding: 28,
  },
  permIconCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: "rgba(56, 189, 248, 0.12)",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 20,
  },
  permTitle: {
    color: "#f8fafc",
    fontSize: 20,
    fontWeight: "700",
    marginBottom: 8,
  },
  permText: {
    color: "#94a3b8",
    fontSize: 14,
    textAlign: "center",
    lineHeight: 20,
    marginBottom: 24,
  },
  primaryBtn: {
    backgroundColor: "#0284c7",
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: 12,
  },
  primaryBtnText: {
    color: "#fff",
    fontWeight: "700",
    fontSize: 15,
  },
  cameraWrapper: {
    flex: 1,
  },
  cameraContainer: {
    flex: 1,
    borderRadius: 24,
    overflow: "hidden",
    marginHorizontal: 8,
    marginTop: 4,
    position: "relative",
  },
  cameraOverlay: {
    flex: 1,
    justifyContent: "space-between",
    padding: 16,
  },
  topBar: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  glassIconBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(15, 23, 42, 0.55)",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.15)",
  },
  gpsStatusPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "rgba(15, 23, 42, 0.6)",
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.15)",
  },
  gpsStatusText: {
    color: "#e2e8f0",
    fontSize: 12,
    fontWeight: "600",
  },
  stampCard: {
    backgroundColor: "rgba(9, 13, 22, 0.72)",
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.16)",
  },
  stampHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  timeRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  stampTimeBig: {
    color: "#ffffff",
    fontSize: 24,
    fontWeight: "800",
    letterSpacing: 0.5,
  },
  liveBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "rgba(239, 68, 68, 0.22)",
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: "rgba(239, 68, 68, 0.5)",
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: "#ef4444",
  },
  liveText: {
    color: "#fca5a5",
    fontSize: 9,
    fontWeight: "800",
    letterSpacing: 0.6,
  },
  stampDate: {
    color: "#cbd5e1",
    fontSize: 12,
    fontWeight: "500",
    marginTop: 2,
  },
  weatherBox: {
    alignItems: "flex-end",
    backgroundColor: "rgba(255, 255, 255, 0.08)",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 12,
  },
  weatherTempRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  weatherTemp: {
    color: "#ffffff",
    fontSize: 18,
    fontWeight: "700",
  },
  weatherDesc: {
    color: "#7dd3fc",
    fontSize: 11,
    fontWeight: "600",
    marginTop: 1,
  },
  divider: {
    height: 1,
    backgroundColor: "rgba(255, 255, 255, 0.14)",
    marginVertical: 10,
  },
  locationRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
  },
  locIcon: {
    marginTop: 2,
  },
  locTextGroup: {
    flex: 1,
  },
  stampLocation: {
    color: "#f8fafc",
    fontSize: 13,
    fontWeight: "600",
    lineHeight: 18,
  },
  stampCoords: {
    color: "#94a3b8",
    fontSize: 11,
    marginTop: 2,
    fontVariant: ["tabular-nums"],
  },
  controlDeck: {
    height: 118,
    backgroundColor: "#000",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-around",
    paddingHorizontal: 24,
  },
  deckSideBtn: {
    alignItems: "center",
    justifyContent: "center",
    width: 64,
    gap: 4,
  },
  deckSideLabel: {
    color: "#94a3b8",
    fontSize: 11,
    fontWeight: "600",
  },
  shutterOuter: {
    width: 78,
    height: 78,
    borderRadius: 39,
    borderWidth: 4,
    borderColor: "#ffffff",
    alignItems: "center",
    justifyContent: "center",
    padding: 4,
  },
  shutterInner: {
    width: "100%",
    height: "100%",
    borderRadius: 34,
    backgroundColor: "#ffffff",
  },
  previewContainer: {
    flex: 1,
    justifyContent: "space-between",
    padding: 12,
  },
  stampedFrame: {
    flex: 1,
    borderRadius: 20,
    overflow: "hidden",
    justifyContent: "flex-end",
    padding: 14,
    position: "relative",
  },
  previewImage: {
    ...StyleSheet.absoluteFillObject,
    width: "100%",
    height: "100%",
  },
  actionRow: {
    flexDirection: "row",
    gap: 12,
    paddingTop: 14,
    paddingBottom: 4,
  },
  actionBtn: {
    flex: 1,
    flexDirection: "row",
    gap: 8,
    paddingVertical: 15,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  retakeBtn: {
    backgroundColor: "#1e293b",
    borderWidth: 1,
    borderColor: "#334155",
  },
  saveBtn: {
    backgroundColor: "#0284c7",
  },
  actionBtnText: {
    color: "#ffffff",
    fontWeight: "700",
    fontSize: 15,
  },
});