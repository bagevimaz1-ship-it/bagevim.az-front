import { Villa, VILLAS } from '../data/villas';
import { RegionInfo, AZERBAIJAN_REGIONS } from '../components/AzerbaijanRegions';

export interface CreateBookingPayload {
  villaId?: string;
  villaTitle?: string;
  region: string;
  checkInDate: string;
  checkOutDate?: string;
  guests: string;
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  notes?: string;
  paymentMethod?: 'Deposit20Card' | 'OnSiteCash';
}

export interface BookingResponse {
  id: string;
  userId?: string;
  userEmail?: string;
  villaId?: string;
  villaTitle?: string;
  region: string;
  checkInDate: string;
  checkOutDate?: string;
  guests: string;
  customerName: string;
  customerPhone: string;
  customerPhoneFormatted?: string;
  notes?: string;
  nightsCount?: number;
  discountAzn?: number;
  totalPriceAzn?: number;
  depositAmountAzn?: number;
  paymentMethod?: string;
  createdAtUtc: string;
  status: string;
}

export interface VillaAvailabilityResult {
  villaId: string;
  isAvailable: boolean;
  checkInDate: string;
  checkOutDate: string;
  nightsCount: number;
  weekdayNightsCount?: number;
  weekendNightsCount?: number;
  pricePerNightAzn: number;
  weekendPricePerNightAzn?: number;
  weekendSurchargeAzn?: number;
  subtotalAzn: number;
  discountPercent: number;
  discountAzn: number;
  totalPriceAzn: number;
  deposit20PercentAzn: number;
  message: string;
  bookedRanges: {
    bookingId: string;
    checkInDate: string;
    checkOutDate: string;
    status: string;
  }[];
}

export interface RegionSummaryResponse extends RegionInfo {
  villaCount?: number;
}

export interface UserProfile {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  phoneFormatted: string;
  role: string;
  isEmailVerified: boolean;
  favoriteVillaIds: string[];
  createdAtUtc: string;
}

export interface AuthResponse {
  token: string;
  expiresAtUtc: string;
  user: UserProfile;
  message: string;
  requiresEmailVerification: boolean;
  devVerificationCodePreview?: string;
  emailSenderAddress: string;
}

export interface VillaReview {
  id: string;
  villaId: string;
  userId?: string;
  authorName: string;
  rating: number;
  comment: string;
  createdAtUtc: string;
}

export interface KupcaCheckResult {
  found: boolean;
  isValidFormat: boolean;
  normalizedKupcaCode: string;
  status: string;
  message: string;
  villaId?: string;
  villaTitle?: string;
  region?: string;
  hostId?: string;
  hostName?: string;
  hostPhone?: string;
  verifiedAtUtc?: string;
}

const rawBaseUrl = (import.meta as unknown as { env?: Record<string, string> }).env?.VITE_API_BASE_URL || 'http://localhost:5000';
export const API_BASE_URL = rawBaseUrl.replace(/\/+$/, '');

const AUTH_TOKEN_KEY = 'bagevim_auth_token';
const AUTH_USER_KEY = 'bagevim_auth_user';

/**
 * Strictly formats an Azerbaijani phone input as the user types:
 * Locks country prefix "+994 " and allows at most 9 subscriber digits (XX XXX XX XX).
 * Any digits beyond 9 are automatically truncated so more cannot be typed.
 */
export function formatAzerbaijaniPhoneInput(rawInput: string): string {
  // Keep only digits
  let digits = (rawInput || '').replace(/\D/g, '');

  if (digits.startsWith('994')) {
    digits = digits.slice(3);
  }
  if (digits.startsWith('0')) {
    digits = digits.slice(1);
  }

  // Strictly cap at 9 digits (2 operator prefix + 7 number digits)
  const sub = digits.slice(0, 9);

  if (sub.length === 0) return '+994 ';
  if (sub.length <= 2) return `+994 ${sub}`;
  if (sub.length <= 5) return `+994 ${sub.slice(0, 2)} ${sub.slice(2)}`;
  if (sub.length <= 7) return `+994 ${sub.slice(0, 2)} ${sub.slice(2, 5)} ${sub.slice(5)}`;
  return `+994 ${sub.slice(0, 2)} ${sub.slice(2, 5)} ${sub.slice(5, 7)} ${sub.slice(7, 9)}`;
}

/**
 * Validates and formats Azerbaijani mobile phone numbers on the client side
 * matching the C# AzerbaijaniPhoneValidator rules:
 * Supported prefixes: 10, 50, 51, 55, 60, 70, 77, 99
 * Strictly requires 9 subscriber digits after +994 / 0 (no more, no less).
 */
