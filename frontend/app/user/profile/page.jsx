'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import api from '@/lib/api';
import { getUser, saveAuth, logout } from '@/lib/auth';

export default function ProfilePage() {
  const router = useRouter();
  const [user, setUser] = useState(() => getUser());
  const [mounted, setMounted] = useState(false);
  const [form, setForm] = useState({ name: '', email: '' });
  const [passForm, setPassForm] = useState({ current_password: '', new_password: '', confirm_password: '' });
  const [loadingProfile, setLoadingProfile] = useState(false);
  const [loadingPass, setLoadingPass] = useState(false);
  const [loadingPhoto, setLoadingPhoto] = useState(false);
  const [successProfile, setSuccessProfile] = useState('');
  const [errorProfile, setErrorProfile] = useState('');
  const [successPass, setSuccessPass] = useState('');
  const [errorPass, setErrorPass] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [photoPreview, setPhotoPreview] = useState(null);
  const [photoFile, setPhotoFile] = useState(null);
  const [successPhoto, setSuccessPhoto] = useState('');
  const [errorPhoto, setErrorPhoto] = useState('');

  const fetchProfile = useCallback(async () => {
    try {
      const res = await api.get('/profile');
      const data = res.data?.data || res.data;
      setForm({ name: data.name || '', email: data.email || '' });
      if (data.profile_photo) {
        setPhotoPreview(`http://localhost:5000${data.profile_photo}`);
        const token = localStorage.getItem('token');
        const updatedUser = { ...getUser(), profile_photo: data.profile_photo };
        saveAuth(token, updatedUser);
        setUser(updatedUser);
      }
    } catch (err) {
      console.error(err);
    }
  }, []);

  useEffect(() => {
    setMounted(true);
    const u = getUser();
    if (!u) { router.replace('/login'); return; }
    Promise.resolve().then(() => fetchProfile());
  }, [router, fetchProfile]);

  const handlePhotoChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setPhotoFile(file);
    setPhotoPreview(URL.createObjectURL(file));
    setSuccessPhoto('');
    setErrorPhoto('');
  };

  const handlePhotoSubmit = async () => {
    if (!photoFile) return;
    setLoadingPhoto(true);
    setErrorPhoto('');
    setSuccessPhoto('');
    try {
      const formData = new FormData();
      formData.append('photo', photoFile);
      const res = await api.put('/profile/photo', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      const token = localStorage.getItem('token');
      const updatedUser = { ...user, profile_photo: res.data.photo_url };
      saveAuth(token, updatedUser);
      setUser(updatedUser);
      setPhotoPreview(`http://localhost:5000${res.data.photo_url}`);
      setPhotoFile(null);
      setSuccessPhoto('Foto profil berhasil diperbarui!');
    } catch (err) {
      setErrorPhoto(err.response?.data?.message || 'Gagal mengupload foto');
    } finally {
      setLoadingPhoto(false);
    }
  };

  const handleProfileSubmit = async (e) => {
    e.preventDefault();
    setLoadingProfile(true);
    setErrorProfile('');
    setSuccessProfile('');
    try {
      await api.put('/profile', { name: form.name, email: form.email });
      const token = localStorage.getItem('token');
      const updatedUser = { ...user, name: form.name, email: form.email };
      saveAuth(token, updatedUser);
      setUser(updatedUser);
      setSuccessProfile('Profil berhasil diperbarui!');
    } catch (err) {
      setErrorProfile(err.response?.data?.message || 'Gagal memperbarui profil');
    } finally {
      setLoadingProfile(false);
    }
  };

  const handlePassSubmit = async (e) => {
    e.preventDefault();
    if (passForm.new_password !== passForm.confirm_password) {
      setErrorPass('Password baru tidak cocok'); return;
    }
    setLoadingPass(true);
    setErrorPass('');
    setSuccessPass('');
    try {
      await api.put('/profile/password', {
        old_password: passForm.current_password,
        new_password: passForm.new_password,
      });
      setSuccessPass('Password berhasil diubah!');
      setPassForm({ current_password: '', new_password: '', confirm_password: '' });
    } catch (err) {
      setErrorPass(err.response?.data?.message || 'Gagal mengubah password');
    } finally {
      setLoadingPass(false);
    }
  };

  const handleLogout = () => {
    logout();
    router.replace('/login');
  };

  const inputClass = "w-full px-4 py-3 rounded-xl text-sm placeholder-gray-400 focus:outline-none transition-colors";
  const inputStyle = { border: '1px solid #fbcfe8', backgroundColor: '#fdf0f0', color: '#1a1a2e' };
  const labelStyle = { color: '#ec4899' };
  const cardStyle = { border: '1px solid #fbcfe8', backgroundColor: '#ffffff' };

  return (
    <div className="min-h-screen flex" style={{ backgroundColor: '#fdf0f0' }}>

      <aside className="hidden lg:flex fixed inset-y-0 left-0 w-64 flex-col bg-white" style={{ borderRight: '1px solid #fbcfe8' }}>
        <div className="p-6" style={{ borderBottom: '1px solid #fbcfe8' }}>
          <h1 style={{ fontFamily: "'Playfair Display', serif", color: '#1a1a2e' }} className="text-2xl font-black">
            Lapchiww
          </h1>
          <p className="text-xs mt-1" style={{ color: '#f9a8d4' }}>Platform Pelaporan Warga</p>
        </div>
        <nav className="flex-1 p-4 flex flex-col gap-1">
          {[
            { href: '/user', label: 'Dashboard' },
            { href: '/user/complaints/new', label: 'Buat Laporan' },
            { href: '/user/complaints', label: 'Laporan Saya' },
            { href: '/user/profile', label: 'Profil', active: true },
          ].map(item => (
            <Link key={item.href} href={item.href}
              className="px-4 py-3 rounded-xl text-sm font-medium transition-colors"
              style={item.active
                ? { backgroundColor: '#fce7f3', color: '#ec4899', fontWeight: 600 }
                : { color: '#6b7280' }
              }>
              {item.label}
            </Link>
          ))}
        </nav>
        <div className="p-4" style={{ borderTop: '1px solid #fbcfe8' }}>
          <button
            onClick={handleLogout}
            className="w-full px-4 py-2.5 rounded-xl text-sm font-medium transition-colors text-left"
            style={{ color: '#f87171' }}
            onMouseEnter={e => e.currentTarget.style.backgroundColor = '#fff5f5'}
            onMouseLeave={e => e.currentTarget.style.backgroundColor = 'transparent'}
          >
            Keluar
          </button>
        </div>
      </aside>

      <main className="flex-1 lg:ml-64 min-w-0">

        <div className="sticky top-0 z-20 backdrop-blur border-b px-6 py-4 flex items-center gap-3"
          style={{ backgroundColor: 'rgba(253,240,240,0.85)', borderColor: '#fbcfe8' }}>
          <Link href="/user" className="text-sm transition-colors" style={{ color: '#ec4899' }}>
            Kembali
          </Link>
          <span style={{ color: '#fbcfe8' }}>/</span>
          <h2 className="font-black text-lg" style={{ color: '#1a1a2e' }}>Profil Saya</h2>
        </div>

        <div className="p-6 max-w-2xl mx-auto flex flex-col gap-5">

          {/* Foto Profil */}
          <div className="rounded-2xl shadow-sm p-6" style={cardStyle}>
            <div className="flex items-center gap-5">
              <div className="relative flex-shrink-0">
                <div className="w-20 h-20 rounded-full overflow-hidden flex items-center justify-center text-white font-black text-2xl"
                  style={{ background: 'linear-gradient(135deg, #f472b6 0%, #ec4899 50%, #db2777 100%)' }}>
                  {photoPreview ? (
                    <img src={photoPreview} alt="Foto profil" className="w-full h-full object-cover" />
                  ) : (
                    mounted ? (user?.name?.[0]?.toUpperCase() || 'U') : 'U'
                  )}
                </div>
                <label className="absolute -bottom-1 -right-1 w-7 h-7 rounded-full flex items-center justify-center cursor-pointer transition-opacity hover:opacity-80 shadow-md"
                  style={{ background: 'linear-gradient(135deg, #f472b6 0%, #ec4899 100%)' }}>
                  <svg className="w-3.5 h-3.5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536M9 13l6.586-6.586a2 2 0 112.828 2.828L11.828 15.828a2 2 0 01-1.414.586H9v-2.414a2 2 0 01.586-1.414z" />
                  </svg>
                  <input type="file" accept="image/*" onChange={handlePhotoChange} className="hidden" />
                </label>
              </div>

              <div className="flex-1 min-w-0">
                <p className="font-black text-lg truncate" style={{ color: '#1a1a2e' }}>
                  {mounted ? user?.name : ''}
                </p>
                <p className="text-sm truncate" style={{ color: '#9ca3af' }}>
                  {mounted ? user?.email : ''}
                </p>
                <p className="text-xs font-semibold mt-1 capitalize" style={{ color: '#ec4899' }}>
                  {mounted ? user?.role : ''}
                </p>
              </div>
            </div>

            {photoFile && (
              <div className="mt-4 flex flex-col gap-2">
                {errorPhoto && <p className="text-xs text-red-500">{errorPhoto}</p>}
                {successPhoto && <p className="text-xs text-green-500">{successPhoto}</p>}
                <div className="flex gap-2">
                  <button
                    onClick={handlePhotoSubmit}
                    disabled={loadingPhoto}
                    className="px-5 py-2 rounded-xl text-white text-sm font-semibold disabled:opacity-50 transition-opacity hover:opacity-90"
                    style={{ background: 'linear-gradient(135deg, #f472b6 0%, #ec4899 100%)' }}
                  >
                    {loadingPhoto ? 'Mengupload...' : 'Simpan Foto'}
                  </button>
                  <button
                    onClick={() => {
                      setPhotoFile(null);
                      setPhotoPreview(user?.profile_photo ? `http://localhost:5000${user.profile_photo}` : null);
                    }}
                    className="px-5 py-2 rounded-xl text-sm font-semibold transition-colors"
                    style={{ border: '1px solid #fbcfe8', color: '#9ca3af', backgroundColor: '#fdf0f0' }}
                  >
                    Batal
                  </button>
                </div>
              </div>
            )}
            {successPhoto && !photoFile && (
              <p className="mt-3 text-xs text-green-500">{successPhoto}</p>
            )}
          </div>

          {/* Edit Profil */}
          <div className="rounded-2xl shadow-sm p-6" style={cardStyle}>
            <h4 className="font-bold mb-4" style={{ color: '#1a1a2e' }}>Edit Profil</h4>

            {errorProfile && (
              <div className="mb-4 px-4 py-3 rounded-xl bg-red-50 border border-red-100 text-red-500 text-sm">
                {errorProfile}
              </div>
            )}
            {successProfile && (
              <div className="mb-4 px-4 py-3 rounded-xl bg-green-50 border border-green-100 text-green-600 text-sm">
                {successProfile}
              </div>
            )}

            <form onSubmit={handleProfileSubmit} className="flex flex-col gap-4">
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold tracking-widest uppercase" style={labelStyle}>
                  Nama Lengkap
                </label>
                <input
                  type="text"
                  value={form.name}
                  onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                  required
                  className={inputClass}
                  style={inputStyle}
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold tracking-widest uppercase" style={labelStyle}>
                  Email
                </label>
                <input
                  type="email"
                  value={form.email}
                  onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
                  required
                  className={inputClass}
                  style={inputStyle}
                />
              </div>
              <button
                type="submit"
                disabled={loadingProfile}
                className="self-start px-6 py-2.5 rounded-xl font-semibold text-white text-sm disabled:opacity-50 transition-opacity hover:opacity-90"
                style={{ background: 'linear-gradient(135deg, #f472b6 0%, #ec4899 50%, #db2777 100%)' }}
              >
                {loadingProfile ? 'Menyimpan...' : 'Simpan Perubahan'}
              </button>
            </form>
          </div>

          {/* Ganti Password */}
          <div className="rounded-2xl shadow-sm p-6" style={cardStyle}>
            <h4 className="font-bold mb-4" style={{ color: '#1a1a2e' }}>Ganti Password</h4>

            {errorPass && (
              <div className="mb-4 px-4 py-3 rounded-xl bg-red-50 border border-red-100 text-red-500 text-sm">
                {errorPass}
              </div>
            )}
            {successPass && (
              <div className="mb-4 px-4 py-3 rounded-xl bg-green-50 border border-green-100 text-green-600 text-sm">
                {successPass}
              </div>
            )}

            <form onSubmit={handlePassSubmit} className="flex flex-col gap-4">
              {[
                { key: 'current_password', label: 'Password Sekarang' },
                { key: 'new_password', label: 'Password Baru' },
                { key: 'confirm_password', label: 'Konfirmasi Password Baru' },
              ].map(({ key, label }) => (
                <div key={key} className="flex flex-col gap-1.5">
                  <label className="text-xs font-semibold tracking-widest uppercase" style={labelStyle}>
                    {label}
                  </label>
                  <input
                    type={showPass ? 'text' : 'password'}
                    value={passForm[key]}
                    onChange={e => setPassForm(f => ({ ...f, [key]: e.target.value }))}
                    required
                    className={inputClass}
                    style={inputStyle}
                  />
                </div>
              ))}
              <label className="flex items-center gap-2 text-xs cursor-pointer" style={{ color: '#9ca3af' }}>
                <input
                  type="checkbox"
                  checked={showPass}
                  onChange={e => setShowPass(e.target.checked)}
                  style={{ accentColor: '#ec4899' }}
                />
                Tampilkan password
              </label>
              <button
                type="submit"
                disabled={loadingPass}
                className="self-start px-6 py-2.5 rounded-xl font-semibold text-white text-sm disabled:opacity-50 transition-opacity hover:opacity-90"
                style={{ background: 'linear-gradient(135deg, #f472b6 0%, #ec4899 50%, #db2777 100%)' }}
              >
                {loadingPass ? 'Menyimpan...' : 'Ganti Password'}
              </button>
            </form>
          </div>

        </div>
      </main>
    </div>
  );
}