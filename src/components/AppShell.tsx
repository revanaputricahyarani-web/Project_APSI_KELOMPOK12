import React from 'react';
import {
  BookOpen,
  CalendarClock,
  ClipboardList,
  LayoutDashboard,
  LogOut,
  Plus,
  RotateCcw,
  ShoppingBasket,
} from 'lucide-react';
import { NavTab } from '../types/bakery';

interface AppShellProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  onQuickAddOrder: () => void;
  onResetDemo: () => void;
  onLogout: () => void;
  userDisplayName: string;
  userEmail: string;
  unscheduledCount: number;
  children: React.ReactNode;
}

const NAV_ITEMS: { id: NavTab; label: string; mobileLabel: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'ringkasan', label: 'Ringkasan', mobileLabel: 'Beranda', icon: LayoutDashboard },
  { id: 'pesanan', label: 'Kelola Pesanan', mobileLabel: 'Pesanan', icon: ClipboardList },
  { id: 'resep', label: 'Resep Kue', mobileLabel: 'Resep', icon: BookOpen },
  { id: 'jadwal', label: 'Jadwal Produksi', mobileLabel: 'Jadwal', icon: CalendarClock },
  { id: 'belanja', label: 'Rekap Belanja', mobileLabel: 'Belanja', icon: ShoppingBasket },
];

const TAB_TITLES: Record<NavTab, { title: string; subtitle: string }> = {
  ringkasan: {
    title: 'Ringkasan Dapur',
    subtitle: 'Pantau pesanan aktif, jadwal produksi hari ini, dan persiapan belanja bahan.',
  },
  pesanan: {
    title: 'Kelola Pesanan',
    subtitle: 'Catat, ubah, dan pantau semua pesanan dari WhatsApp, rumah, maupun titipan warung.',
  },
  resep: {
    title: 'Buku Resep Digital',
    subtitle: 'Cari resep dengan cepat, simpan takaran bahan, serta durasi tiap tahap pembuatan.',
  },
  jadwal: {
    title: 'Jadwal Produksi',
    subtitle: 'Atur urutan pengerjaan agar tahap yang tidak dapat disambi tidak saling bertabrakan.',
  },
  belanja: {
    title: 'Rekap Belanja Bahan',
    subtitle: 'Hitung otomatis kebutuhan bahan baku dari pesanan dan tandai yang sudah dibeli.',
  },
};

export function AppShell({
  activeTab,
  onSelectTab,
  onQuickAddOrder,
  onResetDemo,
  onLogout,
  userDisplayName,
  userEmail,
  unscheduledCount,
  children,
}: AppShellProps) {
  const currentHeader = TAB_TITLES[activeTab];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col md:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex md:w-64 md:flex-col md:fixed md:inset-y-0 bg-white border-r border-slate-200 z-20">
        <div className="px-6 h-16 flex items-center border-b border-slate-200">
          <span className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap">
            Dapur Bu Ratna
          </span>
        </div>

        <nav aria-label="Menu Utama" className="flex-1 px-3 py-5 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  isActive
                    ? 'bg-teal-700 text-white'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </span>
                {item.id === 'jadwal' && unscheduledCount > 0 && (
                  <span
                    className={`text-xs font-mono tabular-nums px-1.5 py-0.5 rounded ${
                      isActive ? 'bg-teal-800 text-teal-50' : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {unscheduledCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-200 space-y-3">
          <div className="text-xs text-slate-500 leading-relaxed min-w-0">
            <p className="font-semibold text-slate-800 truncate">{userDisplayName}</p>
            <p className="truncate">{userEmail}</p>
          </div>
          <div className="flex flex-col gap-2">
            <button
              type="button"
              onClick={onResetDemo}
              className="w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5 shrink-0" />
              <span>Reset Data Contoh</span>
            </button>
            <button
              type="button"
              onClick={onLogout}
              className="w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-red-700 bg-red-50 hover:bg-red-100 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
            >
              <LogOut className="w-3.5 h-3.5 shrink-0" />
              <span>Keluar Akun</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 md:pl-64 flex flex-col min-h-screen pb-16 md:pb-0">
        {/* Top Bar (Strictly 1 row, clean contract) */}
        <header className="sticky top-0 z-10 bg-white border-b border-slate-200 h-14 md:h-16 px-4 md:px-8 flex items-center justify-between gap-4">
          <div className="min-w-0 flex items-center gap-3">
            <span className="md:hidden text-base font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0">
              Dapur Bu Ratna
            </span>
            <span className="md:hidden text-slate-300" aria-hidden="true">/</span>
            <h1 className="text-sm md:text-lg font-semibold text-slate-900 truncate">
              {currentHeader.title}
            </h1>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onLogout}
              aria-label="Keluar Akun"
              title="Keluar Akun"
              className="md:hidden p-2 text-slate-600 hover:text-red-700 hover:bg-red-50 rounded-lg transition-colors cursor-pointer shrink-0"
            >
              <LogOut className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onQuickAddOrder}
              className="inline-flex items-center gap-2 px-3.5 py-2 md:px-4 md:py-2 bg-teal-700 hover:bg-teal-800 text-white text-xs md:text-sm font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
            >
              <Plus className="w-4 h-4 shrink-0" />
              <span>Catat Pesanan</span>
            </button>
          </div>
        </header>

        {/* Page Intro + Content */}
        <main className="flex-1 px-4 py-5 md:px-8 md:py-7 max-w-6xl w-full mx-auto">
          <p className="text-sm text-slate-600 mb-6">{currentHeader.subtitle}</p>
          {children}
        </main>
      </div>

      {/* Mobile Bottom Tab Bar (Compact <= 56px) */}
      <nav
        aria-label="Navigasi Mobile"
        className="md:hidden fixed bottom-0 inset-x-0 z-20 bg-white border-t border-slate-200 h-14 grid grid-cols-5"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors cursor-pointer relative ${
                isActive ? 'text-teal-700' : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              <div className="relative">
                <Icon className="w-4 h-4" />
                {item.id === 'jadwal' && unscheduledCount > 0 && (
                  <span className="absolute -top-1.5 -right-2.5 px-1 min-w-[16px] h-4 flex items-center justify-center rounded bg-amber-600 text-white text-[10px] font-mono tabular-nums">
                    {unscheduledCount}
                  </span>
                )}
              </div>
              <span className="truncate max-w-full px-1">{item.mobileLabel}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