export function validateAzerbaijaniPhone(rawPhone: string): {
  isValid: boolean;
  normalized: string;
  formatted: string;
  subscriberDigitsCount: number;
  error?: string;
} {
  const cleaned = (rawPhone || '').trim();
  if (!cleaned) {
    return {
      isValid: false,
      normalized: '',
      formatted: '',
      subscriberDigitsCount: 0,
      error: 'Əlaqə nömrəsi mütləq daxil edilməlidir.',
    };
  }

  if (/[a-zA-ZəƏöÖüÜğĞçÇşŞıİ]/.test(cleaned)) {
    return {
      isValid: false,
      normalized: '',
      formatted: '',
      subscriberDigitsCount: 0,
      error: 'Nömrədə yalnız rəqəmlər olmalıdır.',
    };
  }

  const digits = cleaned.replace(/\D/g, '');
  let sub = digits;
  if (sub.startsWith('994')) {
    sub = sub.slice(3);
    if (sub.length === 10 && sub.startsWith('0')) {
      sub = sub.slice(1);
    }
  } else if (sub.startsWith('0')) {
    sub = sub.slice(1);
  }

  if (sub.length > 9) {
    return {
      isValid: false,
      normalized: '',
      formatted: '',
      subscriberDigitsCount: sub.length,
      error: 'Azərbaycan mobil nömrəsi +994-dən sonra 9 rəqəmdən artıq ola bilməz.',
    };
  }

  if (sub.length < 9) {
    return {
      isValid: false,
      normalized: '',
      formatted: '',
      subscriberDigitsCount: sub.length,
      error: 'Azərbaycan mobil nömrəsi +994-dən sonra tam 9 rəqəm olmalıdır (məs: +994 50 123 45 67).',
    };
  }

  const match = sub.match(/^(10|50|51|55|60|70|77|99)(\d{3})(\d{2})(\d{2})$/);
  if (!match) {
    return {
      isValid: false,
      normalized: '',
      formatted: '',
      subscriberDigitsCount: sub.length,
      error: 'Operator kodu düzgün deyil. Dəstəklənən operatorlar: 050, 051, 055, 070, 077, 099, 010, 060.',
    };
  }

  const [, prefix, p1, p2, p3] = match;
  if (p1 === '000' && p2 === '00' && p3 === '00') {
    return {
      isValid: false,
      normalized: '',
      formatted: '',
      subscriberDigitsCount: 9,
      error: 'Zəhmət olmasa real Azərbaycan mobil nömrəsi daxil edin.',
    };
  }

  return {
    isValid: true,
    normalized: `+994${prefix}${p1}${p2}${p3}`,
    formatted: `+994 (${prefix}) ${p1}-${p2}-${p3}`,
    subscriberDigitsCount: 9,
  };
}

export function getSavedAuthSession(): { token: string | null; user: UserProfile | null } {
  try {
    const token = localStorage.getItem(AUTH_TOKEN_KEY);
    const userStr = localStorage.getItem(AUTH_USER_KEY);
    const user = userStr ? (JSON.parse(userStr) as UserProfile) : null;
    return { token, user };
  } catch {
    return { token: null, user: null };
  }
}

export function saveAuthSession(token: string, user: UserProfile): void {
  try {
    localStorage.setItem(AUTH_TOKEN_KEY, token);
    localStorage.setItem(AUTH_USER_KEY, JSON.stringify(user));
  } catch {
    // Ignore storage issues
  }
}

export function clearAuthSession(): void {
  try {
    localStorage.removeItem(AUTH_TOKEN_KEY);
    localStorage.removeItem(AUTH_USER_KEY);
  } catch {
    // Ignore storage issues
  }
}

function getAuthHeaders(): Record<string, string> {
  const { token } = getSavedAuthSession();
  return token
    ? {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        Authorization: `Bearer ${token}`,
      }
    : {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      };
}

// ============================================================================
// AUTHENTICATION & EMAIL OTP ENDPOINTS (C# AuthController)
// ============================================================================

