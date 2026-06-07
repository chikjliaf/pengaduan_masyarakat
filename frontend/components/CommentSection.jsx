'use client';

import { useEffect, useState, useCallback } from 'react';
import api from '@/lib/api';
import { getUser } from '@/lib/auth';

function CommentItem({ comment }) {
  return (
    <div className="py-4 border-b border-gray-100 last:border-b-0">
      <div className="flex items-start justify-between gap-3 mb-2">
        <div className="min-w-0">
          <p className="text-sm font-semibold text-[#1a1a2e] dark:text-white truncate">
            {comment.user_name || comment.name || 'User'}
          </p>
          <p className="text-xs text-gray-400">
            {comment.created_at
              ? new Date(comment.created_at).toLocaleString('id-ID', {
                  day: 'numeric',
                  month: 'short',
                  year: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit',
                })
              : '-'}
          </p>
        </div>
      </div>
      <p className="text-sm text-gray-600 dark:text-gray-300 leading-relaxed whitespace-pre-wrap">
        {comment.comment || comment.text || '-'}
      </p>
    </div>
  );
}

export default function CommentSection({ complaintId }) {
  const [comments, setComments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [commentText, setCommentText] = useState('');

  const fetchComments = useCallback(async () => {
    if (!complaintId) return;

    try {
      // Endpoint backend untuk detail sudah mengembalikan field `comments`
      const res = await api.get(`/complaints/${complaintId}`);
      const data = res.data?.data || res.data || {};
      setComments(data.comments || []);
    } catch (err) {
      console.error('Fetch comments error:', err);
    } finally {
      setLoading(false);
    }
  }, [complaintId]);

  useEffect(() => {
    const u = getUser();
    if (!u) return;
    fetchComments();
  }, [fetchComments]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!commentText.trim()) return;
    if (!complaintId) return;

    try {
      setSubmitting(true);
      await api.post(`/complaints/${complaintId}/comment`, {
        comment: commentText,
      });
      setCommentText('');
      await fetchComments();
    } catch (err) {
      console.error('Submit comment error:', err);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mt-8">
      <div className="flex items-center gap-2 mb-4">
        <span className="text-lg">💬</span>
        <h3 className="font-black text-[#1a1a2e] dark:text-white text-lg">Komentar</h3>
      </div>

      <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-100 dark:border-gray-700 shadow-sm p-6">
        <form onSubmit={handleSubmit} className="flex flex-col gap-3">
          <textarea
            value={commentText}
            onChange={(e) => setCommentText(e.target.value)}
            placeholder="Tulis komentar..."
            className="w-full min-h-[100px] px-4 py-3 rounded-xl border border-gray-200 dark:border-gray-600 bg-gray-50 dark:bg-gray-700 text-[#1a1a2e] dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-pink-300"
          />
          <div className="flex items-center justify-between gap-3">
            <p className="text-xs text-gray-400">
              Anda akan melihat komentar di bawah (seperti Youtube).
            </p>
            <button
              type="submit"
              disabled={submitting || !commentText.trim()}
              className="px-5 py-2.5 rounded-full bg-pink-400 hover:bg-pink-500 text-white font-semibold text-sm disabled:opacity-50"
            >
              {submitting ? 'Mengirim...' : 'Kirim Komentar'}
            </button>
          </div>
        </form>

        <div className="mt-6">
          {loading ? (
            <div className="py-6 text-center text-gray-400 text-sm">Memuat komentar...</div>
          ) : comments.length === 0 ? (
            <div className="py-6 text-center">
              <p className="text-4xl mb-2">📭</p>
              <p className="text-gray-500 font-semibold">Belum ada komentar</p>
            </div>
          ) : (
            <div className="divide-y divide-gray-50 dark:divide-gray-700">
              {comments.map((c, i) => (
                <CommentItem key={c.id || c._id || i} comment={c} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

