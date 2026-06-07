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

const STAT_STYLES = [
  {
    bg: '#fffafe',
    border: '#fdf0f9',
    iconBg: '#fdf0f9',
    iconColor: '#f0b8d8',
    valColor: '#e8789f',
    lblColor: '#f0b8d8',
    shimmer: '#fce7f3',
    iconPath: 'M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2',
  },
  {
    bg: '#fffcfe',
    border: '#fdf0f9',
    iconBg: '#fdf0f9',
    iconColor: '#f0b8d8',
    valColor: '#e8789f',
    lblColor: '#f0b8d8',
    shimmer: '#fce7f3',
    iconPath: 'M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z',
  },
  {
    bg: '#fffafe',
    border: '#fdf0f9',
    iconBg: '#fdf0f9',
    iconColor: '#f0b8d8',
    valColor: '#e8789f',
    lblColor: '#f0b8d8',
    shimmer: '#fce7f3',
    iconPath: 'M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z M15 12a3 3 0 11-6 0 3 3 0 016 0z',
  },
  {
    bg: '#fffcfe',
    border: '#fdf0f9',
    iconBg: '#fdf0f9',
    iconColor: '#f0b8d8',
    valColor: '#e8789f',
    lblColor: '#f0b8d8',
    shimmer: '#fce7f3',
    iconPath: 'M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z',
  },
];

function StatCard({ label, value, styleIdx, animDelay }) {
  const s = STAT_STYLES[styleIdx] || STAT_STYLES[0];
  const [displayed, setDisplayed] = useState(0);
  const [visible, setVisible] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [pulse, setPulse] = useState(false);

  useEffect(() => {
    const t1 = setTimeout(() => setVisible(true), animDelay);
    const t2 = setTimeout(() => {
      const target = value;
      const duration = 1000;
      const start = performance.now();
      const step = (now) => {
        const p = Math.min((now - start) / duration, 1);
        const ease = 1 - Math.pow(1 - p, 4);
        setDisplayed(Math.round(ease * target));
        if (p < 1) requestAnimationFrame(step);
        else setPulse(true);
      };
      requestAnimationFrame(step);
    }, animDelay + 100);
    return () => { clearTimeout(t1); clearTimeout(t2); };
  }, [value, animDelay]);

  useEffect(() => {
    if (!pulse) return;
    const t = setTimeout(() => setPulse(false), 400);
    return () => clearTimeout(t);
  }, [pulse]);

  return (
    <div
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        backgroundColor: s.bg,
        border: `1px solid ${s.border}`,
        borderRadius: '20px',
        padding: '1.25rem 1.1rem 1.1rem',
        position: 'relative',
        overflow: 'hidden',
        opacity: visible ? 1 : 0,
        transform: visible
          ? hovered ? 'translateY(-6px) scale(1.02)' : 'translateY(0) scale(1)'
          : 'translateY(20px) scale(0.97)',
        transition: 'transform 0.35s cubic-bezier(.34,1.56,.64,1), box-shadow 0.25s ease, opacity 0.32s ease',
        boxShadow: hovered ? '0 10px 32px rgba(236,72,153,0.10)' : '0 1px 4px rgba(236,72,153,0.04)',
        cursor: 'default',
      }}
    >
      <div style={{
        position: 'absolute', right: -20, bottom: -20,
        width: 88, height: 88, borderRadius: '50%',
        backgroundColor: s.shimmer, opacity: 0.45,
        transition: 'opacity 0.25s ease',
        ...(hovered ? { opacity: 0.7 } : {}),
      }} />
      <div style={{
        position: 'absolute', right: 10, top: 10,
        width: 40, height: 40, borderRadius: '50%',
        backgroundColor: s.shimmer, opacity: 0.2,
      }} />

      <div style={{
        width: 34, height: 34, borderRadius: 10,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        marginBottom: 16,
        backgroundColor: s.iconBg,
        transition: 'transform 0.25s ease',
        transform: hovered ? 'scale(1.12) rotate(-4deg)' : 'scale(1) rotate(0deg)',
      }}>
        <svg width="16" height="16" fill="none" stroke={s.iconColor} strokeWidth="1.8"
          strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
          <path d={s.iconPath} />
        </svg>
      </div>

      <p style={{
        fontSize: 34,
        fontWeight: 800,
        lineHeight: 1,
        marginBottom: 5,
        letterSpacing: '-1.5px',
        color: s.valColor,
        transform: pulse ? 'scale(1.08)' : 'scale(1)',
        transition: 'transform 0.18s cubic-bezier(.34,1.56,.64,1)',
      }}>
        {displayed}
      </p>

      <p style={{
        fontSize: 11,
        fontWeight: 700,
        letterSpacing: '0.07em',
        textTransform: 'uppercase',
        color: s.lblColor,
      }}>
        {label}
      </p>
    </div>
  );
}