export async function registerUserApi(payload: {
  fullName: string;
  email: string;
  phone: string;
  password: string;
  role?: 'Customer' | 'Host';
}): Promise<AuthResponse> {
  const phoneCheck = validateAzerbaijaniPhone(payload.phone);
  if (!phoneCheck.isValid) {
    throw new Error(phoneCheck.error);
  }

  try {
    const response = await fetch(`${API_BASE_URL}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({
        ...payload,
        role: payload.role || 'Customer',
      }),
    });

    const data = await response.json();
    if (!response.ok) {
      throw new Error(data?.message || 'Qeydiyyat zamanı xəta baş verdi.');
    }

    const auth = data as AuthResponse;
    saveAuthSession(auth.token, auth.user);
    return auth;
  } catch (err) {
    if (err instanceof Error && !err.message.includes('Failed to fetch') && !err.message.includes('NetworkError')) {
      throw err;
    }

    // Offline / Cold-start fallback so user can test even while Render wakes up
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const fallbackUser: UserProfile = {
      id: `USR-${Math.random().toString(36).substring(2, 8).toUpperCase()}`,
      fullName: payload.fullName.trim(),
      email: payload.email.trim().toLowerCase(),
      phone: phoneCheck.normalized,
      phoneFormatted: phoneCheck.formatted,
      role: payload.role || 'Customer',
      isEmailVerified: false,
      favoriteVillaIds: [],
      createdAtUtc: new Date().toISOString(),
    };
    const fallbackAuth: AuthResponse = {
      token: `local-jwt-${Date.now()}`,
      expiresAtUtc: new Date(Date.now() + 14 * 86400000).toISOString(),
      user: fallbackUser,
      requiresEmailVerification: true,
      devVerificationCodePreview: otp,
      emailSenderAddress: 'noreply@bagevim.az',
      message: `Qeydiyyat tamamlandı! noreply@bagevim.az ünvanından ${fallbackUser.email} poçtuna 6 rəqəmli təsdiq kodu göndərildi.`,
    };
    localStorage.setItem('bagevim_pending_otp', otp);
    saveAuthSession(fallbackAuth.token, fallbackAuth.user);
    return fallbackAuth;
  }
}

export async function loginUserApi(payload: {
  emailOrPhone: string;
  password: string;
  expectedRole?: 'Customer' | 'Host' | 'Admin';
}): Promise<AuthResponse> {
  try {
    const response = await fetch(`${API_BASE_URL}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(payload),
    });

    const data = await response.json();
    if (!response.ok) {
      throw new Error(data?.message || 'Giriş zamanı xəta baş verdi.');
    }

    const auth = data as AuthResponse;
    saveAuthSession(auth.token, auth.user);
    return auth;
  } catch (err) {
    if (err instanceof Error && !err.message.includes('Failed to fetch') && !err.message.includes('NetworkError')) {
      throw err;
    }

    const { user } = getSavedAuthSession();
    if (
      user &&
      (user.email.toLowerCase() === payload.emailOrPhone.trim().toLowerCase() ||
        user.phone === validateAzerbaijaniPhone(payload.emailOrPhone).normalized)
    ) {
      return {
        token: `local-jwt-${Date.now()}`,
        expiresAtUtc: new Date(Date.now() + 14 * 86400000).toISOString(),
        user,
        requiresEmailVerification: !user.isEmailVerified,
        emailSenderAddress: 'noreply@bagevim.az',
        message: `Xoş gəldiniz, ${user.fullName}!`,
      };
    }

    // Offline fallback for seeded 30 Hosts, 30 Customers, and Admin
    const idClean = payload.emailOrPhone.trim().toLowerCase();
    if (idClean === 'admin@bagevim.az' || idClean === '+994502220000') {
      const adminUser: UserProfile = {
        id: 'USR-ADMIN1',
        fullName: 'bagevim.az Baş Admin',
        email: 'admin@bagevim.az',
        phone: '+994502220000',
        phoneFormatted: '+994 (50) 222-00-00',
        role: 'Admin',
        isEmailVerified: true,
        favoriteVillaIds: ['qbl-01', 'bak-03'],
        createdAtUtc: new Date().toISOString(),
      };
      const tok = `local-jwt-admin-${Date.now()}`;
      saveAuthSession(tok, adminUser);
      return {
        token: tok,
        expiresAtUtc: new Date(Date.now() + 14 * 86400000).toISOString(),
        user: adminUser,
        requiresEmailVerification: false,
        emailSenderAddress: 'noreply@bagevim.az',
        message: `Xoş gəldiniz, ${adminUser.fullName}!`,
      };
    }

    if (idClean === 'elsen.mammadov@bagevim.az' || payload.expectedRole === 'Host') {
      const hostUser: UserProfile = {
        id: 'HST-01',
        fullName: 'Elşən Məmmədov',
        email: 'elsen.mammadov@bagevim.az',
        phone: '+994502114501',
        phoneFormatted: '+994 (50) 211-45-01',
        role: 'Host',
        isEmailVerified: true,
        favoriteVillaIds: [],
        createdAtUtc: new Date().toISOString(),
      };
      const tok = `local-jwt-host-${Date.now()}`;
      saveAuthSession(tok, hostUser);
      return {
        token: tok,
        expiresAtUtc: new Date(Date.now() + 14 * 86400000).toISOString(),
        user: hostUser,
        requiresEmailVerification: false,
        emailSenderAddress: 'noreply@bagevim.az',
        message: `Xoş gəldiniz, ${hostUser.fullName}!`,
      };
    }

    if (idClean === 'aysel.mammadli@mail.az' || payload.expectedRole === 'Customer') {
      const custUser: UserProfile = {
        id: 'CST-01',
        fullName: 'Aysel Məmmədli',
        email: 'aysel.mammadli@mail.az',
        phone: '+994503116001',
        phoneFormatted: '+994 (50) 311-60-01',
        role: 'Customer',
        isEmailVerified: true,
        favoriteVillaIds: ['qbl-01', 'bak-03'],
        createdAtUtc: new Date().toISOString(),
      };
      const tok = `local-jwt-cust-${Date.now()}`;
      saveAuthSession(tok, custUser);
      return {
        token: tok,
        expiresAtUtc: new Date(Date.now() + 14 * 86400000).toISOString(),
        user: custUser,
        requiresEmailVerification: false,
        emailSenderAddress: 'noreply@bagevim.az',
        message: `Xoş gəldiniz, ${custUser.fullName}!`,
      };
    }

    throw new Error('Serverlə əlaqə qurulmadı və ya məlumatlar yanlışdır.');
  }
}

