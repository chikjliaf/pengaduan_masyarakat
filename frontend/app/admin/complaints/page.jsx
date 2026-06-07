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

function StatusBadge({ status }) {
  const cfg = STATUS_CONFIG[status] || STATUS_CONFIG.pending;
  return (
    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold"
      style={{ color: cfg.color, backgroundColor: cfg.bg }}>
      <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: cfg.dot }} />
      {cfg.label}
    </span>
  );
}

const FILTERS = [
  { key: 'all',         label: 'Semua' },
  { key: 'pending',     label: 'Pending' },
  { key: 'approved',    label: 'Disetujui' },
  { key: 'in_progress', label: 'Diproses' },
  { key: 'selesai',     label: 'Selesai' },
  { key: 'rejected',    label: 'Ditolak' },
];

const NAV_ITEMS_ADMIN = [
  { href: '/admin',            label: 'Dashboard' },
  { href: '/admin/complaints', label: 'Kelola Laporan', active: true },
];

const NAV_ITEMS_SUPER = [
  { href: '/super-admin/dashboard',  label: 'Dashboard' },
  { href: '/super-admin/users',      label: 'Manajemen User' },
  { href: '/super-admin/categories', label: 'Manajemen Kategori' },
  { href: '/admin/complaints',       label: 'Kelola Laporan', active: true },
];

export default function AdminComplaintsPage() {
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');

  const fetchComplaints = useCallback(async () => {
    try {
      const params = new URLSearchParams();
      if (filter !== 'all') params.append('status', filter);
      if (search) params.append('search', search);
      const res = await api.get(`/complaints/admin/all?${params}`);
      setComplaints(res.data?.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [filter, search]);

  useEffect(() => {
    const u = getUser();
    if (!u) { router.replace('/login'); return; }
    if (u.role !== 'admin' && u.role !== 'super_admin') { router.replace('/user'); return; }
    setUser(u);
    fetchComplaints();
  }, [router, fetchComplaints]);

  const isSuperAdmin = user?.role === 'super_admin';
  const navItems = isSuperAdmin ? NAV_ITEMS_SUPER : NAV_ITEMS_ADMIN;
  const backHref = isSuperAdmin ? '/super-admin/dashboard' : '/admin';
  const panelLabel = isSuperAdmin ? 'Super Admin' : 'Admin Panel';

  return (
    <div className="min-h-screen flex" style={{ backgroundColor: '#fdf0f0' }}>

      <aside className="hidden lg:flex fixed inset-y-0 left-0 w-64 flex-col bg-white"
        style={{ borderRight: '1px solid #fbcfe8' }}>
        <div className="p-6" style={{ borderBottom: '1px solid #fbcfe8' }}>
          <h1 style={{ fontFamily: "'Playfair Display', serif", color: '#1a1a2e' }} className="text-2xl font-black">
            Lapchiww
          </h1>
          <p className="text-xs mt-1 font-semibold" style={{ color: '#f9a8d4' }}>{panelLabel}</p>
        </div>
        <nav className="flex-1 p-4 flex flex-col gap-1">
          {navItems.map(item => (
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
      </aside>

      <main className="flex-1 lg:ml-64 min-w-0">

        <div className="sticky top-0 z-20 backdrop-blur border-b px-6 py-4 flex items-center gap-3"
          style={{ backgroundColor: 'rgba(253,240,240,0.85)', borderColor: '#fbcfe8' }}>
          <Link href={backHref} className="text-sm font-medium transition-opacity hover:opacity-70"
            style={{ color: '#ec4899' }}>
            Kembali
          </Link>
          <span style={{ color: '#fbcfe8' }}>/</span>
          <h2 className="font-black text-lg" style={{ color: '#1a1a2e' }}>Kelola Laporan</h2>
        </div>

        <div className="p-6 flex flex-col gap-4">

          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <svg className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 pointer-events-none"
                fill="none" stroke="#f9a8d4" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8}
                  d="M21 21l-4.35-4.35M17 11A6 6 0 105 11a6 6 0 0012 0z" />
              </svg>
              <input
                type="text"
                placeholder="Cari laporan atau nama pelapor..."
                value={search}
                onChange={e => setSearch(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 rounded-xl text-sm focus:outline-none transition-colors"
                style={{
                  border: '1px solid #fbcfe8',
                  backgroundColor: '#ffffff',
                  color: '#1a1a2e',
                }}
              />
            </div>
            <div className="flex gap-2 flex-wrap">
              {FILTERS.map(f => (
                <button
                  key={f.key}
                  onClick={() => setFilter(f.key)}
                  className="px-4 py-2 rounded-full text-xs font-semibold transition-colors"
                  style={filter === f.key
                    ? { background: 'linear-gradient(135deg, #f472b6 0%, #ec4899 100%)', color: '#ffffff' }
                    : { backgroundColor: '#ffffff', color: '#9ca3af', border: '1px solid #fbcfe8' }
                  }
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-2xl shadow-sm overflow-hidden" style={{ border: '1px solid #fbcfe8' }}>
            {loading ? (
              <div className="py-16 text-center">
                <div className="w-6 h-6 border-2 border-t-transparent rounded-full animate-spin mx-auto mb-3"
                  style={{ borderColor: '#ec4899', borderTopColor: 'transparent' }} />
                <p className="text-sm" style={{ color: '#9ca3af' }}>Memuat laporan...</p>
              </div>
            ) : complaints.length === 0 ? (
              <div className="py-16 text-center">
                <div className="w-12 h-12 rounded-full mx-auto mb-3 flex items-center justify-center"
                  style={{ backgroundColor: '#fce7f3' }}>
                  <svg className="w-6 h-6" fill="none" stroke="#ec4899" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
                      d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                </div>
                <p className="text-sm font-semibold text-gray-500">Tidak ada laporan</p>
              </div>
            ) : (
              <div>
                {complaints.map((c, idx) => (
                  <Link key={c.id} href={`/admin/complaints/${c.id}`}
                    className="flex items-center gap-4 px-6 py-4 transition-colors hover:bg-[#fdf0f0]"
                    style={idx !== 0 ? { borderTop: '1px solid #fbcfe8' } : {}}>

                    <div className="w-12 h-12 rounded-xl flex-shrink-0 overflow-hidden"
                      style={{ backgroundColor: '#fce7f3' }}>
                      {c.thumbnail
                        ? <img src={`http://localhost:5000${c.thumbnail}`} alt="" className="w-full h-full object-cover" />
                        : <div className="w-full h-full flex items-center justify-center">
                            <svg className="w-5 h-5" fill="none" stroke="#ec4899" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
                                d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                            </svg>
                          </div>
                      }
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <p className="font-semibold text-sm truncate" style={{ color: '#1a1a2e' }}>{c.title}</p>
                        <StatusBadge status={c.status} />
                      </div>
                      <div className="flex items-center gap-2 text-xs" style={{ color: '#9ca3af' }}>
                        <span>{c.reporter_name}</span>
                        <span style={{ color: '#fbcfe8' }}>•</span>
                        <span>{c.category_name}</span>
                        <span style={{ color: '#fbcfe8' }}>•</span>
                        <span className="truncate">{c.address}</span>
                        <span style={{ color: '#fbcfe8' }}>•</span>
                        <span className="whitespace-nowrap">
                          {new Date(c.created_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}
                        </span>
                      </div>
                    </div>

                    <svg className="w-4 h-4 flex-shrink-0" fill="none" stroke="#fbcfe8" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                    </svg>
                  </Link>
                ))}
              </div>
            )}
          </div>

        </div>
      </main>
    </div>
  );
}