import React from 'react';
import {
  BookOpen,
  CalendarClock,
  ChefHat,
  ClipboardList,
  LayoutDashboard,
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
  unscheduledCount,
  children,
}: AppShellProps) {
  const currentHeader = TAB_TITLES[activeTab];

  return (
    <div className="min-h-screen bg-stone-50 text-stone-900 flex flex-col md:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex md:w-64 md:flex-col md:fixed md:inset-y-0 bg-stone-900 text-stone-100 border-r border-stone-800 z-20">
        <div className="px-5 h-16 flex items-center gap-2.5 border-b border-stone-800">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-rose-600 to-amber-500 text-white flex items-center justify-center shrink-0">
            <ChefHat className="w-4 h-4" />
          </div>
          <span className="text-base font-bold tracking-tight text-white whitespace-nowrap">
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
                    ? 'bg-rose-700 text-white'
                    : 'text-stone-300 hover:bg-stone-800 hover:text-white'
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-amber-200' : 'text-stone-400'}`} />
                  <span>{item.label}</span>
                </span>
                {item.id === 'jadwal' && unscheduledCount > 0 && (
                  <span
                    className={`text-xs font-mono tabular-nums px-1.5 py-0.5 rounded ${
                      isActive ? 'bg-rose-900 text-amber-200' : 'bg-amber-500 text-stone-950 font-semibold'
                    }`}
                  >
                    {unscheduledCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-stone-800">
          <button
            type="button"
            onClick={onResetDemo}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-stone-200 bg-stone-800 hover:bg-stone-700 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5 shrink-0" />
            <span>Reset Data Contoh</span>
          </button>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 md:pl-64 flex flex-col min-h-screen pb-16 md:pb-0">
        {/* Top Bar (Strictly 1 row, clean contract) */}
        <header className="sticky top-0 z-10 bg-white border-b border-stone-200 h-14 md:h-16 px-4 md:px-8 flex items-center justify-between gap-4">
          <div className="min-w-0 flex items-center gap-2.5">
            <div className="md:hidden w-7 h-7 rounded-md bg-gradient-to-br from-rose-600 to-amber-500 text-white flex items-center justify-center shrink-0">
              <ChefHat className="w-4 h-4" />
            </div>
            <span className="md:hidden text-sm font-bold tracking-tight text-stone-900 whitespace-nowrap shrink-0">
              Dapur Bu Ratna
            </span>
            <span className="md:hidden text-stone-300" aria-hidden="true">/</span>
            <h1 className="text-sm md:text-lg font-semibold text-stone-900 truncate">
              {currentHeader.title}
            </h1>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onQuickAddOrder}
              className="inline-flex items-center gap-2 px-3.5 py-2 md:px-4 md:py-2 bg-rose-700 hover:bg-rose-800 text-white text-xs md:text-sm font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-700"
            >
              <Plus className="w-4 h-4 shrink-0" />
              <span>Catat Pesanan</span>
            </button>
          </div>
        </header>

        {/* Page Intro + Content */}
        <main className="flex-1 px-4 py-5 md:px-8 md:py-7 max-w-6xl w-full mx-auto">
          <p className="text-sm text-stone-600 mb-6">{currentHeader.subtitle}</p>
          {children}
        </main>
      </div>

      {/* Mobile Bottom Tab Bar (Compact <= 56px) */}
      <nav
        aria-label="Navigasi Mobile"
        className="md:hidden fixed bottom-0 inset-x-0 z-20 bg-white border-t border-stone-200 h-14 grid grid-cols-5"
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
                isActive ? 'text-rose-700' : 'text-stone-500 hover:text-stone-900'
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
