'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import api from '@/lib/api';
import { getUser, logout } from '@/lib/auth';

const STATUS_CONFIG = {
  pending:     { label: 'Pending',   color: '#92400e', bg: '#fef3c7', dot: '#f59e0b' },
  approved:    { label: 'Disetujui', color: '#1e40af', bg: '#dbeafe', dot: '#3b82f6' },
  in_progress: { label: 'Diproses',  color: '#6b21a8', bg: '#f3e8ff', dot: '#a855f7' },
  selesai:     { label: 'Selesai',   color: '#166534', bg: '#dcfce7', dot: '#22c55e' },
  rejected:    { label: 'Ditolak',   color: '#991b1b', bg: '#fee2e2', dot: '#ef4444' },
};

const ROLE_BADGE = {
  user:        { color: '#4b5563', bg: '#f3f4f6' },
  admin:       { color: '#be185d', bg: '#fce7f3' },
  super_admin: { color: '#9d174d', bg: '#fbcfe8' },
};

const inputClass = "w-full px-4 py-3 rounded-xl text-sm placeholder-gray-400 focus:outline-none transition-colors";
const inputStyle = { border: '1px solid #fbcfe8', backgroundColor: '#fdf0f0', color: '#1a1a2e' };
const labelStyle = { color: '#f9a8d4' };
const cardStyle  = { border: '1px solid #fbcfe8', backgroundColor: '#ffffff' };

function RoleBadge({ role }) {
  const cfg = ROLE_BADGE[role] || ROLE_BADGE.user;
  return (
    <span className="text-xs font-semibold px-2 py-0.5 rounded-full"
      style={{ color: cfg.color, backgroundColor: cfg.bg }}>
      {role}
    </span>
  );
}

function StatusBadge({ status }) {
  const cfg = STATUS_CONFIG[status];
  if (!cfg) return null;
  return (
    <span className="text-xs font-semibold px-2 py-1 rounded-full"
      style={{ color: cfg.color, backgroundColor: cfg.bg }}>
      {cfg.label}
    </span>
  );
}

function Modal({ onClose, children }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ backgroundColor: 'rgba(0,0,0,0.35)' }}>
      <div className="w-full max-w-md rounded-2xl shadow-xl overflow-hidden" style={cardStyle}>
        <div className="h-1" style={{ background: 'linear-gradient(90deg, #fbcfe8, #f9a8d4, #f472b6, #ec4899)' }} />
        <div className="p-6">{children}</div>
      </div>
    </div>
  );
}

