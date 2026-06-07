'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import api from '@/lib/api';
import { getUser } from '@/lib/auth';

const NAV_ITEMS = [
  { href: '/user',                label: 'Dashboard' },
  { href: '/user/complaints/new', label: 'Buat Laporan', active: true },
  { href: '/user/complaints',     label: 'Laporan Saya' },
  { href: '/user/profile',        label: 'Profil' },
];

export default function NewComplaintPage() {
  const router = useRouter();
  const [user] = useState(() => getUser());
  const [categories, setCategories] = useState([]);
  const [form, setForm] = useState({
    title: '',
    description: '',
    category_id: '',
    address: '',
    latitude: '',
    longitude: '',
  });
  const [images, setImages] = useState([]);
  const [previews, setPreviews] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [locating, setLocating] = useState(false);
  const [showMap, setShowMap] = useState(false);
  const [geocoding, setGeocoding] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const mapRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const markerRef = useRef(null);
  const geocodeTimer = useRef(null);

  const fetchCategories = useCallback(async () => {
    try {
      const res = await api.get('/categories');
      setCategories(res.data?.data || res.data || []);
    } catch (err) {
      console.error(err);
    }
  }, []);

  useEffect(() => {
    const u = getUser();
    if (!u) { router.replace('/login'); return; }
    fetchCategories();
  }, [router, fetchCategories]);

  useEffect(() => {
    if (!showMap) return;

    const initMap = async () => {
      const L = (await import('leaflet')).default;
      await import('leaflet/dist/leaflet.css');
      if (mapInstanceRef.current) return;

      const lat = parseFloat(form.latitude) || -6.4025;
      const lng = parseFloat(form.longitude) || 106.7942;

      const map = L.map(mapRef.current).setView([lat, lng], 13);
      mapInstanceRef.current = map;

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap'
      }).addTo(map);

      const icon = L.icon({
        iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
        iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
        shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
        iconSize: [25, 41],
        iconAnchor: [12, 41],
      });

      if (form.latitude && form.longitude) {
        markerRef.current = L.marker([lat, lng], { icon }).addTo(map);
      }

      map.on('click', (e) => {
        const { lat, lng } = e.latlng;
        setForm(f => ({ ...f, latitude: lat.toString(), longitude: lng.toString() }));
        if (markerRef.current) {
          markerRef.current.setLatLng([lat, lng]);
        } else {
          markerRef.current = L.marker([lat, lng], { icon }).addTo(map);
        }
      });
    };

    initMap();

    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
        markerRef.current = null;
      }
    };
  }, [showMap]);

  const geocodeAddress = useCallback(async (address) => {
    if (!address || address.length < 5) return;
    setGeocoding(true);
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(address)}&format=json&limit=1`,
        { headers: { 'Accept-Language': 'id' } }
      );
      const data = await res.json();
      if (data && data.length > 0) {
        const lat = parseFloat(data[0].lat);
        const lng = parseFloat(data[0].lon);
        setForm(f => ({ ...f, latitude: lat.toString(), longitude: lng.toString() }));

        if (mapInstanceRef.current) {
          const L = (await import('leaflet')).default;
          mapInstanceRef.current.setView([lat, lng], 16);
          const icon = L.icon({
            iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
            iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
            shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
            iconSize: [25, 41], iconAnchor: [12, 41],
          });
          if (markerRef.current) {
            markerRef.current.setLatLng([lat, lng]);
          } else {
            markerRef.current = L.marker([lat, lng], { icon }).addTo(mapInstanceRef.current);
          }
        }
      }
    } catch (err) {
      console.error('Geocode error:', err);
    } finally {
      setGeocoding(false);
    }
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm(f => ({ ...f, [name]: value }));
    setError('');
    if (name === 'address') {
      if (value.length > 0) setShowMap(true);
      clearTimeout(geocodeTimer.current);
      geocodeTimer.current = setTimeout(() => {
        geocodeAddress(value);
      }, 1000);
    }
  };

  const handleImages = (e) => {
    const files = Array.from(e.target.files).slice(0, 5);
    setImages(files);
    setPreviews(files.map(f => URL.createObjectURL(f)));
  };

  const removeImage = (i) => {
    setImages(prev => prev.filter((_, idx) => idx !== i));
    setPreviews(prev => prev.filter((_, idx) => idx !== i));
  };

  const handleGPS = () => {
    if (!navigator.geolocation) { setError('GPS tidak didukung browser ini'); return; }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        setForm(f => ({ ...f, latitude: lat.toString(), longitude: lng.toString() }));
        setLocating(false);

        if (mapInstanceRef.current) {
          const L = (await import('leaflet')).default;
          mapInstanceRef.current.setView([lat, lng], 15);
          const icon = L.icon({
            iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
            iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
            shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
            iconSize: [25, 41], iconAnchor: [12, 41],
          });
          if (markerRef.current) {
            markerRef.current.setLatLng([lat, lng]);
          } else {
            markerRef.current = L.marker([lat, lng], { icon }).addTo(mapInstanceRef.current);
          }
        }
      },
      () => { setError('Gagal mendapatkan lokasi'); setLocating(false); }
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title || !form.description || !form.category_id || !form.address) {
      setError('Semua field wajib diisi');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const formData = new FormData();
      formData.append('title', form.title);
      formData.append('description', form.description);
      formData.append('category_id', form.category_id);
      formData.append('address', form.address);
      if (form.latitude) formData.append('latitude', form.latitude);
      if (form.longitude) formData.append('longitude', form.longitude);
      images.forEach(img => formData.append('images', img));

      await api.post('/complaints', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      router.push('/user');
    } catch (err) {
      setError(err.response?.data?.message || 'Gagal membuat laporan');
    } finally {
      setLoading(false);
    }
  };

  const inputClass = "w-full px-4 py-3 rounded-xl text-sm placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-pink-300 transition-colors";
  const inputStyle = { border: '1px solid #fbcfe8', backgroundColor: '#fdf0f0', color: '#1a1a2e' };
  const labelStyle = { color: '#ec4899' };

  return (
    <div style={{ backgroundColor: '#fdf0f0' }} className="min-h-screen flex">

      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 bg-white border-r flex flex-col transition-transform duration-300 ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'} lg:translate-x-0 lg:static lg:flex`}
        style={{ borderColor: '#fbcfe8' }}>

        <div className="p-6 border-b" style={{ borderColor: '#fbcfe8' }}>
          <h1 style={{ fontFamily: "'Playfair Display', serif", color: '#1a1a2e' }} className="text-2xl font-black">Lapchiww</h1>
          <p className="text-xs mt-1" style={{ color: '#f9a8d4' }}>Platform Pelaporan Warga</p>
        </div>

        <nav className="flex-1 p-4 flex flex-col gap-1">
          {NAV_ITEMS.map(item => (
            <Link key={item.href} href={item.href}
              className="px-4 py-3 rounded-xl text-sm font-medium transition-colors"
              style={item.active
                ? { backgroundColor: '#fce7f3', color: '#ec4899', fontWeight: 600 }
                : { color: '#6b7280' }
              }
              onMouseEnter={e => { if (!item.active) e.currentTarget.style.backgroundColor = '#fdf0f0'; }}
              onMouseLeave={e => { if (!item.active) e.currentTarget.style.backgroundColor = 'transparent'; }}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="p-4 border-t" style={{ borderColor: '#fbcfe8' }}>
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full flex items-center justify-center text-white font-bold text-sm overflow-hidden flex-shrink-0"
              style={{ backgroundColor: '#f472b6' }}>
              {user?.profile_photo ? (
                <img src={`http://localhost:5000${user.profile_photo}`} alt="" className="w-full h-full object-cover" />
              ) : (
                user?.name?.[0]?.toUpperCase() || 'U'
              )}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold truncate" style={{ color: '#1a1a2e' }}>{user?.name || 'User'}</p>
              <p className="text-xs truncate text-gray-400">{user?.email || ''}</p>
            </div>
          </div>
        </div>
      </aside>

      {sidebarOpen && <div className="fixed inset-0 z-30 bg-black/30 lg:hidden" onClick={() => setSidebarOpen(false)} />}

      <main className="flex-1 min-w-0">

        <div className="sticky top-0 z-20 backdrop-blur border-b px-6 py-4 flex items-center gap-3"
          style={{ backgroundColor: 'rgba(253,240,240,0.85)', borderColor: '#fbcfe8' }}>
          <button className="lg:hidden p-2 rounded-xl" style={{ color: '#ec4899' }} onClick={() => setSidebarOpen(true)}>
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>
          <Link href="/user" className="text-sm font-medium transition-colors hover:opacity-70" style={{ color: '#ec4899' }}>
            Kembali
          </Link>
          <span style={{ color: '#fbcfe8' }}>/</span>
          <div>
            <h2 className="font-black text-lg" style={{ fontFamily: "'Playfair Display', serif", color: '#1a1a2e' }}>
              Buat Laporan
            </h2>
          </div>
        </div>

        <div className="p-6 max-w-2xl mx-auto">
          <div className="bg-white rounded-2xl shadow-sm p-6" style={{ border: '1px solid #fbcfe8' }}>

            {error && (
              <div className="mb-5 px-4 py-3 rounded-xl bg-red-50 border border-red-100 text-red-500 text-sm">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="flex flex-col gap-5">

              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold tracking-widest uppercase" style={labelStyle}>Kategori</label>
                <select name="category_id" value={form.category_id} onChange={handleChange} required
                  className={inputClass} style={inputStyle}>
                  <option value="">Pilih kategori...</option>
                  {categories.map(cat => (
                    <option key={cat.id} value={cat.id}>{cat.name}</option>
                  ))}
                </select>
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold tracking-widest uppercase" style={labelStyle}>Judul Laporan</label>
                <input type="text" name="title" value={form.title} onChange={handleChange}
                  placeholder="Contoh: Jalan rusak di depan SDN 01" required
                  className={inputClass} style={inputStyle} />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold tracking-widest uppercase" style={labelStyle}>Deskripsi</label>
                <textarea name="description" value={form.description} onChange={handleChange}
                  placeholder="Jelaskan masalah secara detail..." required rows={4}
                  className={`${inputClass} resize-none`} style={inputStyle} />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold tracking-widest uppercase" style={labelStyle}>
                  Alamat / Lokasi
                  {geocoding && <span className="ml-2 font-normal normal-case text-gray-400">Mencari lokasi...</span>}
                </label>
                <div className="flex gap-2">
                  <input type="text" name="address" value={form.address} onChange={handleChange}
                    placeholder="Contoh: Jl. Margonda Raya No. 100, Depok" required
                    className={`${inputClass} flex-1`} style={inputStyle} />
                  <button type="button" onClick={handleGPS} disabled={locating}
                    className="px-4 py-3 rounded-xl font-semibold text-sm transition-colors disabled:opacity-50 whitespace-nowrap"
                    style={{ backgroundColor: '#fce7f3', color: '#ec4899' }}>
                    {locating ? '...' : 'GPS'}
                  </button>
                </div>

                <button type="button" onClick={() => setShowMap(v => !v)}
                  className="text-xs font-semibold text-left mt-1 transition-opacity hover:opacity-70"
                  style={{ color: '#ec4899' }}>
                  {showMap ? '▲ Tutup peta' : '▼ Lihat/pilih lokasi di peta'}
                </button>

                {showMap && (
                  <div className="mt-2 rounded-xl overflow-hidden" style={{ height: '300px', border: '1px solid #fbcfe8' }}>
                    <div ref={mapRef} style={{ height: '100%', width: '100%' }} />
                  </div>
                )}

                {form.latitude && form.longitude && (
                  <p className="text-xs" style={{ color: '#ec4899' }}>
                    Koordinat: {parseFloat(form.latitude).toFixed(5)}, {parseFloat(form.longitude).toFixed(5)}
                  </p>
                )}
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold tracking-widest uppercase" style={labelStyle}>
                  Foto Pendukung (maks. 5)
                </label>
                <label className="flex flex-col items-center justify-center w-full h-32 rounded-xl cursor-pointer transition-colors"
                  style={{ border: '2px dashed #fbcfe8', backgroundColor: '#fdf0f0' }}
                  onMouseEnter={e => e.currentTarget.style.borderColor = '#ec4899'}
                  onMouseLeave={e => e.currentTarget.style.borderColor = '#fbcfe8'}>
                  <svg className="w-8 h-8 mb-2" fill="none" stroke="#ec4899" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                  </svg>
                  <span className="text-xs text-gray-400">Klik untuk upload foto</span>
                  <input type="file" accept="image/*" multiple onChange={handleImages} className="hidden" />
                </label>
                {previews.length > 0 && (
                  <div className="flex gap-2 flex-wrap mt-2">
                    {previews.map((src, i) => (
                      <div key={i} className="relative w-20 h-20">
                        <img src={src} alt="" className="w-full h-full object-cover rounded-xl" style={{ border: '1px solid #fbcfe8' }} />
                        <button type="button" onClick={() => removeImage(i)}
                          className="absolute -top-1.5 -right-1.5 w-5 h-5 bg-red-400 text-white rounded-full text-xs flex items-center justify-center">
                          ×
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <button type="submit" disabled={loading}
                className="w-full py-3.5 rounded-xl font-semibold text-white transition-opacity disabled:opacity-60 disabled:cursor-not-allowed"
                style={{ background: loading ? '#f9a8d4' : 'linear-gradient(135deg, #f472b6 0%, #ec4899 50%, #db2777 100%)' }}>
                {loading ? (
                  <span className="flex items-center justify-center gap-2">
                    <svg className="animate-spin w-4 h-4" viewBox="0 0 24 24" fill="none">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
                    </svg>
                    Mengirim...
                  </span>
                ) : 'Kirim Laporan'}
              </button>
            </form>
          </div>
        </div>
      </main>
    </div>
  );
}