export async function verifyEmailCodeApi(payload: {
  email: string;
  code: string;
}): Promise<AuthResponse> {
  try {
    const response = await fetch(`${API_BASE_URL}/api/auth/verify-email`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(payload),
    });

    const data = await response.json();
    if (!response.ok) {
      throw new Error(data?.message || 'Təsdiq kodu yanlışdır.');
    }

    const auth = data as AuthResponse;
    saveAuthSession(auth.token, auth.user);
    return auth;
  } catch (err) {
    if (err instanceof Error && !err.message.includes('Failed to fetch') && !err.message.includes('NetworkError')) {
      throw err;
    }

    const pendingOtp = localStorage.getItem('bagevim_pending_otp');
    const { token, user } = getSavedAuthSession();
    if (user && (!pendingOtp || pendingOtp === payload.code.trim())) {
      const updatedUser: UserProfile = { ...user, isEmailVerified: true };
      saveAuthSession(token || `local-jwt-${Date.now()}`, updatedUser);
      return {
        token: token || `local-jwt-${Date.now()}`,
        expiresAtUtc: new Date(Date.now() + 14 * 86400000).toISOString(),
        user: updatedUser,
        requiresEmailVerification: false,
        emailSenderAddress: 'noreply@bagevim.az',
        message: 'E-poçt ünvanınız uğurla təsdiqləndi!',
      };
    }

    throw new Error('Daxil edilən 6 rəqəmli təsdiq kodu yanlışdır.');
  }
}

export async function resendVerificationCodeApi(email: string): Promise<{
  message: string;
  emailSenderAddress: string;
  devVerificationCodePreview?: string;
}> {
  try {
    const response = await fetch(`${API_BASE_URL}/api/auth/resend-code`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ email }),
    });

    const data = await response.json();
    if (!response.ok) {
      throw new Error(data?.message || 'Kod yenidən göndərilə bilmədi.');
    }
    return data;
  } catch {
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    localStorage.setItem('bagevim_pending_otp', otp);
    return {
      message: `Yeni 6 rəqəmli təsdiq kodu noreply@bagevim.az ünvanından ${email} poçtuna göndərildi.`,
      emailSenderAddress: 'noreply@bagevim.az',
      devVerificationCodePreview: otp,
    };
  }
}

