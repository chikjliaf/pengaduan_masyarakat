'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { useRouter, useParams } from 'next/navigation';
import Link from 'next/link';
import api from '@/lib/api';
import { getUser } from '@/lib/auth';

const STATUS_CONFIG = {
  pending:     { label: 'Pending',   color: '#92400e', bg: '#fef3c7', dot: '#f59e0b' },
  approved:    { label: 'Disetujui', color: '#1e40af', bg: '#dbeafe', dot: '#3b82f6' },
  in_progress: { label: 'Diproses',  color: '#6b21a8', bg: '#f3e8ff', dot: '#a855f7' },
  selesai:     { label: 'Selesai',   color: '#166534', bg: '#dcfce7', dot: '#22c55e' },
  rejected:    { label: 'Ditolak',   color: '#991b1b', bg: '#fee2e2', dot: '#ef4444' },
};

const PETUGAS = ['Maygathan', 'Fadhlur', 'Aldiansyah'];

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

function ComplaintMap({ latitude, longitude }) {
  const mapRef = useRef(null);
  const mapInstanceRef = useRef(null);

  useEffect(() => {
    if (!latitude || !longitude) return;
    const lat = parseFloat(latitude);
    const lng = parseFloat(longitude);
    if (isNaN(lat) || isNaN(lng)) return;

    const initMap = async () => {
      const L = (await import('leaflet')).default;
      await import('leaflet/dist/leaflet.css');
      if (mapInstanceRef.current) return;

      const map = L.map(mapRef.current).setView([lat, lng], 15);
      mapInstanceRef.current = map;

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap',
      }).addTo(map);

      const icon = L.icon({
        iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
        iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
        shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
        iconSize: [25, 41],
        iconAnchor: [12, 41],
      });

      L.marker([lat, lng], { icon }).addTo(map);
    };

    initMap();

    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, [latitude, longitude]);

  if (!latitude || !longitude) {
    return (
      <div className="w-full h-full flex items-center justify-center text-sm"
        style={{ backgroundColor: '#fdf0f0', color: '#9ca3af' }}>
        Koordinat tidak tersedia
      </div>
    );
  }

  return <div ref={mapRef} style={{ height: '100%', width: '100%' }} />;
}

const inputClass = "w-full px-4 py-3 rounded-xl text-sm placeholder-gray-400 focus:outline-none transition-colors resize-none";
const inputStyle = { border: '1px solid #fbcfe8', backgroundColor: '#fdf0f0', color: '#1a1a2e' };
const labelStyle = { color: '#f9a8d4' };
const cardStyle = { border: '1px solid #fbcfe8', backgroundColor: '#ffffff' };

