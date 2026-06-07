'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import api from '../../lib/api';
import { getUser, logout } from '../../lib/auth';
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

function StatCard({ label, value, bg, textMain, textSub }) {
  return (
    <div style={{ backgroundColor: bg }} className="rounded-2xl p-5 flex flex-col gap-1">
      <p style={{ color: textMain }} className="text-3xl font-black">{value}</p>
      <p style={{ color: textSub }} className="text-xs font-semibold">{label}</p>
    </div>
  );
}

const NAV_ITEMS = [
  { href: '/user', label: 'Dashboard', active: true },
  { href: '/user/complaints/new', label: 'Buat Laporan' },
  { href: '/user/complaints', label: 'Laporan Saya' },
  { href: '/user/profile', label: 'Profil' },
];

export default function UserDashboard() {
  const router = useRouter();
  const [user] = useState(() => getUser());
  const [myComplaints, setMyComplaints] = useState([]);
  const [publicComplaints, setPublicComplaints] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('my');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [filterStatus, setFilterStatus] = useState('all');
  const [filterCategory, setFilterCategory] = useState('all');

  const fetchData = useCallback(async () => {
    try {
      const [myRes, pubRes, catRes] = await Promise.all([
        api.get('/complaints/my'),
        api.get('/complaints/public'),
        api.get('/categories'),
      ]);
      setMyComplaints(myRes.data?.data || myRes.data || []);
      setPublicComplaints(pubRes.data?.data || pubRes.data || []);
      setCategories(catRes.data?.data || catRes.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const u = getUser();
    if (!u) { router.replace('/login'); return; }
    Promise.resolve().then(() => fetchData());
  }, [router, fetchData]);

  const handleLogout = () => {
    logout();
    router.replace('/login');
  };

  const stats = {
    total: myComplaints.length,
    pending: myComplaints.filter(c => c.status === 'pending').length,
    inProgress: myComplaints.filter(c => c.status === 'in_progress' || c.status === 'approved').length,
    selesai: myComplaints.filter(c => c.status === 'selesai').length,
  };

  const displayed = activeTab === 'my'
    ? myComplaints.filter(c => filterStatus === 'all' || c.status === filterStatus)
    : publicComplaints.filter(c => filterCategory === 'all' || c.category_name === filterCategory);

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
          <div className="flex items-center gap-3 mb-3">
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
          <button onClick={handleLogout}
            className="w-full px-4 py-2.5 rounded-xl font-medium text-sm transition-colors text-left text-red-400 hover:bg-red-50">
            Keluar
          </button>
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
              <h2 className="font-black text-lg" style={{ color: '#1a1a2e' }}>Dashboard</h2>
              <p className="text-xs text-gray-400">Selamat datang, {user?.name?.split(' ')[0] || 'User'}</p>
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

        <div className="p-6 flex flex-col gap-6">

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard label="Total Laporan" value={stats.total}      bg="#fdf2f8" textMain="#ec4899" textSub="#f9a8d4" />
            <StatCard label="Pending"       value={stats.pending}    bg="#fdf2f8" textMain="#ec4899" textSub="#f9a8d4" />
            <StatCard label="Diproses"      value={stats.inProgress} bg="#fce7f3" textMain="#db2777" textSub="#f472b6" />
            <StatCard label="Selesai"       value={stats.selesai}    bg="#fce7f3" textMain="#db2777" textSub="#f472b6" />
          </div>

          <div className="bg-white rounded-2xl shadow-sm border" style={{ borderColor: '#fbcfe8' }}>

            <div className="flex border-b px-6 pt-4 gap-6" style={{ borderColor: '#fbcfe8' }}>
              {[
                { key: 'my', label: 'Laporan Saya' },
                { key: 'public', label: 'Laporan Publik' },
              ].map(t => (
                <button key={t.key}
                  onClick={() => { setActiveTab(t.key); setFilterStatus('all'); setFilterCategory('all'); }}
                  className="pb-3 text-sm font-semibold border-b-2 transition-colors"
                  style={activeTab === t.key
                    ? { borderColor: '#ec4899', color: '#ec4899' }
                    : { borderColor: 'transparent', color: '#9ca3af' }
                  }>
                  {t.label}
                </button>
              ))}
            </div>

            <div className="px-6 py-3 flex gap-2 flex-wrap border-b" style={{ borderColor: '#fdf0f0' }}>
              {activeTab === 'my' ? (
                [
                  { key: 'all', label: 'Semua' },
                  { key: 'pending', label: 'Pending' },
                  { key: 'approved', label: 'Disetujui' },
                  { key: 'in_progress', label: 'Diproses' },
                  { key: 'selesai', label: 'Selesai' },
                  { key: 'rejected', label: 'Ditolak' },
                ].map(f => (
                  <button key={f.key} onClick={() => setFilterStatus(f.key)}
                    className="px-3 py-1.5 rounded-full text-xs font-semibold transition-colors"
                    style={filterStatus === f.key
                      ? { background: 'linear-gradient(135deg, #f472b6 0%, #ec4899 100%)', color: '#fff' }
                      : { backgroundColor: '#fdf0f0', color: '#9ca3af' }
                    }>
                    {f.label}
                  </button>
                ))
              ) : (
                [{ id: 'all', name: 'Semua' }, ...categories].map(cat => (
                  <button key={cat.id} onClick={() => setFilterCategory(cat.id === 'all' ? 'all' : cat.name)}
                    className="px-3 py-1.5 rounded-full text-xs font-semibold transition-colors"
                    style={filterCategory === (cat.id === 'all' ? 'all' : cat.name)
                      ? { background: 'linear-gradient(135deg, #f472b6 0%, #ec4899 100%)', color: '#fff' }
                      : { backgroundColor: '#fdf0f0', color: '#9ca3af' }
                    }>
                    {cat.name}
                  </button>
                ))
              )}
            </div>

            <div className="divide-y" style={{ borderColor: '#fdf0f0' }}>
              {loading ? (
                <div className="py-16 text-center">
                  <div className="w-6 h-6 border-2 border-t-transparent rounded-full animate-spin mx-auto mb-3"
                    style={{ borderColor: '#ec4899', borderTopColor: 'transparent' }} />
                  <p className="text-gray-400 text-sm">Memuat laporan...</p>
                </div>
              ) : displayed.length === 0 ? (
                <div className="py-16 text-center">
                  <div className="w-12 h-12 rounded-full mx-auto mb-3 flex items-center justify-center"
                    style={{ backgroundColor: '#fce7f3' }}>
                    <svg className="w-6 h-6" fill="none" stroke="#ec4899" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                    </svg>
                  </div>
                  <p className="font-semibold text-sm text-gray-500">Belum ada laporan</p>
                  {activeTab === 'my' && (
                    <Link href="/user/complaints/new" className="mt-2 inline-block text-sm font-semibold hover:opacity-80"
                      style={{ color: '#ec4899' }}>
                      Buat laporan pertama
                    </Link>
                  )}
                </div>
              ) : (
                displayed.map(c => (
                  <Link key={c.id} href={`/user/complaints/${c.id}`}
                    className="flex items-start gap-4 p-5 transition-colors hover:bg-[#fdf0f0]">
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
                      <p className="text-xs text-gray-400 truncate mb-2">{c.description}</p>
                      <div className="flex items-center gap-3 text-xs text-gray-400">
                        <span>{c.category_name || '-'}</span>
                        <span>·</span>
                        <span>{c.address || '-'}</span>
                        <span>·</span>
                        <span>{new Date(c.created_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
                      </div>
                    </div>
                  </Link>
                ))
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}