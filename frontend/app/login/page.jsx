'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import api from '@/lib/api';
import { saveAuth, getRedirectByRole, isAuthenticated } from '@/lib/auth';

export default function LoginPage() {
  const router = useRouter();
  const [form, setForm] = useState({ email: '', password: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showPassword, setShowPassword] = useState(false);

 useEffect(() => {}, []);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const res = await api.post('/auth/login', {
        email: form.email,
        password: form.password,
      });

      const { token, user } = res.data;
      saveAuth(token, user);
      router.push(getRedirectByRole(user.role));
    } catch (err) {
      const msg =
        err.response?.data?.message ||
        err.response?.data?.error ||
        'Login gagal. Periksa email dan password kamu.';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#fdf0f0] dark:bg-gray-900 flex items-center justify-center px-4">
      <div className="fixed top-[-100px] left-[-100px] w-[400px] h-[400px] rounded-full opacity-30 pointer-events-none" style={{ background: 'radial-gradient(circle, #f9a8d4, transparent)' }} />
      <div className="fixed bottom-[-80px] right-[-80px] w-[350px] h-[350px] rounded-full opacity-20 pointer-events-none" style={{ background: 'radial-gradient(circle, #c084fc, transparent)' }} />

      <div className="w-full max-w-md relative z-10">
        <div className="text-center mb-8">
          <h1 style={{ fontFamily: "'Playfair Display', serif" }} className="text-4xl font-black text-[#1a1a2e] dark:text-white">
            Lapchiww
          </h1>
          <p className="text-gray-500 dark:text-gray-400 text-sm mt-2">Masuk dan mulai sampaikan suara kamu</p>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-3xl shadow-sm border border-gray-100 dark:border-gray-700 p-8">
          <h2 style={{ fontFamily: "'Playfair Display', serif" }} className="text-2xl font-black text-[#1a1a2e] dark:text-white mb-1">
            Selamat Datang!
          </h2>
          <p className="text-gray-400 text-sm mb-7">
            Belum punya akun?{' '}
            <Link href="/register" className="text-pink-400 font-semibold hover:text-pink-500 transition-colors">
              Daftar sekarang
            </Link>
          </p>

          {error && (
            <div className="mb-5 px-4 py-3 rounded-xl bg-red-50 dark:bg-red-900/20 border border-red-100 dark:border-red-800 text-red-500 dark:text-red-400 text-sm">{error}</div>
          )}

          <form onSubmit={handleSubmit} className="flex flex-col gap-5">
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold tracking-widest text-gray-500 dark:text-gray-400 uppercase">Email</label>
              <input
                type="email"
                name="email"
                value={form.email}
                onChange={handleChange}
                placeholder="kamu@email.com"
                required
                className="w-full px-4 py-3 rounded-xl border border-gray-200 dark:border-gray-600 bg-gray-50 dark:bg-gray-700 text-[#1a1a2e] dark:text-white placeholder-gray-400 text-sm focus:outline-none focus:ring-2 focus:ring-pink-300 focus:border-transparent transition-all"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold tracking-widest text-gray-500 dark:text-gray-400 uppercase">Password</label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  name="password"
                  value={form.password}
                  onChange={handleChange}
                  placeholder="••••••••"
                  required
                  className="w-full px-4 py-3 rounded-xl border border-gray-200 dark:border-gray-600 bg-gray-50 dark:bg-gray-700 text-[#1a1a2e] dark:text-white placeholder-gray-400 text-sm focus:outline-none focus:ring-2 focus:ring-pink-300 focus:border-transparent transition-all pr-11"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-pink-400 transition-colors text-lg"
                >
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 rounded-xl font-semibold text-white transition-all duration-200 mt-1 disabled:opacity-60 disabled:cursor-not-allowed"
              style={{ background: loading ? '#f9a8d4' : 'linear-gradient(135deg, #f472b6 0%, #ec4899 50%, #db2777 100%)' }}
            >
              {loading ? (
                <span className="flex items-center justify-center gap-2">
                  <svg className="animate-spin w-4 h-4" viewBox="0 0 24 24" fill="none">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
                  </svg>
                  Masuk...
                </span>
              ) : 'Masuk Sekarang'}
            </button>
          </form>
        </div>

        <p className="text-center text-xs text-gray-400 mt-6">© 2026 Lapchiww · Platform Pelaporan Warga Depok</p>
      </div>
    </div>
  );
}