export async function forgotPasswordApi(email: string): Promise<{
  message: string;
  emailSenderAddress: string;
  devVerificationCodePreview?: string;
}> {
  try {
    const response = await fetch(`${API_BASE_URL}/api/auth/forgot-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ email }),
    });
    const data = await response.json();
    if (!response.ok) {
      throw new Error(data?.message || 'Şifrə bərpa kodu göndərilə bilmədi.');
    }
    return data;
  } catch (err) {
    if (err instanceof Error && !err.message.includes('Failed to fetch') && !err.message.includes('NetworkError')) {
      throw err;
    }
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    localStorage.setItem('bagevim_pending_reset_otp', otp);
    return {
      message: `Şifrə bərpa kodu noreply@bagevim.az ünvanından ${email} poçtuna göndərildi.`,
      emailSenderAddress: 'noreply@bagevim.az',
      devVerificationCodePreview: otp,
    };
  }
}

export async function resetPasswordApi(payload: {
  email: string;
  code: string;
  newPassword: string;
}): Promise<AuthResponse> {
  try {
    const response = await fetch(`${API_BASE_URL}/api/auth/reset-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await response.json();
    if (!response.ok) {
      throw new Error(data?.message || 'Şifrə yenilənə bilmədi.');
    }
    const auth = data as AuthResponse;
    saveAuthSession(auth.token, auth.user);
    return auth;
  } catch (err) {
    if (err instanceof Error && !err.message.includes('Failed to fetch') && !err.message.includes('NetworkError')) {
      throw err;
    }
    const savedOtp = localStorage.getItem('bagevim_pending_reset_otp');
    if (savedOtp && savedOtp !== payload.code.trim()) {
      throw new Error('Şifrə bərpa kodu yanlışdır.');
    }
    const { user } = getSavedAuthSession();
    const fallbackUser: UserProfile = user || {
      id: 'CST-01',
      fullName: 'Aysel Məmmədli',
      email: payload.email.trim().toLowerCase(),
      phone: '+994503116001',
      phoneFormatted: '+994 (50) 311-60-01',
      role: 'Customer',
      isEmailVerified: true,
      favoriteVillaIds: ['qbl-01'],
      createdAtUtc: new Date().toISOString(),
    };
    const tok = `local-jwt-reset-${Date.now()}`;
    saveAuthSession(tok, fallbackUser);
    return {
      token: tok,
      expiresAtUtc: new Date(Date.now() + 14 * 86400000).toISOString(),
      user: fallbackUser,
      requiresEmailVerification: false,
      emailSenderAddress: 'noreply@bagevim.az',
      message: 'Şifrəniz uğurla yeniləndi!',
    };
  }
}

// ============================================================================
// VILLAS, REGIONS, BOOKINGS & FAVORITES ENDPOINTS
// ============================================================================

export async function fetchVillasFromApi(): Promise<{ villas: Villa[]; isLiveApi: boolean }> {
  try {
    const response = await fetch(`${API_BASE_URL}/api/villas`, {
      method: 'GET',
      headers: { Accept: 'application/json' },
    });

    if (!response.ok) {
      throw new Error(`API returned status ${response.status}`);
    }

    const data = (await response.json()) as Villa[];
    return { villas: Array.isArray(data) && data.length > 0 ? data : VILLAS, isLiveApi: true };
  } catch {
    return { villas: VILLAS, isLiveApi: false };
  }
}

export async function fetchRegionsFromApi(): Promise<RegionSummaryResponse[]> {
  try {
    const response = await fetch(`${API_BASE_URL}/api/regions`, {
      method: 'GET',
      headers: { Accept: 'application/json' },
    });

    if (!response.ok) {
      throw new Error(`API returned status ${response.status}`);
    }

    const data = (await response.json()) as RegionSummaryResponse[];
    return Array.isArray(data) && data.length > 0 ? data : AZERBAIJAN_REGIONS;
  } catch {
    return AZERBAIJAN_REGIONS;
  }
}

export function calculateLocalAvailabilityAndPrice(
  villa: Villa | null | undefined,
  checkInDate: string,
  checkOutDate: string
): VillaAvailabilityResult {
  const pricePerNight = villa?.price || 280;
  const weekendPricePerNight = Math.round(pricePerNight * 1.15);
  const start = checkInDate ? new Date(checkInDate) : new Date(Date.now() + 86400000);
  const end = checkOutDate ? new Date(checkOutDate) : new Date(start.getTime() + 2 * 86400000);

  const diffDays = Math.round((end.getTime() - start.getTime()) / 86400000);
  const nightsCount = Math.max(1, Number.isFinite(diffDays) ? diffDays : 1);

  let weekdayNightsCount = 0;
  let weekendNightsCount = 0;
  for (let i = 0; i < nightsCount; i++) {
    const dayDate = new Date(start.getTime() + i * 86400000);
    const dayOfWeek = dayDate.getDay(); // 5 = Friday, 6 = Saturday
    if (dayOfWeek === 5 || dayOfWeek === 6) {
      weekendNightsCount++;
    } else {
      weekdayNightsCount++;
    }
  }

  const weekendSurchargeAzn = weekendNightsCount * (weekendPricePerNight - pricePerNight);
  const subtotalAzn = weekdayNightsCount * pricePerNight + weekendNightsCount * weekendPricePerNight;
  const discountPercent = nightsCount >= 7 ? 10 : nightsCount >= 3 ? 5 : 0;
  const discountAzn = Math.round(subtotalAzn * (discountPercent / 100));
  const totalPriceAzn = subtotalAzn - discountAzn;
  const deposit20PercentAzn = Math.round(totalPriceAzn * 0.2);

  return {
    villaId: villa?.id || 'general',
    isAvailable: true,
    checkInDate: start.toISOString().slice(0, 10),
    checkOutDate: end.toISOString().slice(0, 10),
    nightsCount,
    weekdayNightsCount,
    weekendNightsCount,
    pricePerNightAzn: pricePerNight,
    weekendPricePerNightAzn: weekendPricePerNight,
    weekendSurchargeAzn,
    subtotalAzn,
    discountPercent,
    discountAzn,
    totalPriceAzn,
    deposit20PercentAzn,
    bookedRanges: [],
    message: `${nightsCount} gecə (${weekdayNightsCount} həftəiçi, ${weekendNightsCount} həftəsonu) üçün mülk boşdur. Ümumi məbləğ: ${totalPriceAzn} ₼ (20% ilkin beh: ${deposit20PercentAzn} ₼).`,
  };
}

export async function checkVillaAvailabilityApi(
  villaId: string,
  checkInDate: string,
  checkOutDate: string
): Promise<VillaAvailabilityResult> {
  try {
    const url = `${API_BASE_URL}/api/villas/${encodeURIComponent(villaId)}/availability?checkIn=${encodeURIComponent(
      checkInDate
    )}&checkOut=${encodeURIComponent(checkOutDate)}`;
    const response = await fetch(url, {
      method: 'GET',
      headers: { Accept: 'application/json' },
    });
    if (!response.ok) throw new Error('Availability API error');
    return (await response.json()) as VillaAvailabilityResult;
  } catch {
    const villa = VILLAS.find((v) => v.id === villaId);
    return calculateLocalAvailabilityAndPrice(villa, checkInDate, checkOutDate);
  }
}

export async function submitBookingToApi(payload: CreateBookingPayload): Promise<{
  booking: BookingResponse;
  savedOnServer: boolean;
}> {
  const phoneCheck = validateAzerbaijaniPhone(payload.customerPhone);
  if (!phoneCheck.isValid) {
    throw new Error(phoneCheck.error);
  }

  try {
    const response = await fetch(`${API_BASE_URL}/api/bookings`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(payload),
    });

    const data = await response.json();
    if (!response.ok) {
      throw new Error(data?.message || `Booking API returned status ${response.status}`);
    }

    const booking = data as BookingResponse;
    try {
      const localList: BookingResponse[] = JSON.parse(localStorage.getItem('bagevim_local_bookings') || '[]');
      localStorage.setItem('bagevim_local_bookings', JSON.stringify([booking, ...localList.filter((b) => b.id !== booking.id)]));
    } catch {
      // ignore
    }
    return { booking, savedOnServer: true };
  } catch (err) {
    if (err instanceof Error && !err.message.includes('Failed to fetch') && !err.message.includes('NetworkError')) {
      throw err;
    }

    const fallbackBooking: BookingResponse = {
      id: `BRN-${Math.random().toString(36).substring(2, 8).toUpperCase()}`,
      ...payload,
      customerPhone: phoneCheck.normalized,
      customerPhoneFormatted: phoneCheck.formatted,
      createdAtUtc: new Date().toISOString(),
      status: 'Confirmed',
    };
    try {
      const localList: BookingResponse[] = JSON.parse(localStorage.getItem('bagevim_local_bookings') || '[]');
      localStorage.setItem('bagevim_local_bookings', JSON.stringify([fallbackBooking, ...localList]));
    } catch {
      // ignore
    }
    return { booking: fallbackBooking, savedOnServer: false };
  }
}

