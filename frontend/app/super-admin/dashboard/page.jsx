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

function StatCard({ label, value, animDelay }) {
  const [displayed, setDisplayed] = useState(0);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const t1 = setTimeout(() => setVisible(true), animDelay);
    const t2 = setTimeout(() => {
      const target = value;
      const duration = 800;
      const start = performance.now();
      const step = (now) => {
        const p = Math.min((now - start) / duration, 1);
        const ease = 1 - Math.pow(1 - p, 3);
        setDisplayed(Math.round(ease * target));
        if (p < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    }, animDelay + 100);
    return () => { clearTimeout(t1); clearTimeout(t2); };
  }, [value, animDelay]);

  return (
    <div
      style={{
        backgroundColor: '#ffffff',
        border: '1px solid #fbcfe8',
        borderRadius: '14px',
        padding: '1rem 1.1rem',
        opacity: visible ? 1 : 0,
        transform: visible ? 'translateY(0)' : 'translateY(14px)',
        transition: 'opacity 0.28s ease, transform 0.32s cubic-bezier(.34,1.4,.64,1), box-shadow 0.2s ease',
        cursor: 'default',
      }}
      onMouseEnter={e => {
        e.currentTarget.style.transform = 'translateY(-3px)';
        e.currentTarget.style.boxShadow = '0 6px 18px rgba(236,72,153,0.12)';
      }}
      onMouseLeave={e => {
        e.currentTarget.style.transform = 'translateY(0)';
        e.currentTarget.style.boxShadow = 'none';
      }}
    >
      <p style={{ fontSize: 28, fontWeight: 800, lineHeight: 1, letterSpacing: '-0.5px', color: '#ec4899', marginBottom: 5 }}>
        {displayed}
      </p>
      <p style={{ fontSize: 10.5, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.07em', color: '#f9a8d4' }}>
        {label}
      </p>
    </div>
  );
}

const NAV_ITEMS = [
  { href: '/super-admin/dashboard',  label: 'Dashboard',           active: true },
  { href: '/super-admin/users',      label: 'Manajemen User' },
  { href: '/super-admin/categories', label: 'Manajemen Kategori' },
  { href: '/admin/complaints',       label: 'Kelola Laporan' },
];

export default function SuperAdminDashboard() {
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [mounted, setMounted] = useState(false);
  const [stats, setStats] = useState({ total: 0, pending: 0, inProgress: 0, selesai: 0, totalUsers: 0, totalAdmins: 0 });
  const [recentComplaints, setRecentComplaints] = useState([]);
  const [recentLogs, setRecentLogs] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchData = useCallback(async () => {
    try {
      const [complaintsRes, usersRes, logsRes] = await Promise.all([
        api.get('/complaints/admin/all?limit=5'),
        api.get('/super-admin/users'),
        api.get('/super-admin/logs'),
      ]);

      const complaints = complaintsRes.data?.data || [];
      const users      = usersRes.data?.data || [];
      const logs       = logsRes.data?.data || [];

      setRecentComplaints(complaints.slice(0, 5));
      setRecentLogs(logs.slice(0, 5));
      setStats({
        total:       complaints.length,
        pending:     complaints.filter(c => c.status === 'pending').length,
        inProgress:  complaints.filter(c => c.status === 'in_progress').length,
        selesai:     complaints.filter(c => c.status === 'selesai').length,
        totalUsers:  users.filter(u => u.role === 'user').length,
        totalAdmins: users.filter(u => u.role === 'admin').length,
      });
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
    fetchData();
  }, [router, fetchData]);

  const handleLogout = () => {
    logout();
    router.replace('/login');
  };

  const cardStyle = { border: '1px solid #fbcfe8', backgroundColor: '#ffffff' };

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
          <div>
            <h2 className="font-black text-lg" style={{ color: '#1a1a2e' }}>Dashboard Super Admin</h2>
            <p className="text-xs" style={{ color: '#9ca3af' }}>
              Selamat datang, {mounted ? user?.name?.split(' ')[0] : ''}
            </p>
          </div>
        </div>

        <div className="p-6 flex flex-col gap-6">

          <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
            <StatCard label="Total Laporan" value={stats.total}      animDelay={80} />
            <StatCard label="Pending"        value={stats.pending}     animDelay={160} />
            <StatCard label="Diproses"       value={stats.inProgress}  animDelay={240} />
            <StatCard label="Selesai"        value={stats.selesai}     animDelay={320} />
            <StatCard label="Total User"     value={stats.totalUsers}  animDelay={400} />
            <StatCard label="Total Admin"    value={stats.totalAdmins} animDelay={480} />
          </div>

          <div className="grid lg:grid-cols-2 gap-4">

            <div className="rounded-2xl shadow-sm overflow-hidden" style={cardStyle}>
              <div className="h-1" style={{ background: 'linear-gradient(90deg, #f472b6, #ec4899, #db2777)' }} />
              <div className="px-6 py-4 flex items-center justify-between" style={{ borderBottom: '1px solid #fbcfe8' }}>
                <h3 className="font-bold" style={{ color: '#1a1a2e' }}>Laporan Terbaru</h3>
                <Link href="/admin/complaints"
                  className="text-xs font-semibold transition-opacity hover:opacity-70"
                  style={{ color: '#ec4899' }}>
                  Lihat semua
                </Link>
              </div>
              <div>
                {loading ? (
                  <div className="py-10 text-center text-sm" style={{ color: '#9ca3af' }}>Memuat...</div>
                ) : recentComplaints.length === 0 ? (
                  <div className="py-10 text-center text-sm" style={{ color: '#9ca3af' }}>Belum ada laporan</div>
                ) : (
                  recentComplaints.map((c, idx) => {
                    const cfg = STATUS_CONFIG[c.status];
                    return (
                      <Link key={c.id} href={`/admin/complaints/${c.id}`}
                        className="flex items-center gap-3 px-6 py-3 transition-colors hover:bg-[#fdf0f0]"
                        style={idx !== 0 ? { borderTop: '1px solid #fbcfe8' } : {}}>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-semibold truncate" style={{ color: '#1a1a2e' }}>{c.title}</p>
                          <div className="flex items-center gap-1.5 text-xs mt-0.5" style={{ color: '#9ca3af' }}>
                            <span>{c.reporter_name}</span>
                            <span style={{ color: '#fbcfe8' }}>•</span>
                            <span>{c.category_name}</span>
                          </div>
                        </div>
                        {cfg && (
                          <span className="text-xs font-semibold px-2.5 py-1 rounded-full flex-shrink-0"
                            style={{ color: cfg.color, backgroundColor: cfg.bg }}>
                            {cfg.label}
                          </span>
                        )}
                      </Link>
                    );
                  })
                )}
              </div>
            </div>

            <div className="rounded-2xl shadow-sm overflow-hidden" style={cardStyle}>
              <div className="h-1" style={{ background: 'linear-gradient(90deg, #db2777, #ec4899, #f472b6)' }} />
              <div className="px-6 py-4" style={{ borderBottom: '1px solid #fbcfe8' }}>
                <h3 className="font-bold" style={{ color: '#1a1a2e' }}>Aktivitas Terbaru</h3>
              </div>
              <div>
                {loading ? (
                  <div className="py-10 text-center text-sm" style={{ color: '#9ca3af' }}>Memuat...</div>
                ) : recentLogs.length === 0 ? (
                  <div className="py-10 text-center text-sm" style={{ color: '#9ca3af' }}>Belum ada aktivitas</div>
                ) : (
                  recentLogs.map((log, idx) => (
                    <div key={log.id} className="px-6 py-3"
                      style={idx !== 0 ? { borderTop: '1px solid #fbcfe8' } : {}}>
                      <div className="flex items-start gap-3">
                        <div className="w-1.5 h-1.5 rounded-full mt-1.5 flex-shrink-0"
                          style={{ backgroundColor: '#ec4899' }} />
                        <div>
                          <p className="text-sm font-semibold" style={{ color: '#1a1a2e' }}>{log.action}</p>
                          <div className="flex items-center gap-1.5 text-xs mt-0.5" style={{ color: '#9ca3af' }}>
                            <span>{log.admin_name}</span>
                            <span style={{ color: '#fbcfe8' }}>•</span>
                            <span>
                              {new Date(log.created_at).toLocaleDateString('id-ID', {
                                day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit',
                              })}
                            </span>
                          </div>
                          {log.description && (
                            <p className="text-xs mt-0.5" style={{ color: '#9ca3af' }}>{log.description}</p>
                          )}
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

          </div>
        </div>
      </main>
    </div>
  );
}