export default function AdminDashboard() {
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const fetchData = useCallback(async () => {
    try {
      const res = await api.get('/complaints/admin/all?limit=10');
      setComplaints(res.data?.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const u = getUser();
    if (!u) { router.replace('/login'); return; }
    if (u.role !== 'admin' && u.role !== 'super_admin') { router.replace('/user'); return; }
    setUser(u);
    fetchData();
  }, [router, fetchData]);

  const handleLogout = () => {
    logout();
    router.replace('/login');
  };

  const stats = {
    total: complaints.length,
    pending: complaints.filter(c => c.status === 'pending').length,
    inProgress: complaints.filter(c => c.status === 'in_progress').length,
    selesai: complaints.filter(c => c.status === 'selesai').length,
  };

  const navItems = [
    { href: '/admin', label: 'Dashboard', active: true },
    { href: '/admin/complaints', label: 'Kelola Laporan' },
  ];

  return (
    <div className="min-h-screen flex" style={{ backgroundColor: '#fdf0f0' }}>

      <aside className={`fixed inset-y-0 left-0 z-40 w-64 bg-white flex flex-col transition-transform duration-300 ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'} lg:translate-x-0 lg:static lg:flex`}
        style={{ borderRight: '1px solid #fbcfe8' }}>
        <div className="p-6" style={{ borderBottom: '1px solid #fbcfe8' }}>
          <h1 style={{ fontFamily: "'Playfair Display', serif", color: '#1a1a2e' }} className="text-2xl font-black">
            Lapchiww
          </h1>
          <p className="text-xs mt-1 font-semibold" style={{ color: '#f9a8d4' }}>Admin Panel</p>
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
        <div className="p-4" style={{ borderTop: '1px solid #fbcfe8' }}>
          <div className="flex items-center gap-3 mb-3">
            <div className="w-9 h-9 rounded-full flex items-center justify-center text-white font-bold text-sm"
              style={{ background: 'linear-gradient(135deg, #f472b6 0%, #ec4899 100%)' }}>
              {user?.name?.[0]?.toUpperCase() || 'A'}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold truncate" style={{ color: '#1a1a2e' }}>{user?.name}</p>
              <p className="text-xs truncate capitalize" style={{ color: '#9ca3af' }}>{user?.role}</p>
            </div>
          </div>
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

      {sidebarOpen && (
        <div className="fixed inset-0 z-30 bg-black/30 lg:hidden" onClick={() => setSidebarOpen(false)} />
      )}

      <main className="flex-1 min-w-0">

        <div className="sticky top-0 z-20 backdrop-blur border-b px-6 py-4 flex items-center justify-between"
          style={{ backgroundColor: 'rgba(253,240,240,0.85)', borderColor: '#fbcfe8' }}>
          <div className="flex items-center gap-3">
            <button
              className="lg:hidden p-2 rounded-xl transition-colors"
              style={{ color: '#ec4899' }}
              onClick={() => setSidebarOpen(true)}
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>
            <div>
              <h2 className="font-black text-lg" style={{ color: '#1a1a2e' }}>Dashboard Admin</h2>
              <p className="text-xs" style={{ color: '#9ca3af' }}>
                Selamat datang, {user?.name?.split(' ')[0]}
              </p>
            </div>
          </div>
          <Link
            href="/admin/complaints"
            className="px-5 py-2.5 rounded-full text-sm font-semibold text-white transition-opacity hover:opacity-90"
            style={{ background: 'linear-gradient(135deg, #f472b6 0%, #ec4899 50%, #db2777 100%)' }}
          >
            Kelola Laporan
          </Link>
        </div>

        <div className="p-6 flex flex-col gap-6">

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard label="Total Laporan" value={stats.total}      styleIdx={0} animDelay={0} />
            <StatCard label="Pending"        value={stats.pending}    styleIdx={1} animDelay={100} />
            <StatCard label="Diproses"       value={stats.inProgress} styleIdx={2} animDelay={200} />
            <StatCard label="Selesai"        value={stats.selesai}    styleIdx={3} animDelay={300} />
          </div>

          <div className="bg-white rounded-2xl shadow-sm" style={{ border: '1px solid #fbcfe8' }}>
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
                <div className="py-16 text-center">
                  <div className="w-6 h-6 border-2 border-t-transparent rounded-full animate-spin mx-auto mb-3"
                    style={{ borderColor: '#ec4899', borderTopColor: 'transparent' }} />
                  <p className="text-sm" style={{ color: '#9ca3af' }}>Memuat...</p>
                </div>
              ) : complaints.length === 0 ? (
                <div className="py-16 text-center text-sm" style={{ color: '#9ca3af' }}>Belum ada laporan</div>
              ) : (
                complaints.slice(0, 8).map((c, idx) => (
                  <Link key={c.id} href={`/admin/complaints/${c.id}`}
                    className="flex items-center gap-4 px-6 py-4 transition-colors hover:bg-[#fdf0f0]"
                    style={idx !== 0 ? { borderTop: '1px solid #fbcfe8' } : {}}>
                    <div className="w-10 h-10 rounded-xl flex-shrink-0 overflow-hidden"
                      style={{ backgroundColor: '#fce7f3' }}>
                      {c.thumbnail
                        ? <img src={`http://localhost:5000${c.thumbnail}`} alt="" className="w-full h-full object-cover" />
                        : <div className="w-full h-full flex items-center justify-center">
                            <svg className="w-4 h-4" fill="none" stroke="#ec4899" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                            </svg>
                          </div>
                      }
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <p className="font-semibold text-sm truncate" style={{ color: '#1a1a2e' }}>{c.title}</p>
                        <StatusBadge status={c.status} />
                      </div>
                      <div className="flex items-center gap-2 text-xs mt-0.5" style={{ color: '#9ca3af' }}>
                        <span>{c.reporter_name}</span>
                        <span style={{ color: '#fbcfe8' }}>•</span>
                        <span>{c.category_name}</span>
                        <span style={{ color: '#fbcfe8' }}>•</span>
                        <span>{new Date(c.created_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })}</span>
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