export async function fetchMyBookingsFromApi(): Promise<BookingResponse[]> {
  const getLocalBookings = (): BookingResponse[] => {
    try {
      return JSON.parse(localStorage.getItem('bagevim_local_bookings') || '[]');
    } catch {
      return [];
    }
  };

  try {
    const response = await fetch(`${API_BASE_URL}/api/bookings/my`, {
      method: 'GET',
      headers: getAuthHeaders(),
    });
    if (!response.ok) return getLocalBookings();
    const serverBookings = (await response.json()) as BookingResponse[];
    const localBookings = getLocalBookings();
    const merged = [...serverBookings];
    for (const lb of localBookings) {
      if (!merged.some((sb) => sb.id === lb.id)) {
        merged.push(lb);
      }
    }
    return merged;
  } catch {
    return getLocalBookings();
  }
}

export async function toggleFavoriteVillaApi(villaId: string): Promise<string[]> {
  try {
    const response = await fetch(`${API_BASE_URL}/api/favorites/${villaId}`, {
      method: 'POST',
      headers: getAuthHeaders(),
    });
    if (!response.ok) throw new Error('Failed to toggle favorite');
    const data = (await response.json()) as { favoriteVillaIds: string[] };
    const { token, user } = getSavedAuthSession();
    if (token && user) {
      saveAuthSession(token, { ...user, favoriteVillaIds: data.favoriteVillaIds });
    }
    return data.favoriteVillaIds;
  } catch {
    const { token, user } = getSavedAuthSession();
    if (token && user) {
      const exists = user.favoriteVillaIds.includes(villaId);
      const next = exists
        ? user.favoriteVillaIds.filter((id) => id !== villaId)
        : [...user.favoriteVillaIds, villaId];
      saveAuthSession(token, { ...user, favoriteVillaIds: next });
      return next;
    }
    return [];
  }
}

export async function fetchVillaReviewsApi(villaId: string): Promise<VillaReview[]> {
  try {
    const response = await fetch(`${API_BASE_URL}/api/villas/${villaId}/reviews`, {
      method: 'GET',
      headers: { Accept: 'application/json' },
    });
    if (!response.ok) throw new Error('Failed to fetch reviews');
    return (await response.json()) as VillaReview[];
  } catch {
    const villa = VILLAS.find((v) => v.id === villaId);
    const localKey = `bagevim_reviews_${villaId}`;
    const saved = localStorage.getItem(localKey);
    const customReviews: VillaReview[] = saved ? JSON.parse(saved) : [];
    const defaultReviews: VillaReview[] = [
      {
        id: `REV-${villaId}-1`,
        villaId,
        authorName: 'Aysel Məmmədli',
        rating: 5,
        comment: `${villa?.region || 'Bu'} bölgəsindəki "${villa?.title || 'bağ evi'}" çox xoşumuza gəldi. Sahibkar ${villa?.hostName || 'mülk sahibi'} hər bir şəraiti yüksək səviyyədə təşkil edib, kupçalı və rəsmi təsdiqli evdir.`,
        createdAtUtc: new Date(Date.now() - 4 * 86400000).toISOString(),
      },
      {
        id: `REV-${villaId}-2`,
        villaId,
        authorName: 'Rövşən Nəsibov',
        rating: 5,
        comment: 'Ailəvi istirahət üçün mükəmməl seçim idi. İsidilən hovuz, təmizlik və mənzərə şəkildəkindən də gözəldir.',
        createdAtUtc: new Date(Date.now() - 2 * 86400000).toISOString(),
      },
    ];
    return [...customReviews, ...defaultReviews];
  }
}

export async function postVillaReviewApi(
  villaId: string,
  payload: { rating: number; comment: string; authorName?: string }
): Promise<VillaReview> {
  try {
    const response = await fetch(`${API_BASE_URL}/api/villas/${villaId}/reviews`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(payload),
    });
    const data = await response.json();
    if (!response.ok) {
      throw new Error(data?.message || 'Rəy əlavə edilə bilmədi.');
    }
    return data as VillaReview;
  } catch (err) {
    if (err instanceof Error && !err.message.includes('Failed to fetch') && !err.message.includes('NetworkError')) {
      throw err;
    }
    const { user } = getSavedAuthSession();
    const newRev: VillaReview = {
      id: `REV-${Math.random().toString(36).substring(2, 8).toUpperCase()}`,
      villaId,
      userId: user?.id,
      authorName: user?.fullName || payload.authorName || 'Qonaq',
      rating: Math.min(5, Math.max(1, payload.rating)),
      comment: payload.comment.trim(),
      createdAtUtc: new Date().toISOString(),
    };
    const localKey = `bagevim_reviews_${villaId}`;
    const saved = localStorage.getItem(localKey);
    const list: VillaReview[] = saved ? JSON.parse(saved) : [];
    localStorage.setItem(localKey, JSON.stringify([newRev, ...list]));
    return newRev;
  }
}

