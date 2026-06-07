'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import api from '@/lib/api';
import { getUser, logout } from '@/lib/auth';

const ACTION_CONFIG = {
  approve:         { label: 'Approve',         color: '#166534', bg: '#dcfce7', dot: '#22c55e' },
  reject:          { label: 'Reject',           color: '#991b1b', bg: '#fee2e2', dot: '#ef4444' },
  assign:          { label: 'Assign',           color: '#1e40af', bg: '#dbeafe', dot: '#3b82f6' },
  progress:        { label: 'Update Progress',  color: '#6b21a8', bg: '#f3e8ff', dot: '#a855f7' },
  selesai:         { label: 'Selesai',          color: '#166534', bg: '#dcfce7', dot: '#22c55e' },
  comment:         { label: 'Komentar',         color: '#be185d', bg: '#fce7f3', dot: '#f472b6' },
  create_user:     { label: 'Buat User',        color: '#1e40af', bg: '#dbeafe', dot: '#3b82f6' },
  edit_user:       { label: 'Edit User',        color: '#92400e', bg: '#fef3c7', dot: '#f59e0b' },
  delete_user:     { label: 'Hapus User',       color: '#991b1b', bg: '#fee2e2', dot: '#ef4444' },
  toggle_active:   { label: 'Toggle Aktif',     color: '#92400e', bg: '#fef3c7', dot: '#f59e0b' },
  reset_password:  { label: 'Reset Password',   color: '#6b21a8', bg: '#f3e8ff', dot: '#a855f7' },
};

function ActionBadge({ action }) {
  const key = Object.keys(ACTION_CONFIG).find(k => action?.toLowerCase().includes(k));
  const cfg = ACTION_CONFIG[key] || { label: action, color: '#6b7280', bg: '#f3f4f6', dot: '#9ca3af' };
  return (
    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold flex-shrink-0"
      style={{ color: cfg.color, backgroundColor: cfg.bg }}>
      <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: cfg.dot }} />
      {cfg.label}
    </span>
  );
}

const NAV_ITEMS = [
  { href: '/super-admin/dashboard',  label: 'Dashboard' },
  { href: '/super-admin/users',      label: 'Manajemen User' },
  { href: '/super-admin/categories', label: 'Manajemen Kategori' },
  { href: '/admin/complaints',       label: 'Kelola Laporan' },
  { href: '/super-admin/logs',       label: 'Log Aktivitas', active: true },
];

