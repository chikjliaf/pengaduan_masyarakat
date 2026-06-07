'use client';

import { useRouter } from 'next/navigation';
import { Navbar } from '../components/Navbar';
import dynamic from 'next/dynamic';
import { useEffect, useRef, useState } from 'react';
const MapSection = dynamic(() => import('../components/MapSection'), { ssr: false });

function useCountUp(target, duration = 2000, suffix = '') {
  const [display, setDisplay] = useState('0');
  const rafRef = useRef(null);

  useEffect(() => {
    const numericTarget = parseFloat(target.replace(/[^0-9.]/g, ''));
    const prefix = target.match(/^[^0-9]*/)?.[0] || '';
    const rawSuffix = target.replace(/^[^0-9]*/, '').replace(/[0-9.]+/, '') || suffix;

    let start = null;
    const step = (timestamp) => {
      if (!start) start = timestamp;
      const progress = Math.min((timestamp - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = eased * numericTarget;
      const formatted = Number.isInteger(numericTarget)
        ? Math.floor(current).toLocaleString()
        : current.toFixed(1);
      setDisplay(`${prefix}${formatted}${rawSuffix}`);
      if (progress < 1) rafRef.current = requestAnimationFrame(step);
    };
    rafRef.current = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafRef.current);
  }, [target]);

  return display;
}

function AnimatedStat({ value, label }) {
  const [triggered, setTriggered] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => { if (entry.isIntersecting) setTriggered(true); },
      { threshold: 0.5 }
    );
    if (ref.current) observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);

  const displayed = useCountUp(triggered ? value : '0', 2000);

  return (
    <div ref={ref} className="text-center">
      <p className="text-3xl font-bold text-pink-400">{triggered ? displayed : '0'}</p>
      <p className="text-xs font-semibold tracking-widest text-gray-400 mt-1">{label}</p>
    </div>
  );
}

function FlipCard({ icon, bg, title, desc, backGradient }) {
  const [flipped, setFlipped] = useState(false);

  return (
    <div
      className="h-52 cursor-pointer"
      style={{ perspective: '800px' }}
      onMouseEnter={() => setFlipped(true)}
      onMouseLeave={() => setFlipped(false)}
    >
      <div
        style={{
          position: 'relative',
          width: '100%',
          height: '100%',
          transformStyle: 'preserve-3d',
          transition: 'transform 0.6s cubic-bezier(0.4,0.2,0.2,1)',
          transform: flipped ? 'rotateY(180deg)' : 'rotateY(0deg)',
        }}
      >
        {/* Front */}
        <div
          style={{ backfaceVisibility: 'hidden', WebkitBackfaceVisibility: 'hidden', position: 'absolute', inset: 0 }}
          className="bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-sm border border-gray-100 dark:border-gray-700 flex flex-col"
        >
          <div className={`w-12 h-12 ${bg} rounded-xl flex items-center justify-center text-xl mb-5`}>{icon}</div>
          <h3 className="font-bold text-[#1a1a2e] dark:text-white text-base mb-2">{title}</h3>
          <p className="text-gray-500 dark:text-gray-400 text-sm leading-relaxed line-clamp-3">{desc}</p>
        </div>
        {/* Back */}
        <div
          style={{
            backfaceVisibility: 'hidden',
            WebkitBackfaceVisibility: 'hidden',
            position: 'absolute',
            inset: 0,
            transform: 'rotateY(180deg)',
            background: backGradient,
          }}
          className="rounded-2xl p-6 shadow-sm flex flex-col items-center justify-center text-center"
        >
          <div className="text-4xl mb-3">{icon}</div>
          <h3 className="font-bold text-gray-700 text-base mb-2">{title}</h3>
          <p className="text-gray-600 text-sm leading-relaxed">{desc}</p>
        </div>
      </div>
    </div>
  );
}