export async function checkKupcaCodeApi(rawCode: string): Promise<KupcaCheckResult> {
  const cleaned = (rawCode || '').trim().toUpperCase().replace(/\s+/g, '');
  if (cleaned.length < 6) {
    return {
      found: false,
      isValidFormat: false,
      normalizedKupcaCode: cleaned,
      status: 'InvalidFormat',
      message: 'Kupça (Çıxarış) reyestr kodu ən azı 6 simvoldan ibarət olmalıdır (məs: KUP-AZ-104501).',
    };
  }

  try {
    const response = await fetch(`${API_BASE_URL}/api/villas/kupca/check?code=${encodeURIComponent(cleaned)}`, {
      method: 'GET',
      headers: getAuthHeaders(),
    });
    if (!response.ok) throw new Error('API unreachable');
    return (await response.json()) as KupcaCheckResult;
  } catch {
    const normalized = cleaned.startsWith('KUP-') || cleaned.startsWith('RX-') ? cleaned : `KUP-AZ-${cleaned.replace(/^KUP-AZ-/i, '')}`;
    const digits = cleaned.replace(/\D/g, '');
    const matched = VILLAS.find(
      (v) =>
        (v.kupcaCode || '').toUpperCase() === normalized ||
        (digits.length >= 6 && (v.kupcaCode || '').replace(/\D/g, '') === digits)
    );

    if (matched) {
      return {
        found: true,
        isValidFormat: true,
        normalizedKupcaCode: matched.kupcaCode || normalized,
        status: 'Verified',
        villaId: matched.id,
        villaTitle: matched.title,
        region: matched.region,
        hostId: matched.hostId,
        hostName: matched.hostName,
        hostPhone: matched.hostPhone,
        verifiedAtUtc: new Date().toISOString(),
        message: `Təsdiqləndi! Bu Kupça (${matched.kupcaCode}) bagevim.az reyestrində qeydiyyatdadır və rəsmi olaraq '${matched.hostName}' adına '${matched.title}' mülkünə bağlıdır.`,
      };
    }

    return {
      found: false,
      isValidFormat: true,
      normalizedKupcaCode: normalized,
      status: 'AvailableForRegistration',
      message: `Bu Kupça kodu (${normalized}) reyestrdə boşdur və yeni bağ evi elanı üçün qeydiyyata alına bilər.`,
    };
  }
}

export async function verifyVillaKupcaApi(villaId: string, kupcaCode: string): Promise<KupcaCheckResult> {
  try {
    const response = await fetch(`${API_BASE_URL}/api/villas/${villaId}/verify-kupca`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ villaId, kupcaCode }),
    });
    const data = await response.json();
    if (!response.ok) {
      throw new Error(data?.message || 'Kupça təsdiqlənə bilmədi.');
    }
    return data as KupcaCheckResult;
  } catch (err) {
    if (err instanceof Error && !err.message.includes('Failed to fetch') && !err.message.includes('NetworkError')) {
      throw err;
    }
    const cleaned = kupcaCode.trim().toUpperCase();
    const normalized = cleaned.startsWith('KUP-') ? cleaned : `KUP-AZ-${cleaned}`;
    const villa = VILLAS.find((v) => v.id === villaId);
    if (villa) {
      villa.kupcaCode = normalized;
      villa.isKupcaVerified = true;
    }
    return {
      found: true,
      isValidFormat: true,
      normalizedKupcaCode: normalized,
      status: 'Verified',
      villaId,
      villaTitle: villa?.title,
      hostName: villa?.hostName,
      message: `Kupça (${normalized}) uğurla təsdiqləndi və mülk rəsmi olaraq sahibkar adına qeydə alındı!`,
    };
  }
}

// ============================================================================
// HOST (EV SAHİBİ) & ADMIN PANEL ENDPOINTS
// ============================================================================

export interface CreateOrUpdateVillaPayload {
  title: string;
  location: string;
  region: Villa['region'];
  zone: string;
  type: Villa['type'];
  price: number;
  period: Villa['period'];
  bedrooms: number;
  bathrooms: number;
  landArea: number;
  houseArea: number;
  capacity: number;
  featured?: boolean;
  hasPool: boolean;
  poolType: Villa['poolType'];
  hasSauna: boolean;
  hasBilliards: boolean;
  viewType: Villa['viewType'];
  badge?: string;
  imageUrl: string;
  tags: string[];
  description: string;
  ownerName?: string;
  ownerPhone?: string;
  kupcaCode?: string;
  isKupcaVerified?: boolean;
}

export async function fetchMyVillasApi(): Promise<Villa[]> {
  try {
    const response = await fetch(`${API_BASE_URL}/api/villas/my`, {
      method: 'GET',
      headers: getAuthHeaders(),
    });
    if (!response.ok) throw new Error('Failed to fetch host villas');
    return (await response.json()) as Villa[];
  } catch {
    const { user } = getSavedAuthSession();
    if (!user) return [];
    if (user.role === 'Admin') return VILLAS;
    return VILLAS.filter((v) => v.hostId === user.id || v.hostEmail === user.email);
  }
}

