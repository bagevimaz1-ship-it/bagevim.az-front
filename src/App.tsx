import React, { useState, useEffect, useCallback } from 'react';
import { VILLAS, Villa } from './data/villas';
import { VillaFilters } from './utils/ticker';
import { Header } from './components/Header';
import { HeroSection } from './components/HeroSection';
import { AzerbaijanInteractiveMap } from './components/AzerbaijanInteractiveMap';
import { FeaturedVillas } from './components/FeaturedVillas';
import { AboutSection } from './components/AboutSection';
import { Footer } from './components/Footer';
import { VillaModal } from './components/VillaModal';
import { BookingModal } from './components/BookingModal';
import { AuthModal, AuthModalTab, AccountTypeChoice } from './components/AuthModal';
import { AdminPanelModal } from './components/AdminPanelModal';
import { AiSmartConciergeModal } from './components/AiSmartConciergeModal';
import { KupcaLiveVerifierModal } from './components/KupcaLiveVerifierModal';
import { VillaCompareModal } from './components/VillaCompareModal';
import {
  fetchVillasFromApi,
  fetchRegionsFromApi,
  toggleFavoriteVillaApi,
  RegionSummaryResponse,
  UserProfile,
  getSavedAuthSession,
  clearAuthSession,
} from './services/api';
import { AZERBAIJAN_REGIONS } from './components/AzerbaijanRegions';
import { Scale, X, MessageCircle } from 'lucide-react';