export default function AdminComplaintDetailPage() {
  const router = useRouter();
  const { id } = useParams();
  const [user, setUser] = useState(null);
  const [complaint, setComplaint] = useState(null);
  const [loading, setLoading] = useState(true);
  const [rejectReason, setRejectReason] = useState('');
  const [showReject, setShowReject] = useState(false);
  const [assignTo, setAssignTo] = useState('');
  const [estimatedDate, setEstimatedDate] = useState('');
  const [estimatedTime, setEstimatedTime] = useState('');
  const [progressNote, setProgressNote] = useState('');
  const [markSelesai, setMarkSelesai] = useState(false);
  const [progressImages, setProgressImages] = useState([]);
  const [submitting, setSubmitting] = useState('');
  const [comment, setComment] = useState('');
  const [submittingComment, setSubmittingComment] = useState(false);

  const fetchComplaint = useCallback(async () => {
    try {
      const res = await api.get(`/complaints/${id}`);
      setComplaint(res.data?.data || res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    const u = getUser();
    if (!u) { router.replace('/login'); return; }
    if (u.role !== 'admin' && u.role !== 'super_admin') { router.replace('/user'); return; }
    setUser(u);
    fetchComplaint();
  }, [router, fetchComplaint]);

  const handleApprove = async () => {
    setSubmitting('approve');
    try {
      await api.put(`/complaints/admin/${id}/approve`);
      fetchComplaint();
    } catch (err) {
      alert(err.response?.data?.message || 'Gagal approve');
    } finally {
      setSubmitting('');
    }
  };

  const handleReject = async () => {
    if (!rejectReason.trim()) { alert('Alasan wajib diisi'); return; }
    setSubmitting('reject');
    try {
      await api.put(`/complaints/admin/${id}/reject`, { reject_reason: rejectReason });
      setShowReject(false);
      setRejectReason('');
      fetchComplaint();
    } catch (err) {
      alert(err.response?.data?.message || 'Gagal reject');
    } finally {
      setSubmitting('');
    }
  };

  const handleAssign = async () => {
    if (!assignTo) { alert('Pilih petugas dulu'); return; }
    if (!estimatedDate) { alert('Estimasi tanggal wajib diisi'); return; }
    setSubmitting('assign');
    try {
      const estimatedArrival = estimatedTime ? `${estimatedDate} ${estimatedTime}` : estimatedDate;
      await api.put(`/complaints/admin/${id}/assign`, {
        assigned_to: assignTo,
        estimated_arrival: estimatedArrival,
      });
      setAssignTo('');
      setEstimatedDate('');
      setEstimatedTime('');
      fetchComplaint();
    } catch (err) {
      alert(err.response?.data?.message || 'Gagal assign');
    } finally {
      setSubmitting('');
    }
  };

  const handleProgress = async () => {
    setSubmitting('progress');
    try {
      const formData = new FormData();
      formData.append('note', progressNote);
      formData.append('mark_selesai', markSelesai ? '1' : '0');
      progressImages.forEach(img => formData.append('images', img));
      await api.put(`/complaints/admin/${id}/progress`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setProgressNote('');
      setMarkSelesai(false);
      setProgressImages([]);
      fetchComplaint();
    } catch (err) {
      alert(err.response?.data?.message || 'Gagal update progress');
    } finally {
      setSubmitting('');
    }
  };

  const handleComment = async (e) => {
    e.preventDefault();
    if (!comment.trim()) return;
    setSubmittingComment(true);
    try {
      await api.post(`/complaints/${id}/comment`, { comment });
      setComment('');
      fetchComplaint();
    } catch (err) {
      console.error(err);
    } finally {
      setSubmittingComment(false);
    }
  };

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center" style={{ backgroundColor: '#fdf0f0' }}>
      <div className="w-6 h-6 border-2 border-t-transparent rounded-full animate-spin"
        style={{ borderColor: '#ec4899', borderTopColor: 'transparent' }} />
    </div>
  );
  if (!complaint) return (
    <div className="min-h-screen flex items-center justify-center" style={{ backgroundColor: '#fdf0f0' }}>
      <p className="text-sm" style={{ color: '#9ca3af' }}>Laporan tidak ditemukan</p>
    </div>
  );

  const isSuperAdmin = user?.role === 'super_admin';
  const navItems = isSuperAdmin
    ? [
        { href: '/super-admin/dashboard',  label: 'Dashboard' },
        { href: '/super-admin/users',      label: 'Manajemen User' },
        { href: '/super-admin/categories', label: 'Manajemen Kategori' },
        { href: '/admin/complaints',       label: 'Kelola Laporan', active: true },
      ]
    : [
        { href: '/admin',            label: 'Dashboard' },
        { href: '/admin/complaints', label: 'Kelola Laporan', active: true },
      ];
  const panelLabel = isSuperAdmin ? 'Super Admin' : 'Admin Panel';

  const beforeImages = complaint.images?.filter(i => i.type === 'before') || [];
  const afterImages  = complaint.images?.filter(i => i.type === 'after')  || [];

  return (
    <div className="min-h-screen flex" style={{ backgroundColor: '#fdf0f0' }}>

      {/* Sidebar */}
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

        {/* Topbar */}
        <div className="sticky top-0 z-20 backdrop-blur border-b px-6 py-4 flex items-center gap-3"
          style={{ backgroundColor: 'rgba(253,240,240,0.85)', borderColor: '#fbcfe8' }}>
          <Link href="/admin/complaints" className="text-sm font-medium transition-opacity hover:opacity-70"
            style={{ color: '#ec4899' }}>
            Kembali
          </Link>
          <span style={{ color: '#fbcfe8' }}>/</span>
          <h2 className="font-black text-lg truncate" style={{ color: '#1a1a2e' }}>{complaint.title}</h2>
        </div>

        <div className="p-6 max-w-3xl mx-auto flex flex-col gap-5">

          {/* Info Laporan */}
          <div className="rounded-2xl shadow-sm overflow-hidden" style={cardStyle}>
            <div className="h-1.5 w-full"
              style={{ background: 'linear-gradient(90deg, #fbcfe8, #f9a8d4, #f472b6, #ec4899)' }} />
            <div className="p-6">
              <div className="flex items-start justify-between gap-3 mb-5">
                <div>
                  <h3 className="font-black text-xl mb-1" style={{ color: '#1a1a2e' }}>{complaint.title}</h3>
                  <p className="text-xs" style={{ color: '#9ca3af' }}>
                    {complaint.category_name} • {new Date(complaint.created_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}
                  </p>
                </div>
                <StatusBadge status={complaint.status} />
              </div>

              <div className="grid grid-cols-2 gap-3 mb-5 p-4 rounded-xl"
                style={{ backgroundColor: '#fdf0f0', border: '1px solid #fbcfe8' }}>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-widest mb-1" style={labelStyle}>Pelapor</p>
                  <p className="text-sm font-semibold" style={{ color: '#1a1a2e' }}>{complaint.reporter_name}</p>
                  <p className="text-xs" style={{ color: '#9ca3af' }}>{complaint.reporter_email}</p>
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-widest mb-1" style={labelStyle}>Lokasi</p>
                  <p className="text-sm font-semibold" style={{ color: '#1a1a2e' }}>{complaint.address}</p>
                </div>
                {complaint.assigned_to && (
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-widest mb-1" style={labelStyle}>Petugas</p>
                    <p className="text-sm font-semibold" style={{ color: '#1a1a2e' }}>{complaint.assigned_to}</p>
                  </div>
                )}
                {complaint.estimated_arrival && (
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-widest mb-1" style={labelStyle}>Estimasi Kedatangan</p>
                    <p className="text-sm font-semibold" style={{ color: '#ec4899' }}>{complaint.estimated_arrival}</p>
                  </div>
                )}
              </div>

              <p className="text-sm leading-relaxed mb-5" style={{ color: '#4b5563' }}>{complaint.description}</p>

              {complaint.status === 'rejected' && complaint.reject_reason && (
                <div className="mb-5 px-4 py-3 rounded-xl bg-red-50 border border-red-100 text-red-500 text-sm">
                  <p className="font-semibold mb-1">Alasan Penolakan:</p>
                  <p>{complaint.reject_reason}</p>
                </div>
              )}

              {beforeImages.length > 0 && (
                <div className="mb-5">
                  <p className="text-xs font-semibold uppercase tracking-widest mb-3" style={labelStyle}>Foto Laporan</p>
                  <div className="flex gap-2 flex-wrap">
                    {beforeImages.map((img, i) => (
                      <img key={i} src={`http://localhost:5000${img.image_url}`} alt=""
                        className="w-24 h-24 object-cover rounded-xl"
                        style={{ border: '1px solid #fbcfe8' }} />
                    ))}
                  </div>
                </div>
              )}

              <div>
                <p className="text-xs font-semibold uppercase tracking-widest mb-3" style={labelStyle}>Lokasi di Peta</p>
                <div className="rounded-xl overflow-hidden" style={{ height: '280px', border: '1px solid #fbcfe8' }}>
                  <ComplaintMap latitude={complaint.latitude} longitude={complaint.longitude} />
                </div>
              </div>

              {afterImages.length > 0 && (
                <div className="mt-5">
                  <p className="text-xs font-semibold uppercase tracking-widest mb-3" style={labelStyle}>Foto Hasil Pengerjaan</p>
                  <div className="flex gap-2 flex-wrap">
                    {afterImages.map((img, i) => (
                      <img key={i} src={`http://localhost:5000${img.image_url}`} alt=""
                        className="w-24 h-24 object-cover rounded-xl"
                        style={{ border: '1px solid #fbcfe8' }} />
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Tindakan Admin */}
          <div className="rounded-2xl shadow-sm p-6" style={cardStyle}>
            <h4 className="font-bold mb-4" style={{ color: '#1a1a2e' }}>Tindakan Admin</h4>

            {complaint.status === 'pending' && (
              <div className="flex flex-col gap-3">
                <div className="flex gap-3">
                  <button onClick={handleApprove} disabled={submitting === 'approve'}
                    className="flex-1 py-2.5 rounded-xl font-semibold text-sm transition-opacity disabled:opacity-50 text-white"
                    style={{ backgroundColor: '#4ade80' }}>
                    {submitting === 'approve' ? 'Memproses...' : 'Approve'}
                  </button>
                  <button onClick={() => setShowReject(v => !v)}
                    className="flex-1 py-2.5 rounded-xl font-semibold text-sm transition-colors"
                    style={{ backgroundColor: '#fee2e2', color: '#ef4444' }}>
                    Reject
                  </button>
                </div>
                {showReject && (
                  <div className="flex flex-col gap-2">
                    <textarea value={rejectReason} onChange={e => setRejectReason(e.target.value)}
                      placeholder="Tuliskan alasan penolakan..." rows={3}
                      className={inputClass} style={inputStyle} />
                    <button onClick={handleReject} disabled={submitting === 'reject'}
                      className="self-end px-6 py-2.5 rounded-xl font-semibold text-sm text-white disabled:opacity-50"
                      style={{ backgroundColor: '#f87171' }}>
                      {submitting === 'reject' ? 'Mengirim...' : 'Kirim Penolakan'}
                    </button>
                  </div>
                )}
              </div>
            )}

            {complaint.status === 'approved' && (
              <div className="flex flex-col gap-4">
                <p className="text-sm" style={{ color: '#9ca3af' }}>Tugaskan laporan ini ke petugas lapangan:</p>
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-semibold tracking-widest uppercase" style={labelStyle}>Petugas</label>
                  <div className="flex gap-2 flex-wrap">
                    {PETUGAS.map(p => (
                      <button key={p} type="button" onClick={() => setAssignTo(p)}
                        className="px-4 py-2.5 rounded-xl text-sm font-semibold transition-colors"
                        style={assignTo === p
                          ? { background: 'linear-gradient(135deg, #f472b6 0%, #ec4899 100%)', color: '#ffffff', border: '1px solid #ec4899' }
                          : { backgroundColor: '#fdf0f0', color: '#6b7280', border: '1px solid #fbcfe8' }
                        }>
                        {p}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-semibold tracking-widest uppercase" style={labelStyle}>Estimasi Kedatangan</label>
                  <div className="flex gap-2">
                    <input type="date" value={estimatedDate} onChange={e => setEstimatedDate(e.target.value)}
                      min={new Date().toISOString().split('T')[0]}
                      className="flex-1 px-4 py-3 rounded-xl text-sm focus:outline-none"
                      style={inputStyle} />
                    <input type="time" value={estimatedTime} onChange={e => setEstimatedTime(e.target.value)}
                      className="w-32 px-4 py-3 rounded-xl text-sm focus:outline-none"
                      style={inputStyle} />
                  </div>
                  <p className="text-xs" style={{ color: '#d1d5db' }}>Waktu opsional, tanggal wajib diisi</p>
                </div>
                <button onClick={handleAssign} disabled={submitting === 'assign' || !assignTo || !estimatedDate}
                  className="self-start px-6 py-2.5 rounded-xl font-semibold text-sm text-white transition-opacity disabled:opacity-50 hover:opacity-90"
                  style={{ background: 'linear-gradient(135deg, #f472b6 0%, #ec4899 100%)' }}>
                  {submitting === 'assign' ? 'Menugaskan...' : 'Tugaskan Petugas'}
                </button>
              </div>
            )}

            {complaint.status === 'in_progress' && (
              <div className="flex flex-col gap-3">
                <p className="text-sm" style={{ color: '#9ca3af' }}>Update progress pengerjaan:</p>
                <textarea value={progressNote} onChange={e => setProgressNote(e.target.value)}
                  placeholder="Catatan progress..." rows={3}
                  className={inputClass} style={inputStyle} />
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-semibold uppercase tracking-widest" style={labelStyle}>
                    Upload Foto Hasil (opsional)
                  </label>
                  <input type="file" accept="image/*" multiple
                    onChange={e => setProgressImages(Array.from(e.target.files))}
                    className="text-xs" style={{ color: '#9ca3af' }} />
                </div>
                <label className="flex items-center gap-2 text-sm cursor-pointer" style={{ color: '#6b7280' }}>
                  <input type="checkbox" checked={markSelesai} onChange={e => setMarkSelesai(e.target.checked)}
                    style={{ accentColor: '#ec4899' }} />
                  Tandai sebagai Selesai
                </label>
                <button onClick={handleProgress} disabled={submitting === 'progress'}
                  className="self-start px-6 py-2.5 rounded-xl font-semibold text-sm text-white transition-opacity disabled:opacity-50 hover:opacity-90"
                  style={{ background: 'linear-gradient(135deg, #f472b6 0%, #ec4899 100%)' }}>
                  {submitting === 'progress' ? 'Menyimpan...' : 'Update Progress'}
                </button>
              </div>
            )}

            {(complaint.status === 'selesai' || complaint.status === 'rejected') && (
              <p className="text-sm" style={{ color: '#9ca3af' }}>
                Laporan ini sudah <strong>{complaint.status === 'selesai' ? 'selesai ditangani' : 'ditolak'}</strong>.
              </p>
            )}
          </div>

          {/* Riwayat Status */}
          {complaint.status_logs?.length > 0 && (
            <div className="rounded-2xl shadow-sm p-6" style={cardStyle}>
              <h4 className="font-bold mb-5" style={{ color: '#1a1a2e' }}>Riwayat Status</h4>
              <div className="flex flex-col gap-0">
                {complaint.status_logs.map((log, i) => (
                  <div key={i} className="flex gap-4 items-start">
                    <div className="flex flex-col items-center flex-shrink-0">
                      <div className="w-3 h-3 rounded-full mt-0.5" style={{ backgroundColor: '#f472b6' }} />
                      {i < complaint.status_logs.length - 1 && (
                        <div className="w-px flex-1 my-1" style={{ backgroundColor: '#fbcfe8', minHeight: 28 }} />
                      )}
                    </div>
                    <div className="pb-5">
                      <div className="flex items-center gap-2 mb-1">
                        <StatusBadge status={log.status} />
                        <span className="text-xs" style={{ color: '#9ca3af' }}>
                          {new Date(log.created_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}
                        </span>
                      </div>
                      {log.note && <p className="text-xs mt-1" style={{ color: '#6b7280' }}>{log.note}</p>}
                      {log.changed_by_name && <p className="text-xs mt-0.5" style={{ color: '#d1d5db' }}>oleh {log.changed_by_name}</p>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Penilaian */}
          {complaint.status === 'selesai' && (
            <div className="rounded-2xl shadow-sm p-6" style={cardStyle}>
              <h4 className="font-bold mb-4" style={{ color: '#1a1a2e' }}>Penilaian dari User</h4>
              {complaint.rating ? (
                <>
                  <div className="flex items-center gap-0.5 mb-3">
                    {[1,2,3,4,5].map(s => (
                      <svg key={s} className="w-6 h-6" viewBox="0 0 24 24"
                        fill={complaint.rating >= s ? '#FBBF24' : 'none'}
                        stroke={complaint.rating >= s ? '#F59E0B' : '#D1D5DB'}
                        strokeWidth="1.5">
                        <path strokeLinecap="round" strokeLinejoin="round"
                          d="M11.48 3.499a.562.562 0 011.04 0l2.125 5.111a.563.563 0 00.475.345l5.518.442c.499.04.701.663.321.988l-4.204 3.602a.563.563 0 00-.182.557l1.285 5.385a.562.562 0 01-.84.61l-4.725-2.885a.563.563 0 00-.586 0L6.982 20.54a.562.562 0 01-.84-.61l1.285-5.386a.562.562 0 00-.182-.557l-4.204-3.602a.563.563 0 01.321-.988l5.518-.442a.563.563 0 00.475-.345L11.48 3.5z" />
                      </svg>
                    ))}
                    <span className="text-sm font-semibold ml-2" style={{ color: '#F59E0B' }}>{complaint.rating}/5</span>
                  </div>
                  {complaint.feedback ? (
                    <p className="text-sm italic px-4 py-3 rounded-xl"
                      style={{ color: '#6b7280', backgroundColor: '#fdf0f0', border: '1px solid #fbcfe8' }}>
                      "{complaint.feedback}"
                    </p>
                  ) : (
                    <p className="text-sm" style={{ color: '#9ca3af' }}>User tidak memberikan komentar tambahan.</p>
                  )}
                </>
              ) : (
                <p className="text-sm" style={{ color: '#9ca3af' }}>User belum memberikan penilaian.</p>
              )}
            </div>
          )}

          {/* Komentar */}
          <div className="rounded-2xl shadow-sm p-6" style={cardStyle}>
            <h4 className="font-bold mb-4" style={{ color: '#1a1a2e' }}>
              Komentar <span className="font-normal text-sm" style={{ color: '#f9a8d4' }}>({complaint.comments?.length || 0})</span>
            </h4>
            <div className="flex flex-col gap-4 mb-5">
              {complaint.comments?.length === 0 && (
                <p className="text-sm" style={{ color: '#9ca3af' }}>Belum ada komentar.</p>
              )}
              {complaint.comments?.map((c, i) => (
                <div key={i} className="flex gap-3">
                  <div className="w-8 h-8 rounded-full flex-shrink-0 overflow-hidden"
                    style={{ background: 'linear-gradient(135deg, #f9a8d4, #ec4899)' }}>
                    {c.profile_photo ? (
                      <img src={`http://localhost:5000${c.profile_photo}`} alt="" className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-white font-bold text-xs">
                        {c.name?.[0]?.toUpperCase() || 'U'}
                      </div>
                    )}
                  </div>
                  <div className="flex-1 px-4 py-3 rounded-xl"
                    style={{ backgroundColor: '#fdf0f0', border: '1px solid #fbcfe8' }}>
                    <div className="flex items-center gap-2 mb-1">
                      <p className="text-sm font-semibold" style={{ color: '#1a1a2e' }}>{c.name}</p>
                      <p className="text-xs" style={{ color: '#d1d5db' }}>
                        {new Date(c.created_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })}
                      </p>
                    </div>
                    <p className="text-sm" style={{ color: '#4b5563' }}>{c.comment}</p>
                  </div>
                </div>
              ))}
            </div>
            <form onSubmit={handleComment} className="flex gap-3">
              <input type="text" value={comment} onChange={e => setComment(e.target.value)}
                placeholder="Tulis komentar ke user..."
                className="flex-1 px-4 py-2.5 rounded-xl text-sm focus:outline-none transition-colors"
                style={inputStyle} />
              <button type="submit" disabled={submittingComment || !comment.trim()}
                className="px-5 py-2.5 rounded-xl font-semibold text-sm text-white transition-opacity disabled:opacity-50 hover:opacity-90"
                style={{ background: 'linear-gradient(135deg, #f472b6 0%, #ec4899 100%)' }}>
                Kirim
              </button>
            </form>
          </div>

        </div>
      </main>
    </div>
  );
}