export default function SuperAdminUsersPage() {
  const router = useRouter();
  const [user] = useState(() => getUser());
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterRole, setFilterRole] = useState('all');

  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showResetModal, setShowResetModal] = useState(false);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);
  const [userDetail, setUserDetail] = useState(null);
  const [loadingDetail, setLoadingDetail] = useState(false);

  const [addForm, setAddForm] = useState({ name: '', email: '', password: '', role: 'user' });
  const [editForm, setEditForm] = useState({ name: '', email: '', role: 'user' });
  const [newPassword, setNewPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const fetchUsers = useCallback(async () => {
    try {
      const params = new URLSearchParams();
      if (search) params.append('search', search);
      if (filterRole !== 'all') params.append('role', filterRole);
      const res = await api.get(`/super-admin/users?${params}`);
      setUsers(res.data?.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [search, filterRole]);

  useEffect(() => {
    const u = getUser();
    if (!u) { router.replace('/login'); return; }
    if (u.role !== 'super_admin') { router.replace('/login'); return; }
    fetchUsers();
  }, [router, fetchUsers]);

  const handleLogout = () => { logout(); router.replace('/login'); };

  const openDetail = async (u) => {
    setSelectedUser(u);
    setShowDetailModal(true);
    setLoadingDetail(true);
    try {
      const res = await api.get(`/super-admin/users/${u.id}`);
      setUserDetail(res.data?.data || null);
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingDetail(false);
    }
  };

  const handleAdd = async (e) => {
    e.preventDefault();
    setSubmitting(true); setError('');
    try {
      await api.post('/super-admin/users', addForm);
      setSuccess('User berhasil ditambahkan!');
      setShowAddModal(false);
      setAddForm({ name: '', email: '', password: '', role: 'user' });
      fetchUsers();
    } catch (err) {
      setError(err.response?.data?.message || 'Gagal menambahkan user');
    } finally {
      setSubmitting(false);
    }
  };

  const handleEdit = async (e) => {
    e.preventDefault();
    setSubmitting(true); setError('');
    try {
      await api.put(`/super-admin/users/${selectedUser.id}`, { ...editForm, is_active: selectedUser.is_active });
      setSuccess('User berhasil diupdate!');
      setShowEditModal(false);
      fetchUsers();
    } catch (err) {
      setError(err.response?.data?.message || 'Gagal update user');
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleActive = async (u) => {
    if (u.id === user?.id) { alert('Tidak bisa menonaktifkan akun sendiri'); return; }
    if (!confirm(`${u.is_active ? 'Nonaktifkan' : 'Aktifkan'} akun ${u.name}?`)) return;
    try {
      await api.put(`/super-admin/users/${u.id}/toggle-active`);
      fetchUsers();
    } catch (err) {
      alert('Gagal mengubah status');
    }
  };

  const handleDelete = async (u) => {
    if (u.id === user?.id) { alert('Tidak bisa menghapus akun sendiri'); return; }
    if (!confirm(`Hapus akun ${u.name}? Tindakan ini tidak bisa dibatalkan!`)) return;
    try {
      await api.delete(`/super-admin/users/${u.id}`);
      fetchUsers();
    } catch (err) {
      alert(err.response?.data?.message || 'Gagal menghapus user');
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    if (!newPassword || newPassword.length < 6) { setError('Password minimal 6 karakter'); return; }
    setSubmitting(true); setError('');
    try {
      await api.put(`/super-admin/users/${selectedUser.id}/reset-password`, { new_password: newPassword });
      setSuccess('Password berhasil direset!');
      setShowResetModal(false);
      setNewPassword('');
    } catch (err) {
      setError(err.response?.data?.message || 'Gagal reset password');
    } finally {
      setSubmitting(false);
    }
  };

  const openEdit = (u) => {
    setSelectedUser(u);
    setEditForm({ name: u.name, email: u.email, role: u.role });
    setError(''); setSuccess('');
    setShowEditModal(true);
  };

  const openReset = (u) => {
    setSelectedUser(u);
    setNewPassword(''); setError(''); setSuccess('');
    setShowResetModal(true);
  };

  const NAV_ITEMS = [
    { href: '/super-admin/dashboard',  label: 'Dashboard' },
    { href: '/super-admin/users',      label: 'Manajemen User',     active: true },
    { href: '/super-admin/categories', label: 'Manajemen Kategori' },
    { href: '/admin/complaints',       label: 'Kelola Laporan' },
  ];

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
              {user?.name?.[0]?.toUpperCase() || 'S'}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold truncate" style={{ color: '#1a1a2e' }}>{user?.name}</p>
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
          <h2 className="font-black text-lg" style={{ color: '#1a1a2e' }}>Manajemen User</h2>
          <button onClick={() => { setShowAddModal(true); setError(''); setSuccess(''); }}
            className="px-5 py-2.5 rounded-full text-sm font-semibold text-white transition-opacity hover:opacity-90"
            style={{ background: 'linear-gradient(135deg, #f472b6 0%, #ec4899 50%, #db2777 100%)' }}>
            + Tambah User
          </button>
        </div>

        <div className="p-6 flex flex-col gap-4">

          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <svg className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 pointer-events-none"
                fill="none" stroke="#f9a8d4" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8}
                  d="M21 21l-4.35-4.35M17 11A6 6 0 105 11a6 6 0 0012 0z" />
              </svg>
              <input type="text" placeholder="Cari nama atau email..." value={search}
                onChange={e => setSearch(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 rounded-xl text-sm focus:outline-none"
                style={{ border: '1px solid #fbcfe8', backgroundColor: '#ffffff', color: '#1a1a2e' }} />
            </div>
            <div className="flex gap-2 flex-wrap">
              {[
                { key: 'all',         label: 'Semua' },
                { key: 'user',        label: 'User' },
                { key: 'admin',       label: 'Admin' },
                { key: 'super_admin', label: 'Super Admin' },
              ].map(f => (
                <button key={f.key} onClick={() => setFilterRole(f.key)}
                  className="px-4 py-2 rounded-full text-xs font-semibold transition-colors"
                  style={filterRole === f.key
                    ? { background: 'linear-gradient(135deg, #f472b6 0%, #ec4899 100%)', color: '#ffffff' }
                    : { backgroundColor: '#ffffff', color: '#9ca3af', border: '1px solid #fbcfe8' }
                  }>
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          {success && (
            <div className="px-4 py-3 rounded-xl bg-green-50 border border-green-100 text-green-600 text-sm">
              {success}
            </div>
          )}

          <div className="bg-white rounded-2xl shadow-sm overflow-hidden" style={{ border: '1px solid #fbcfe8' }}>
            {loading ? (
              <div className="py-16 text-center">
                <div className="w-6 h-6 border-2 border-t-transparent rounded-full animate-spin mx-auto mb-3"
                  style={{ borderColor: '#ec4899', borderTopColor: 'transparent' }} />
                <p className="text-sm" style={{ color: '#9ca3af' }}>Memuat...</p>
              </div>
            ) : users.length === 0 ? (
              <div className="py-16 text-center text-sm" style={{ color: '#9ca3af' }}>Tidak ada user</div>
            ) : (
              <div>
                {users.map((u, idx) => (
                  <div key={u.id} className="flex items-center gap-4 px-6 py-4 transition-colors hover:bg-[#fdf0f0]"
                    style={idx !== 0 ? { borderTop: '1px solid #fbcfe8' } : {}}>

                    <button onClick={() => openDetail(u)}
                      className="w-10 h-10 rounded-full flex items-center justify-center text-white font-bold text-sm flex-shrink-0 transition-opacity hover:opacity-80"
                      style={{ background: 'linear-gradient(135deg, #f472b6 0%, #ec4899 100%)' }}>
                      {u.name?.[0]?.toUpperCase()}
                    </button>

                    <button onClick={() => openDetail(u)} className="flex-1 min-w-0 text-left">
                      <div className="flex items-center gap-2 mb-0.5 flex-wrap">
                        <p className="font-semibold text-sm truncate" style={{ color: '#1a1a2e' }}>{u.name}</p>
                        <RoleBadge role={u.role} />
                        {!u.is_active && (
                          <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-red-50 text-red-400">
                            Nonaktif
                          </span>
                        )}
                      </div>
                      <p className="text-xs" style={{ color: '#9ca3af' }}>{u.email}</p>
                    </button>

                    <div className="flex items-center gap-1.5 flex-shrink-0">
                      <button onClick={() => openEdit(u)}
                        className="px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors"
                        style={{ backgroundColor: '#fdf0f0', color: '#ec4899', border: '1px solid #fbcfe8' }}
                        onMouseEnter={e => e.currentTarget.style.backgroundColor = '#fce7f3'}
                        onMouseLeave={e => e.currentTarget.style.backgroundColor = '#fdf0f0'}>
                        Edit
                      </button>
                      <button onClick={() => openReset(u)}
                        className="px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors"
                        style={{ backgroundColor: '#fef3c7', color: '#92400e', border: '1px solid #fde68a' }}
                        onMouseEnter={e => e.currentTarget.style.backgroundColor = '#fde68a'}
                        onMouseLeave={e => e.currentTarget.style.backgroundColor = '#fef3c7'}>
                        Reset PW
                      </button>
                      <button onClick={() => handleToggleActive(u)}
                        className="px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors"
                        style={u.is_active
                          ? { backgroundColor: '#fff7ed', color: '#c2410c', border: '1px solid #fed7aa' }
                          : { backgroundColor: '#f0fdf4', color: '#166534', border: '1px solid #bbf7d0' }
                        }>
                        {u.is_active ? 'Nonaktifkan' : 'Aktifkan'}
                      </button>
                      <button onClick={() => handleDelete(u)}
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

      {showDetailModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ backgroundColor: 'rgba(0,0,0,0.35)' }}>
          <div className="w-full max-w-lg rounded-2xl shadow-xl overflow-hidden max-h-[90vh] overflow-y-auto" style={cardStyle}>
            <div className="h-1" style={{ background: 'linear-gradient(90deg, #fbcfe8, #f9a8d4, #f472b6, #ec4899)' }} />
            <div className="p-6">
              <div className="flex items-center justify-between mb-5">
                <h3 className="font-bold text-lg" style={{ color: '#1a1a2e' }}>Detail User</h3>
                <button onClick={() => setShowDetailModal(false)}
                  className="w-8 h-8 rounded-full flex items-center justify-center text-sm transition-colors"
                  style={{ backgroundColor: '#fdf0f0', color: '#9ca3af', border: '1px solid #fbcfe8' }}>
                  ✕
                </button>
              </div>

              {loadingDetail ? (
                <div className="py-10 text-center">
                  <div className="w-6 h-6 border-2 border-t-transparent rounded-full animate-spin mx-auto mb-2"
                    style={{ borderColor: '#ec4899', borderTopColor: 'transparent' }} />
                  <p className="text-sm" style={{ color: '#9ca3af' }}>Memuat detail...</p>
                </div>
              ) : userDetail ? (
                <div className="flex flex-col gap-5">
                  <div className="flex items-center gap-4 p-4 rounded-xl"
                    style={{ backgroundColor: '#fdf0f0', border: '1px solid #fbcfe8' }}>
                    <div className="w-14 h-14 rounded-full flex items-center justify-center text-white font-bold text-xl flex-shrink-0"
                      style={{ background: 'linear-gradient(135deg, #f472b6 0%, #ec4899 100%)' }}>
                      {userDetail.name?.[0]?.toUpperCase()}
                    </div>
                    <div>
                      <p className="font-bold" style={{ color: '#1a1a2e' }}>{userDetail.name}</p>
                      <p className="text-sm" style={{ color: '#9ca3af' }}>{userDetail.email}</p>
                      <div className="flex items-center gap-2 mt-1.5">
                        <RoleBadge role={userDetail.role} />
                        <span className="text-xs font-semibold px-2 py-0.5 rounded-full"
                          style={userDetail.is_active
                            ? { color: '#166534', backgroundColor: '#dcfce7' }
                            : { color: '#991b1b', backgroundColor: '#fee2e2' }
                          }>
                          {userDetail.is_active ? 'Aktif' : 'Nonaktif'}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    {[
                      { label: 'Tanggal Daftar', value: new Date(userDetail.created_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }) },
                      { label: 'Login Terakhir', value: userDetail.last_login ? new Date(userDetail.last_login).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }) : 'Belum pernah' },
                    ].map(({ label, value }) => (
                      <div key={label} className="p-3 rounded-xl"
                        style={{ backgroundColor: '#fdf0f0', border: '1px solid #fbcfe8' }}>
                        <p className="text-xs font-semibold uppercase tracking-widest mb-1" style={labelStyle}>{label}</p>
                        <p className="text-sm font-semibold" style={{ color: '#1a1a2e' }}>{value}</p>
                      </div>
                    ))}
                  </div>

                  <div>
                    <p className="text-xs font-semibold uppercase tracking-widest mb-3" style={labelStyle}>
                      {userDetail.role === 'user' ? 'Laporan Terakhir' : 'Aktivitas Terakhir'}
                    </p>
                    {userDetail.complaints?.length === 0 ? (
                      <p className="text-sm text-center py-4" style={{ color: '#9ca3af' }}>Belum ada laporan</p>
                    ) : (
                      <div className="flex flex-col gap-2">
                        {userDetail.complaints?.map(c => (
                          <div key={c.id} className="flex items-center justify-between gap-3 p-3 rounded-xl"
                            style={{ backgroundColor: '#fdf0f0', border: '1px solid #fbcfe8' }}>
                            <div className="flex-1 min-w-0">
                              <p className="text-sm font-semibold truncate" style={{ color: '#1a1a2e' }}>{c.title}</p>
                              <p className="text-xs" style={{ color: '#9ca3af' }}>
                                {new Date(c.created_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}
                              </p>
                            </div>
                            <StatusBadge status={c.status} />
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="flex gap-2 pt-2" style={{ borderTop: '1px solid #fbcfe8' }}>
                    <button onClick={() => { setShowDetailModal(false); openEdit(userDetail); }}
                      className="flex-1 py-2.5 rounded-xl font-semibold text-sm transition-colors"
                      style={{ backgroundColor: '#fdf0f0', color: '#ec4899', border: '1px solid #fbcfe8' }}>
                      Edit
                    </button>
                    <button onClick={() => { setShowDetailModal(false); openReset(userDetail); }}
                      className="flex-1 py-2.5 rounded-xl font-semibold text-sm"
                      style={{ backgroundColor: '#fef3c7', color: '#92400e' }}>
                      Reset PW
                    </button>
                    <button onClick={() => { setShowDetailModal(false); handleToggleActive(userDetail); }}
                      className="flex-1 py-2.5 rounded-xl font-semibold text-sm"
                      style={userDetail.is_active
                        ? { backgroundColor: '#fff7ed', color: '#c2410c' }
                        : { backgroundColor: '#f0fdf4', color: '#166534' }
                      }>
                      {userDetail.is_active ? 'Nonaktifkan' : 'Aktifkan'}
                    </button>
                  </div>
                </div>
              ) : (
                <div className="py-10 text-center text-sm" style={{ color: '#9ca3af' }}>Gagal memuat detail</div>
              )}
            </div>
          </div>
        </div>
      )}

      {showAddModal && (
        <Modal onClose={() => setShowAddModal(false)}>
          <h3 className="font-bold text-lg mb-5" style={{ color: '#1a1a2e' }}>Tambah User Baru</h3>
          {error && <div className="mb-4 px-4 py-3 rounded-xl bg-red-50 border border-red-100 text-red-500 text-sm">{error}</div>}
          <form onSubmit={handleAdd} className="flex flex-col gap-4">
            {[
              { key: 'name',     label: 'Nama Lengkap', type: 'text',     placeholder: 'Nama user' },
              { key: 'email',    label: 'Email',         type: 'email',    placeholder: 'email@example.com' },
              { key: 'password', label: 'Password',      type: 'password', placeholder: '••••••••' },
            ].map(({ key, label, type, placeholder }) => (
              <div key={key} className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold tracking-widest uppercase" style={labelStyle}>{label}</label>
                <input type={type} value={addForm[key]} placeholder={placeholder} required
                  onChange={e => setAddForm(f => ({ ...f, [key]: e.target.value }))}
                  className={inputClass} style={inputStyle} />
              </div>
            ))}
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold tracking-widest uppercase" style={labelStyle}>Role</label>
              <select value={addForm.role} onChange={e => setAddForm(f => ({ ...f, role: e.target.value }))}
                className={inputClass} style={inputStyle}>
                <option value="user">User</option>
                <option value="admin">Admin</option>
                <option value="super_admin">Super Admin</option>
              </select>
            </div>
            <div className="flex gap-3 mt-2">
              <button type="button" onClick={() => setShowAddModal(false)}
                className="flex-1 py-2.5 rounded-xl font-semibold text-sm transition-colors"
                style={{ border: '1px solid #fbcfe8', color: '#9ca3af', backgroundColor: '#fdf0f0' }}>
                Batal
              </button>
              <button type="submit" disabled={submitting}
                className="flex-1 py-2.5 rounded-xl font-semibold text-sm text-white disabled:opacity-50 transition-opacity hover:opacity-90"
                style={{ background: 'linear-gradient(135deg, #f472b6 0%, #ec4899 100%)' }}>
                {submitting ? 'Menyimpan...' : 'Tambah'}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {showEditModal && selectedUser && (
        <Modal onClose={() => setShowEditModal(false)}>
          <h3 className="font-bold text-lg mb-5" style={{ color: '#1a1a2e' }}>Edit User</h3>
          {error && <div className="mb-4 px-4 py-3 rounded-xl bg-red-50 border border-red-100 text-red-500 text-sm">{error}</div>}
          <form onSubmit={handleEdit} className="flex flex-col gap-4">
            {[
              { key: 'name',  label: 'Nama Lengkap', type: 'text' },
              { key: 'email', label: 'Email',         type: 'email' },
            ].map(({ key, label, type }) => (
              <div key={key} className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold tracking-widest uppercase" style={labelStyle}>{label}</label>
                <input type={type} value={editForm[key]} required
                  onChange={e => setEditForm(f => ({ ...f, [key]: e.target.value }))}
                  className={inputClass} style={inputStyle} />
              </div>
            ))}
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold tracking-widest uppercase" style={labelStyle}>Role</label>
              <select value={editForm.role} onChange={e => setEditForm(f => ({ ...f, role: e.target.value }))}
                className={inputClass} style={inputStyle}>
                <option value="user">User</option>
                <option value="admin">Admin</option>
                <option value="super_admin">Super Admin</option>
              </select>
            </div>
            <div className="flex gap-3 mt-2">
              <button type="button" onClick={() => setShowEditModal(false)}
                className="flex-1 py-2.5 rounded-xl font-semibold text-sm"
                style={{ border: '1px solid #fbcfe8', color: '#9ca3af', backgroundColor: '#fdf0f0' }}>
                Batal
              </button>
              <button type="submit" disabled={submitting}
                className="flex-1 py-2.5 rounded-xl font-semibold text-sm text-white disabled:opacity-50 transition-opacity hover:opacity-90"
                style={{ background: 'linear-gradient(135deg, #f472b6 0%, #ec4899 100%)' }}>
                {submitting ? 'Menyimpan...' : 'Simpan'}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {showResetModal && selectedUser && (
        <Modal onClose={() => setShowResetModal(false)}>
          <h3 className="font-bold text-lg mb-1" style={{ color: '#1a1a2e' }}>Reset Password</h3>
          <p className="text-sm mb-5" style={{ color: '#9ca3af' }}>
            Reset password untuk <strong style={{ color: '#1a1a2e' }}>{selectedUser.name}</strong>
          </p>
          {error && <div className="mb-4 px-4 py-3 rounded-xl bg-red-50 border border-red-100 text-red-500 text-sm">{error}</div>}
          <form onSubmit={handleResetPassword} className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold tracking-widest uppercase" style={labelStyle}>Password Baru</label>
              <input type="password" value={newPassword} placeholder="Min. 6 karakter" required minLength={6}
                onChange={e => setNewPassword(e.target.value)}
                className={inputClass} style={inputStyle} />
            </div>
            <div className="flex gap-3 mt-2">
              <button type="button" onClick={() => setShowResetModal(false)}
                className="flex-1 py-2.5 rounded-xl font-semibold text-sm"
                style={{ border: '1px solid #fbcfe8', color: '#9ca3af', backgroundColor: '#fdf0f0' }}>
                Batal
              </button>
              <button type="submit" disabled={submitting}
                className="flex-1 py-2.5 rounded-xl font-semibold text-sm text-white disabled:opacity-50 transition-opacity hover:opacity-90"
                style={{ background: 'linear-gradient(135deg, #f472b6 0%, #ec4899 100%)' }}>
                {submitting ? 'Mereset...' : 'Reset Password'}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}