function TestimonialCarousel({ testimonials }) {
  const trackRef = useRef(null);

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    let x = 0;
    let animId;
    const speed = 0.4;
    const animate = () => {
      x -= speed;
      const halfWidth = track.scrollWidth / 2;
      if (Math.abs(x) >= halfWidth) x = 0;
      track.style.transform = `translateX(${x}px)`;
      animId = requestAnimationFrame(animate);
    };
    animId = requestAnimationFrame(animate);

    const pause = () => cancelAnimationFrame(animId);
    const resume = () => { animId = requestAnimationFrame(animate); };
    track.addEventListener('mouseenter', pause);
    track.addEventListener('mouseleave', resume);

    return () => {
      cancelAnimationFrame(animId);
      track.removeEventListener('mouseenter', pause);
      track.removeEventListener('mouseleave', resume);
    };
  }, []);

  const doubled = [...testimonials, ...testimonials];

  return (
    <div className="overflow-hidden w-full">
      <div ref={trackRef} className="flex gap-5 w-max" style={{ willChange: 'transform' }}>
        {doubled.map(({ name, role, tag, tagColor, initial, avatarBg, quote }, i) => (
          <div
            key={`${name}-${i}`}
            className="bg-white dark:bg-gray-800 rounded-2xl p-6 border border-gray-100 dark:border-gray-700 shadow-sm flex flex-col gap-4 flex-shrink-0"
            style={{ width: '320px' }}
          >
            <div className="flex gap-1">
              {[...Array(5)].map((_, j) => (
                <span key={j} className="text-pink-300 text-sm">★</span>
              ))}
            </div>
            <p className="text-gray-500 dark:text-gray-300 text-sm leading-relaxed italic">
              <span className="text-pink-300 text-2xl leading-none mr-1">"</span>
              {quote}
            </p>
            <div className="flex items-center gap-3 mt-auto pt-2 border-t border-gray-50 dark:border-gray-700">
              <div className={`w-9 h-9 rounded-full ${avatarBg} flex items-center justify-center text-white font-bold text-sm flex-shrink-0`}>
                {initial}
              </div>
              <div>
                <p className="font-bold text-[#1a1a2e] dark:text-white text-sm">{name}</p>
                <p className="text-gray-400 text-xs">{role}</p>
              </div>
              <span className={`ml-auto text-xs font-semibold px-3 py-1 rounded-full ${tagColor}`}>
                {tag}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

const testimonials = [
  { name: "Rina Kusuma", role: "Warga Beji, Depok", tag: "Infrastruktur", tagColor: "bg-pink-100 text-pink-500", initial: "R", avatarBg: "bg-pink-300", quote: "Saya lapor soal jalan rusak di depan sekolah anak saya, dan dalam 3 hari sudah ada tim yang datang buat survei. Nggak nyangka secepat ini prosesnya!" },
  { name: "Dimas Prasetyo", role: "Mahasiswa, Sukmajaya", tag: "Kebersihan", tagColor: "bg-blue-100 text-blue-500", initial: "D", avatarBg: "bg-purple-300", quote: "Fitur pantau status laporannya keren banget. Aku bisa tahu persis laporan aku ada di tahap mana, transparan banget. Ini yang kita butuhkan!" },
  { name: "Sari Anggraini", role: "Guru SD, Pancoran Mas", tag: "Kemudahan Pakai", tagColor: "bg-green-100 text-green-600", initial: "S", avatarBg: "bg-teal-300", quote: "Tampilannya bersih dan mudah dipahami bahkan untuk orang yang kurang melek teknologi sekalipun. Ibu saya usia 55 tahun pun bisa pakai sendiri!" },
  { name: "Agus Firmansyah", role: "RT/RW, Cilodong", tag: "Peta Laporan", tagColor: "bg-orange-100 text-orange-500", initial: "A", avatarBg: "bg-green-300", quote: "Peta laporan real-timenya sangat membantu. Saya bisa lihat masalah apa yang sedang ditangani di sekitar lingkungan saya. Aplikasi wajib punya!" },
  { name: "Nurul Hidayah", role: "Ibu Rumah Tangga, Cimanggis", tag: "Lingkungan", tagColor: "bg-yellow-100 text-yellow-600", initial: "N", avatarBg: "bg-blue-300", quote: "Respon dari tim Lapchiww lewat fitur chat sangat cepat dan ramah. Masalah banjir di RT saya berhasil dilaporkan dan ditindaklanjuti dalam seminggu." },
  { name: "Bagas Wicaksono", role: "Pegawai Swasta, Sawangan", tag: "Keamanan", tagColor: "bg-purple-100 text-purple-500", initial: "B", avatarBg: "bg-pink-400", quote: "Platform ini bikin saya percaya bahwa suara warga itu didengar. Sudah 5 laporan saya submit, semuanya ditindaklanjuti dengan baik. Lanjutkan Lapchiww!" },
];

const FLIP_CARDS = [
  { bg: "bg-pink-100 dark:bg-pink-900/30", title: "Login & Register", desc: "Buat akun dengan mudah dan aman. Verifikasi identitas untuk laporan yang valid dan terpercaya.", backGradient: "linear-gradient(135deg, #fbcfe8, #bfdbfe)" },
  { bg: "bg-blue-100 dark:bg-blue-900/30", title: "Dashboard User", desc: "Pantau seluruh aktivitas laporan dari satu tampilan dashboard yang intuitif dan informatif.", backGradient: "linear-gradient(135deg, #bfdbfe, #ddd6fe)" },
  { bg: "bg-purple-100 dark:bg-purple-900/30", title: "Buat Laporan", desc: "Sampaikan masalah atau keluhan dengan form yang sederhana. Sertakan foto, lokasi, dan keterangan.", backGradient: "linear-gradient(135deg, #fbcfe8, #ddd6fe)" },
  { bg: "bg-green-100 dark:bg-green-900/30", title: "Pantau Status Laporan", desc: "Lacak progress laporan secara real-time dari diterima, diproses, hingga selesai ditangani.", backGradient: "linear-gradient(135deg, #bfdbfe, #a5f3fc)" },
  { bg: "bg-yellow-100 dark:bg-yellow-900/30", title: "Hasil & Feedback", desc: "Terima notifikasi hasil penanganan. Berikan penilaian dan feedback untuk meningkatkan layanan.", backGradient: "linear-gradient(135deg, #fde68a, #fbcfe8)" },
  { bg: "bg-indigo-100 dark:bg-indigo-900/30", title: "Profile Management", desc: "Kelola profil, riwayat laporan, dan pengaturan notifikasi dari satu halaman profil personal.", backGradient: "linear-gradient(135deg, #ddd6fe, #bfdbfe)" },
];

export default function LandingPage() {
  const router = useRouter();

  const [isDark, setIsDark] = useState(false);

useEffect(() => {
  const check = () => setIsDark(document.documentElement.classList.contains('dark'));
  check();
  const observer = new MutationObserver(check);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
  return () => observer.disconnect();
}, []);

  return (
    <div className="min-h-screen dark:bg-gray-900">
      <Navbar logo={null} />

      <section id="hero" className="min-h-screen bg-[#fdf0f0] dark:bg-gray-900 flex flex-col items-center justify-center text-center px-6 pt-16">
        <span className="mb-6 inline-block rounded-full border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 px-4 py-1 text-xs font-semibold tracking-widest text-gray-600 dark:text-gray-300 uppercase">
          Sistem Pelaporan warga depok
        </span>
        <h1 style={{ fontFamily: "'Playfair Display', serif" }} className="text-3xl md:text-5xl font-black text-[#1a1a2e] dark:text-white leading-tight mb-2 max-w-3xl">
          jangan hanya berani di belakang<br />karena suara mu itu penting.
        </h1>
        <h2 style={{ fontFamily: "'Playfair Display', serif" }} className="text-3xl md:text-5xl font-black leading-tight mb-6">
          <span className="text-pink-400">Lapor </span>
          <span className="text-purple-300">Sekarang.</span>
        </h2>
        <p className="max-w-lg text-gray-500 dark:text-gray-400 text-base md:text-lg mb-10">
          Lapchiww adalah platform untuk melaporkan keluhan, aspirasi, dan permasalahan secara cepat, aman, dan terpercaya.
        </p>
        <div className="flex gap-4 mb-16">
          <button
            onClick={() => router.push('/register')}
            className="flex items-center gap-2 rounded-full bg-pink-400 hover:bg-pink-500 text-white font-semibold px-7 py-3 transition-colors"
          >
            Mulai Lapor
          </button>
          <button
            onClick={() => document.getElementById('peta-laporan')?.scrollIntoView({ behavior: 'smooth' })}
            className="flex items-center gap-2 rounded-full border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-200 font-semibold px-7 py-3 transition-colors"
          >
            Lihat Laporan
          </button>
        </div>
        <div className="flex flex-wrap justify-center gap-12 text-center">
          {[
            { value: "4200+", label: "LAPORAN MASUK" },
            { value: "98%", label: "DITANGANI" },
            { value: "11", label: "KECAMATAN" },
            { value: "247", label: "DUKUNGAN AKTIF" },
          ].map(({ value, label }) => (
            <AnimatedStat key={label} value={value} label={label} />
          ))}
        </div>
      </section>

      <section id="features" className="bg-[#fdf0f0] dark:bg-gray-900 px-6 py-20">
        <div className="max-w-5xl mx-auto">
          <p className="text-xs font-semibold tracking-widest text-pink-400 uppercase mb-3">Fitur Unggulan</p>
          <h2 style={{ fontFamily: "'Playfair Display', serif" }} className="text-4xl md:text-5xl font-black text-[#1a1a2e] dark:text-white mb-4">
            Semua yang Kamu Butuhkan
          </h2>
          <p className="text-gray-500 dark:text-gray-400 max-w-md mb-12">
            Dari registrasi hingga feedback — satu platform, solusi lengkap untuk pelaporan masyarakat.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {FLIP_CARDS.map((card) => (
              <FlipCard key={card.title} {...card} />
            ))}
          </div>
        </div>
      </section>

      <section id="how" className="bg-[#fdf0f0] dark:bg-gray-900 px-6 py-20">
        <div className="max-w-5xl mx-auto">
          <p className="text-xs font-semibold tracking-widest text-pink-400 uppercase mb-3">Cara Kerja</p>
          <h2 style={{ fontFamily: "'Playfair Display', serif" }} className="text-4xl md:text-5xl font-black text-[#1a1a2e] dark:text-white mb-4">
            Empat Langkah Mudah
          </h2>
          <p className="text-gray-500 dark:text-gray-400 max-w-md mb-12">
            Proses pelaporan yang simple dan transparan dari awal hingga selesai.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-5">
            {[
              { step: "1", title: "Login / Register", desc: "Daftarkan diri atau masuk dengan akun yang sudah ada. Verifikasi identitasmu." },
              { step: "2", title: "Buat Laporan", desc: "Isi form laporan dengan detail masalah, lokasi di peta, dan lampirkan bukti pendukung." },
              { step: "3", title: "Pantau Status", desc: "Ikuti perkembangan laporan secara real-time. Dapatkan notifikasi di setiap tahap penanganan." },
              { step: "4", title: "Selesai & Feedback", desc: "Konfirmasi penyelesaian masalah dan berikan penilaian terhadap kualitas penanganan." },
            ].map(({ step, title, desc }) => (
              <div
                key={step}
                className="bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-sm border border-gray-100 dark:border-gray-700 hover:shadow-md hover:-translate-y-1 transition-all duration-300 text-center"
              >
                <div
                  className="w-12 h-12 rounded-full bg-gradient-to-br from-pink-300 to-pink-500 flex items-center justify-center text-white font-bold text-lg mx-auto mb-5"
                  style={{ fontFamily: "'Playfair Display', serif" }}
                >
                  {step}
                </div>
                <h3 className="font-bold text-[#1a1a2e] dark:text-white text-base mb-2">{title}</h3>
                <p className="text-gray-500 dark:text-gray-400 text-sm leading-relaxed">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="peta-laporan">
        <MapSection />
      </section>

      <section id="about" className="bg-[#fdf0f0] dark:bg-gray-900 px-6 py-20">
        <div className="max-w-5xl mx-auto">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-16 items-center">
            <div className="flex flex-col gap-5">
              <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 border border-gray-100 dark:border-gray-700 shadow-sm">
                <p className="text-xs font-semibold tracking-widest text-pink-400 uppercase mb-3">Laporan Terbaru</p>
                <p className="font-bold text-[#1a1a2e] dark:text-white text-base mb-1">Banjir Taman Duta Raya</p>
                <p className="text-sm text-gray-500 dark:text-gray-400">Status: Sedang Ditangani</p>
              </div>
              <div className="grid grid-cols-2 gap-5">
                <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 border border-gray-100 dark:border-gray-700 shadow-sm">
                  <p className="text-xs font-semibold tracking-widest text-pink-400 uppercase mb-3">Statistik Hari Ini</p>
                  <p style={{ fontFamily: "'Playfair Display', serif" }} className="text-4xl font-black text-pink-400 mb-1">47</p>
                  <p className="text-sm text-gray-500 dark:text-gray-400">Laporan masuk hari ini</p>
                </div>
                <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 border border-gray-100 dark:border-gray-700 shadow-sm">
                  <p className="text-xs font-semibold tracking-widest text-pink-400 uppercase mb-3">Response Time</p>
                  <p style={{ fontFamily: "'Playfair Display', serif" }} className="text-4xl font-black text-pink-400 mb-1">2.4 Jam</p>
                  <p className="text-sm text-gray-500 dark:text-gray-400">Rata-rata waktu respons</p>
                </div>
              </div>
            </div>
            <div>
              <p className="text-xs font-semibold tracking-widest text-pink-400 uppercase mb-4">Tentang Lapchiww</p>
              <h2 style={{ fontFamily: "'Playfair Display', serif" }} className="text-4xl md:text-5xl font-black text-[#1a1a2e] dark:text-white leading-tight mb-6">
                Transparansi adalah Kunci Kami
              </h2>
              <p className="text-gray-500 dark:text-gray-400 text-base leading-relaxed mb-4">
                Lapchiww membantu warga Depok untuk menyampaikan laporan dan aspirasi kepada pemerintah dengan proses yang cepat, mudah, dan terstruktur.
              </p>
              <p className="text-gray-500 dark:text-gray-400 text-base leading-relaxed mb-4">
                Kami percaya setiap suara berhak didengar dan setiap laporan layak ditindaklanjuti demi terciptanya pelayanan publik yang lebih baik.
              </p>
              <p className="text-gray-500 dark:text-gray-400 text-base leading-relaxed mb-8">
                Karena, perubahan yang baik dimulai dari masyarakat yang berani menyampaikan suaranya.
              </p>
              <button
                onClick={() => router.push('/register')}
                className="rounded-full bg-pink-300 hover:bg-pink-400 text-white font-semibold px-8 py-3 transition-colors"
              >
                Bergabung Sekarang
              </button>
            </div>
          </div>
        </div>
      </section>

      <section className="bg-[#fdf0f0] dark:bg-gray-900 px-6 py-20 overflow-hidden">
        <div className="max-w-5xl mx-auto mb-12">
          <p className="text-xs font-semibold tracking-widest text-pink-400 uppercase mb-3">Kata Mereka</p>
          <h2 style={{ fontFamily: "'Playfair Display', serif" }} className="text-4xl md:text-5xl font-black text-[#1a1a2e] dark:text-white mb-4">
            Pengguna Lapchiww Bicara
          </h2>
          <p className="text-gray-500 dark:text-gray-400 max-w-md">
            Ribuan warga Depok sudah merasakan manfaat melaporkan masalah lewat Lapchiww.
          </p>
        </div>
        <TestimonialCarousel testimonials={testimonials} />
      </section>

      <footer
  className="px-6 py-16"
  style={{
    background: isDark
      ? '#1a1120'
      : 'linear-gradient(135deg, #fce7f3 0%, #dbeafe 100%)',
  }}
>
        <div className="max-w-5xl mx-auto">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-12 mb-12">
            <div>
              <h3 style={{ fontFamily: "'Playfair Display', serif" }} className="text-xl font-black text-[#1a1a2e] dark:text-white mb-4">
                Lapchiww
              </h3>
              <p className="text-gray-500 dark:text-gray-400 text-sm leading-relaxed">
                Platform pelaporan masyarakat digital yang transparan, cepat, dan terpercaya untuk warga Depok yang lebih baik.
              </p>
            </div>
            <div>
              <p className="text-xs font-semibold tracking-widest text-gray-400 dark:text-gray-500 uppercase mb-6">Navigasi</p>
              <ul className="flex flex-col gap-3">
                {[
                  { label: "Home", sectionId: "hero" },
                  { label: "Fitur", sectionId: "features" },
                  { label: "Peta Laporan", sectionId: "peta-laporan" },
                  { label: "Tentang", sectionId: "about" },
                ].map(({ label, sectionId }) => (
                  <li key={label}>
                    <button
                      onClick={() => {
                        if (sectionId === 'hero') window.scrollTo({ top: 0, behavior: 'smooth' });
                        else document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
                      }}
                      className="text-gray-500 dark:text-gray-400 text-sm hover:text-pink-400 transition-colors cursor-pointer bg-transparent border-none p-0"
                    >
                      {label}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <p className="text-xs font-semibold tracking-widest text-gray-400 dark:text-gray-500 uppercase mb-6">Legal</p>
              <ul className="flex flex-col gap-3">
                {["Kebijakan Privasi", "Syarat & Ketentuan", "Panduan Pengguna", "FAQ"].map((item) => (
                  <li key={item}>
                    <a href="#" className="text-gray-500 dark:text-gray-400 text-sm hover:text-pink-400 transition-colors">{item}</a>
                  </li>
                ))}
              </ul>
            </div>
          </div>
          <div className="border-t border-pink-200 dark:border-gray-700 pt-6 flex flex-col md:flex-row justify-between items-center gap-2">
            <p className="text-gray-400 dark:text-gray-500 text-xs">© 2026 by:chikjliaf</p>
            <p className="text-gray-400 dark:text-gray-500 text-xs">mulai lah berani untuk speak up tentang KERUSAKAN</p>
          </div>
        </div>
      </footer>
    </div>
  );
}