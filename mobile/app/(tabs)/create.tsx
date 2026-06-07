import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, SafeAreaView, TouchableOpacity, TextInput, ScrollView, Image, Alert, KeyboardAvoidingView, Platform } from 'react-native';
import { Colors } from '../../constants/colors';
import { Ionicons } from '@expo/vector-icons';
import { useRouter, useNavigation } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import * as Location from 'expo-location';
import { WebView } from 'react-native-webview';
import api from '../../scripts/api';

const CATEGORIES = [
  { id: '1', name: 'Lalu Lintas', icon: 'traffic-cone' },
  { id: '2', name: 'Sampah', icon: 'trash-bin' },
  { id: '3', name: 'Lampu Jalan', icon: 'bulb' },
  { id: '4', name: 'Drainase', icon: 'water' },
  { id: '5', name: 'Fasilitas Umum', icon: 'business' },
  { id: '6', name: 'Lainnya', icon: 'ellipsis-horizontal' },
];

export default function CreateReportScreen() {
  const router = useRouter();
  const navigation = useNavigation();

  useEffect(() => {
    navigation.setOptions({ tabBarStyle: { display: 'none' } });
    return () => {
      navigation.setOptions({
        tabBarStyle: { height: 64, backgroundColor: Colors.surface, borderTopColor: Colors.border, display: 'flex' },
      });
    };
  }, [navigation]);

  const [step, setStep] = useState(1);
  const [category, setCategory] = useState(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [location, setLocation] = useState(null);
  const [locationText, setLocationText] = useState('');
  const [photos, setPhotos] = useState([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const renderStep1 = () => (
    <View style={styles.stepContainer}>
      <Text style={styles.stepTitle}>Pilih Kategori</Text>
      <Text style={styles.stepSubtitle}>Pilih jenis permasalahan yang ingin Anda laporkan agar dapat segera ditangani oleh instansi terkait.</Text>
      <View style={styles.grid}>
        {CATEGORIES.map((cat) => {
          const isSelected = category?.id === cat.id;
          return (
            <TouchableOpacity
              key={cat.id}
              style={[styles.categoryCard, isSelected && styles.categoryCardSelected]}
              onPress={() => setCategory(cat)}
            >
              <View style={[styles.iconWrapper, isSelected && styles.iconWrapperSelected]}>
                <Ionicons name={`${cat.icon}-outline`} size={28} color={isSelected ? Colors.primary : Colors.text.primary} />
              </View>
              <Text style={[styles.categoryName, isSelected && styles.categoryNameSelected]}>{cat.name}</Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );

  const renderStep2 = () => (
    <View style={styles.stepContainer}>
      <Text style={styles.stepTitle}>Detail Laporan</Text>
      <Text style={styles.stepSubtitle}>Jelaskan masalah yang Anda temui secara singkat dan jelas.</Text>
      <View style={styles.inputGroup}>
        <Text style={styles.label}>Judul Laporan</Text>
        <TextInput
          style={styles.input}
          placeholder="Contoh: Lampu jalan mati di Jalan Sudirman"
          placeholderTextColor={Colors.text.muted}
          value={title}
          onChangeText={setTitle}
        />
      </View>
      <View style={styles.inputGroup}>
        <Text style={styles.label}>Deskripsi Detail</Text>
        <TextInput
          style={[styles.input, styles.textArea]}
          placeholder="Jelaskan kondisi secara detail, apa yang terjadi, sejak kapan..."
          placeholderTextColor={Colors.text.muted}
          value={description}
          onChangeText={setDescription}
          multiline
          numberOfLines={6}
          textAlignVertical="top"
        />
      </View>
    </View>
  );

  const requestLocation = async () => {
    let { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Izin ditolak', 'Izin akses lokasi dibutuhkan untuk melaporkan.');
      return;
    }
    let loc = await Location.getCurrentPositionAsync({});
    setLocation({
      latitude: loc.coords.latitude,
      longitude: loc.coords.longitude,
      latitudeDelta: 0.01,
      longitudeDelta: 0.01,
    });
  };

  const searchAddress = async () => {
    if (!locationText) return;
    try {
      const res = await fetch(`https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(locationText)}&format=json&limit=1`);
      const data = await res.json();
      if (data.length > 0) {
        setLocation({
          latitude: parseFloat(data[0].lat),
          longitude: parseFloat(data[0].lon),
          latitudeDelta: 0.01,
          longitudeDelta: 0.01,
        });
      } else {
        Alert.alert('Tidak ditemukan', 'Alamat tidak ditemukan, coba kata kunci lain.');
      }
    } catch (e) {
      Alert.alert('Error', 'Gagal mencari alamat.');
    }
  };

  const renderStep3 = () => (
    <View style={styles.stepContainer}>
      <Text style={styles.stepTitle}>Lokasi Kejadian</Text>
      <Text style={styles.stepSubtitle}>Tentukan lokasi pasti agar petugas mudah menemukannya.</Text>

      <View style={styles.inputGroup}>
        <Text style={styles.label}>Cari Alamat</Text>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <TextInput
            style={[styles.input, { flex: 1 }]}
            placeholder="Ketik alamat, nama jalan, tempat..."
            placeholderTextColor={Colors.text.muted}
            value={locationText}
            onChangeText={setLocationText}
            onSubmitEditing={searchAddress}
            returnKeyType="search"
          />
          <TouchableOpacity
            onPress={searchAddress}
            style={{ backgroundColor: Colors.primary, width: 50, borderRadius: 12, justifyContent: 'center', alignItems: 'center' }}
          >
            <Ionicons name="search" size={20} color="#fff" />
          </TouchableOpacity>
        </View>
      </View>

      <TouchableOpacity style={styles.gpsButton} onPress={requestLocation}>
        <Ionicons name="navigate" size={20} color={Colors.text.inverse} />
        <Text style={styles.gpsButtonText}>Gunakan Lokasi Saat Ini</Text>
      </TouchableOpacity>

      <View style={styles.mapContainer}>
        {location ? (
          <WebView
            style={styles.map}
            originWhitelist={['*']}
            source={{ html: `
              <!DOCTYPE html>
              <html>
              <head>
                <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
                <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
                <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
                <style>body { margin: 0; padding: 0; } #map { height: 100vh; width: 100vw; }</style>
              </head>
              <body>
                <div id="map"></div>
                <script>
                  var map = L.map('map', { zoomControl: false, attributionControl: false })
                    .setView([${location.latitude}, ${location.longitude}], 15);
                  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19 }).addTo(map);
                  var marker = L.marker([${location.latitude}, ${location.longitude}], { draggable: true }).addTo(map);
                  marker.on('dragend', function(e) {
                    var p = marker.getLatLng();
                    window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'MARKER_DRAGGED', latitude: p.lat, longitude: p.lng }));
                  });
                  map.on('click', function(e) {
                    marker.setLatLng(e.latlng);
                    window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'MAP_CLICKED', latitude: e.latlng.lat, longitude: e.latlng.lng }));
                  });
                </script>
              </body>
              </html>
            ` }}
            onMessage={(event) => {
              try {
                const data = JSON.parse(event.nativeEvent.data);
                if (data.latitude && data.longitude) {
                  setLocation(prev => ({ ...prev, latitude: data.latitude, longitude: data.longitude }));
                }
              } catch (e) { console.warn(e); }
            }}
          />
        ) : (
          <View style={styles.mapPlaceholder}>
            <Ionicons name="map-outline" size={40} color={Colors.text.muted} />
            <Text style={styles.mapPlaceholderText}>Ketik alamat atau gunakan GPS untuk melihat peta.</Text>
          </View>
        )}
      </View>
    </View>
  );

  const pickImage = async (useCamera = false) => {
    if (photos.length >= 5) {
      Alert.alert('Batas Maksimal', 'Anda hanya dapat mengunggah maksimal 5 foto.');
      return;
    }
    let result;
    if (useCamera) {
      const { status } = await ImagePicker.requestCameraPermissionsAsync();
      if (status !== 'granted') return Alert.alert('Izin ditolak', 'Izin kamera dibutuhkan.');
      result = await ImagePicker.launchCameraAsync({ quality: 0.5 });
    } else {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') return Alert.alert('Izin ditolak', 'Izin galeri dibutuhkan.');
      result = await ImagePicker.launchImageLibraryAsync({ quality: 0.5, allowsMultipleSelection: true });
    }
    if (!result.canceled) {
      const newPhotos = result.assets.map(a => a.uri);
      setPhotos([...photos, ...newPhotos].slice(0, 5));
    }
  };

  const removePhoto = (index) => {
    const updated = [...photos];
    updated.splice(index, 1);
    setPhotos(updated);
  };

  const submitReport = async () => {
    if (!category || !title || !description || photos.length === 0) {
      Alert.alert('Validasi', 'Pastikan semua data (Kategori, Judul, Deskripsi, Foto) sudah terisi.');
      return;
    }

    setIsSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('title', title);
      formData.append('description', description);
      formData.append('category_id', category.id);
      formData.append('address', locationText || 'Tidak disebutkan');

      if (location) {
        formData.append('latitude', location.latitude.toString());
        formData.append('longitude', location.longitude.toString());
      }

      photos.forEach((uri, index) => {
        const filename = uri.split('/').pop();
        const ext = filename.split('.').pop();
        formData.append('images', {
          uri,
          name: filename || `photo_${index}.jpg`,
          type: `image/${ext === 'jpg' ? 'jpeg' : ext}`,
        });
      });

      await api.post('/complaints', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      setIsSubmitting(false);
      Alert.alert('Berhasil', 'Laporan Anda telah berhasil dikirim.', [
        { text: 'OK', onPress: () => router.replace('/(tabs)') }
      ]);
    } catch (error) {
      setIsSubmitting(false);
      console.log('Submit error:', error.response?.data || error.message);
      Alert.alert('Gagal', error.response?.data?.message || 'Terjadi kesalahan saat mengirim laporan.');
    }
  };

  const renderStep4 = () => (
    <View style={styles.stepContainer}>
      <Text style={styles.stepTitle}>Lampiran Foto</Text>
      <Text style={styles.stepSubtitle}>Tambahkan bukti foto (Maksimal 5 foto).</Text>
      <View style={styles.photoActions}>
        <TouchableOpacity style={styles.photoButton} onPress={() => pickImage(true)}>
          <Ionicons name="camera-outline" size={24} color={Colors.primary} />
          <Text style={styles.photoButtonText}>Kamera</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.photoButton} onPress={() => pickImage(false)}>
          <Ionicons name="images-outline" size={24} color={Colors.primary} />
          <Text style={styles.photoButtonText}>Galeri</Text>
        </TouchableOpacity>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.photoPreviewContainer}>
        {photos.map((uri, idx) => (
          <View key={idx} style={styles.photoWrapper}>
            <Image source={{ uri }} style={styles.photoPreview} />
            <TouchableOpacity style={styles.removePhotoBtn} onPress={() => removePhoto(idx)}>
              <Ionicons name="close-circle" size={24} color={Colors.error.main} />
            </TouchableOpacity>
          </View>
        ))}
        {photos.length === 0 && (
          <View style={styles.emptyPhoto}>
            <Text style={styles.emptyPhotoText}>Belum ada foto</Text>
          </View>
        )}
      </ScrollView>
    </View>
  );

  const handleNext = () => {
    if (step === 1 && !category) return Alert.alert('Perhatian', 'Pilih kategori terlebih dahulu');
    if (step === 2 && (!title || !description)) return Alert.alert('Perhatian', 'Judul dan Deskripsi harus diisi');
    if (step === 3 && !location) return Alert.alert('Perhatian', 'Mohon tentukan lokasi');
    if (step < 4) setStep(step + 1);
    else submitReport();
  };

  const progress = (step / 4) * 100;

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => step > 1 ? setStep(step - 1) : router.back()}>
          <Ionicons name="arrow-back" size={24} color={Colors.primary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Buat Laporan</Text>
        <View style={{ width: 24 }} />
      </View>

      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.scrollContent}>
          <View style={styles.progressHeader}>
            <Text style={styles.stepIndicator}>Step {step} of 4</Text>
            <Text style={styles.progressText}>{progress}% Selesai</Text>
          </View>
          <View style={styles.progressBarBg}>
            <View style={[styles.progressBarFill, { width: `${progress}%` }]} />
          </View>
          {step === 1 && renderStep1()}
          {step === 2 && renderStep2()}
          {step === 3 && renderStep3()}
          {step === 4 && renderStep4()}
        </ScrollView>
      </KeyboardAvoidingView>

      <View style={styles.footer}>
        <TouchableOpacity style={styles.nextButton} onPress={handleNext} disabled={isSubmitting}>
          <Text style={styles.nextButtonText}>
            {isSubmitting ? 'Mengirim...' : (step === 4 ? 'Kirim Laporan' : 'Lanjut ke Detail')}
          </Text>
          {!isSubmitting && <Ionicons name="arrow-forward" size={20} color={Colors.text.inverse} style={{ marginLeft: 8 }} />}
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingTop: 16, paddingBottom: 16 },
  headerTitle: { fontFamily: 'PlayfairDisplay_700Bold', fontSize: 20, color: Colors.text.primary },
  scrollContent: { padding: 24, paddingBottom: 40 },
  progressHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  stepIndicator: { fontSize: 14, color: Colors.primary, fontWeight: '700' },
  progressText: { fontSize: 12, color: Colors.text.muted },
  progressBarBg: { height: 6, backgroundColor: '#e2e8f0', borderRadius: 3, marginBottom: 32 },
  progressBarFill: { height: 6, backgroundColor: Colors.primary, borderRadius: 3 },
  stepContainer: { flex: 1 },
  stepTitle: { fontFamily: 'PlayfairDisplay_700Bold', fontSize: 28, color: Colors.text.primary, marginBottom: 8 },
  stepSubtitle: { fontSize: 14, color: Colors.text.muted, lineHeight: 22, marginBottom: 24 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  categoryCard: { width: '48%', backgroundColor: Colors.surface, borderRadius: 16, padding: 20, alignItems: 'center', marginBottom: 16, borderWidth: 2, borderColor: 'transparent', elevation: 2 },
  categoryCardSelected: { borderColor: Colors.primary, backgroundColor: '#fdf2f8' },
  iconWrapper: { width: 56, height: 56, borderRadius: 28, backgroundColor: '#f1f5f9', justifyContent: 'center', alignItems: 'center', marginBottom: 12 },
  iconWrapperSelected: { backgroundColor: '#fbcfe8' },
  categoryName: { fontSize: 14, color: Colors.text.primary, textAlign: 'center', fontWeight: '500' },
  categoryNameSelected: { color: Colors.primary, fontWeight: '700' },
  inputGroup: { marginBottom: 20 },
  label: { fontSize: 14, color: Colors.text.primary, fontWeight: '500', marginBottom: 8 },
  input: { backgroundColor: Colors.inputBackground, borderWidth: 1, borderColor: Colors.inputBorder, borderRadius: 12, paddingHorizontal: 16, height: 50, fontSize: 16, color: Colors.text.primary },
  textArea: { height: 120, paddingTop: 16 },
  gpsButton: { backgroundColor: Colors.primary, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', padding: 12, borderRadius: 12, marginBottom: 16 },
  gpsButtonText: { color: Colors.text.inverse, fontSize: 14, fontWeight: 'bold', marginLeft: 8 },
  mapContainer: { height: 200, borderRadius: 12, overflow: 'hidden', marginBottom: 20, backgroundColor: Colors.surface },
  map: { width: '100%', height: '100%' },
  mapPlaceholder: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: Colors.inputBackground },
  mapPlaceholderText: { color: Colors.text.muted, marginTop: 8, fontSize: 12 },
  photoActions: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 20 },
  photoButton: { flex: 1, backgroundColor: '#fdf2f8', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', padding: 16, borderRadius: 12, marginHorizontal: 4, borderWidth: 1, borderColor: '#fbcfe8' },
  photoButtonText: { color: Colors.primary, fontSize: 16, fontWeight: 'bold', marginLeft: 8 },
  photoPreviewContainer: { marginTop: 16, minHeight: 120 },
  photoWrapper: { marginRight: 12, position: 'relative' },
  photoPreview: { width: 100, height: 100, borderRadius: 12 },
  removePhotoBtn: { position: 'absolute', top: -8, right: -8, backgroundColor: Colors.surface, borderRadius: 12 },
  emptyPhoto: { width: 100, height: 100, borderRadius: 12, backgroundColor: Colors.inputBackground, justifyContent: 'center', alignItems: 'center', borderWidth: 1, borderColor: Colors.border, borderStyle: 'dashed' },
  emptyPhotoText: { color: Colors.text.muted, fontSize: 12 },
  footer: { padding: 24, backgroundColor: Colors.surface, borderTopWidth: 1, borderTopColor: Colors.border },
  nextButton: { backgroundColor: Colors.primary, height: 54, borderRadius: 12, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', elevation: 4 },
  nextButtonText: { color: Colors.text.inverse, fontSize: 16, fontWeight: 'bold' },
});