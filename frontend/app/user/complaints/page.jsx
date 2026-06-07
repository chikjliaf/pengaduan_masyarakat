'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import api from '@/lib/api';
import { getUser } from '@/lib/auth';
import NotificationBell from '@/components/NotificationBell';

const STATUS_CONFIG = {
  pending:     { label: 'Pending',   color: 'bg-yellow-100 text-yellow-700', dot: 'bg-yellow-400' },
  approved:    { label: 'Disetujui', color: 'bg-blue-100 text-blue-700',     dot: 'bg-blue-400' },
  in_progress: { label: 'Diproses',  color: 'bg-purple-100 text-purple-700', dot: 'bg-purple-400' },
  selesai:     { label: 'Selesai',   color: 'bg-green-100 text-green-700',   dot: 'bg-green-400' },
  rejected:    { label: 'Ditolak',   color: 'bg-red-100 text-red-700',       dot: 'bg-red-400' },
};

function StatusBadge({ status }) {
  const cfg = STATUS_CONFIG[status] || STATUS_CONFIG.pending;
  return (
    <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold ${cfg.color}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${cfg.dot}`} />
      {cfg.label}
    </span>
  );
}

const NAV_ITEMS = [
  { href: '/user',              label: 'Dashboard' },
  { href: '/user/complaints/new', label: 'Buat Laporan' },
  { href: '/user/complaints',   label: 'Laporan Saya', active: true },
  { href: '/user/profile',      label: 'Profil' },
];

export default function MyComplaintsPage() {
  const router = useRouter();
  const [user] = useState(() => getUser());
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [deleteModal, setDeleteModal] = useState(null);
  const [deleteReason, setDeleteReason] = useState('');
  const [deleting, setDeleting] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const fetchComplaints = useCallback(async () => {
    try {
      const res = await api.get('/complaints/my');
      setComplaints(res.data?.data || res.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const u = getUser();
    if (!u) { router.replace('/login'); return; }
    fetchComplaints();
  }, [router, fetchComplaints]);

  const handleDelete = async () => {
    if (!deleteReason.trim()) return;
    setDeleting(true);
    try {
      await api.delete(`/complaints/${deleteModal.id}`);
      setDeleteModal(null);
      setDeleteReason('');
      fetchComplaints();
    } catch (err) {
      alert(err.response?.data?.message || 'Gagal menghapus laporan');
    } finally {
      setDeleting(false);
    }
  };

  const filtered = filter === 'all' ? complaints : complaints.filter(c => c.status === filter);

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

        <div className="sticky top-0 z-20 backdrop-blur border-b px-6 py-4 flex items-center justify-between"
          style={{ backgroundColor: 'rgba(253,240,240,0.85)', borderColor: '#fbcfe8' }}>
          <div className="flex items-center gap-3">
            <button className="lg:hidden p-2 rounded-xl" style={{ color: '#ec4899' }} onClick={() => setSidebarOpen(true)}>
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>
            <div>
              <h2 className="font-black text-lg" style={{ fontFamily: "'Playfair Display', serif", color: '#1a1a2e' }}>
                Laporan Saya
              </h2>
              <p className="text-xs text-gray-400">Kelola semua laporanmu di sini</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <NotificationBell />
            <Link href="/user/complaints/new"
              className="text-white font-semibold px-5 py-2.5 rounded-full text-sm transition-opacity hover:opacity-90"
              style={{ background: 'linear-gradient(135deg, #f472b6 0%, #ec4899 50%, #db2777 100%)' }}>
              + Buat Laporan
            </Link>
          </div>
        </div>

        <div className="p-6 flex flex-col gap-4">

          <div className="bg-white rounded-2xl shadow-sm border" style={{ borderColor: '#fbcfe8' }}>
            <div className="px-6 py-3 flex gap-2 flex-wrap border-b" style={{ borderColor: '#fdf0f0' }}>
              {[
                { key: 'all',         label: 'Semua' },
                { key: 'pending',     label: 'Pending' },
                { key: 'approved',    label: 'Disetujui' },
                { key: 'in_progress', label: 'Diproses' },
                { key: 'selesai',     label: 'Selesai' },
                { key: 'rejected',    label: 'Ditolak' },
              ].map(f => (
                <button key={f.key} onClick={() => setFilter(f.key)}
                  className="px-3 py-1.5 rounded-full text-xs font-semibold transition-colors"
                  style={filter === f.key
                    ? { background: 'linear-gradient(135deg, #f472b6 0%, #ec4899 100%)', color: '#fff' }
                    : { backgroundColor: '#fdf0f0', color: '#9ca3af' }
                  }>
                  {f.label}
                </button>
              ))}
            </div>

            <div className="divide-y" style={{ borderColor: '#fdf0f0' }}>
              {loading ? (
                <div className="py-16 text-center">
                  <div className="w-6 h-6 border-2 border-t-transparent rounded-full animate-spin mx-auto mb-3"
                    style={{ borderColor: '#ec4899', borderTopColor: 'transparent' }} />
                  <p className="text-gray-400 text-sm">Memuat laporan...</p>
                </div>
              ) : filtered.length === 0 ? (
                <div className="py-16 text-center">
                  <div className="w-12 h-12 rounded-full mx-auto mb-3 flex items-center justify-center"
                    style={{ backgroundColor: '#fce7f3' }}>
                    <svg className="w-6 h-6" fill="none" stroke="#ec4899" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                    </svg>
                  </div>
                  <p className="text-gray-500 font-semibold text-sm">Belum ada laporan</p>
                  <Link href="/user/complaints/new"
                    className="mt-2 inline-block text-sm font-semibold hover:opacity-80"
                    style={{ color: '#ec4899' }}>
                    Buat laporan pertama
                  </Link>
                </div>
              ) : (
                filtered.map(c => (
                  <div key={c.id} className="flex items-start gap-4 p-5 transition-colors hover:bg-[#fdf0f0]">
                    <Link href={`/user/complaints/${c.id}`} className="flex items-start gap-4 flex-1 min-w-0">
                      <div className="w-14 h-14 rounded-xl flex-shrink-0 overflow-hidden"
                        style={{ backgroundColor: '#fce7f3' }}>
                        {c.thumbnail ? (
                          <img src={`http://localhost:5000${c.thumbnail}`} alt="" className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center">
                            <svg className="w-6 h-6" fill="none" stroke="#ec4899" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                            </svg>
                          </div>
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2 mb-1">
                          <p className="font-semibold text-sm truncate" style={{ color: '#1a1a2e' }}>{c.title}</p>
                          <StatusBadge status={c.status} />
                        </div>
                        <p className="text-xs text-gray-400 mb-2 line-clamp-2">{c.description}</p>
                        <div className="flex items-center gap-3 text-xs text-gray-400">
                          <span>{c.category_name || '-'}</span>
                          <span>·</span>
                          <span>{c.address || '-'}</span>
                          <span>·</span>
                          <span>{new Date(c.created_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
                        </div>
                      </div>
                    </Link>

                    {c.status === 'pending' && (
                      <button
                        onClick={() => { setDeleteModal({ id: c.id, title: c.title }); setDeleteReason(''); }}
                        className="flex-shrink-0 p-2 rounded-xl transition-colors hover:bg-red-50"
                        title="Hapus laporan">
                        <svg className="w-4 h-4 text-gray-300 hover:text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                        </svg>
                      </button>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>

        </div>
      </main>

      {deleteModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
          <div className="absolute inset-0 bg-black/40" onClick={() => setDeleteModal(null)} />
          <div className="relative bg-white rounded-3xl shadow-xl p-6 w-full max-w-md"
            style={{ border: '1px solid #fce7f3' }}>
            <h3 className="font-black text-lg mb-1" style={{ fontFamily: "'Playfair Display', serif", color: '#1a1a2e' }}>
              Hapus Laporan
            </h3>
            <p className="text-sm text-gray-400 mb-4">
              Kamu yakin mau hapus laporan <span className="font-semibold text-gray-600">"{deleteModal.title}"</span>?
            </p>

            <div className="flex flex-col gap-1.5 mb-5">
              <label className="text-xs font-semibold tracking-widest uppercase" style={{ color: '#ec4899' }}>
                Alasan Menghapus
              </label>
              <textarea
                value={deleteReason}
                onChange={e => setDeleteReason(e.target.value)}
                placeholder="Tuliskan alasan kamu menghapus laporan ini..."
                rows={3}
                className="w-full px-4 py-3 rounded-xl text-sm placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-pink-300 resize-none"
                style={{ border: '1px solid #fce7f3', backgroundColor: '#fdf0f0', color: '#1a1a2e' }}
              />
            </div>

            <div className="flex gap-3">
              <button onClick={() => setDeleteModal(null)}
                className="flex-1 py-2.5 rounded-xl font-semibold text-sm transition-colors text-gray-500 hover:bg-gray-50"
                style={{ border: '1px solid #fce7f3' }}>
                Batal
              </button>
              <button onClick={handleDelete} disabled={!deleteReason.trim() || deleting}
                className="flex-1 py-2.5 rounded-xl text-white font-semibold text-sm disabled:opacity-50 transition-all duration-200"
                style={{ background: deleting ? '#f9a8d4' : 'linear-gradient(135deg, #f472b6 0%, #ec4899 50%, #db2777 100%)' }}>
                {deleting ? 'Menghapus...' : 'Hapus Laporan'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}