export default function App() {
  const [villas, setVillas] = useState<Villa[]>(VILLAS);
  const [regions, setRegions] = useState<RegionSummaryResponse[]>(AZERBAIJAN_REGIONS);
  const [selectedVilla, setSelectedVilla] = useState<Villa | null>(null);
  const [bookingVilla, setBookingVilla] = useState<Villa | null>(null);
  const [bookingCheckInDate, setBookingCheckInDate] = useState<string | undefined>(undefined);
  const [bookingCheckOutDate, setBookingCheckOutDate] = useState<string | undefined>(undefined);
  const [isBookingOpen, setIsBookingOpen] = useState<boolean>(false);

  // Auth & User state
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(() => getSavedAuthSession().user);
  const [isAuthOpen, setIsAuthOpen] = useState<boolean>(false);
  const [authTab, setAuthTab] = useState<AuthModalTab>('login');
  const [authAccountType, setAuthAccountType] = useState<AccountTypeChoice>('Customer');

  // Guest / User Favorites
  const [guestFavoriteIds, setGuestFavoriteIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('bagevim_guest_favorites');
      return saved ? JSON.parse(saved) : ['qbl-01', 'bak-03'];
    } catch {
      return ['qbl-01', 'bak-03'];
    }
  });

  // Admin Panel, AI Concierge, Kupça Verifier & Villa Comparison states
  const [isAdminPanelOpen, setIsAdminPanelOpen] = useState<boolean>(false);
  const [isAiConciergeOpen, setIsAiConciergeOpen] = useState<boolean>(false);
  const [isKupcaVerifierOpen, setIsKupcaVerifierOpen] = useState<boolean>(false);
  const [compareVillas, setCompareVillas] = useState<Villa[]>([]);
  const [isCompareModalOpen, setIsCompareModalOpen] = useState<boolean>(false);

  const [activeFilters, setActiveFilters] = useState<VillaFilters>({
    region: 'Bütün regionlar',
    type: 'Bütün növlər',
  });

  const refreshDataFromBackend = useCallback(async () => {
    const [villasResult, regionsResult] = await Promise.all([
      fetchVillasFromApi(),
      fetchRegionsFromApi(),
    ]);
    setVillas(villasResult.villas);
    setRegions(regionsResult);
  }, []);

  useEffect(() => {
    refreshDataFromBackend();
  }, [refreshDataFromBackend]);

  // Gizli Admin URL marşrutu: yalnız sayt rəhbərliyi /#admin və ya ?admin=1 yazdıqda açılır (tap.az / bina.az kimi üzdə görünmür)
  useEffect(() => {
    const checkSecretAdminRoute = () => {
      if (
        window.location.hash === '#admin' ||
        window.location.pathname === '/admin' ||
        window.location.search.includes('admin=1')
      ) {
        if (currentUser?.role === 'Admin') {
          setIsAdminPanelOpen(true);
        } else {
          setIsAuthOpen(true);
        }
      }
    };

    checkSecretAdminRoute();
    window.addEventListener('hashchange', checkSecretAdminRoute);
    return () => window.removeEventListener('hashchange', checkSecretAdminRoute);
  }, [currentUser]);

  // Birbaşa paylaşım linki ilə villa açılması (məs: /?villa=qbl-01)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const sharedVillaId = params.get('villa');
    if (sharedVillaId && villas.length > 0) {
      const found = villas.find((v) => v.id.toLowerCase() === sharedVillaId.toLowerCase());
      if (found) {
        setSelectedVilla(found);
      }
    }
  }, [villas]);

  const handleNavigateSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleOpenBookingForVilla = (villa?: Villa | null, checkIn?: string, checkOut?: string) => {
    setBookingVilla(villa ?? null);
    setBookingCheckInDate(checkIn);
    setBookingCheckOutDate(checkOut);
    setIsBookingOpen(true);
  };

  const handleOpenAuth = (accountType: AccountTypeChoice = 'Customer', tab: AuthModalTab = 'login') => {
    setAuthAccountType(accountType);
    setAuthTab(currentUser ? 'profile' : tab);
    setIsAuthOpen(true);
  };

  // "+ Elan yerləşdir" düyməsi (tap.az / bina.az məntiqi ilə):
  // Əgər istifadəçi daxil olubsa birbaşa elan yerləşdirmə pəncərəsini açır, daxil olmayıbsa Ev Sahibi qeydiyyatı / girişini açır
  const handlePostListing = () => {
    if (currentUser?.role === 'Admin') {
      setIsAdminPanelOpen(true);
      return;
    }
    setAuthAccountType('Host');
    setAuthTab(currentUser ? 'profile' : 'login');
    setIsAuthOpen(true);
  };

  const handleToggleFavorite = async (villaId: string) => {
    if (currentUser) {
      const updatedIds = await toggleFavoriteVillaApi(villaId);
      setCurrentUser({ ...currentUser, favoriteVillaIds: updatedIds });
    } else {
      setGuestFavoriteIds((prev) => {
        const next = prev.includes(villaId) ? prev.filter((id) => id !== villaId) : [...prev, villaId];
        try {
          localStorage.setItem('bagevim_guest_favorites', JSON.stringify(next));
        } catch {
          // ignore
        }
        return next;
      });
    }
  };

  const handleToggleCompare = (villa: Villa) => {
    setCompareVillas((prev) => {
      const exists = prev.some((v) => v.id === villa.id);
      if (exists) {
        return prev.filter((v) => v.id !== villa.id);
      }
      if (prev.length >= 3) {
        return [...prev.slice(1), villa];
      }
      return [...prev, villa];
    });
  };

  const activeFavoriteIds = currentUser ? currentUser.favoriteVillaIds || [] : guestFavoriteIds;

  return (
    <div className="min-h-screen bg-neutral-950 text-neutral-100 flex flex-col font-sans selection:bg-amber-500 selection:text-neutral-950">
      {/* Floating Translucent Oval Header: tap.az / bina.az stilində təmiz 'Giriş' və '+ Elan yerləşdir' */}
      <Header
        currentUser={currentUser}
        onOpenAuth={() => handleOpenAuth('Customer', currentUser ? 'profile' : 'login')}
        onPostListing={handlePostListing}
        onOpenAdminPanel={() => setIsAdminPanelOpen(true)}
        onOpenAiConcierge={() => setIsAiConciergeOpen(true)}
        onOpenKupcaChecker={() => setIsKupcaVerifierOpen(true)}
        onNavigateSection={handleNavigateSection}
      />

      {/* Main Content Area */}
      <main className="flex-1">
        {/* Hero Section with Infinite Marquee and 'Azərbaycanın bütün bağ evləri' */}
        <HeroSection
          villas={villas}
          regions={regions}
          onSelectVilla={(villa) => setSelectedVilla(villa)}
          onFilterChange={(filters) => setActiveFilters(filters)}
        />

        {/* Azerbaijan-First Live Interactive Villa Radar Map & Pool/Weather/Distance Explorer */}
        <AzerbaijanInteractiveMap
          villas={villas}
          selectedRegion={activeFilters.region || 'Bütün regionlar'}
          onSelectRegion={(region) => setActiveFilters((prev) => ({ ...prev, region }))}
          onSelectVilla={(villa) => setSelectedVilla(villa)}
          onOpenKupcaChecker={() => setIsKupcaVerifierOpen(true)}
        />

        {/* Featured Villas Grid Section with Real Photography, Favorites, Compare & Per-Person Pricing */}
        <FeaturedVillas
          villas={villas}
          activeFilters={activeFilters}
          favoriteIds={activeFavoriteIds}
          compareIds={compareVillas.map((v) => v.id)}
          onSelectVilla={(villa) => setSelectedVilla(villa)}
          onFilterChange={(filters) => setActiveFilters(filters)}
          onToggleFavorite={handleToggleFavorite}
          onToggleCompare={handleToggleCompare}
          onOpenAiConcierge={() => setIsAiConciergeOpen(true)}
          onOpenKupcaChecker={() => setIsKupcaVerifierOpen(true)}
        />

        {/* About & Trust Section */}
        <AboutSection />
      </main>

      {/* Floating Comparison Bar (when user selects villas to compare) */}
      {compareVillas.length > 0 && (
        <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-40 w-[94%] max-w-2xl rounded-full border border-amber-400/50 bg-neutral-900/95 px-4 sm:px-6 py-3 shadow-2xl backdrop-blur-xl flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-amber-400 text-neutral-950 font-bold shrink-0">
              <Scale className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <span className="text-xs font-extrabold text-white block truncate">
                {compareVillas.length} Bağ Evi Müqayisə Üçün Seçilib
              </span>
              <span className="text-[11px] text-neutral-400 block truncate">
                {compareVillas.map((v) => v.title).join(' · ')}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setIsCompareModalOpen(true)}
              className="rounded-full bg-amber-400 px-4 py-1.5 text-xs font-extrabold text-neutral-950 hover:bg-amber-300 cursor-pointer"
            >
              Yan-Yana Müqayisə Et
            </button>
            <button
              type="button"
              onClick={() => setCompareVillas([])}
              className="flex h-7 w-7 items-center justify-center rounded-full bg-neutral-800 text-neutral-400 hover:text-white cursor-pointer"
              title="Təmizlə"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* Footer */}
      <Footer onOpenBooking={() => handleOpenBookingForVilla(null)} />

      {/* Floating 24/7 WhatsApp Quick Concierge Button */}
      <a
        href="https://wa.me/994502220000?text=Salam%2C%20bagevim.az%20sayt%C4%B1ndan%20ba%C4%9F%20evi%20se%C3%A7imi%20%C3%BC%C3%A7%C3%BCn%20m%C9%99sl%C9%99h%C9%99t%20almaq%20ist%C9%99yir%C9%99m."
        target="_blank"
        rel="noopener noreferrer"
        className="fixed bottom-5 right-5 z-40 flex items-center gap-2 rounded-full bg-emerald-600 px-4 py-3 text-xs font-extrabold text-white shadow-2xl shadow-emerald-600/35 hover:bg-emerald-500 hover:scale-105 transition-all"
        title="WhatsApp Canlı Dəstək"
      >
        <MessageCircle className="h-4 w-4" />
        <span className="hidden sm:inline">24/7 WhatsApp Dəstək</span>
      </a>

      {/* Villa Details, Kupça Verification, Availability Calendar & Live Guest Reviews Modal */}
      <VillaModal
        villa={selectedVilla}
        allVillas={villas}
        currentUser={currentUser}
        onClose={() => setSelectedVilla(null)}
        onSelectVilla={(v) => setSelectedVilla(v)}
        onVillaRated={refreshDataFromBackend}
        onBookVilla={(villa, checkIn, checkOut) => {
          setSelectedVilla(null);
          handleOpenBookingForVilla(villa, checkIn, checkOut);
        }}
      />

      {/* Quick Booking Modal connected to C# Backend API */}
      <BookingModal
        isOpen={isBookingOpen}
        initialVilla={bookingVilla}
        initialCheckInDate={bookingCheckInDate}
        initialCheckOutDate={bookingCheckOutDate}
        currentUser={currentUser}
        onClose={() => {
          setIsBookingOpen(false);
          setBookingVilla(null);
        }}
      />

      {/* Dual Login & Personal Cabinets (Müştəri Şəxsi Kabineti & Ev Sahibi Şəxsi Kabineti) */}
      <AuthModal
        isOpen={isAuthOpen}
        initialTab={authTab}
        initialAccountType={authAccountType}
        currentUser={currentUser}
        allVillas={villas}
        onClose={() => setIsAuthOpen(false)}
        onAuthSuccess={(user) => {
          setCurrentUser(user);
          if (user.role === 'Admin') {
            setIsAuthOpen(false);
            setIsAdminPanelOpen(true);
          }
        }}
        onLogout={() => {
          clearAuthSession();
          setCurrentUser(null);
        }}
        onVillasChanged={refreshDataFromBackend}
        onOpenAdminPanel={() => setIsAdminPanelOpen(true)}
        onSelectVilla={(villa) => setSelectedVilla(villa)}
      />

      {/* Admin Panel for Managing All Houses, Hosts, and Customer Bookings */}
      <AdminPanelModal
        isOpen={isAdminPanelOpen}
        currentUser={currentUser}
        villas={villas}
        onClose={() => setIsAdminPanelOpen(false)}
        onVillasChanged={refreshDataFromBackend}
      />

      {/* AI Smart Villa Concierge & Group Per-Person Split Cost Calculator */}
      <AiSmartConciergeModal
        isOpen={isAiConciergeOpen}
        villas={villas}
        onClose={() => setIsAiConciergeOpen(false)}
        onSelectVilla={(villa) => setSelectedVilla(villa)}
        onBookVilla={(villa) => handleOpenBookingForVilla(villa)}
      />

      {/* Official Kupça (Çıxarış) & Property Owner Live Registry Verifier */}
      <KupcaLiveVerifierModal
        isOpen={isKupcaVerifierOpen}
        villas={villas}
        onClose={() => setIsKupcaVerifierOpen(false)}
        onSelectVilla={(villa) => setSelectedVilla(villa)}
      />

      {/* Side-by-Side Villa Comparison Table Modal */}
      <VillaCompareModal
        isOpen={isCompareModalOpen}
        compareVillas={compareVillas}
        onClose={() => setIsCompareModalOpen(false)}
        onRemoveFromCompare={(id) => setCompareVillas((prev) => prev.filter((v) => v.id !== id))}
        onClearCompare={() => setCompareVillas([])}
        onSelectVilla={(villa) => setSelectedVilla(villa)}
        onBookVilla={(villa) => handleOpenBookingForVilla(villa)}
      />
    </div>
  );
}