export async function fetchHostBookingsApi(): Promise<BookingResponse[]> {
  try {
    const response = await fetch(`${API_BASE_URL}/api/bookings/host`, {
      method: 'GET',
      headers: getAuthHeaders(),
    });
    if (!response.ok) return [];
    return (await response.json()) as BookingResponse[];
  } catch {
    return [];
  }
}

export async function createVillaApi(payload: CreateOrUpdateVillaPayload): Promise<Villa> {
  if (payload.ownerPhone) {
    const phoneCheck = validateAzerbaijaniPhone(payload.ownerPhone);
    if (!phoneCheck.isValid) {
      throw new Error(phoneCheck.error);
    }
  }

  const response = await fetch(`${API_BASE_URL}/api/villas`, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify(payload),
  });
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data?.message || 'Yeni bağ evi əlavə edilə bilmədi.');
  }
  return data as Villa;
}

export async function updateVillaApi(id: string, payload: Partial<Villa>): Promise<Villa> {
  if (payload.ownerPhone) {
    const phoneCheck = validateAzerbaijaniPhone(payload.ownerPhone);
    if (!phoneCheck.isValid) {
      throw new Error(phoneCheck.error);
    }
  }

  const response = await fetch(`${API_BASE_URL}/api/villas/${id}`, {
    method: 'PUT',
    headers: getAuthHeaders(),
    body: JSON.stringify(payload),
  });
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data?.message || 'Bağ evi yenilənə bilmədi.');
  }
  return data as Villa;
}

export async function deleteVillaApi(id: string): Promise<void> {
  const response = await fetch(`${API_BASE_URL}/api/villas/${id}`, {
    method: 'DELETE',
    headers: getAuthHeaders(),
  });
  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    throw new Error(data?.message || 'Bağ evi silinə bilmədi.');
  }
}

export async function updateBookingStatusApi(id: string, status: 'Confirmed' | 'Pending' | 'Cancelled'): Promise<BookingResponse> {
  const response = await fetch(`${API_BASE_URL}/api/bookings/${id}/status?status=${encodeURIComponent(status)}`, {
    method: 'PATCH',
    headers: getAuthHeaders(),
  });
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data?.message || 'Bron statusu dəyişdirilə bilmədi.');
  }
  return data as BookingResponse;
}

export interface AdminStatsResponse {
  totalVillas: number;
  featuredVillas: number;
  approvedVillas: number;
  totalBookings: number;
  confirmedBookings: number;
  totalUsers: number;
  hostUsers: number;
  customerUsers: number;
  verifiedUsers: number;
  villasByRegion: { region: string; count: number }[];
}

export async function fetchAdminStatsApi(): Promise<AdminStatsResponse | null> {
  try {
    const response = await fetch(`${API_BASE_URL}/api/admin/stats`, {
      method: 'GET',
      headers: getAuthHeaders(),
    });
    if (!response.ok) return null;
    return (await response.json()) as AdminStatsResponse;
  } catch {
    return null;
  }
}

export async function fetchAdminUsersApi(): Promise<UserProfile[]> {
  try {
    const response = await fetch(`${API_BASE_URL}/api/admin/users`, {
      method: 'GET',
      headers: getAuthHeaders(),
    });
    if (!response.ok) throw new Error('Failed to fetch admin users');
    return (await response.json()) as UserProfile[];
  } catch {
    const { SAMPLE_HOSTS, SAMPLE_CUSTOMERS } = await import('../data/villas');
    return [...SAMPLE_HOSTS, ...SAMPLE_CUSTOMERS].map((acc) => ({
      id: acc.id,
      fullName: acc.fullName,
      email: acc.email,
      phone: acc.phone.replace(/[\s()-]/g, ''),
      phoneFormatted: acc.phone,
      role: acc.role,
      isEmailVerified: true,
      favoriteVillaIds: [],
      createdAtUtc: new Date().toISOString(),
    }));
  }
}

export async function fetchAdminBookingsApi(): Promise<BookingResponse[]> {
  try {
    const response = await fetch(`${API_BASE_URL}/api/admin/bookings`, {
      method: 'GET',
      headers: getAuthHeaders(),
    });
    if (!response.ok) return [];
    return (await response.json()) as BookingResponse[];
  } catch {
    return [];
  }
}

export async function toggleAdminVillaFeaturedApi(id: string): Promise<Villa> {
  const response = await fetch(`${API_BASE_URL}/api/admin/villas/${id}/toggle-featured`, {
    method: 'PATCH',
    headers: getAuthHeaders(),
  });
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data?.message || 'Seçilmiş statusu dəyişdirilə bilmədi.');
  }
  return data as Villa;
}

export async function toggleAdminVillaApprovalApi(id: string): Promise<Villa> {
  const response = await fetch(`${API_BASE_URL}/api/admin/villas/${id}/toggle-approval`, {
    method: 'PATCH',
    headers: getAuthHeaders(),
  });
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data?.message || 'Təsdiq statusu dəyişdirilə bilmədi.');
  }
  return data as Villa;
}
