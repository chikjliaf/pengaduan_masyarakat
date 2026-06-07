'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { useRouter, useParams } from 'next/navigation';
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
      <div className="w-full h-full flex items-center justify-center text-gray-400 text-sm" style={{ backgroundColor: '#fdf0f0' }}>
        Koordinat tidak tersedia
      </div>
    );
  }

  return <div ref={mapRef} style={{ height: '100%', width: '100%' }} />;
}

export default function UserComplaintDetailPage() {
  const router = useRouter();
  const params = useParams();
  const id = params?.id;

  const [complaint, setComplaint] = useState(null);
  const [loading, setLoading] = useState(true);
  const [comment, setComment] = useState('');
  const [submittingComment, setSubmittingComment] = useState(false);
  const [rating, setRating] = useState(0);
  const [feedback, setFeedback] = useState('');
  const [submittingFeedback, setSubmittingFeedback] = useState(false);
  const [feedbackSuccess, setFeedbackSuccess] = useState('');
  const [currentUser] = useState(() => getUser());

  const fetchComplaint = useCallback(async () => {
    if (!id) return;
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
    const user = getUser();
    if (!user) { router.replace('/login'); return; }
    if (!id) return;
    fetchComplaint();
  }, [id, router, fetchComplaint]);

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

  const handleFeedback = async (e) => {
    e.preventDefault();
    if (!rating) { alert('Pilih rating dulu'); return; }
    setSubmittingFeedback(true);
    try {
      await api.post(`/complaints/${id}/feedback`, { rating, feedback });
      setFeedbackSuccess('Terima kasih atas feedback kamu!');
      fetchComplaint();
    } catch (err) {
      alert(err.response?.data?.message || 'Gagal kirim feedback');
    } finally {
      setSubmittingFeedback(false);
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
      <p className="text-gray-400">Laporan tidak ditemukan</p>
    </div>
  );

  const beforeImages = complaint.images?.filter(i => i.type === 'before') || [];
  const afterImages = complaint.images?.filter(i => i.type === 'after') || [];

  return (
    <div className="min-h-screen flex" style={{ backgroundColor: '#fdf0f0' }}>

      {/* Sidebar */}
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
            { href: '/user/complaints', label: 'Laporan Saya', active: true },
            { href: '/user/profile', label: 'Profil' },
          ].map(item => (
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

      {/* Main */}
      <main className="flex-1 lg:ml-64 min-w-0">

        {/* Topbar */}
        <div className="sticky top-0 z-20 backdrop-blur border-b px-6 py-4 flex items-center justify-between"
          style={{ backgroundColor: 'rgba(253,240,240,0.85)', borderColor: '#fbcfe8' }}>
          <div className="flex items-center gap-3">
            <Link href="/user/complaints" className="text-sm font-medium transition-opacity hover:opacity-70"
              style={{ color: '#ec4899' }}>
              Kembali
            </Link>
            <span style={{ color: '#fbcfe8' }}>/</span>
            <h2 className="font-black text-lg truncate" style={{ color: '#1a1a2e' }}>{complaint.title}</h2>
          </div>
          <NotificationBell />
        </div>

        <div className="p-6 max-w-3xl mx-auto flex flex-col gap-5">

          {/* Main complaint card */}
          <div className="bg-white rounded-2xl shadow-sm p-6" style={{ border: '1px solid #fbcfe8' }}>
            <div className="flex items-start justify-between gap-3 mb-4">
              <div>
                <h3 className="font-black text-xl mb-1" style={{ color: '#1a1a2e' }}>{complaint.title}</h3>
                <p className="text-xs text-gray-400">
                  {complaint.category_name} · {new Date(complaint.created_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}
                </p>
              </div>
              <StatusBadge status={complaint.status} />
            </div>

            <div className="p-4 rounded-xl mb-4" style={{ backgroundColor: '#fdf0f0' }}>
              <p className="text-xs text-gray-400">
                Lokasi: <span className="font-medium text-gray-600">{complaint.address}</span>
              </p>
              {complaint.assigned_to && (
                <p className="text-xs text-gray-400 mt-1">
                  Ditugaskan ke: <span className="font-semibold text-gray-600">{complaint.assigned_to}</span>
                </p>
              )}
            </div>

            <p className="text-sm text-gray-600 leading-relaxed mb-4">{complaint.description}</p>

            {complaint.status === 'rejected' && complaint.reject_reason && (
              <div className="mb-4 px-4 py-3 rounded-xl bg-red-50 border border-red-100 text-red-500 text-sm">
                <p className="font-semibold mb-1">Alasan Penolakan:</p>
                <p>{complaint.reject_reason}</p>
              </div>
            )}

            {beforeImages.length > 0 && (
              <div className="mb-5">
                <p className="text-xs font-semibold uppercase tracking-widest mb-2" style={{ color: '#f9a8d4' }}>Foto Laporan</p>
                <div className="flex gap-2 flex-wrap">
                  {beforeImages.map((img, i) => (
                    <img key={i} src={`http://localhost:5000${img.image_url}`} alt=""
                      className="w-24 h-24 object-cover rounded-xl" style={{ border: '1px solid #fbcfe8' }} />
                  ))}
                </div>
              </div>
            )}

            <div>
              <p className="text-xs font-semibold uppercase tracking-widest mb-2" style={{ color: '#f9a8d4' }}>Lokasi di Peta</p>
              <div className="rounded-xl overflow-hidden" style={{ height: '280px', border: '1px solid #fbcfe8' }}>
                <ComplaintMap latitude={complaint.latitude} longitude={complaint.longitude} />
              </div>
            </div>

            {afterImages.length > 0 && (
              <div className="mt-5">
                <p className="text-xs font-semibold uppercase tracking-widest mb-2" style={{ color: '#f9a8d4' }}>Foto Hasil Pengerjaan</p>
                <div className="flex gap-2 flex-wrap">
                  {afterImages.map((img, i) => (
                    <img key={i} src={`http://localhost:5000${img.image_url}`} alt=""
                      className="w-24 h-24 object-cover rounded-xl" style={{ border: '1px solid #fbcfe8' }} />
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Timeline */}
          {complaint.status_logs?.length > 0 && (
            <div className="bg-white rounded-2xl shadow-sm p-6" style={{ border: '1px solid #fbcfe8' }}>
              <h4 className="font-bold mb-4" style={{ color: '#1a1a2e' }}>Timeline Progress</h4>
              <div className="flex flex-col gap-3">
                {complaint.status_logs.map((log, i) => (
                  <div key={i} className="flex gap-3 items-start">
                    <div className="w-2 h-2 rounded-full mt-1.5 flex-shrink-0" style={{ backgroundColor: '#f472b6' }} />
                    <div>
                      <div className="flex items-center gap-2">
                        <StatusBadge status={log.status} />
                        <span className="text-xs text-gray-400">
                          {new Date(log.created_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}
                        </span>
                      </div>
                      {log.note && <p className="text-xs text-gray-500 mt-1">{log.note}</p>}
                      {log.changed_by_name && <p className="text-xs text-gray-400 mt-0.5">oleh {log.changed_by_name}</p>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Feedback form */}
          {complaint.status === 'selesai' && !complaint.rating && (
            <div className="bg-white rounded-2xl shadow-sm p-6" style={{ border: '1px solid #fbcfe8' }}>
              <h4 className="font-bold mb-1" style={{ color: '#1a1a2e' }}>Berikan Rating & Feedback</h4>
              <p className="text-xs text-gray-400 mb-4">Laporan kamu sudah selesai ditangani! Bagaimana pelayanannya?</p>

              {feedbackSuccess && (
                <div className="mb-4 px-4 py-3 rounded-xl bg-green-50 border border-green-100 text-green-600 text-sm">
                  {feedbackSuccess}
                </div>
              )}

              <form onSubmit={handleFeedback} className="flex flex-col gap-4">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-widest mb-2" style={{ color: '#f9a8d4' }}>Rating</p>
                  <div className="flex gap-2">
                    {[1, 2, 3, 4, 5].map(star => (
                      <button key={star} type="button" onClick={() => setRating(star)}
                        className={`text-2xl transition-transform hover:scale-110 ${rating >= star ? 'opacity-100' : 'opacity-30'}`}>
                        ⭐
                      </button>
                    ))}
                  </div>
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-semibold tracking-widest uppercase" style={{ color: '#f9a8d4' }}>Komentar (opsional)</label>
                  <textarea value={feedback} onChange={e => setFeedback(e.target.value)}
                    placeholder="Ceritakan pengalamanmu..." rows={3}
                    className="w-full px-4 py-3 rounded-xl text-sm placeholder-gray-400 focus:outline-none resize-none"
                    style={{ border: '1px solid #fbcfe8', backgroundColor: '#fdf0f0', color: '#1a1a2e' }} />
                </div>
                <button type="submit" disabled={submittingFeedback || !rating}
                  className="self-start px-6 py-2.5 rounded-xl font-semibold text-white text-sm disabled:opacity-50 transition-opacity hover:opacity-90"
                  style={{ background: 'linear-gradient(135deg, #f472b6 0%, #ec4899 100%)' }}>
                  {submittingFeedback ? 'Mengirim...' : 'Kirim Feedback'}
                </button>
              </form>
            </div>
          )}

          {/* Feedback display */}
          {complaint.status === 'selesai' && complaint.rating && (
            <div className="bg-white rounded-2xl shadow-sm p-6" style={{ border: '1px solid #fbcfe8' }}>
              <h4 className="font-bold mb-3" style={{ color: '#1a1a2e' }}>Rating & Feedback Kamu</h4>
              <div className="flex gap-1 mb-2">
                {[1, 2, 3, 4, 5].map(star => (
                  <span key={star} className={`text-xl ${complaint.rating >= star ? 'opacity-100' : 'opacity-20'}`}>⭐</span>
                ))}
              </div>
              {complaint.feedback && <p className="text-sm text-gray-600">{complaint.feedback}</p>}
            </div>
          )}

          {/* Comments */}
          <div className="bg-white rounded-2xl shadow-sm p-6" style={{ border: '1px solid #fbcfe8' }}>
            <h4 className="font-bold mb-4" style={{ color: '#1a1a2e' }}>Diskusi ({complaint.comments?.length || 0})</h4>
            <div className="flex flex-col gap-4 mb-5">
              {complaint.comments?.length === 0 && <p className="text-sm text-gray-400">Belum ada komentar.</p>}
              {complaint.comments?.map((c, i) => (
                <div key={i} className="flex gap-3">
                  <div className="w-8 h-8 rounded-full flex-shrink-0 overflow-hidden"
                    style={{ backgroundColor: '#f472b6' }}>
                    {currentUser?.profile_photo ? (
                      <img src={`http://localhost:5000${currentUser.profile_photo}`} alt="" className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-white font-bold text-xs">
                        {c.name?.[0]?.toUpperCase() || 'U'}
                      </div>
                    )}
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <p className="text-sm font-semibold" style={{ color: '#1a1a2e' }}>{c.name}</p>
                      <p className="text-xs text-gray-400">
                        {new Date(c.created_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })}
                      </p>
                    </div>
                    <p className="text-sm text-gray-600">{c.comment}</p>
                  </div>
                </div>
              ))}
            </div>
            <form onSubmit={handleComment} className="flex gap-3">
              <input type="text" value={comment} onChange={e => setComment(e.target.value)}
                placeholder="Tulis komentar..."
                className="flex-1 px-4 py-2.5 rounded-xl text-sm placeholder-gray-400 focus:outline-none"
                style={{ border: '1px solid #fbcfe8', backgroundColor: '#fdf0f0', color: '#1a1a2e' }} />
              <button type="submit" disabled={submittingComment || !comment.trim()}
                className="px-5 py-2.5 rounded-xl font-semibold text-white text-sm disabled:opacity-50 transition-opacity hover:opacity-90"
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