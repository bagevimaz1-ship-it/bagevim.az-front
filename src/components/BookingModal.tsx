import React, { useState, useEffect } from 'react';
import {
  X,
  CalendarCheck,
  CheckCircle2,
  MessageCircle,
  Loader2,
  CreditCard,
  Banknote,
  Printer,
  Copy,
  Check,
  FileCheck2,
} from 'lucide-react';
import { Villa } from '../data/villas';
import { formatAzn } from '../utils/ticker';
import {
  submitBookingToApi,
  BookingResponse,
  UserProfile,
  validateAzerbaijaniPhone,
  formatAzerbaijaniPhoneInput,
  calculateLocalAvailabilityAndPrice,
} from '../services/api';

interface BookingModalProps {
  isOpen: boolean;
  initialVilla?: Villa | null;
  initialCheckInDate?: string;
  initialCheckOutDate?: string;
  currentUser?: UserProfile | null;
  onClose: () => void;
}

export const BookingModal: React.FC<BookingModalProps> = ({
  isOpen,
  initialVilla,
  initialCheckInDate,
  initialCheckOutDate,
  currentUser,
  onClose,
}) => {
  const defaultIn = new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 10);
  const defaultOut = new Date(Date.now() + 5 * 86400000).toISOString().slice(0, 10);

  const [region, setRegion] = useState('Qəbələ');
  const [guests, setGuests] = useState('4-6 nəfər');
  const [checkInDate, setCheckInDate] = useState(defaultIn);
  const [checkOutDate, setCheckOutDate] = useState(defaultOut);
  const [paymentMethod, setPaymentMethod] = useState<'Deposit20Card' | 'OnSiteCash'>('Deposit20Card');
  const [azPaymentChannel, setAzPaymentChannel] = useState<'BirbankCard' | 'm10Qr'>('BirbankCard');
  const [cardNumber, setCardNumber] = useState('4169 7388 ');
  const [cardExpiry, setCardExpiry] = useState('08/28');
  const [cardCvv, setCardCvv] = useState('777');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('+994 ');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [bookingResult, setBookingResult] = useState<BookingResponse | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setBookingResult(null);
      setIsSubmitting(false);
      setErrorMessage(null);
      setCopiedCode(false);
      if (initialVilla) {
        setRegion(initialVilla.region);
      }
      if (initialCheckInDate) {
        setCheckInDate(initialCheckInDate);
      }
      if (initialCheckOutDate) {
        setCheckOutDate(initialCheckOutDate);
      }
      if (currentUser) {
        setName(currentUser.fullName);
        setPhone(formatAzerbaijaniPhoneInput(currentUser.phone));
      }
    }
  }, [isOpen, initialVilla, initialCheckInDate, initialCheckOutDate, currentUser]);

  if (!isOpen) return null;

  const priceCalc = calculateLocalAvailabilityAndPrice(initialVilla, checkInDate, checkOutDate);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    const phoneCheck = validateAzerbaijaniPhone(phone);
    if (!phoneCheck.isValid) {
      setErrorMessage(phoneCheck.error || 'Azərbaycan mobil nömrəsi düzgün deyil.');
      return;
    }

    setIsSubmitting(true);
    try {
      const { booking } = await submitBookingToApi({
        villaId: initialVilla?.id,
        villaTitle: initialVilla?.title,
        region,
        checkInDate,
        checkOutDate,
        guests,
        customerName: name,
        customerPhone: phone,
        customerEmail: currentUser?.email,
        paymentMethod,
      });

      setBookingResult(booking);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Sorğu göndərilərkən xəta baş verdi.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const whatsappMessage = encodeURIComponent(
    `Salam, bagevim.az saytından bağ evi bron etmək istəyirəm.\nBron Kodu: ${bookingResult?.id || 'Yeni'}\n${
      initialVilla ? `Villa: ${initialVilla.title} (Kupça: ${initialVilla.kupcaCode})\n` : ''
    }Ad: ${name || 'Müştəri'}\nƏlaqə: ${phone || 'Qeyd olunmayıb'}\nBölgə: ${region}\nGiriş: ${checkInDate}\nÇıxış: ${checkOutDate} (${priceCalc.nightsCount} gecə)\nYekun Qiymət: ${formatAzn(priceCalc.totalPriceAzn)}`
  );
  const whatsappUrl = `https://wa.me/994502220000?text=${whatsappMessage}`;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 overflow-y-auto bg-black/85 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-labelledby="booking-modal-title"
    >
      <div className="relative w-full max-w-lg overflow-hidden rounded-[2.5rem] border border-white/20 bg-neutral-900 p-6 sm:p-8 shadow-2xl">
        <button
          onClick={onClose}
          className="absolute right-4 top-4 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-neutral-800 text-neutral-400 hover:bg-white hover:text-black transition-colors cursor-pointer"
          aria-label="Bağla"
        >
          <X className="h-5 w-5" />
        </button>

        {!bookingResult ? (
          <div>
            <div className="flex items-center gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-400 text-neutral-950 shadow-md">
                <CalendarCheck className="h-6 w-6" />
              </span>
              <div>
                <h3 id="booking-modal-title" className="text-xl font-bold text-white">
                  Bağ Evi Bron Et
                </h3>
                <p className="text-xs text-neutral-400">
                  {initialVilla
                    ? `${initialVilla.title} (${initialVilla.region} · Kupça: ${initialVilla.kupcaCode})`
                    : 'Azərbaycanın istənilən bölgəsində zövqünüzə uyğun villa seçimi'}
                </p>
              </div>
            </div>

            {errorMessage && (
              <div className="mt-4 rounded-2xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-xs text-red-300">
                {errorMessage}
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-5 space-y-3.5">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-neutral-300 block mb-1">
                    İstirahət Bölgəsi
                  </label>
                  <select
                    value={region}
                    onChange={(e) => setRegion(e.target.value)}
                    className="w-full rounded-xl border border-white/10 bg-neutral-950 px-3 py-2 text-xs text-white focus:border-amber-400 focus:outline-none cursor-pointer"
                  >
                    <option value="Qəbələ">Qəbələ</option>
                    <option value="Quba">Quba</option>
                    <option value="Bakı">Bakı (Abşeron)</option>
                    <option value="Naxçıvan">Naxçıvan</option>
                    <option value="Gəncə">Gəncə & Göygöl</option>
                    <option value="İsmayıllı">İsmayıllı</option>
                    <option value="Şəki">Şəki</option>
                  </select>
                </div>

                <div>
                  <label className="text-xs font-semibold text-neutral-300 block mb-1">
                    Qonaq Sayı
                  </label>
                  <select
                    value={guests}
                    onChange={(e) => setGuests(e.target.value)}
                    className="w-full rounded-xl border border-white/10 bg-neutral-950 px-3 py-2 text-xs text-white focus:border-amber-400 focus:outline-none cursor-pointer"
                  >
                    <option value="1-3 nəfər">1 - 3 nəfər</option>
                    <option value="4-6 nəfər">4 - 6 nəfər</option>
                    <option value="7-10 nəfər">7 - 10 nəfər</option>
                    <option value="10+ nəfər">10+ nəfər (Geniş qrup)</option>
                  </select>
                </div>
              </div>

              {/* Check-in & Check-out Dates */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-neutral-300 block mb-1">
                    Giriş Tarixi (Check-in)
                  </label>
                  <input
                    type="date"
                    value={checkInDate}
                    min={new Date().toISOString().slice(0, 10)}
                    onChange={(e) => {
                      const nextIn = e.target.value;
                      setCheckInDate(nextIn);
                      if (checkOutDate <= nextIn) {
                        setCheckOutDate(
                          new Date(new Date(nextIn).getTime() + 2 * 86400000).toISOString().slice(0, 10)
                        );
                      }
                    }}
                    className="w-full rounded-xl border border-white/10 bg-neutral-950 px-3 py-2 text-xs text-white focus:border-amber-400 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-neutral-300 block mb-1">
                    Çıxış Tarixi (Check-out)
                  </label>
                  <input
                    type="date"
                    value={checkOutDate}
                    min={checkInDate}
                    onChange={(e) => setCheckOutDate(e.target.value)}
                    className="w-full rounded-xl border border-white/10 bg-neutral-950 px-3 py-2 text-xs text-white focus:border-amber-400 focus:outline-none"
                  />
                </div>
              </div>

              {/* Live Price Calculator Summary Box (Weekday vs Weekend + Multi-night discount) */}
              <div className="rounded-2xl border border-amber-400/25 bg-neutral-950/90 p-3.5 space-y-1.5 text-xs">
                <div className="flex justify-between text-neutral-300">
                  <span>
                    Həftəiçi ({priceCalc.weekdayNightsCount ?? priceCalc.nightsCount} gecə × {formatAzn(priceCalc.pricePerNightAzn)}):
                  </span>
                  <span className="font-semibold text-white">
                    {formatAzn((priceCalc.weekdayNightsCount ?? priceCalc.nightsCount) * priceCalc.pricePerNightAzn)}
                  </span>
                </div>
                {(priceCalc.weekendNightsCount ?? 0) > 0 && (
                  <div className="flex justify-between text-amber-300">
                    <span>
                      Həftəsonu Cümə–Şənbə ({priceCalc.weekendNightsCount} gecə × {formatAzn(priceCalc.weekendPricePerNightAzn || Math.round(priceCalc.pricePerNightAzn * 1.15))}):
                    </span>
                    <span className="font-semibold">
                      {formatAzn((priceCalc.weekendNightsCount || 0) * (priceCalc.weekendPricePerNightAzn || Math.round(priceCalc.pricePerNightAzn * 1.15)))}
                    </span>
                  </div>
                )}
                {priceCalc.discountAzn > 0 && (
                  <div className="flex justify-between text-emerald-400">
                    <span>Çoxgünlük endirim ({priceCalc.discountPercent}%):</span>
                    <span className="font-bold">-{formatAzn(priceCalc.discountAzn)}</span>
                  </div>
                )}
                <div className="flex justify-between border-t border-white/10 pt-1.5 text-sm font-extrabold text-amber-400">
                  <span>Yekun Məbləğ ({priceCalc.nightsCount} gecə):</span>
                  <span>{formatAzn(priceCalc.totalPriceAzn)}</span>
                </div>
              </div>

              {/* Payment Method Choice (20% Beh vs Yerində Ödəniş) */}
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setPaymentMethod('Deposit20Card')}
                  className={`flex items-center gap-2 rounded-xl border p-2.5 text-left text-xs transition-all cursor-pointer ${
                    paymentMethod === 'Deposit20Card'
                      ? 'border-amber-400 bg-amber-400/15 text-white'
                      : 'border-white/10 bg-neutral-950 text-neutral-400'
                  }`}
                >
                  <CreditCard className="h-4 w-4 text-amber-400 shrink-0" />
                  <div>
                    <span className="font-bold block">20% İlkin Beh (Kart / m10)</span>
                    <span className="text-[10px] text-amber-300">{formatAzn(priceCalc.deposit20PercentAzn)} indi ödə</span>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setPaymentMethod('OnSiteCash')}
                  className={`flex items-center gap-2 rounded-xl border p-2.5 text-left text-xs transition-all cursor-pointer ${
                    paymentMethod === 'OnSiteCash'
                      ? 'border-amber-400 bg-amber-400/15 text-white'
                      : 'border-white/10 bg-neutral-950 text-neutral-400'
                  }`}
                >
                  <Banknote className="h-4 w-4 text-emerald-400 shrink-0" />
                  <div>
                    <span className="font-bold block">Yerində Ödəniş</span>
                    <span className="text-[10px] text-neutral-400">Evə giriş zamanı</span>
                  </div>
                </button>
              </div>

              {/* Azerbaijani Payment Gateway Simulator (Birbank / ABB / Pasha Bank Card or m10 QR) */}
              {paymentMethod === 'Deposit20Card' && (
                <div className="rounded-2xl border border-emerald-400/30 bg-neutral-950/95 p-3.5 space-y-2.5 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-emerald-300">
                      Təhlükəsiz 20% Beh Şlüzü ({formatAzn(priceCalc.deposit20PercentAzn)})
                    </span>
                    <div className="flex rounded-lg border border-white/10 bg-neutral-900 p-0.5">
                      <button
                        type="button"
                        onClick={() => setAzPaymentChannel('BirbankCard')}
                        className={`rounded-md px-2.5 py-1 text-[10px] font-bold cursor-pointer ${
                          azPaymentChannel === 'BirbankCard'
                            ? 'bg-rose-600 text-white'
                            : 'text-neutral-400 hover:text-white'
                        }`}
                      >
                        Birbank / AZ Kart
                      </button>
                      <button
                        type="button"
                        onClick={() => setAzPaymentChannel('m10Qr')}
                        className={`rounded-md px-2.5 py-1 text-[10px] font-bold cursor-pointer ${
                          azPaymentChannel === 'm10Qr'
                            ? 'bg-emerald-400 text-neutral-950'
                            : 'text-neutral-400 hover:text-white'
                        }`}
                      >
                        m10 / MilliÖN QR
                      </button>
                    </div>
                  </div>

                  {azPaymentChannel === 'BirbankCard' ? (
                    <div className="grid grid-cols-12 gap-2">
                      <input
                        type="text"
                        maxLength={19}
                        placeholder="4169 7388 •••• ••••"
                        value={cardNumber}
                        onChange={(e) => {
                          const digits = e.target.value.replace(/\D/g, '').slice(0, 16);
                          const formatted = digits.replace(/(\d{4})(?=\d)/g, '$1 ');
                          setCardNumber(formatted);
                        }}
                        className="col-span-7 rounded-xl border border-white/15 bg-neutral-900 px-3 py-2 font-mono text-xs text-white"
                      />
                      <input
                        type="text"
                        maxLength={5}
                        placeholder="AA/İİ"
                        value={cardExpiry}
                        onChange={(e) => setCardExpiry(e.target.value)}
                        className="col-span-3 rounded-xl border border-white/15 bg-neutral-900 px-2.5 py-2 font-mono text-xs text-center text-white"
                      />
                      <input
                        type="password"
                        maxLength={3}
                        placeholder="CVV"
                        value={cardCvv}
                        onChange={(e) => setCardCvv(e.target.value.replace(/\D/g, '').slice(0, 3))}
                        className="col-span-2 rounded-xl border border-white/15 bg-neutral-900 px-2 py-2 font-mono text-xs text-center text-white"
                      />
                    </div>
                  ) : (
                    <div className="flex items-center justify-between rounded-xl border border-emerald-400/25 bg-neutral-900 px-3 py-2">
                      <div>
                        <span className="font-bold text-white block">m10 və ya Birbank QR</span>
                        <span className="text-[11px] text-neutral-400">
                          Hesab: <strong className="text-emerald-300">+994 50 222 00 00</strong> (Avto-təsdiq)
                        </span>
                      </div>
                      <span className="rounded-lg bg-emerald-400/15 border border-emerald-400/40 px-2.5 py-1 font-mono text-[11px] font-bold text-emerald-300">
                        m10 Aktiv
                      </span>
                    </div>
                  )}
                </div>
              )}

              <div>
                <label className="text-xs font-semibold text-neutral-300 block mb-1">
                  Adınız və Soyadınız *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Məs: Əli Məmmədov"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full rounded-xl border border-white/10 bg-neutral-950 px-4 py-2 text-xs text-white placeholder:text-neutral-500 focus:border-amber-400 focus:outline-none"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-semibold text-neutral-300">
                    Azərbaycan Mobil Nömrəniz * (9 rəqəm)
                  </label>
                  <span className="text-[11px] font-mono text-amber-400">
                    {validateAzerbaijaniPhone(phone).subscriberDigitsCount}/9 rəqəm
                  </span>
                </div>
                <input
                  type="tel"
                  required
                  maxLength={17}
                  placeholder="+994 50 123 45 67"
                  value={phone}
                  onChange={(e) => setPhone(formatAzerbaijaniPhoneInput(e.target.value))}
                  className="w-full rounded-xl border border-white/10 bg-neutral-950 px-4 py-2 text-xs font-mono text-white placeholder:text-neutral-500 focus:border-amber-400 focus:outline-none"
                />
              </div>

              <div className="pt-1">
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-amber-400 to-amber-500 py-3 text-xs sm:text-sm font-bold text-neutral-950 shadow-lg shadow-amber-500/25 transition-all hover:brightness-110 active:scale-95 cursor-pointer disabled:opacity-60"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>Göndərilir...</span>
                    </>
                  ) : (
                    <span>
                      Bronu Təsdiqlə ({priceCalc.nightsCount} gecə · {formatAzn(priceCalc.totalPriceAzn)})
                    </span>
                  )}
                </button>
              </div>
            </form>
          </div>
        ) : (
          <div className="text-center py-4 space-y-4">
            <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
              <CheckCircle2 className="h-8 w-8" />
            </span>
            <div>
              <h3 className="text-xl font-bold text-white">Rəsmi Bron Qəbzi Hazırdır!</h3>
              <p className="text-xs text-neutral-400 mt-0.5">
                Sorğunuz bagevim.az reyestrində və sahibkarın kabinetində qeydə alındı
              </p>
            </div>

            {/* Official Printable Voucher Card */}
            <div className="rounded-2xl border border-amber-400/35 bg-neutral-950 p-4 text-left space-y-2.5 text-xs">
              <div className="flex items-center justify-between border-b border-white/10 pb-2.5">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-sm font-extrabold text-amber-400">
                    #{bookingResult.id}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(bookingResult.id);
                      setCopiedCode(true);
                      setTimeout(() => setCopiedCode(false), 2000);
                    }}
                    className="inline-flex items-center gap-1 rounded-lg bg-neutral-800 px-2 py-0.5 text-[10px] text-neutral-300 hover:text-white cursor-pointer"
                  >
                    {copiedCode ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3" />}
                    <span>{copiedCode ? 'Kopyalandı' : 'Kodu kopyala'}</span>
                  </button>
                </div>
                <span className="rounded-full bg-emerald-500/15 border border-emerald-500/30 px-2.5 py-0.5 text-[10px] font-bold text-emerald-400">
                  Təsdiqlənib
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <span className="text-neutral-500 block">Müştəri:</span>
                  <strong className="text-white">{bookingResult.customerName}</strong>
                </div>
                <div>
                  <span className="text-neutral-500 block">AZ Əlaqə Nömrəsi:</span>
                  <strong className="text-white font-mono">
                    {bookingResult.customerPhoneFormatted || bookingResult.customerPhone}
                  </strong>
                </div>
                <div>
                  <span className="text-neutral-500 block">Seçilmiş Mülk / Bölgə:</span>
                  <strong className="text-amber-300">
                    {initialVilla ? initialVilla.title : `${bookingResult.region} Bağ Evi`}
                  </strong>
                </div>
                <div>
                  <span className="text-neutral-500 block">Rəsmi Kupça & Sahibkar:</span>
                  <strong className="text-emerald-300 flex items-center gap-1">
                    <FileCheck2 className="h-3 w-3" />
                    {initialVilla?.kupcaCode || 'KUP-AZ-104501'} ({initialVilla?.hostName || 'Təsdiqli'})
                  </strong>
                </div>
                <div>
                  <span className="text-neutral-500 block">Giriş — Çıxış Tarixləri:</span>
                  <strong className="text-white">
                    {checkInDate} → {checkOutDate} ({priceCalc.nightsCount} gecə)
                  </strong>
                </div>
                <div>
                  <span className="text-neutral-500 block">Ödəniş Üsulu:</span>
                  <strong className="text-white">
                    {paymentMethod === 'Deposit20Card'
                      ? `20% İlkin Beh (${formatAzn(priceCalc.deposit20PercentAzn)})`
                      : 'Yerində Nağd Ödəniş'}
                  </strong>
                </div>
              </div>

              <div className="flex items-center justify-between border-t border-white/10 pt-2.5 text-sm">
                <span className="text-neutral-400 font-semibold">Yekun Ödəniləcək Məbləğ:</span>
                <strong className="text-amber-400 font-extrabold text-base">
                  {formatAzn(priceCalc.totalPriceAzn)}
                </strong>
              </div>
            </div>

            <div className="pt-2 flex flex-col gap-2">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-center gap-2 rounded-full bg-emerald-600 px-4 py-3 text-xs font-bold text-white hover:bg-emerald-500 transition-colors"
                >
                  <MessageCircle className="h-4 w-4" />
                  <span>WhatsApp ilə Sahibkara Göndər</span>
                </a>

                <button
                  type="button"
                  onClick={() => window.print()}
                  className="flex items-center justify-center gap-2 rounded-full border border-amber-400/40 bg-amber-400/15 px-4 py-3 text-xs font-bold text-amber-300 hover:bg-amber-400/25 cursor-pointer"
                >
                  <Printer className="h-4 w-4" />
                  <span>Bron Qəbzini Çap Et / PDF</span>
                </button>
              </div>

              <button
                type="button"
                onClick={onClose}
                className="rounded-full border border-white/15 bg-neutral-800 py-2.5 text-xs font-semibold text-neutral-300 hover:text-white cursor-pointer"
              >
                Pəncərəni Bağla
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
