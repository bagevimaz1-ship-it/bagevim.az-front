import React from 'react';
import {
  Compass,
  User,
  CheckCircle2,
  Building2,
  ShieldCheck,
  Sparkles,
  FileCheck2,
  MapPin,
  PlusCircle,
} from 'lucide-react';
import { UserProfile } from '../services/api';

interface HeaderProps {
  currentUser?: UserProfile | null;
  onOpenAuth: () => void;
  onPostListing: () => void;
  onOpenAdminPanel: () => void;
  onOpenAiConcierge: () => void;
  onOpenKupcaChecker: () => void;
  onNavigateSection: (id: string) => void;
}

export const Header: React.FC<HeaderProps> = ({
  currentUser,
  onOpenAuth,
  onPostListing,
  onOpenAdminPanel,
  onOpenAiConcierge,
  onOpenKupcaChecker,
  onNavigateSection,
}) => {
  return (
    <aside className="fixed top-4 sm:top-5 left-1/2 -translate-x-1/2 z-50 w-[96%] max-w-7xl">
      <header className="relative flex items-center justify-between gap-2 sm:gap-3 rounded-full border border-white/20 bg-neutral-950/85 px-3.5 sm:px-5 py-2.5 shadow-[0_25px_60px_-12px_rgba(0,0,0,0.85),0_0_25px_rgba(245,158,11,0.12)] backdrop-blur-2xl ring-1 ring-white/10 transition-all duration-300">
        {/* Loqo Hissəsi */}
        <div className="flex items-center">
          <a
            href="#"
            onClick={(e) => {
              e.preventDefault();
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            id="brand-logo-container"
            className="group relative flex h-10 w-10 sm:h-11 sm:w-11 shrink-0 items-center justify-center rounded-full bg-black p-0.5 shadow-lg shadow-amber-500/20 ring-2 ring-amber-400/40 transition-all duration-300 hover:scale-105 hover:ring-amber-400 cursor-pointer overflow-hidden"
            aria-label="bagevim loqo"
            title="bagevim loqo"
          >
            <img
              src="/logo.jpeg"
              alt="bagevim loqo"
              className="h-full w-full rounded-full object-contain object-center transition-transform duration-300 group-hover:scale-110"
              onError={(e) => {
                e.currentTarget.src = '/assets/aistudio/Gemini_Generated_Image_j6n1npj6n1npj6n1_copy_1275488f.jpeg';
              }}
            />
          </a>
        </div>

        {/* Birsətirli naviqasiya keçidləri */}
        <nav className="hidden xl:flex items-center gap-1 text-xs font-semibold text-neutral-300">
          <button
            onClick={() => onNavigateSection('interactive-map-section')}
            className="rounded-full px-3 py-1.5 transition-all hover:bg-white/10 hover:text-amber-300 cursor-pointer whitespace-nowrap shrink-0 flex items-center gap-1.5"
          >
            <MapPin className="h-3.5 w-3.5 text-amber-400" />
            <span>Canlı Xəritə</span>
          </button>
          <button
            onClick={() => onNavigateSection('villas-grid')}
            className="rounded-full px-3 py-1.5 transition-all hover:bg-white/10 hover:text-amber-300 cursor-pointer whitespace-nowrap shrink-0"
          >
            Elanlar
          </button>
          <button
            onClick={() => onNavigateSection('regions-section')}
            className="rounded-full px-3 py-1.5 transition-all hover:bg-white/10 hover:text-amber-300 cursor-pointer whitespace-nowrap shrink-0 flex items-center gap-1.5"
          >
            <Compass className="h-3.5 w-3.5 text-amber-400" />
            <span>Regionlar</span>
          </button>
          <button
            type="button"
            onClick={onOpenAiConcierge}
            className="rounded-full bg-amber-400/15 border border-amber-400/35 px-3 py-1.5 text-amber-300 hover:bg-amber-400/25 transition-all cursor-pointer whitespace-nowrap shrink-0 flex items-center gap-1.5 font-bold"
          >
            <Sparkles className="h-3.5 w-3.5 text-amber-400" />
            <span>AI Bələdçi & Büdcə</span>
          </button>
          <button
            type="button"
            onClick={onOpenKupcaChecker}
            className="rounded-full bg-emerald-500/15 border border-emerald-400/35 px-3 py-1.5 text-emerald-300 hover:bg-emerald-500/25 transition-all cursor-pointer whitespace-nowrap shrink-0 flex items-center gap-1.5 font-bold"
          >
            <FileCheck2 className="h-3.5 w-3.5 text-emerald-400" />
            <span>Kupça Yoxla</span>
          </button>
        </nav>

        {/* tap.az / bina.az stilində təmiz sağ tərəf: Yalnız "Giriş" və "+ Elan yerləşdir" */}
        <div className="flex items-center gap-2 shrink-0">
          {/* Mobile / Tablet Quick AI Button */}
          <button
            type="button"
            onClick={onOpenAiConcierge}
            className="xl:hidden inline-flex items-center gap-1 rounded-full border border-amber-400/35 bg-amber-400/15 px-2.5 py-2 text-[11px] font-bold text-amber-300 cursor-pointer"
            title="AI Bağ Evi Bələdçisi"
          >
            <Sparkles className="h-3.5 w-3.5 text-amber-400" />
            <span className="hidden sm:inline">AI Seçim</span>
          </button>

          {/* Admin Panel YALNIZ Admin hesabı ilə daxil olduqda görünür (üzdə gizlidir) */}
          {currentUser?.role === 'Admin' && (
            <button
              type="button"
              onClick={onOpenAdminPanel}
              className="inline-flex items-center gap-1.5 rounded-full border border-purple-400/40 bg-purple-500/20 px-3.5 py-2 text-xs font-bold text-purple-200 hover:bg-purple-500/30 transition-all cursor-pointer"
              title="İdarəetmə Paneli"
            >
              <ShieldCheck className="h-3.5 w-3.5 text-purple-300 shrink-0" />
              <span>İdarəetmə</span>
            </button>
          )}

          {/* Vahid "Giriş" / "Şəxsi Kabinet" düyməsi (tap.az / bina.az kimi) */}
          <button
            type="button"
            onClick={onOpenAuth}
            className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-neutral-900/90 px-3.5 sm:px-4 py-2 text-xs font-semibold text-neutral-200 hover:border-amber-400/60 hover:text-white transition-all cursor-pointer"
          >
            {currentUser?.role === 'Host' ? (
              <Building2 className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
            ) : (
              <User className="h-3.5 w-3.5 text-amber-400 shrink-0" />
            )}
            <span className="max-w-[130px] truncate">
              {currentUser ? currentUser.fullName.split(' ')[0] : 'Giriş'}
            </span>
            {currentUser?.isEmailVerified && (
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
            )}
          </button>

          {/* "+ Elan yerləşdir" düyməsi (tap.az / bina.az kimi yaşıl aksentli) */}
          <button
            type="button"
            onClick={onPostListing}
            className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-emerald-400 via-emerald-500 to-emerald-500 px-3.5 sm:px-5 py-2 text-xs font-extrabold text-neutral-950 shadow-lg shadow-emerald-500/25 transition-all duration-300 hover:brightness-110 hover:scale-105 active:scale-95 whitespace-nowrap cursor-pointer"
          >
            <PlusCircle className="h-4 w-4" />
            <span>Elan yerləşdir</span>
          </button>
        </div>
      </header>
    </aside>
  );
};
