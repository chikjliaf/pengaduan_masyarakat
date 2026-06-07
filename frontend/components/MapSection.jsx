'use client';

import { useEffect, useRef, useState } from 'react';

// Depok area coordinates: center ~(-6.4025, 106.7942)
const DEPOK_CENTER = [-6.4025, 106.7942];
const DEPOK_ZOOM = 13;

// Sample report markers within Depok
const sampleReports = [
  { id: 1, lat: -6.3892, lng: 106.8317, type: 'Infrastruktur', label: 'Jalan Rusak', color: '#f472b6', kec: 'Beji' },
  { id: 2, lat: -6.4123, lng: 106.8156, type: 'Kebersihan', label: 'Sampah Menumpuk', color: '#60a5fa', kec: 'Sukmajaya' },
  { id: 3, lat: -6.3701, lng: 106.8043, type: 'Lingkungan', label: 'Banjir Lokal', color: '#34d399', kec: 'Pancoran Mas' },
  { id: 4, lat: -6.4321, lng: 106.8234, type: 'Infrastruktur', label: 'Lampu Mati', color: '#f472b6', kec: 'Cilodong' },
  { id: 5, lat: -6.3956, lng: 106.7765, type: 'Keamanan', label: 'Jalan Gelap', color: '#a78bfa', kec: 'Sawangan' },
  { id: 6, lat: -6.4456, lng: 106.7612, type: 'Lingkungan', label: 'Drainase Tersumbat', color: '#34d399', kec: 'Bojongsari' },
  { id: 7, lat: -6.3623, lng: 106.8312, type: 'Kebersihan', label: 'TPS Liar', color: '#60a5fa', kec: 'Cimanggis' },
];

const legendItems = [
  { color: 'bg-pink-400', label: 'Infrastruktur' },
  { color: 'bg-blue-400', label: 'Kebersihan' },
  { color: 'bg-green-400', label: 'Lingkungan' },
  { color: 'bg-purple-400', label: 'Keamanan' },
];

export default function MapSection() {
  const mapRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const [loaded, setLoaded] = useState(false);
  const [activeReport, setActiveReport] = useState(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (!mapRef.current) return;
    if (mapInstanceRef.current) return;

    import('leaflet').then((L) => {
      if (mapInstanceRef.current) return;

      // Fix kalau map container sudah pernah di-init
      if (mapRef.current._leaflet_id) {
        mapRef.current._leaflet_id = null;
      }

      // Fix default icon path issues with Next.js
      delete L.Icon.Default.prototype._getIconUrl;
      L.Icon.Default.mergeOptions({
        iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
        iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
        shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
      });

      const map = L.map(mapRef.current, {
        center: DEPOK_CENTER,
        zoom: DEPOK_ZOOM,
        zoomControl: true,
        scrollWheelZoom: false,
      });

      // Soft tile layer
      L.tileLayer('https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png', {
        attribution: '© OpenStreetMap © CartoDB',
        subdomains: 'abcd',
        maxZoom: 19,
      }).addTo(map);

      // Depok boundary
      const depokBounds = [
        [-6.3200, 106.7200],
        [-6.3200, 106.9000],
        [-6.4900, 106.9000],
        [-6.4900, 106.7200],
      ];

      L.polygon(depokBounds, {
        color: '#f472b6',
        weight: 2,
        fillColor: '#f472b6',
        fillOpacity: 0.05,
        dashArray: '6 4',
      }).addTo(map);

      sampleReports.forEach((report) => {
        const icon = L.divIcon({
          className: '',
          html: `
            <div style="position:relative;width:24px;height:24px;">
              <div style="
                position:absolute;inset:0;
                border-radius:50%;
                background:${report.color};
                opacity:0.3;
                animation:pulse-ring 2s ease-out infinite;
              "></div>
              <div style="
                position:absolute;top:4px;left:4px;
                width:16px;height:16px;
                border-radius:50%;
                background:${report.color};
                border:2px solid white;
                box-shadow:0 2px 6px rgba(0,0,0,0.3);
              "></div>
            </div>
          `,
          iconSize: [24, 24],
          iconAnchor: [12, 12],
        });

        const marker = L.marker([report.lat, report.lng], { icon }).addTo(map);

        marker.bindPopup(`
          <div style="font-family:sans-serif;min-width:160px;">
            <p style="font-weight:700;color:#1a1a2e;margin:0 0 4px">${report.label}</p>
            <p style="font-size:12px;color:#9ca3af;margin:0 0 2px">📍 Kec. ${report.kec}</p>
            <span style="
              display:inline-block;
              background:${report.color}22;
              color:${report.color};
              font-size:11px;font-weight:600;
              padding:2px 8px;border-radius:99px;
            ">${report.type}</span>
          </div>
        `, { className: 'lapchiww-popup' });
      });

      mapInstanceRef.current = map;
      setLoaded(true);
    });

    const style = document.createElement('style');
    style.textContent = `
      @keyframes pulse-ring {
        0% { transform: scale(1); opacity: 0.3; }
        100% { transform: scale(2.5); opacity: 0; }
      }
      .lapchiww-popup .leaflet-popup-content-wrapper {
        border-radius: 12px;
        box-shadow: 0 4px 20px rgba(0,0,0,0.15);
        border: 1px solid #fce7f3;
      }
      .lapchiww-popup .leaflet-popup-tip { background: white; }
    `;

    document.head.appendChild(style);

    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }

      document.head.removeChild(style);
    };
  }, []);

  return (
    <section className="bg-[#fdf0f0] dark:bg-gray-900 px-6 py-20">
      <div className="max-w-5xl mx-auto">
        <p className="text-xs font-semibold tracking-widest text-pink-400 uppercase mb-3">
          Peta Laporan
        </p>

        <h2
          style={{ fontFamily: "'Playfair Display', serif" }}
          className="text-4xl md:text-5xl font-black text-[#1a1a2e] dark:text-white mb-4"
        >
          Sebaran Laporan di Kota Depok
        </h2>

        <p className="text-gray-500 dark:text-gray-400 max-w-md mb-8">
          Lihat laporan yang sedang aktif dan ditangani di seluruh kecamatan Depok secara real-time.
        </p>

        <div className="flex flex-wrap gap-3 mb-6">
          {legendItems.map(({ color, label }) => (
            <div
              key={label}
              className="flex items-center gap-2 bg-white dark:bg-gray-800 rounded-full px-4 py-1.5 border border-gray-100 dark:border-gray-700 shadow-sm"
            >
              <div className={`w-3 h-3 rounded-full ${color} flex-shrink-0`} />
              <span className="text-xs font-medium text-gray-600 dark:text-gray-300">
                {label}
              </span>
            </div>
          ))}
        </div>

        <div
          className="relative rounded-2xl overflow-hidden border border-pink-100 shadow-lg"
          style={{ height: '480px' }}
        >
          <div
            className="absolute inset-0 bg-gradient-to-b from-pink-50 to-transparent pointer-events-none z-10"
            style={{ transition: 'opacity 1s ease', opacity: loaded ? 0 : 1 }}
          />

          <div ref={mapRef} style={{ height: '480px', width: '100%' }} />
        </div>

        <p className="text-xs text-gray-400 dark:text-gray-500 mt-3 text-center">
          Klik marker untuk melihat detail laporan · Scroll peta untuk zoom
        </p>
      </div>
    </section>
  );
}