export default function SuperAdminLogsPage() {
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [mounted, setMounted] = useState(false);
  const [logs, setLogs] = useState([]);
  const [filtered, setFiltered] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterAdmin, setFilterAdmin] = useState('all');
  const [filterAction, setFilterAction] = useState('all');
  const [page, setPage] = useState(1);
  const PER_PAGE = 15;

  const fetchLogs = useCallback(async () => {
    try {
      const res = await api.get('/super-admin/logs');
      setLogs(res.data?.data || []);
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
    fetchLogs();
  }, [router, fetchLogs]);

  useEffect(() => {
    let result = [...logs];
    if (search) {
      const q = search.toLowerCase();
      result = result.filter(l =>
        l.action?.toLowerCase().includes(q) ||
        l.admin_name?.toLowerCase().includes(q) ||
        l.description?.toLowerCase().includes(q)
      );
    }
    if (filterAdmin !== 'all') {
      result = result.filter(l => l.admin_name === filterAdmin);
    }
    if (filterAction !== 'all') {
      result = result.filter(l => l.action?.toLowerCase().includes(filterAction));
    }
    setFiltered(result);
    setPage(1);
  }, [logs, search, filterAdmin, filterAction]);

  const handleLogout = () => { logout(); router.replace('/login'); };

  const adminNames = [...new Set(logs.map(l => l.admin_name).filter(Boolean))];

  const totalPages = Math.ceil(filtered.length / PER_PAGE);
  const paginated = filtered.slice((page - 1) * PER_PAGE, page * PER_PAGE);

  const grouped = paginated.reduce((acc, log) => {
    const date = new Date(log.created_at).toLocaleDateString('id-ID', {
      weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
    });
    if (!acc[date]) acc[date] = [];
    acc[date].push(log);
    return acc;
  }, {});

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

        <div className="sticky top-0 z-20 backdrop-blur border-b px-6 py-4 flex items-center gap-3"
          style={{ backgroundColor: 'rgba(253,240,240,0.85)', borderColor: '#fbcfe8' }}>
          <Link href="/super-admin/dashboard" className="text-sm font-medium transition-opacity hover:opacity-70"
            style={{ color: '#ec4899' }}>
            Kembali
          </Link>
          <span style={{ color: '#fbcfe8' }}>/</span>
          <h2 className="font-black text-lg" style={{ color: '#1a1a2e' }}>Log Aktivitas</h2>
          {!loading && (
            <span className="ml-auto text-xs font-semibold px-3 py-1 rounded-full"
              style={{ backgroundColor: '#fce7f3', color: '#ec4899' }}>
              {filtered.length} aktivitas
            </span>
          )}
        </div>

        <div className="p-6 flex flex-col gap-4">

          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <svg className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 pointer-events-none"
                fill="none" stroke="#f9a8d4" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8}
                  d="M21 21l-4.35-4.35M17 11A6 6 0 105 11a6 6 0 0012 0z" />
              </svg>
              <input type="text" placeholder="Cari aktivitas atau nama admin..."
                value={search} onChange={e => setSearch(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 rounded-xl text-sm focus:outline-none"
                style={{ border: '1px solid #fbcfe8', backgroundColor: '#ffffff', color: '#1a1a2e' }} />
            </div>

            <select value={filterAdmin} onChange={e => setFilterAdmin(e.target.value)}
              className="px-4 py-2.5 rounded-xl text-sm focus:outline-none"
              style={{ border: '1px solid #fbcfe8', backgroundColor: '#ffffff', color: '#1a1a2e', minWidth: 150 }}>
              <option value="all">Semua Admin</option>
              {adminNames.map(name => (
                <option key={name} value={name}>{name}</option>
              ))}
            </select>

            <select value={filterAction} onChange={e => setFilterAction(e.target.value)}
              className="px-4 py-2.5 rounded-xl text-sm focus:outline-none"
              style={{ border: '1px solid #fbcfe8', backgroundColor: '#ffffff', color: '#1a1a2e', minWidth: 160 }}>
              <option value="all">Semua Aksi</option>
              <option value="approve">Approve</option>
              <option value="reject">Reject</option>
              <option value="assign">Assign</option>
              <option value="progress">Update Progress</option>
              <option value="comment">Komentar</option>
              <option value="create_user">Buat User</option>
              <option value="edit_user">Edit User</option>
              <option value="delete_user">Hapus User</option>
            </select>
          </div>

          <div className="rounded-2xl shadow-sm overflow-hidden" style={cardStyle}>
            <div className="h-1" style={{ background: 'linear-gradient(90deg, #fbcfe8, #f9a8d4, #f472b6, #ec4899)' }} />

            {loading ? (
              <div className="py-16 text-center">
                <div className="w-6 h-6 border-2 border-t-transparent rounded-full animate-spin mx-auto mb-3"
                  style={{ borderColor: '#ec4899', borderTopColor: 'transparent' }} />
                <p className="text-sm" style={{ color: '#9ca3af' }}>Memuat log...</p>
              </div>
            ) : filtered.length === 0 ? (
              <div className="py-16 text-center text-sm" style={{ color: '#9ca3af' }}>Tidak ada aktivitas ditemukan</div>
            ) : (
              <div>
                {Object.entries(grouped).map(([date, dateLogs], groupIdx) => (
                  <div key={date}>
                    <div className="px-6 py-2.5 flex items-center gap-3"
                      style={{ backgroundColor: '#fdf0f0', borderTop: groupIdx !== 0 ? '1px solid #fbcfe8' : 'none' }}>
                      <span className="text-xs font-bold uppercase tracking-widest" style={{ color: '#f9a8d4' }}>
                        {date}
                      </span>
                      <div className="flex-1 h-px" style={{ backgroundColor: '#fbcfe8' }} />
                      <span className="text-xs" style={{ color: '#f9a8d4' }}>{dateLogs.length} aktivitas</span>
                    </div>

                    {dateLogs.map((log) => (
                      <div key={log.id}
                        className="flex items-start gap-4 px-6 py-4 transition-colors hover:bg-[#fdf0f0]"
                        style={{ borderTop: '1px solid #fbcfe8' }}>

                        <div className="w-9 h-9 rounded-full flex items-center justify-center text-white font-bold text-sm flex-shrink-0"
                          style={{ background: 'linear-gradient(135deg, #f472b6 0%, #ec4899 100%)' }}>
                          {log.admin_name?.[0]?.toUpperCase() || 'A'}
                        </div>

                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between gap-3 mb-1">
                            <div className="flex items-center gap-2 flex-wrap">
                              <p className="text-sm font-semibold" style={{ color: '#1a1a2e' }}>
                                {log.admin_name}
                              </p>
                              <ActionBadge action={log.action} />
                            </div>
                            <p className="text-xs flex-shrink-0" style={{ color: '#9ca3af' }}>
                              {new Date(log.created_at).toLocaleTimeString('id-ID', {
                                hour: '2-digit', minute: '2-digit',
                              })}
                            </p>
                          </div>

                          <p className="text-sm" style={{ color: '#4b5563' }}>{log.action}</p>

                          {log.description && (
                            <p className="text-xs mt-1.5 px-3 py-2 rounded-lg"
                              style={{ color: '#6b7280', backgroundColor: '#fdf0f0', border: '1px solid #fbcfe8' }}>
                              {log.description}
                            </p>
                          )}

                          {log.complaint_title && (
                            <div className="flex items-center gap-1.5 mt-1.5">
                              <svg className="w-3 h-3 flex-shrink-0" fill="none" stroke="#f9a8d4" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                                  d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                              </svg>
                              {log.complaint_id ? (
                                <Link href={`/admin/complaints/${log.complaint_id}`}
                                  className="text-xs font-medium hover:opacity-70 transition-opacity"
                                  style={{ color: '#ec4899' }}>
                                  {log.complaint_title}
                                </Link>
                              ) : (
                                <span className="text-xs" style={{ color: '#9ca3af' }}>{log.complaint_title}</span>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            )}
          </div>

          {totalPages > 1 && (
            <div className="flex items-center justify-between">
              <p className="text-xs" style={{ color: '#9ca3af' }}>
                Halaman {page} dari {totalPages} — {filtered.length} total
              </p>
              <div className="flex gap-2">
                <button
                  onClick={() => setPage(p => Math.max(1, p - 1))}
                  disabled={page === 1}
                  className="px-4 py-2 rounded-xl text-sm font-semibold transition-colors disabled:opacity-40"
                  style={{ border: '1px solid #fbcfe8', color: '#ec4899', backgroundColor: '#ffffff' }}>
                  ← Sebelumnya
                </button>
                <div className="flex gap-1">
                  {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                    const p = totalPages <= 5 ? i + 1
                      : page <= 3 ? i + 1
                      : page >= totalPages - 2 ? totalPages - 4 + i
                      : page - 2 + i;
                    return (
                      <button key={p} onClick={() => setPage(p)}
                        className="w-9 h-9 rounded-xl text-sm font-semibold transition-colors"
                        style={p === page
                          ? { background: 'linear-gradient(135deg, #f472b6 0%, #ec4899 100%)', color: '#ffffff' }
                          : { border: '1px solid #fbcfe8', color: '#9ca3af', backgroundColor: '#ffffff' }
                        }>
                        {p}
                      </button>
                    );
                  })}
                </div>
                <button
                  onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                  disabled={page === totalPages}
                  className="px-4 py-2 rounded-xl text-sm font-semibold transition-colors disabled:opacity-40"
                  style={{ border: '1px solid #fbcfe8', color: '#ec4899', backgroundColor: '#ffffff' }}>
                  Berikutnya →
                </button>
              </div>
            </div>
          )}

        </div>
      </main>
    </div>
  );
}