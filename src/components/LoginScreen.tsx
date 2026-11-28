import { useState } from 'react';
import { signInWithPopup } from 'firebase/auth';
import {
  AlertCircle,
  BookOpen,
  CalendarClock,
  ClipboardList,
  ShoppingBasket,
} from 'lucide-react';
import { auth, googleProvider } from '../firebase';

export function LoginScreen() {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleGoogleLogin = async () => {
    setErrorMsg('');
    setIsSubmitting(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error: unknown) {
      const code =
        typeof error === 'object' && error !== null && 'code' in error
          ? String((error as { code?: string }).code)
          : '';

      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        setErrorMsg('Jendela masuk Google ditutup sebelum selesai. Silakan coba lagi.');
      } else if (code === 'auth/popup-blocked') {
        setErrorMsg('Jendela pop-up diblokir oleh browser. Izinkan pop-up untuk melanjutkan masuk.');
      } else if (code === 'auth/network-request-failed') {
        setErrorMsg('Koneksi internet bermasalah. Periksa jaringan Anda lalu coba lagi.');
      } else {
        setErrorMsg('Gagal masuk ke akun Google. Silakan coba beberapa saat lagi.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col justify-center items-center p-4 sm:p-6">
      <div className="w-full max-w-4xl grid grid-cols-1 lg:grid-cols-12 bg-white border border-slate-200 rounded-xl overflow-hidden">
        {/* Left: Brand & Operational Purpose */}
        <div className="lg:col-span-7 p-6 sm:p-10 border-b lg:border-b-0 lg:border-r border-slate-200 flex flex-col justify-between gap-8">
          <div className="space-y-4">
            <p className="text-xs font-semibold text-teal-800">
              Sistem Manajemen Pesanan & Produksi Kue
            </p>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 text-balance">
              Dapur Bu Ratna
            </h1>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-lg">
              Satu tempat terpusat untuk mencatat pesanan pelanggan, menyimpan buku resep digital, mengatur jadwal pembuatan anti-bentrok, dan menyiapkan daftar belanja bahan baku.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
            <div className="flex items-start gap-3">
              <ClipboardList className="w-4 h-4 text-teal-700 shrink-0 mt-0.5" />
              <div>
                <h2 className="text-sm font-semibold text-slate-900">Catatan Pesanan</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Pantau pesanan WA, rumah, dan titipan warung beserta jadwal serah.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <BookOpen className="w-4 h-4 text-teal-700 shrink-0 mt-0.5" />
              <div>
                <h2 className="text-sm font-semibold text-slate-900">Buku Resep Digital</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Cari resep kue dalam hitungan detik lengkap dengan takaran dan durasi.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <CalendarClock className="w-4 h-4 text-teal-700 shrink-0 mt-0.5" />
              <div>
                <h2 className="text-sm font-semibold text-slate-900">Jadwal Anti-Bentrok</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Deteksi otomatis tahap pembuatan kue yang tidak dapat disambi.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <ShoppingBasket className="w-4 h-4 text-teal-700 shrink-0 mt-0.5" />
              <div>
                <h2 className="text-sm font-semibold text-slate-900">Rekap Belanja Bahan</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Hitung otomatis kebutuhan bahan dari pesanan dan tandai yang sudah dibeli.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Right: Sign-In Form Card */}
        <div className="lg:col-span-5 p-6 sm:p-10 bg-slate-50/50 flex flex-col justify-center space-y-6">
          <div className="space-y-1.5">
            <h2 className="text-lg font-semibold text-slate-900">Masuk ke Aplikasi</h2>
            <p className="text-sm text-slate-600">
              Gunakan akun Google Anda untuk mengakses data pesanan, resep, dan jadwal dapur secara aman di laptop maupun ponsel.
            </p>
          </div>

          {errorMsg && (
            <div
              role="alert"
              className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800 flex items-start gap-2.5"
            >
              <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          <button
            type="button"
            onClick={handleGoogleLogin}
            disabled={isSubmitting}
            className="w-full inline-flex items-center justify-center gap-3 px-4 py-3 bg-teal-700 hover:bg-teal-800 disabled:opacity-60 text-white text-sm font-medium rounded-lg transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
          >
            <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="currentColor"
                d="M21.35 11.1h-9.17v2.73h6.51c-.33 3.81-3.5 5.44-6.5 5.44C8.36 19.27 5 16.25 5 12c0-4.1 3.2-7.27 7.2-7.27c3.09 0 4.9 1.97 4.9 1.97L19 4.72S16.56 2 12.1 2C6.42 2 2.03 6.8 2.03 12c0 5.05 4.13 10 10.22 10c5.35 0 9.25-3.67 9.25-9.09c0-1.15-.15-1.81-.15-1.81Z"
              />
            </svg>
            <span>{isSubmitting ? 'Menghubungkan ke Google...' : 'Masuk dengan Google'}</span>
          </button>

          <p className="text-xs text-slate-500 leading-relaxed">
            Data pesanan dan resep disimpan terpisah khusus untuk akun yang masuk dan dapat diakses kembali dari perangkat lain.
          </p>
        </div>
      </div>
    </div>
  );
}
