'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import api from '@/lib/api';
import { getUser, logout } from '@/lib/auth';

const inputClass = "w-full px-4 py-3 rounded-xl text-sm placeholder-gray-400 focus:outline-none transition-colors resize-none";
const inputStyle = { border: '1px solid #fbcfe8', backgroundColor: '#fdf0f0', color: '#1a1a2e' };
const labelStyle = { color: '#ec4899' };
const cardStyle  = { border: '1px solid #fbcfe8', backgroundColor: '#ffffff' };

const NAV_ITEMS = [
  { href: '/super-admin/dashboard',  label: 'Dashboard' },
  { href: '/super-admin/users',      label: 'Manajemen User' },
  { href: '/super-admin/categories', label: 'Manajemen Kategori', active: true },
  { href: '/admin/complaints',       label: 'Kelola Laporan' },
];

function Modal({ children }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(0,0,0,0.35)' }}>
      <div className="w-full max-w-md rounded-2xl shadow-xl overflow-hidden" style={cardStyle}>
        <div className="h-1" style={{ background: 'linear-gradient(90deg, #f472b6, #ec4899, #db2777)' }} />
        <div className="p-6">{children}</div>
      </div>
    </div>
  );
}

export default function SuperAdminCategoriesPage() {
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [mounted, setMounted] = useState(false);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [form, setForm] = useState({ name: '', description: '' });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const fetchCategories = useCallback(async () => {
    try {
      const res = await api.get('/categories');
      setCategories(res.data?.data || res.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    setMounted(true);
    const u = getUser();
    if (!u) { router.replace('/login'); return; }
    if (u.role !== 'super_admin') { router.replace('/login'); return; }
    setUser(u);
    fetchCategories();
  }, [router, fetchCategories]);

  const handleLogout = () => { logout(); router.replace('/login'); };

  const handleAdd = async (e) => {
    e.preventDefault();
    setSubmitting(true); setError('');
    try {
      await api.post('/categories', form);
      setSuccess('Kategori berhasil ditambahkan!');
      setShowAddModal(false);
      setForm({ name: '', description: '' });
      fetchCategories();
    } catch (err) {
      setError(err.response?.data?.message || 'Gagal menambahkan kategori');
    } finally {
      setSubmitting(false);
    }
  };

  const handleEdit = async (e) => {
    e.preventDefault();
    setSubmitting(true); setError('');
    try {
      await api.put(`/categories/${selectedCategory.id}`, form);
      setSuccess('Kategori berhasil diupdate!');
      setShowEditModal(false);
      fetchCategories();
    } catch (err) {
      setError(err.response?.data?.message || 'Gagal update kategori');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (cat) => {
    if (!confirm(`Hapus kategori "${cat.name}"? Tindakan ini tidak bisa dibatalkan!`)) return;
    try {
      await api.delete(`/categories/${cat.id}`);
      setSuccess('Kategori berhasil dihapus!');
      fetchCategories();
    } catch (err) {
      alert(err.response?.data?.message || 'Gagal menghapus kategori');
    }
  };

  const openEdit = (cat) => {
    setSelectedCategory(cat);
    setForm({ name: cat.name, description: cat.description || '' });
    setError(''); setSuccess('');
    setShowEditModal(true);
  };

  const openAdd = () => {
    setForm({ name: '', description: '' });
    setError(''); setSuccess('');
    setShowAddModal(true);
  };

  return (
    <div className="min-h-screen flex" style={{ backgroundColor: '#fdf0f0' }}>

      <aside className="hidden lg:flex fixed inset-y-0 left-0 w-64 flex-col bg-white"
        style={{ borderRight: '1px solid #fbcfe8' }}>
        <div className="p-6" style={{ borderBottom: '1px solid #fbcfe8' }}>
          <h1 style={{ fontFamily: "'Playfair Display', serif", color: '#1a1a2e' }} className="text-2xl font-black">
            Lapchiww
          </h1>
          <p className="text-xs mt-1 font-semibold" style={{ color: '#f9a8d4' }}>Super Admin</p>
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
        <div className="p-4" style={{ borderTop: '1px solid #fbcfe8' }}>
          <div className="flex items-center gap-3 mb-3">
            <div className="w-9 h-9 rounded-full flex items-center justify-center text-white font-bold text-sm"
              style={{ background: 'linear-gradient(135deg, #f472b6 0%, #ec4899 100%)' }}>
              {mounted ? (user?.name?.[0]?.toUpperCase() || 'S') : 'S'}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold truncate" style={{ color: '#1a1a2e' }}>
                {mounted ? user?.name : ''}
              </p>
              <p className="text-xs truncate" style={{ color: '#9ca3af' }}>Super Admin</p>
            </div>
          </div>
          <button onClick={handleLogout}
            className="w-full px-4 py-2.5 rounded-xl text-sm font-medium transition-colors text-left"
            style={{ color: '#f87171' }}
            onMouseEnter={e => e.currentTarget.style.backgroundColor = '#fff5f5'}
            onMouseLeave={e => e.currentTarget.style.backgroundColor = 'transparent'}>
            Keluar
          </button>
        </div>
      </aside>

      <main className="flex-1 lg:ml-64 min-w-0">

        <div className="sticky top-0 z-20 backdrop-blur border-b px-6 py-4 flex items-center justify-between"
          style={{ backgroundColor: 'rgba(253,240,240,0.85)', borderColor: '#fbcfe8' }}>
          <h2 className="font-black text-lg" style={{ color: '#1a1a2e' }}>Manajemen Kategori</h2>
          <button onClick={openAdd}
            className="px-5 py-2.5 rounded-full text-sm font-semibold text-white transition-opacity hover:opacity-90"
            style={{ background: 'linear-gradient(135deg, #f472b6 0%, #ec4899 50%, #db2777 100%)' }}>
            + Tambah Kategori
          </button>
        </div>

        <div className="p-6 flex flex-col gap-4">

          {success && (
            <div className="px-4 py-3 rounded-xl bg-green-50 border border-green-100 text-green-600 text-sm">
              {success}
            </div>
          )}

          <div className="bg-white rounded-2xl shadow-sm overflow-hidden" style={{ border: '1px solid #fbcfe8' }}>
            {loading ? (
              <div className="py-16 text-center text-sm" style={{ color: '#9ca3af' }}>Memuat...</div>
            ) : categories.length === 0 ? (
              <div className="py-16 text-center text-sm" style={{ color: '#9ca3af' }}>Belum ada kategori</div>
            ) : (
              <div>
                {categories.map((cat, i) => (
                  <div key={cat.id} className="flex items-center gap-4 px-6 py-4"
                    style={i !== 0 ? { borderTop: '1px solid #fbcfe8' } : {}}>

                    <div className="w-9 h-9 rounded-xl flex items-center justify-center text-xs font-bold flex-shrink-0"
                      style={{ backgroundColor: '#fce7f3', color: '#ec4899' }}>
                      {i + 1}
                    </div>

                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-sm" style={{ color: '#1a1a2e' }}>{cat.name}</p>
                      {cat.description && (
                        <p className="text-xs mt-0.5" style={{ color: '#9ca3af' }}>{cat.description}</p>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5 flex-shrink-0">
                      <button onClick={() => openEdit(cat)}
                        className="px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors"
                        style={{ backgroundColor: '#fdf0f0', color: '#ec4899', border: '1px solid #fbcfe8' }}
                        onMouseEnter={e => e.currentTarget.style.backgroundColor = '#fce7f3'}
                        onMouseLeave={e => e.currentTarget.style.backgroundColor = '#fdf0f0'}>
                        Edit
                      </button>
                      <button onClick={() => handleDelete(cat)}
                        className="px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors"
                        style={{ backgroundColor: '#fff5f5', color: '#f87171', border: '1px solid #fecaca' }}
                        onMouseEnter={e => e.currentTarget.style.backgroundColor = '#fee2e2'}
                        onMouseLeave={e => e.currentTarget.style.backgroundColor = '#fff5f5'}>
                        Hapus
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </main>

      {showAddModal && (
        <Modal>
          <h3 className="font-bold text-lg mb-5" style={{ color: '#1a1a2e' }}>Tambah Kategori</h3>
          {error && (
            <div className="mb-4 px-4 py-3 rounded-xl bg-red-50 border border-red-100 text-red-500 text-sm">{error}</div>
          )}
          <form onSubmit={handleAdd} className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold tracking-widest uppercase" style={labelStyle}>
                Nama Kategori
              </label>
              <input type="text" value={form.name} required placeholder="Contoh: Jalan Rusak"
                onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                className={inputClass} style={inputStyle} />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold tracking-widest uppercase" style={labelStyle}>
                Deskripsi <span style={{ color: '#d1d5db', fontWeight: 400, textTransform: 'none', letterSpacing: 0 }}>(opsional)</span>
              </label>
              <textarea value={form.description} rows={3} placeholder="Deskripsi kategori..."
                onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
                className={inputClass} style={inputStyle} />
            </div>
            <div className="flex gap-3 mt-2">
              <button type="button" onClick={() => setShowAddModal(false)}
                className="flex-1 py-2.5 rounded-xl font-semibold text-sm transition-colors"
                style={{ border: '1px solid #fbcfe8', color: '#9ca3af', backgroundColor: '#fdf0f0' }}>
                Batal
              </button>
              <button type="submit" disabled={submitting}
                className="flex-1 py-2.5 rounded-xl font-semibold text-sm text-white disabled:opacity-50 transition-opacity hover:opacity-90"
                style={{ background: 'linear-gradient(135deg, #f472b6 0%, #ec4899 50%, #db2777 100%)' }}>
                {submitting ? 'Menyimpan...' : 'Tambah'}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {showEditModal && selectedCategory && (
        <Modal>
          <h3 className="font-bold text-lg mb-5" style={{ color: '#1a1a2e' }}>Edit Kategori</h3>
          {error && (
            <div className="mb-4 px-4 py-3 rounded-xl bg-red-50 border border-red-100 text-red-500 text-sm">{error}</div>
          )}
          <form onSubmit={handleEdit} className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold tracking-widest uppercase" style={labelStyle}>
                Nama Kategori
              </label>
              <input type="text" value={form.name} required
                onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                className={inputClass} style={inputStyle} />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold tracking-widest uppercase" style={labelStyle}>
                Deskripsi <span style={{ color: '#d1d5db', fontWeight: 400, textTransform: 'none', letterSpacing: 0 }}>(opsional)</span>
              </label>
              <textarea value={form.description} rows={3}
                onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
                className={inputClass} style={inputStyle} />
            </div>
            <div className="flex gap-3 mt-2">
              <button type="button" onClick={() => setShowEditModal(false)}
                className="flex-1 py-2.5 rounded-xl font-semibold text-sm"
                style={{ border: '1px solid #fbcfe8', color: '#9ca3af', backgroundColor: '#fdf0f0' }}>
                Batal
              </button>
              <button type="submit" disabled={submitting}
                className="flex-1 py-2.5 rounded-xl font-semibold text-sm text-white disabled:opacity-50 transition-opacity hover:opacity-90"
                style={{ background: 'linear-gradient(135deg, #f472b6 0%, #ec4899 50%, #db2777 100%)' }}>
                {submitting ? 'Menyimpan...' : 'Simpan'}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}