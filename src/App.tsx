import React, { useState, useEffect, useMemo, useCallback, useRef, lazy, Suspense } from 'react';
import { Header } from './components/common/Header';
const WishlistDrawer = lazy(() => import('./components/common/WishlistDrawer').then(m => ({ default: m.WishlistDrawer })));
const CompareModal = lazy(() => import('./components/common/CompareModal').then(m => ({ default: m.CompareModal })));
import { Hero } from './components/home/Hero';
const Footer = lazy(() => import('./components/common/Footer').then((module) => ({ default: module.Footer })));
const CookieConsent = lazy(() => import('./components/common/CookieConsent').then((module) => ({ default: module.CookieConsent })));
const VisitorAnalyticsTracker = lazy(() => import('./components/common/VisitorAnalyticsTracker').then((module) => ({ default: module.VisitorAnalyticsTracker })));
const CompareFloatingBar = lazy(() => import('./components/common/CompareFloatingBar').then((module) => ({ default: module.CompareFloatingBar })));
const SiteMotionSystem = lazy(() => import('./components/common/SiteMotionSystem').then((module) => ({ default: module.SiteMotionSystem })));
const PopularTours = lazy(() => import('./components/home/PopularTours').then((module) => ({ default: module.PopularTours })));
const ExperienceCategories = lazy(() => import('./components/home/ExperienceCategories').then((module) => ({ default: module.ExperienceCategories })));
const DestinationsSection = lazy(() => import('./components/home/DestinationsSection').then((module) => ({ default: module.DestinationsSection })));
const WhyChooseUs = lazy(() => import('./components/home/WhyChooseUs').then((module) => ({ default: module.WhyChooseUs })));
const ReviewsSection = lazy(() => import('./components/home/ReviewsSection').then((module) => ({ default: module.ReviewsSection })));
const FinalCTA = lazy(() => import('./components/home/FinalCTA').then((module) => ({ default: module.FinalCTA })));
const HomeFAQ = lazy(() => import('./components/home/HomeFAQ').then((module) => ({ default: module.HomeFAQ })));
import { NotFoundPage } from './components/common/NotFoundPage';
const ExcursionsPage = lazy(() => import('./pages/ExcursionsPage').then(m => ({ default: m.ExcursionsPage })));
const TourDetailPage = lazy(() => import('./pages/TourDetailPage').then(m => ({ default: m.TourDetailPage })));
const BookingPage = lazy(() => import('./pages/BookingPage').then(m => ({ default: m.BookingPage })));
const ExclusiveTripsPage = lazy(() => import('./pages/ExclusiveTripsPage').then(m => ({ default: m.ExclusiveTripsPage })));
const BookingConfirmationPage = lazy(() => import('./pages/BookingConfirmationPage').then(m => ({ default: m.BookingConfirmationPage })));
const MyBookingPage = lazy(() => import('./pages/MyBookingPage').then(m => ({ default: m.MyBookingPage })));
const LoginPage = lazy(() => import('./pages/LoginPage').then(m => ({ default: m.LoginPage })));
const RegisterPage = lazy(() => import('./pages/RegisterPage').then(m => ({ default: m.RegisterPage })));
const ResetPasswordPage = lazy(() => import('./pages/ResetPasswordPage').then(m => ({ default: m.ResetPasswordPage })));
const AccountPage = lazy(() => import('./pages/AccountPage').then(m => ({ default: m.AccountPage })));
const StaticContentPage = lazy(() => import('./pages/StaticContentPage').then(m => ({ default: m.StaticContentPage })));
const DestinationDetailPage = lazy(() => import('./pages/DestinationDetailPage').then(m => ({ default: m.DestinationDetailPage })));
const BlogPage = lazy(() => import('./pages/BlogPage').then(m => ({ default: m.BlogPage })));
const LocalizedContentPage = lazy(() => import('./pages/LocalizedContentPage').then(m => ({ default: m.LocalizedContentPage })));
const SupportPage = lazy(() => import('./pages/SupportPage').then(m => ({ default: m.SupportPage })));
import { ALL_TOURS, CURRENCY_CONFIGS } from './data/toursData';
import { Tour, CurrencyConfig, Destination, Category } from './types';
import { Booking } from './types/booking';
import { bookingRepository } from './services/bookingRepository';
import { saveBookingDraft, loadBookingDraft } from './services/draftStorage';
import { getPublishedTours, getTourBySlug, getPublishedDestinations, getPublishedCategories } from './services/tourService';
import { isSupabaseConfigured } from './services/supabaseClient';
import { getPublishedStaticPages, INITIAL_STATIC_PAGES } from './services/siteSettingsService';
import type { StaticPageContent } from './services/siteSettingsService';
import { getStoredSeoMetadata, seoService } from './services/seoService';
import { generateStaticPageJsonLd, getPageSeo } from './services/seoConfig';
import { sanitizeRedirectUrl } from './lib/security';
import { TourDetailSkeleton } from './components/tours/TourDetailSkeleton';
import { BookingPageSkeleton } from './components/booking/BookingPageSkeleton';
import { Compass } from 'lucide-react';
import { AppErrorBoundary } from './components/common/AppErrorBoundary';

const DeferredHomeSection: React.FC<{ children: React.ReactNode; minHeight: string; onEnter?: () => void }> = ({ children, minHeight, onEnter }) => {
  const [isNearViewport, setIsNearViewport] = useState(false);
  const sectionRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const element = sectionRef.current;
    if (!element) return;
    const activate = () => {
      setIsNearViewport(true);
      onEnter?.();
    };
    if (typeof IntersectionObserver === 'undefined') {
      activate();
      return;
    }
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        activate();
        observer.disconnect();
      }
    }, { rootMargin: '200px 0px' });
    observer.observe(element);
    return () => observer.disconnect();
  }, [onEnter]);
  return (
    <div ref={sectionRef} className="w-full min-w-0">
      {isNearViewport ? (
        <Suspense fallback={<div aria-hidden="true" style={{ minHeight }} className="w-full" />}>{children}</Suspense>
      ) : <div aria-hidden="true" style={{ minHeight }} className="w-full" />}
    </div>
  );
};

// Providers
import { ThemeProvider } from './contexts/ThemeContext';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { LanguageProvider, useLanguage } from './contexts/LanguageContext';
import { useToast } from './contexts/ToastContext';
import { parseLocalePath } from './i18n/localeRouting';
import { ToastProvider } from './contexts/ToastContext';
import { WishlistProvider } from './contexts/WishlistContext';
import { ComparisonProvider } from './contexts/ComparisonContext';

// Admin CMS & Layout (Lazy-Loaded to reduce public bundle size)
import type { AdminTab } from './components/admin/AdminLayout';
const AdminLayout = lazy(() => import('./components/admin/AdminLayout').then(m => ({ default: m.AdminLayout })));
const AdminDashboard = lazy(() => import('./components/admin/AdminDashboard').then(m => ({ default: m.AdminDashboard })));
const TechnicalControlCenter = lazy(() => import('./components/admin/technical/TechnicalControlCenter').then(m => ({ default: m.TechnicalControlCenter })));
const VisitorAnalyticsPanel = lazy(() => import('./components/admin/technical/VisitorAnalyticsPanel').then(m => ({ default: m.VisitorAnalyticsPanel })));
const AdminTourList = lazy(() => import('./components/admin/AdminTourList').then(m => ({ default: m.AdminTourList })));
const AdminTourEditor = lazy(() => import('./components/admin/AdminTourEditor').then(m => ({ default: m.AdminTourEditor })));
const AdminExclusiveManager = lazy(() => import('./components/admin/AdminExclusiveManager').then(m => ({ default: m.AdminExclusiveManager })));
const AdminBookingsList = lazy(() => import('./components/admin/AdminBookingsList').then(m => ({ default: m.AdminBookingsList })));
const AdminInquiriesList = lazy(() => import('./components/admin/AdminInquiriesList').then(m => ({ default: m.AdminInquiriesList })));
const AdminCustomersList = lazy(() => import('./components/admin/AdminCustomersList').then(m => ({ default: m.AdminCustomersList })));
const AdminNewsletterList = lazy(() => import('./components/admin/AdminNewsletterList').then(m => ({ default: m.AdminNewsletterList })));
const AdminDestinationsList = lazy(() => import('./components/admin/AdminDestinationsList').then(m => ({ default: m.AdminDestinationsList })));
const AdminCategoriesList = lazy(() => import('./components/admin/AdminCategoriesList').then(m => ({ default: m.AdminCategoriesList })));
const AdminPickupList = lazy(() => import('./components/admin/AdminPickupList').then(m => ({ default: m.AdminPickupList })));
const AdminExtrasList = lazy(() => import('./components/admin/AdminExtrasList').then(m => ({ default: m.AdminExtrasList })));
const AdminReviewsList = lazy(() => import('./components/admin/AdminReviewsList').then(m => ({ default: m.AdminReviewsList })));
const AdminAvailabilityManager = lazy(() => import('./components/admin/AdminAvailabilityManager').then(m => ({ default: m.AdminAvailabilityManager })));
const AdminMediaLibrary = lazy(() => import('./components/admin/AdminMediaLibrary').then(m => ({ default: m.AdminMediaLibrary })));
const AdminSeoManager = lazy(() => import('./components/admin/AdminSeoManager').then(m => ({ default: m.AdminSeoManager })));
const AdminCouponsList = lazy(() => import('./components/admin/AdminCouponsList').then(m => ({ default: m.AdminCouponsList })));
const AdminFaqsManager = lazy(() => import('./components/admin/AdminFaqsManager').then(m => ({ default: m.AdminFaqsManager })));
const AdminPagesManager = lazy(() => import('./components/admin/AdminPagesManager').then(m => ({ default: m.AdminPagesManager })));
const AdminTranslationManager = lazy(() => import('./components/admin/AdminTranslationManager').then(m => ({ default: m.AdminTranslationManager })));
const AdminSettings = lazy(() => import('./components/admin/AdminSettings').then(m => ({ default: m.AdminSettings })));
const AdminAccessControl = lazy(() => import('./components/admin/AdminAccessControl').then(m => ({ default: m.AdminAccessControl })));
const AdminBlogManager = lazy(() => import('./components/admin/AdminBlogManager').then(m => ({ default: m.AdminBlogManager })));
const AdminTickets = lazy(() => import('./components/admin/AdminTickets').then(m => ({ default: m.AdminTickets })));
const AdminLoginPage = lazy(() => import('./components/admin/AdminLoginPage').then(m => ({ default: m.AdminLoginPage })));
const HelpInquiryModal = lazy(() => import('./components/common/HelpInquiryModal').then(m => ({ default: m.HelpInquiryModal })));

// CRM Modules (Lazy-Loaded)
const CrmDashboard = lazy(() => import('./components/admin/crm/CrmDashboard').then(m => ({ default: m.CrmDashboard })));
const CrmLeadsManager = lazy(() => import('./components/admin/crm/CrmLeadsManager').then(m => ({ default: m.CrmLeadsManager })));
const CrmCustomersManager = lazy(() => import('./components/admin/crm/CrmCustomersManager').then(m => ({ default: m.CrmCustomersManager })));
const CrmInquiriesManager = lazy(() => import('./components/admin/crm/CrmInquiriesManager').then(m => ({ default: m.CrmInquiriesManager })));
const CrmTasksManager = lazy(() => import('./components/admin/crm/CrmTasksManager').then(m => ({ default: m.CrmTasksManager })));
const CrmFollowUpsManager = lazy(() => import('./components/admin/crm/CrmFollowUpsManager').then(m => ({ default: m.CrmFollowUpsManager })));
const CrmConversationsManager = lazy(() => import('./components/admin/crm/CrmConversationsManager').then(m => ({ default: m.CrmConversationsManager })));
const CrmSegmentsManager = lazy(() => import('./components/admin/crm/CrmSegmentsManager').then(m => ({ default: m.CrmSegmentsManager })));
const CrmActivityTimeline = lazy(() => import('./components/admin/crm/CrmActivityTimeline').then(m => ({ default: m.CrmActivityTimeline })));

// Operations Modules (Lazy-Loaded)
const OperationsDepartures = lazy(() => import('./components/admin/operations/OperationsDepartures').then(m => ({ default: m.OperationsDepartures })));
const OperationsCalendar = lazy(() => import('./components/admin/operations/OperationsCalendar').then(m => ({ default: m.OperationsCalendar })));
const OperationsAvailability = lazy(() => import('./components/admin/operations/OperationsAvailability').then(m => ({ default: m.OperationsAvailability })));
const OperationsManifests = lazy(() => import('./components/admin/operations/OperationsManifests').then(m => ({ default: m.OperationsManifests })));
const OperationsPickupSchedule = lazy(() => import('./components/admin/operations/OperationsPickupSchedule').then(m => ({ default: m.OperationsPickupSchedule })));
const OperationsVessels = lazy(() => import('./components/admin/operations/OperationsVessels').then(m => ({ default: m.OperationsVessels })));
const OperationsGuides = lazy(() => import('./components/admin/operations/OperationsGuides').then(m => ({ default: m.OperationsGuides })));
const OperationsAssignments = lazy(() => import('./components/admin/operations/OperationsAssignments').then(m => ({ default: m.OperationsAssignments })));
const OperationsWeather = lazy(() => import('./components/admin/operations/OperationsWeather').then(m => ({ default: m.OperationsWeather })));
const OperationsDocuments = lazy(() => import('./components/admin/operations/OperationsDocuments').then(m => ({ default: m.OperationsDocuments })));

// Finance Modules (Lazy-Loaded)
const FinancePayments = lazy(() => import('./components/admin/finance/FinancePayments').then(m => ({ default: m.FinancePayments })));
const FinanceInvoices = lazy(() => import('./components/admin/finance/FinanceInvoices').then(m => ({ default: m.FinanceInvoices })));
const FinanceRefunds = lazy(() => import('./components/admin/finance/FinanceRefunds').then(m => ({ default: m.FinanceRefunds })));
const FinanceOutstandingBalances = lazy(() => import('./components/admin/finance/FinanceOutstandingBalances').then(m => ({ default: m.FinanceOutstandingBalances })));
const FinanceRevenue = lazy(() => import('./components/admin/finance/FinanceRevenue').then(m => ({ default: m.FinanceRevenue })));
const FinanceReports = lazy(() => import('./components/admin/finance/FinanceReports').then(m => ({ default: m.FinanceReports })));

// Communications Modules (Lazy-Loaded)
const CommunicationsEmail = lazy(() => import('./components/admin/communications/CommunicationsEmail').then(m => ({ default: m.CommunicationsEmail })));
const CommunicationsWhatsApp = lazy(() => import('./components/admin/communications/CommunicationsWhatsApp').then(m => ({ default: m.CommunicationsWhatsApp })));
const CommunicationsTemplates = lazy(() => import('./components/admin/communications/CommunicationsTemplates').then(m => ({ default: m.CommunicationsTemplates })));
const CommunicationsNotifications = lazy(() => import('./components/admin/communications/CommunicationsNotifications').then(m => ({ default: m.CommunicationsNotifications })));
const CommunicationsHistory = lazy(() => import('./components/admin/communications/CommunicationsHistory').then(m => ({ default: m.CommunicationsHistory })));
const EmailCenter = lazy(() => import('./components/admin/communications/EmailCenter').then(m => ({ default: m.EmailCenter })));

// Contextual loading placeholders keep the shared site header visible and avoid
// replacing the entire viewport with a blocking spinner during lazy page loads.
const SkeletonBlock = ({ className = '' }: { className?: string }) => (
  <div aria-hidden="true" className={`animate-pulse rounded-xl bg-stone-200/80 dark:bg-slate-700/70 ${className}`} />
);

const PublicPageLoadingFallback = () => (
  <main role="status" aria-label="Loading page" className="flex-1 w-full bg-[#FAF8F5] dark:bg-[#0A1118] px-4 sm:px-8 py-8 sm:py-12">
    <div className="mx-auto w-full max-w-7xl space-y-8">
      <div className="space-y-3 max-w-2xl">
        <SkeletonBlock className="h-3 w-28 rounded-full" />
        <SkeletonBlock className="h-9 sm:h-12 w-4/5" />
        <SkeletonBlock className="h-4 w-full max-w-xl" />
        <SkeletonBlock className="h-4 w-2/3 max-w-lg" />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
        {Array.from({ length: 6 }).map((_, index) => (
          <div key={index} className="overflow-hidden rounded-2xl border border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-3 sm:p-4 space-y-4">
            <SkeletonBlock className="h-40 sm:h-48 w-full rounded-xl" />
            <SkeletonBlock className="h-4 w-3/4" />
            <SkeletonBlock className="h-3 w-full" />
            <SkeletonBlock className="h-3 w-2/3" />
            <div className="flex items-center justify-between pt-2">
              <SkeletonBlock className="h-5 w-20" />
              <SkeletonBlock className="h-9 w-24 rounded-full" />
            </div>
          </div>
        ))}
      </div>
    </div>
    <span className="sr-only">Loading content…</span>
  </main>
);

const AdminLoadingFallback = () => (
  <section role="status" aria-label="Loading administration workspace" className="flex-1 min-h-[65vh] w-full bg-[#FAF8F5] dark:bg-[#0A1118] px-3 sm:px-6 lg:px-8 py-5 sm:py-8">
    <div className="mx-auto max-w-[1600px] grid grid-cols-1 lg:grid-cols-[220px_minmax(0,1fr)] gap-5 lg:gap-8">
      <aside className="hidden lg:block rounded-2xl border border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-4 space-y-4">
        <SkeletonBlock className="h-7 w-2/3 mb-6" />
        {Array.from({ length: 9 }).map((_, index) => (
          <SkeletonBlock key={index} className="h-9 w-full rounded-lg" />
        ))}
      </aside>
      <div className="min-w-0 space-y-6">
        <div className="flex items-center justify-between gap-4">
          <div className="space-y-2 flex-1">
            <SkeletonBlock className="h-8 w-48 max-w-full" />
            <SkeletonBlock className="h-3 w-64 max-w-full" />
          </div>
          <SkeletonBlock className="h-10 w-28 rounded-lg" />
        </div>
        <div className="grid grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <div key={index} className="rounded-xl border border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-4 space-y-3">
              <SkeletonBlock className="h-3 w-2/3" />
              <SkeletonBlock className="h-8 w-1/2" />
              <SkeletonBlock className="h-3 w-full" />
            </div>
          ))}
        </div>
        <div className="rounded-2xl border border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-4 sm:p-6 space-y-4">
          <SkeletonBlock className="h-6 w-44" />
          {Array.from({ length: 5 }).map((_, index) => (
            <SkeletonBlock key={index} className="h-11 w-full rounded-lg" />
          ))}
        </div>
      </div>
    </div>
    <span className="sr-only">Loading secure workspace…</span>
  </section>
);

const AdminLoginLoadingFallback = () => (
  <main role="status" aria-label="Loading administrator sign in" className="flex-1 min-h-[65vh] flex items-center justify-center bg-[#FAF8F5] dark:bg-[#0A1118] px-4 py-10">
    <div className="w-full max-w-md rounded-2xl border border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-6 sm:p-8 space-y-5">
      <SkeletonBlock className="h-10 w-10 rounded-xl mx-auto" />
      <SkeletonBlock className="h-7 w-48 mx-auto" />
      <SkeletonBlock className="h-3 w-64 max-w-full mx-auto" />
      <SkeletonBlock className="h-11 w-full rounded-lg mt-6" />
      <SkeletonBlock className="h-11 w-full rounded-lg" />
      <SkeletonBlock className="h-11 w-full rounded-lg" />
    </div>
    <span className="sr-only">Loading sign in…</span>
  </main>
);

function MainApp() {
  const { setLanguage, supportedLanguages } = useLanguage();
  const { showToast } = useToast();
  const { user, isAdmin, loading: authLoading, refreshUser, checkAdminAccess } = useAuth();
  const [currentCurrency, setCurrentCurrency] = useState<CurrencyConfig>(CURRENCY_CONFIGS.EUR);

  // Live published tours loaded dynamically from Supabase
  const [liveTours, setLiveTours] = useState<Tour[]>([]);
  const [loadingTours, setLoadingTours] = useState<boolean>(true);
  const [toursError, setToursError] = useState<string | null>(null);

  // Live published destinations & categories loaded dynamically from Supabase
  const [liveDestinations, setLiveDestinations] = useState<Destination[]>([]);
  const [loadingDestinations, setLoadingDestinations] = useState<boolean>(false);
  const [destinationsError, setDestinationsError] = useState<string | null>(null);

  const [liveCategories, setLiveCategories] = useState<Category[]>([]);
  const [loadingCategories, setLoadingCategories] = useState<boolean>(false);
  const [categoriesError, setCategoriesError] = useState<string | null>(null);

  // Drawer / Modal states
  const [isWishlistOpen, setIsWishlistOpen] = useState<boolean>(false);
  const [isCompareOpen, setIsCompareOpen] = useState<boolean>(false);
  const [isHelpInquiryOpen, setIsHelpInquiryOpen] = useState<boolean>(false);
  const [helpSelectedTour, setHelpSelectedTour] = useState<Tour | null>(null);

  // Client-side router path & search query
  const [currentLocale, setCurrentLocale] = useState<string>(() => parseLocalePath(window.location.pathname)?.locale || 'en');
  const [currentPath, setCurrentPath] = useState<string>(() => {
    return parseLocalePath(window.location.pathname)?.pathname || window.location.pathname || '/';
  });

  // Defer non-critical global UI and scroll-motion code until the browser is idle.
  const [deferredUiReady, setDeferredUiReady] = useState(false);
  useEffect(() => {
    let cancelled = false;
    const activate = () => {
      if (!cancelled) setDeferredUiReady(true);
    };
    const idleWindow = window as unknown as {
      requestIdleCallback?: (callback: () => void, options?: { timeout: number }) => number;
      cancelIdleCallback?: (handle: number) => void;
    };
    if (idleWindow.requestIdleCallback) {
      const handle = idleWindow.requestIdleCallback(activate, { timeout: 3500 });
      return () => {
        cancelled = true;
        idleWindow.cancelIdleCallback?.(handle);
      };
    }
    const handle = window.setTimeout(activate, 1800);
    return () => {
      cancelled = true;
      window.clearTimeout(handle);
    };
  }, []);

  useEffect(() => {
    if (currentPath !== '/') {
      document.getElementById('aat-home-paint-fallback')?.remove();
      document.documentElement.classList.remove('aat-home-paint-fallback');
    }
  }, [currentPath]);

  const [searchParams, setSearchParams] = useState<URLSearchParams>(() => {
    return new URLSearchParams(window.location.search);
  });

  // Public CMS pages are loaded from the same saved content managed in Admin > Pages.
  const [staticPages, setStaticPages] = useState<StaticPageContent[]>(INITIAL_STATIC_PAGES);
  const refreshStaticPages = useCallback(async () => {
    try {
      const pages = await getPublishedStaticPages();
      setStaticPages(Array.isArray(pages) ? pages : INITIAL_STATIC_PAGES);
    } catch (err) {
      console.warn('Failed to load public static pages:', err);
    }
  }, []);

  useEffect(() => {
    void refreshStaticPages();
    window.addEventListener('rse_pages_updated', refreshStaticPages);
    return () => window.removeEventListener('rse_pages_updated', refreshStaticPages);
  }, [refreshStaticPages]);

  const staticPageSlug = useMemo(
    () => currentPath.replace(/^\/+|\/+$/g, ''),
    [currentPath]
  );
  const staticPage = useMemo(
    () => staticPages.find((page) => page.slug === staticPageSlug) || null,
    [staticPages, staticPageSlug]
  );

  const destinationDetailSlug = useMemo(() => {
    if (!currentPath.startsWith('/destinations/')) return null;
    return currentPath.replace('/destinations/', '').replace(/\/$/, '') || null;
  }, [currentPath]);

  const currentDestination = useMemo(
    () => destinationDetailSlug
      ? liveDestinations.find((destination) => destination.slug === destinationDetailSlug) || null
      : null,
    [destinationDetailSlug, liveDestinations]
  );

  // Active confirmed booking object for immediate view
  const [confirmedBooking, setConfirmedBooking] = useState<Booking | null>(null);

  // Search & Filter state passed from homepage search
  const [initialSearchFilter, setInitialSearchFilter] = useState<{
    destination: string;
    category: string;
  }>({
    destination: 'All',
    category: 'All',
  });

  // Fetch only the public data required by the active route. Homepage tour cards
  // load first; search options and lower-page lists are fetched on demand.
  const refreshCatalogue = useCallback(async (path = currentPath, refreshAll = false) => {
    const isHome = path === '/';
    const isDestinationRoute = path === '/destinations' || path.startsWith('/destinations/');
    const isBookingRoute = path === '/booking' || (path.startsWith('/booking/') && !path.startsWith('/booking/confirmation'));
    const needsTours = isHome || path === '/excursions' || path.startsWith('/excursions/')
      || isBookingRoute || path.startsWith('/destinations/');
    const needsDestinations = isDestinationRoute || (isHome && refreshAll);
    const needsCategories = path === '/experiences' || path === '/excursions' || (isHome && refreshAll);

    if (needsTours) {
      setLoadingTours(true);
      setToursError(null);
    } else {
      setLoadingTours(false);
    }
    if (needsDestinations) {
      setLoadingDestinations(true);
      setDestinationsError(null);
    } else {
      setLoadingDestinations(false);
    }
    if (needsCategories) {
      setLoadingCategories(true);
      setCategoriesError(null);
    } else {
      setLoadingCategories(false);
    }

    const [toursRes, destsRes, catsRes] = await Promise.allSettled([
      needsTours ? getPublishedTours(undefined, isBookingRoute) : Promise.resolve(undefined),
      needsDestinations ? getPublishedDestinations() : Promise.resolve(undefined),
      needsCategories ? getPublishedCategories() : Promise.resolve(undefined),
    ]);

    if (needsTours) {
      if (toursRes.status === 'fulfilled') {
        setLiveTours(toursRes.value || []);
      } else {
        console.warn('Failed to load published tours from Supabase:', toursRes.reason);
        setToursError('We couldn’t load excursions right now. Please try again.');
        setLiveTours([]);
      }
      setLoadingTours(false);
    }

    if (needsDestinations) {
      if (destsRes.status === 'fulfilled') {
        setLiveDestinations(destsRes.value || []);
      } else {
        console.warn('Failed to load published destinations from Supabase:', destsRes.reason);
        setDestinationsError('We couldn’t load destinations right now. Please try again.');
        setLiveDestinations([]);
      }
      setLoadingDestinations(false);
    }

    if (needsCategories) {
      if (catsRes.status === 'fulfilled') {
        setLiveCategories(catsRes.value || []);
      } else {
        console.warn('Failed to load published categories from Supabase:', catsRes.reason);
        setCategoriesError('We couldn’t load activities right now. Please try again.');
        setLiveCategories([]);
      }
      setLoadingCategories(false);
    }
  }, [currentPath]);

  const refreshPublishedTours = useCallback(async () => {
    setLoadingTours(true);
    setToursError(null);
    try {
      const data = await getPublishedTours();
      setLiveTours(data || []);
    } catch (err) {
      console.warn('Failed to load published tours from Supabase:', err);
      setToursError('We couldn’t load excursions right now. Please try again.');
      setLiveTours([]);
    } finally {
      setLoadingTours(false);
    }
  }, []);

  const openWishlist = useCallback(async () => {
    if (liveTours.length === 0) await refreshPublishedTours();
    setIsWishlistOpen(true);
  }, [liveTours.length, refreshPublishedTours]);

  const openCompare = useCallback(async () => {
    if (liveTours.length === 0) await refreshPublishedTours();
    setIsCompareOpen(true);
  }, [liveTours.length, refreshPublishedTours]);

  const refreshPublishedDestinations = useCallback(async () => {
    setLoadingDestinations(true);
    setDestinationsError(null);
    try {
      const data = await getPublishedDestinations();
      setLiveDestinations(data || []);
    } catch (err: any) {
      console.warn('Failed to load published destinations from Supabase:', err);
      setDestinationsError('We couldn’t load destinations right now. Please try again.');
      setLiveDestinations([]);
    } finally {
      setLoadingDestinations(false);
    }
  }, []);

  const refreshPublishedCategories = useCallback(async () => {
    setLoadingCategories(true);
    setCategoriesError(null);
    try {
      const data = await getPublishedCategories();
      setLiveCategories(data || []);
    } catch (err: any) {
      console.warn('Failed to load published categories from Supabase:', err);
      setCategoriesError('We couldn’t load activities right now. Please try again.');
      setLiveCategories([]);
    } finally {
      setLoadingCategories(false);
    }
  }, []);

  // Initial catalogue parallel load
  useEffect(() => {
    refreshCatalogue();
  }, [refreshCatalogue]);

  // Synchronize dynamic catalogue when admin mutations occur
  useEffect(() => {
    const handleDataUpdated = () => {
      refreshCatalogue(currentPath, true);
    };
    window.addEventListener('rse_data_updated', handleDataUpdated);
    return () => window.removeEventListener('rse_data_updated', handleDataUpdated);
  }, [currentPath, refreshCatalogue]);

  useEffect(() => {
    const handleUnavailableLanguageRoute = (event: Event) => {
      const detail = (event as CustomEvent).detail;
      showToast(detail?.message || 'This page is not translated into the selected language yet.', 'info');
    };
    window.addEventListener('rse_language_route_unavailable', handleUnavailableLanguageRoute);
    return () => window.removeEventListener('rse_language_route_unavailable', handleUnavailableLanguageRoute);
  }, [showToast]);

  // Sync browser back/forward buttons
  useEffect(() => {
    const handlePopState = () => {
      const parsedLocale = parseLocalePath(window.location.pathname);
      setCurrentLocale(parsedLocale?.locale || 'en');
      setCurrentPath(parsedLocale?.pathname || window.location.pathname || '/');
      if (parsedLocale) setLanguage(parsedLocale.locale as any);
      setSearchParams(new URLSearchParams(window.location.search));
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [setLanguage]);

  // Central Navigation function
  const navigate = (path: string, param?: string) => {
    let fullPath = path;

    if (path === 'home') {
      fullPath = '/';
    } else if (path === 'excursions') {
      fullPath = '/excursions';
    } else if (path === 'tour-detail' && param) {
      fullPath = `/excursions/${param}`;
    } else if (path === 'booking') {
      fullPath = param ? `/booking?tour=${param}` : '/booking';
    } else if (path === 'confirmation' && param) {
      fullPath = `/booking/confirmation/${param}`;
    } else if (path === 'my-booking') {
      fullPath = param ? `/my-booking/${param}` : '/my-booking';
    } else if (path === 'admin') {
      fullPath = param ? `/admin/${param}` : '/admin';
    } else if (path === 'admin_login') {
      fullPath = '/admin/login';
    } else if (path === 'login') {
      fullPath = param ? `/login${param.startsWith('?') ? param : `?redirect=${param}`}` : '/login';
    } else if (path === 'register') {
      fullPath = param ? `/register${param.startsWith('?') ? param : `?redirect=${param}`}` : '/register';
    } else if (path === 'reset-password' || path === 'forgot-password') {
      fullPath = '/reset-password';
    } else if (path === 'account' || path === 'profile') {
      fullPath = '/account';
    }

    const [requestedPathname, searchStr] = fullPath.split('?');
    const normalizedRequestedPath = requestedPathname || '/';
    const commitNavigation = (targetPath: string) => {
      const finalPath = searchStr ? targetPath + '?' + searchStr : targetPath;
      if (window.location.pathname + window.location.search !== finalPath) window.history.pushState({}, '', finalPath);
      const parsedTarget = parseLocalePath(targetPath);
      setCurrentLocale(parsedTarget?.locale || 'en');
      setCurrentPath(parsedTarget?.pathname || targetPath);
      setSearchParams(new URLSearchParams(searchStr || ''));
      window.dispatchEvent(new PopStateEvent('popstate'));
      window.scrollTo({ top: 0, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    };

    const isLocaleIndependentPath = /^\/(?:admin|booking|my-booking|login|register|account|profile|reset-password|support)(?:\/|$)/i.test(normalizedRequestedPath) || normalizedRequestedPath === '/exclusive';
    if (currentLocale !== 'en' && !isLocaleIndependentPath) {
      const params = new URLSearchParams({ locale: currentLocale, pathname: normalizedRequestedPath });
      fetch('/api/content-translations/target?' + params.toString(), {
        headers: { Accept: 'application/json' },
        cache: 'no-store',
      })
        .then(async (response) => {
          const payload = await response.json().catch(() => ({}));
          if (!response.ok || !payload?.success || typeof payload.path !== 'string' || !payload.path.startsWith('/')) {
            throw new Error(payload?.error || 'This page is not translated into the selected language yet.');
          }
          commitNavigation(payload.path);
        })
        .catch((error) => showToast(error instanceof Error ? error.message : 'This page is not translated yet.', 'info'));
      return;
    }

    commitNavigation(normalizedRequestedPath);
  };

  // Resolve booking reference if on confirmation page
  const confirmationReference = useMemo(() => {
    if (currentPath.startsWith('/booking/confirmation/')) {
      return currentPath.replace('/booking/confirmation/', '').replace(/\/$/, '');
    }
    return null;
  }, [currentPath]);

  // Resolve reference if on my-booking page
  const myBookingReference = useMemo(() => {
    if (currentPath.startsWith('/my-booking/')) {
      return currentPath.replace('/my-booking/', '').replace(/\/$/, '');
    }
    return searchParams.get('ref') || undefined;
  }, [currentPath, searchParams]);

  // Resolve tour slug if on tour-details page
  const tourDetailSlug = useMemo(() => {
    if (currentPath.startsWith('/excursions/')) {
      return currentPath.replace('/excursions/', '').replace(/\/$/, '');
    }
    return null;
  }, [currentPath]);

  // Resolve tour slug if on booking page
  const bookingTourSlug = useMemo(() => {
    if (currentPath.startsWith('/booking/')) {
      const slug = currentPath.replace('/booking/', '').replace(/\/$/, '');
      if (slug && slug !== 'confirmation') return slug;
    }
    return searchParams.get('tour') || undefined;
  }, [currentPath, searchParams]);

  // Direct confirmation URLs never read private booking rows without verification.
  // The booking created in the current session can be shown from state; a refreshed
  // or shared link must go through the email/phone-verified My Booking lookup.


  // Dynamic Tour for TourDetailPage (fetched from Supabase or fallback)
  const [currentTourDetail, setCurrentTourDetail] = useState<Tour | null>(null);
  const [resolvedTourDetailSlug, setResolvedTourDetailSlug] = useState<string | null>(null);

  useEffect(() => {
    let isCurrent = true;

    // Resolve each detail route independently from the catalogue list. The
    // catalogue may finish first (or be served from cache), so it must not be
    // used as a signal that the full detail request has completed.
    setCurrentTourDetail(null);
    setResolvedTourDetailSlug(null);

    if (!tourDetailSlug) {
      return () => {
        isCurrent = false;
      };
    }

    getTourBySlug(tourDetailSlug, isAdmin)
      .then((fullTour) => {
        if (!isCurrent) return;
        setCurrentTourDetail(fullTour?.slug === tourDetailSlug ? fullTour : null);
      })
      .catch((error) => {
        if (!isCurrent) return;
        console.warn('Could not load this excursion detail:', error);
        setCurrentTourDetail(null);
      })
      .finally(() => {
        if (isCurrent) setResolvedTourDetailSlug(tourDetailSlug);
      });

    return () => {
      isCurrent = false;
    };
  }, [tourDetailSlug, isAdmin]);

  // Synchronize document title, OpenGraph tags, and Schema.org for all routes
  useEffect(() => {
    if (currentPath.startsWith('/admin')) {
      seoService.apply({
        title: 'Staff & Admin Login | Awesome Adventure Tours',
        description: 'Private Awesome Adventure Tours administration portal.',
        robotsIndex: false,
        robotsFollow: false,
        schemaJsonLd: null,
      });
      return;
    }

    if (currentPath === '/exclusive') {
      seoService.apply({
        title: 'Exclusive Private Boat Trips & Yacht Charters in Egypt | Awesome Adventure Tours',
        description: 'Book a private speedboat, boat or yacht experience on Egypt’s Red Sea coast. One fixed price for the entire trip, with flexible group sizes and confirmed departure slots.',
        canonicalUrl: 'https://awesomeadventure.tours/exclusive',
        ogType: 'website',
        robotsIndex: true,
        robotsFollow: true,
        schemaJsonLd: {
          '@context': 'https://schema.org',
          '@type': 'CollectionPage',
          name: 'Exclusive Private Trips',
          description: 'Private boat, speedboat and yacht experiences with a fixed price for the entire trip.',
          url: 'https://awesomeadventure.tours/exclusive',
          isPartOf: { '@type': 'WebSite', name: 'Awesome Adventure Tours', url: 'https://awesomeadventure.tours/' },
        },
      });
      return;
    }

    if (currentPath === '/blog') {
      seoService.apply({
        title: 'Awesome Adventure Tours Travel Journal | Red Sea Guides & Egypt Travel Stories',
        description: 'Discover Red Sea travel guides, local insights and inspiration for exploring Hurghada and Egypt with Awesome Adventure Tours.',
        canonicalUrl: 'https://awesomeadventure.tours/blog',
        ogType: 'website',
        robotsIndex: true,
        robotsFollow: true,
        schemaJsonLd: generateStaticPageJsonLd(
          'blog',
          'Awesome Adventure Tours Travel Journal | Red Sea Guides & Egypt Travel Stories',
          'Discover Red Sea travel guides, local insights and inspiration for exploring Hurghada and Egypt with Awesome Adventure Tours.'
        ),
      });
      return;
    }

    if (currentPath.startsWith('/blog/')) {
      // Keep the article-specific metadata emitted by the server renderer.
      // BlogPage applies the loaded article's own SEO title, description and schema;
      // a generic App-level title here can overwrite those values during hydration.
      return;
    }

    if (['/login', '/register', '/account', '/profile', '/reset-password'].includes(currentPath)) {
      seoService.apply({
        title: `Private Account | Awesome Adventure Tours`,
        description: 'Private customer account access.',
        canonicalUrl: typeof window !== 'undefined' ? `${window.location.origin}${currentPath}` : undefined,
        robotsIndex: false,
        robotsFollow: false,
        schemaJsonLd: null,
      });
      return;
    }

    if (currentPath.startsWith('/booking/confirmation')) {
      seoService.apply({
        title: confirmationReference
          ? `Booking Confirmed (${confirmationReference}) | Awesome Adventure Tours`
          : 'Booking Confirmation | Awesome Adventure Tours',
        description: 'Your excursion booking voucher and confirmed hotel pickup transfer itinerary.',
        canonicalUrl: typeof window !== 'undefined' ? `${window.location.origin}${currentPath}` : undefined,
        robotsIndex: false,
        robotsFollow: false,
        schemaJsonLd: null,
      });
      return;
    }

    if (currentPath === '/my-booking' || currentPath.startsWith('/my-booking/')) {
      seoService.apply({
        title: 'Manage Your Booking | Awesome Adventure Tours',
        description: 'Retrieve your booking details and voucher using your secure booking reference.',
        canonicalUrl: typeof window !== 'undefined' ? `${window.location.origin}${currentPath}` : undefined,
        robotsIndex: false,
        robotsFollow: false,
        schemaJsonLd: null,
      });
      return;
    }

    if (currentPath === '/booking' || currentPath.startsWith('/booking/')) {
      seoService.apply({
        title: 'Book Your Excursion | Awesome Adventure Tours',
        description: 'Complete your secure reservation for your selected tour.',
        canonicalUrl: typeof window !== 'undefined' ? `${window.location.origin}${currentPath}` : undefined,
        robotsIndex: false,
        robotsFollow: true,
        schemaJsonLd: null,
      });
      return;
    }

    // Apply the route's safe defaults first, then overlay metadata saved in Admin > SEO.
    const baseSeoMetadata = staticPage
      ? {
          title: staticPage.seoTitle || `${staticPage.title} | Awesome Adventure Tours`,
          description: staticPage.seoDescription || staticPage.heroSubtitle,
          canonicalUrl: typeof window !== 'undefined'
            ? `https://awesomeadventure.tours/${staticPage.slug}`
            : undefined,
          ogType: 'article' as const,
          robotsIndex: staticPage.seoIndexable !== false,
          robotsFollow: staticPage.seoIndexable !== false,
          schemaJsonLd: generateStaticPageJsonLd(
            staticPage.slug,
            staticPage.seoTitle || staticPage.title,
            staticPage.seoDescription || staticPage.heroSubtitle,
            'https://awesomeadventure.tours'
          ),
        }
      : getPageSeo(currentPath, {
          tour: currentTourDetail,
          tours: liveTours,
          destination: currentDestination,
          locale: currentLocale,
        });

    seoService.apply(baseSeoMetadata);

    let seoEntity: { type: string; identifier: string; pageSlug: boolean } | null = null;

    if (staticPage) {
      seoEntity = { type: 'page', identifier: staticPage.slug, pageSlug: true };
    } else if (currentPath === '/') {
      seoEntity = { type: 'page', identifier: 'home', pageSlug: true };
    } else if (tourDetailSlug && currentTourDetail) {
      seoEntity = { type: 'tour', identifier: currentTourDetail.id, pageSlug: false };
    } else if (currentDestination) {
      seoEntity = { type: 'destination', identifier: currentDestination.id, pageSlug: false };
    } else if (currentPath === '/excursions' && searchParams.get('destination')) {
      const selectedDestination = liveDestinations.find((destination) =>
        destination.slug === searchParams.get('destination') ||
        destination.name === searchParams.get('destination')
      );
      if (selectedDestination) {
        seoEntity = { type: 'destination', identifier: selectedDestination.id, pageSlug: false };
      }
    } else if (currentPath === '/excursions' && searchParams.get('category')) {
      const selectedCategory = liveCategories.find((category) =>
        category.slug === searchParams.get('category') ||
        category.name === searchParams.get('category')
      );
      if (selectedCategory) {
        seoEntity = { type: 'category', identifier: selectedCategory.id, pageSlug: false };
      }
    }

    if (!seoEntity) return;

    let cancelled = false;
    void getStoredSeoMetadata(seoEntity.type, seoEntity.identifier, seoEntity.pageSlug).then((savedMetadata) => {
      if (!cancelled && savedMetadata) {
        const mergedMetadata = { ...baseSeoMetadata, ...savedMetadata };
        // Respect explicit noindex pages, but keep the four published legal
        // approved public pages indexable even if legacy SEO metadata marked them noindex.
        if (staticPage?.seoIndexable === false) {
          mergedMetadata.robotsIndex = false;
          mergedMetadata.robotsFollow = false;
        } else if (staticPage && ['about', 'privacy', 'terms', 'cancellation-policy', 'cookie-policy'].includes(staticPage.slug)) {
          mergedMetadata.robotsIndex = true;
          mergedMetadata.robotsFollow = true;
        }
        const destinationContentLength = currentDestination
          ? `${currentDestination.description || ''} ${currentDestination.tagline || ''}`.trim().length
          : 0;
        if (currentDestination && currentDestination.tourCount < 2 && destinationContentLength < 300) {
          mergedMetadata.robotsIndex = false;
          mergedMetadata.robotsFollow = true;
        }
        seoService.apply(mergedMetadata);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [
    currentPath,
    currentLocale,
    confirmationReference,
    currentTourDetail,
    liveTours,
    liveDestinations,
    liveCategories,
    staticPage,
    searchParams,
    tourDetailSlug,
    currentDestination,
  ]);

  // Handlers from Homepage
  const handleHeroSearch = (filters: { destination: string; category: string; date: string; guests: number }) => {
    setInitialSearchFilter({
      destination: filters.destination === 'All Destinations' ? 'All' : filters.destination,
      category: filters.category === 'All Activities' ? 'All' : filters.category,
    });
    navigate('/excursions');
  };

  const handleSelectHomeCategory = (categoryName: string) => {
    setInitialSearchFilter({
      destination: 'All',
      category: categoryName,
    });
    navigate('/excursions');
  };

  const handleSelectHomeDestination = (destName: string) => {
    const selectedDestination = liveDestinations.find(
      (destination) => destination.name === destName || destination.slug === destName
    );
    if (selectedDestination) {
      navigate(`/destinations/${selectedDestination.slug}`);
      return;
    }
    setInitialSearchFilter({
      destination: destName,
      category: 'All',
    });
    navigate('/excursions');
  };

  const handleViewTour = (tour: Tour) => {
    navigate(`/excursions/${tour.slug}`);
  };

  const getBookingLocaleQuery = () => currentLocale !== 'en'
    ? `&customer_locale=${encodeURIComponent(currentLocale)}`
    : '';

  const handleStartBooking = (tour: Tour) => {
    navigate(`/booking?tour=${encodeURIComponent(tour.slug)}${getBookingLocaleQuery()}`);
  };

  const handleBookFromPanel = (bookingState: {
    tour: Tour;
    date: string;
    adults: number;
    children: number;
    pickupLocation: string;
    selectedExtras: string[];
    totalEur: number;
  }) => {
    const existing = loadBookingDraft(bookingState.tour.slug);
    saveBookingDraft({
      ...existing,
      tourSlug: bookingState.tour.slug,
      date: bookingState.date,
      guests: {
        adults: bookingState.adults,
        children: bookingState.children,
        infants: 0,
      },
      // Preserve the visitor's typed hotel name, but still require the approved
      // pickup-zone selection in the validated booking wizard.
      hotelName: bookingState.pickupLocation,
      selectedExtraIds: bookingState.selectedExtras,
      currentStep: 1,
    });

    navigate(`/booking?tour=${encodeURIComponent(bookingState.tour.slug)}${getBookingLocaleQuery()}`);
  };

  const handleBookingSuccess = (newBooking: Booking) => {
    setConfirmedBooking(newBooking);
    navigate(`/booking/confirmation/${newBooking.bookingReference}`);
  };

  const handleNavigateSection = (sectionId: string) => {
    if (sectionId === 'categories-section') {
      navigate('/experiences');
      return;
    }
    if (currentPath !== '/') {
      navigate('/');
      setTimeout(() => {
        const el = document.getElementById(sectionId);
        if (el) el.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
      }, 100);
    } else {
      const el = document.getElementById(sectionId);
      if (el) el.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
    }
  };

  // ==============================================================================
  // ADMIN CMS ROUTE PARSER
  // ==============================================================================
  const isAdminRoute = currentPath.startsWith('/admin');

  const adminSubRoute = useMemo(() => {
    if (!isAdminRoute) return null;
    const clean = currentPath.replace(/^\/admin/, '').replace(/^\//, '');
    const parts = clean.split('/');
    const main = parts[0] || 'dashboard';
    const sub = parts[1];
    const action = parts[2];
    return { main, sub, action, full: clean };
  }, [isAdminRoute, currentPath]);

  // Admin Tab Navigation
  const handleAdminSelectTab = (tab: AdminTab, param?: string) => {
    if (tab === 'dashboard') {
      navigate('/admin');
    } else if (tab === 'tour_new') {
      navigate('/admin/tours/new');
    } else if (tab === 'tour_edit' && param) {
      navigate(`/admin/tours/${param}/edit`);
    } else if (tab === 'access_control') {
      navigate('/admin/access-control');
    } else {
      navigate(`/admin/${tab}`);
    }
  };

  // Track direct database profiles table verification status for admin routes
  const [adminCheckStatus, setAdminCheckStatus] = useState<'idle' | 'checking' | 'authorized' | 'unauthorized'>('idle');

  // On each admin route mount (except the login page itself), query the 'profiles' table directly
  useEffect(() => {
    let isCancelled = false;

    if (isAdminRoute && currentPath !== '/admin/login') {
      setAdminCheckStatus('checking');

      checkAdminAccess()
        .then((isAuthorized) => {
          if (isCancelled) return;
          if (isAuthorized) {
            setAdminCheckStatus('authorized');
          } else {
            setAdminCheckStatus('unauthorized');
            // If the role check fails, redirect the admin dashboard to the login page
            const targetRedirect = currentPath && currentPath !== '/admin' ? currentPath : '/admin';
            navigate(`/admin/login?redirect=${encodeURIComponent(targetRedirect)}`);
          }
        })
        .catch((err) => {
          console.error('Direct profiles table role check error on admin route mount:', err);
          if (isCancelled) return;
          setAdminCheckStatus('unauthorized');
          navigate(`/admin/login?redirect=${encodeURIComponent(currentPath)}`);
        });
    } else {
      setAdminCheckStatus('idle');
    }

    return () => {
      isCancelled = true;
    };
  }, [currentPath, isAdminRoute, checkAdminAccess]);

  // 1. Admin Login View: /admin/login
  if (currentPath === '/admin/login') {
    const rawRedirect = searchParams.get('redirect');
    const redirectParam = rawRedirect ? sanitizeRedirectUrl(rawRedirect, '/admin') : '/admin';
    return (
      <Suspense fallback={<AdminLoadingFallback />}>
        <AdminLoginPage
          redirectUrl={redirectParam}
          onSuccess={(target) => navigate(sanitizeRedirectUrl(target, '/admin'))}
          onBackToSite={() => navigate('/')}
        />
      </Suspense>
    );
  }

  // 2. Admin Protected Area: /admin/*
  if (isAdminRoute) {
    // If auth is resolving or active database query to 'profiles' table is running:
    if (authLoading || adminCheckStatus === 'checking' || adminCheckStatus === 'idle') {
      return (
        <div className="min-h-screen bg-stone-50 dark:bg-stone-950 flex items-center justify-center p-4 text-stone-700 dark:text-stone-300">
          <div className="text-center space-y-3">
            <div className="w-8 h-8 border-2 border-[#0A6C74] border-t-transparent rounded-full animate-spin mx-auto" />
            <p className="text-xs">Checking your account permissions...</p>
          </div>
        </div>
      );
    }

    // If role check failed, properly redirect to login page (the useEffect triggers navigate)
    if (adminCheckStatus === 'unauthorized' || !isAdmin) {
      return (
        <div className="min-h-screen bg-stone-50 dark:bg-stone-950 flex items-center justify-center p-4 text-stone-700 dark:text-stone-300">
          <div className="text-center space-y-3">
            <div className="w-8 h-8 border-2 border-[#0A6C74] border-t-transparent rounded-full animate-spin mx-auto" />
            <p className="text-xs">Unauthorized: Redirecting to administrator login...</p>
          </div>
        </div>
      );
    }

    let activeAdminTab: AdminTab = 'dashboard';
    let editTourId: string | undefined = undefined;

    if (adminSubRoute?.main === 'dashboard' || adminSubRoute?.main === 'dash') {
      if (adminSubRoute.sub === 'sales') {
        activeAdminTab = 'dash_sales';
      } else if (adminSubRoute.sub === 'ops' || adminSubRoute.sub === 'operations') {
        activeAdminTab = 'dash_ops';
      } else if (adminSubRoute.sub === 'customers' || adminSubRoute.sub === 'cust') {
        activeAdminTab = 'dash_customers';
      } else if (adminSubRoute.sub === 'finance' || adminSubRoute.sub === 'fin') {
        activeAdminTab = 'dash_finance';
      } else if (adminSubRoute.sub === 'builder' || adminSubRoute.sub === 'report_builder') {
        activeAdminTab = 'dash_builder';
      } else {
        activeAdminTab = 'dashboard';
      }
    } else if (adminSubRoute?.main === 'technical') {
      activeAdminTab = 'technical';
    } else if (adminSubRoute?.main === 'blog') {
      activeAdminTab = 'blog';
    } else if (adminSubRoute?.main === 'tickets') {
      activeAdminTab = 'tickets';
    } else if (adminSubRoute?.main === 'access-control' || adminSubRoute?.main === 'access_control') {
      activeAdminTab = 'access_control';
    } else if (adminSubRoute?.main === 'tours') {
      if (adminSubRoute.sub === 'new') {
        activeAdminTab = 'tour_new';
      } else if (adminSubRoute.sub && adminSubRoute.action === 'edit') {
        activeAdminTab = 'tour_edit';
        editTourId = adminSubRoute.sub;
      } else {
        activeAdminTab = 'tours';
      }
    } else if (adminSubRoute?.main === 'crm') {
      if (adminSubRoute.sub === 'leads') {
        activeAdminTab = 'crm_leads';
      } else if (adminSubRoute.sub === 'customers') {
        activeAdminTab = 'crm_customers';
      } else if (adminSubRoute.sub === 'inquiries') {
        activeAdminTab = 'crm_inquiries';
      } else if (adminSubRoute.sub === 'tasks') {
        activeAdminTab = 'crm_tasks';
      } else if (adminSubRoute.sub === 'followups') {
        activeAdminTab = 'crm_followups';
      } else if (adminSubRoute.sub === 'conversations') {
        activeAdminTab = 'crm_conversations';
      } else if (adminSubRoute.sub === 'segments') {
        activeAdminTab = 'crm_segments';
      } else if (adminSubRoute.sub === 'timeline') {
        activeAdminTab = 'crm_timeline';
      } else {
        activeAdminTab = 'crm_dashboard';
      }
    } else if (adminSubRoute?.main === 'operations' || adminSubRoute?.main === 'ops') {
      if (adminSubRoute.sub === 'departures' || adminSubRoute.sub === 'today') {
        activeAdminTab = 'ops_departures';
      } else if (adminSubRoute.sub === 'calendar') {
        activeAdminTab = 'ops_calendar';
      } else if (adminSubRoute.sub === 'availability') {
        activeAdminTab = 'ops_availability';
      } else if (adminSubRoute.sub === 'manifests' || adminSubRoute.sub === 'manifest') {
        activeAdminTab = 'ops_manifests';
      } else if (adminSubRoute.sub === 'pickups' || adminSubRoute.sub === 'pickup') {
        activeAdminTab = 'ops_pickups';
      } else if (adminSubRoute.sub === 'vessels' || adminSubRoute.sub === 'fleet') {
        activeAdminTab = 'ops_vessels';
      } else if (adminSubRoute.sub === 'guides' || adminSubRoute.sub === 'captains') {
        activeAdminTab = 'ops_guides';
      } else if (adminSubRoute.sub === 'assignments' || adminSubRoute.sub === 'assign') {
        activeAdminTab = 'ops_assignments';
      } else if (adminSubRoute.sub === 'weather') {
        activeAdminTab = 'ops_weather';
      } else if (adminSubRoute.sub === 'documents' || adminSubRoute.sub === 'docs') {
        activeAdminTab = 'ops_documents';
      } else {
        activeAdminTab = 'ops_departures';
      }
    } else if (adminSubRoute?.main === 'finance' || adminSubRoute?.main === 'fin') {
      if (adminSubRoute.sub === 'payments' || adminSubRoute.sub === 'pay') {
        activeAdminTab = 'fin_payments';
      } else if (adminSubRoute.sub === 'invoices' || adminSubRoute.sub === 'inv') {
        activeAdminTab = 'fin_invoices';
      } else if (adminSubRoute.sub === 'refunds' || adminSubRoute.sub === 'ref') {
        activeAdminTab = 'fin_refunds';
      } else if (adminSubRoute.sub === 'balances' || adminSubRoute.sub === 'outstanding') {
        activeAdminTab = 'fin_balances';
      } else if (adminSubRoute.sub === 'revenue' || adminSubRoute.sub === 'rev') {
        activeAdminTab = 'fin_revenue';
      } else if (adminSubRoute.sub === 'reports' || adminSubRoute.sub === 'rep') {
        activeAdminTab = 'fin_reports';
      } else {
        activeAdminTab = 'fin_payments';
      }
    } else if (adminSubRoute?.main === 'communications' || adminSubRoute?.main === 'comm') {
      if (adminSubRoute.sub === 'center' || adminSubRoute.sub === 'email-center') {
        activeAdminTab = 'comm_center';
      } else if (adminSubRoute.sub === 'email' || adminSubRoute.sub === 'mail') {
        activeAdminTab = 'comm_email';
      } else if (adminSubRoute.sub === 'whatsapp' || adminSubRoute.sub === 'wa') {
        activeAdminTab = 'comm_whatsapp';
      } else if (adminSubRoute.sub === 'templates' || adminSubRoute.sub === 'tmpl') {
        activeAdminTab = 'comm_templates';
      } else if (adminSubRoute.sub === 'notifications' || adminSubRoute.sub === 'notif') {
        activeAdminTab = 'comm_notifications';
      } else if (adminSubRoute.sub === 'history' || adminSubRoute.sub === 'log') {
        activeAdminTab = 'comm_history';
      } else {
        activeAdminTab = 'comm_center';
      }
    } else if (
      adminSubRoute?.main &&
      [
        'bookings',
        'exclusive',
        'blog',
        'tickets',
        'inquiries',
        'customers',
        'newsletter',
        'destinations',
        'categories',
        'availability',
        'extras',
        'pickup',
        'coupons',
        'faqs',
        'reviews',
        'media',
        'seo',
        'pages',
        'translations',
        'settings',
        'access_control',
        'privacy_data',
        'technical',
        'crm_dashboard',
        'crm_leads',
        'crm_customers',
        'crm_inquiries',
        'crm_tasks',
        'crm_followups',
        'crm_conversations',
        'crm_segments',
        'crm_timeline',
        'ops_departures',
        'ops_calendar',
        'ops_availability',
        'ops_manifests',
        'ops_pickups',
        'ops_vessels',
        'ops_guides',
        'ops_assignments',
        'ops_weather',
        'ops_documents',
        'fin_payments',
        'fin_invoices',
        'fin_refunds',
        'fin_balances',
        'fin_revenue',
        'fin_reports',
        'comm_center',
        'comm_email',
        'comm_whatsapp',
        'comm_templates',
        'comm_notifications',
        'comm_history',
        'dash_sales',
        'dash_ops',
        'dash_customers',
        'dash_finance',
        'dash_builder',
      ].includes(adminSubRoute.main)
    ) {
      activeAdminTab = adminSubRoute.main as AdminTab;
    }

    return (
      <Suspense fallback={<AdminLoadingFallback />}>
        <AdminLayout
          activeTab={activeAdminTab}
          onSelectTab={handleAdminSelectTab}
          onNavigateSite={() => navigate('/')}
        >
          {activeAdminTab === 'dashboard' && (
            <AdminDashboard
              onNavigateTab={handleAdminSelectTab}
              onPreviewTour={(slug) => navigate(`/excursions/${slug}`)}
              initialViewMode="executive"
            />
          )}

          {activeAdminTab === 'dash_sales' && (
            <AdminDashboard
              onNavigateTab={handleAdminSelectTab}
              onPreviewTour={(slug) => navigate(`/excursions/${slug}`)}
              initialViewMode="sales"
            />
          )}

          {activeAdminTab === 'dash_ops' && (
            <AdminDashboard
              onNavigateTab={handleAdminSelectTab}
              onPreviewTour={(slug) => navigate(`/excursions/${slug}`)}
              initialViewMode="operations"
            />
          )}

          {activeAdminTab === 'dash_customers' && (
            <AdminDashboard
              onNavigateTab={handleAdminSelectTab}
              onPreviewTour={(slug) => navigate(`/excursions/${slug}`)}
              initialViewMode="customers"
            />
          )}

          {activeAdminTab === 'dash_finance' && (
            <AdminDashboard
              onNavigateTab={handleAdminSelectTab}
              onPreviewTour={(slug) => navigate(`/excursions/${slug}`)}
              initialViewMode="finance"
            />
          )}

          {activeAdminTab === 'dash_builder' && (
            <AdminDashboard
              onNavigateTab={handleAdminSelectTab}
              onPreviewTour={(slug) => navigate(`/excursions/${slug}`)}
              initialViewMode="builder"
            />
          )}

          {activeAdminTab === 'exclusive' && <AdminExclusiveManager />}

          {activeAdminTab === 'tours' && (
            <AdminTourList
              onNavigateTab={handleAdminSelectTab}
              onPreviewTour={(slug) => navigate(`/excursions/${slug}`)}
            />
          )}

          {activeAdminTab === 'tour_new' && (
            <AdminTourEditor
              onNavigateTab={handleAdminSelectTab}
              onPreviewTour={(slug) => navigate(`/excursions/${slug}`)}
            />
          )}

          {activeAdminTab === 'tour_edit' && (
            <AdminTourEditor
              tourId={editTourId}
              onNavigateTab={handleAdminSelectTab}
              onPreviewTour={(slug) => navigate(`/excursions/${slug}`)}
            />
          )}

          {activeAdminTab === 'bookings' && <AdminBookingsList />}
          {activeAdminTab === 'blog' && <AdminBlogManager />}
          {activeAdminTab === 'tickets' && <AdminTickets />}

          {/* OPERATIONS MODULES */}
          {activeAdminTab === 'ops_departures' && (
            <OperationsDepartures
              onNavigateTab={(tabId, param) => handleAdminSelectTab(tabId as AdminTab, param)}
            />
          )}

          {activeAdminTab === 'ops_calendar' && (
            <OperationsCalendar
              onSelectDepartureDate={(d) => handleAdminSelectTab('ops_departures')}
            />
          )}

          {activeAdminTab === 'ops_availability' && <OperationsAvailability />}

          {activeAdminTab === 'ops_manifests' && <OperationsManifests />}

          {activeAdminTab === 'ops_pickups' && <OperationsPickupSchedule />}

          {activeAdminTab === 'ops_vessels' && <OperationsVessels />}

          {activeAdminTab === 'ops_guides' && <OperationsGuides />}

          {activeAdminTab === 'ops_assignments' && <OperationsAssignments />}

          {activeAdminTab === 'ops_weather' && <OperationsWeather />}

          {activeAdminTab === 'ops_documents' && (
            <OperationsDocuments
              onNavigateTab={(tabId, param) => handleAdminSelectTab(tabId as AdminTab, param)}
            />
          )}

          {/* FINANCE MODULES */}
          {activeAdminTab === 'fin_payments' && (
            <FinancePayments
              onNavigateTab={(tabId, param) => handleAdminSelectTab(tabId as AdminTab, param)}
            />
          )}

          {activeAdminTab === 'fin_invoices' && (
            <FinanceInvoices
              onNavigateTab={(tabId, param) => handleAdminSelectTab(tabId as AdminTab, param)}
            />
          )}

          {activeAdminTab === 'fin_refunds' && (
            <FinanceRefunds
              onNavigateTab={(tabId, param) => handleAdminSelectTab(tabId as AdminTab, param)}
            />
          )}

          {activeAdminTab === 'fin_balances' && (
            <FinanceOutstandingBalances
              onNavigateTab={(tabId, param) => handleAdminSelectTab(tabId as AdminTab, param)}
            />
          )}

          {activeAdminTab === 'fin_revenue' && (
            <FinanceRevenue
              onNavigateTab={(tabId, param) => handleAdminSelectTab(tabId as AdminTab, param)}
            />
          )}

          {activeAdminTab === 'fin_reports' && <FinanceReports />}

          {/* COMMUNICATIONS MODULES */}
          {activeAdminTab === 'comm_center' && (
            <EmailCenter onNavigateTab={(tabId, param) => handleAdminSelectTab(tabId as AdminTab, param)} />
          )}

          {activeAdminTab === 'comm_email' && (
            <CommunicationsEmail
              onNavigateTab={(tabId, param) => handleAdminSelectTab(tabId as AdminTab, param)}
            />
          )}

          {activeAdminTab === 'comm_whatsapp' && (
            <CommunicationsWhatsApp
              onNavigateTab={(tabId, param) => handleAdminSelectTab(tabId as AdminTab, param)}
            />
          )}

          {activeAdminTab === 'comm_templates' && (
            <CommunicationsTemplates
              onNavigateTab={(tabId, param) => handleAdminSelectTab(tabId as AdminTab, param)}
            />
          )}

          {activeAdminTab === 'comm_notifications' && (
            <CommunicationsNotifications
              onNavigateTab={(tabId, param) => handleAdminSelectTab(tabId as AdminTab, param)}
            />
          )}

          {activeAdminTab === 'comm_history' && (
            <CommunicationsHistory
              onNavigateTab={(tabId, param) => handleAdminSelectTab(tabId as AdminTab, param)}
            />
          )}

          {/* CRM Modules */}
          {activeAdminTab === 'crm_dashboard' && (
            <CrmDashboard
              onNavigateTab={(tabId, param) => handleAdminSelectTab(tabId as AdminTab, param)}
            />
          )}

          {activeAdminTab === 'crm_leads' && <CrmLeadsManager />}

          {(activeAdminTab === 'customers' || activeAdminTab === 'crm_customers') && (
            <CrmCustomersManager />
          )}

          {(activeAdminTab === 'inquiries' || activeAdminTab === 'crm_inquiries') && (
            <CrmInquiriesManager />
          )}

          {activeAdminTab === 'crm_tasks' && <CrmTasksManager />}

          {activeAdminTab === 'crm_followups' && <CrmFollowUpsManager />}

          {activeAdminTab === 'crm_conversations' && <CrmConversationsManager />}

          {activeAdminTab === 'crm_segments' && <CrmSegmentsManager />}

          {activeAdminTab === 'crm_timeline' && <CrmActivityTimeline />}

          {activeAdminTab === 'newsletter' && <AdminNewsletterList />}

          {activeAdminTab === 'destinations' && <AdminDestinationsList />}

          {activeAdminTab === 'categories' && <AdminCategoriesList />}

          {activeAdminTab === 'pickup' && <AdminPickupList />}

          {activeAdminTab === 'extras' && (
            <AdminExtrasList
              onNavigateTab={(tab, param) => handleAdminSelectTab(tab, param)}
            />
          )}

          {activeAdminTab === 'coupons' && <AdminCouponsList />}

          {activeAdminTab === 'faqs' && <AdminFaqsManager />}

          {activeAdminTab === 'reviews' && <AdminReviewsList />}

          {activeAdminTab === 'availability' && <OperationsAvailability />}

          {activeAdminTab === 'media' && <AdminMediaLibrary />}

          {activeAdminTab === 'seo' && <AdminSeoManager />}

          {activeAdminTab === 'pages' && <AdminPagesManager />}

          {activeAdminTab === 'translations' && <AdminTranslationManager />}

          {activeAdminTab === 'settings' && <AdminSettings />}

          {activeAdminTab === 'access_control' && <AdminAccessControl />}

          {activeAdminTab === 'privacy_data' && <VisitorAnalyticsPanel />}

          {activeAdminTab === 'technical' && <TechnicalControlCenter />}
        </AdminLayout>
      </Suspense>
    );
  }

  // ==============================================================================
  // PUBLIC WEBSITE VIEWS
  // ==============================================================================
  const renderCurrentView = () => {
    // Public content routes and private customer workflows are rendered only
    // when the complete reviewed UI catalogue and required content are available.
    if (currentLocale !== 'en' && !/^\/(?:booking(?:\/|$)|my-booking(?:\/|$)|login(?:\/|$)|register(?:\/|$)|account(?:\/|$)|profile(?:\/|$)|reset-password(?:\/|$)|admin(?:\/|$)|support(?:\/|$)|exclusive$)/i.test(currentPath)) {
      return <Suspense fallback={<PublicPageLoadingFallback />}><LocalizedContentPage locale={currentLocale} pathname={currentPath} onNavigate={(path) => navigate(path)} fallbackPage={staticPage} /></Suspense>;
    }
    if (currentLocale !== 'en' && !supportedLanguages.some((item) => item.code === currentLocale) && /^\/(?:booking|my-booking|login|register|account|profile|reset-password)(?:\/|$)/i.test(currentPath)) {
      return <main className="mx-auto max-w-xl px-5 py-24 text-center"><h1 className="text-2xl font-bold">This interface language is not ready yet</h1><p className="mt-3">This language is not yet fully translated for booking and account workflows.</p><button className="mt-6 rounded bg-teal-800 px-5 py-3 text-white" onClick={() => navigate('/')}>Return to the English site</button></main>;
    }
    // Auth: Login Page
    if (currentPath === '/login') {
      const rawRedirect = searchParams.get('redirect');
      const redirectParam = rawRedirect ? sanitizeRedirectUrl(rawRedirect, '/') : undefined;
      return (
        <LoginPage
          redirectUrl={redirectParam}
          onNavigate={(page, param) => navigate(page, param)}
        />
      );
    }

    // Auth: Register Page
    if (currentPath === '/register') {
      const rawRedirect = searchParams.get('redirect');
      const redirectParam = rawRedirect ? sanitizeRedirectUrl(rawRedirect, '/') : undefined;
      return (
        <RegisterPage
          redirectUrl={redirectParam}
          onNavigate={(page, param) => navigate(page, param)}
        />
      );
    }

    // Auth: Reset Password Page
    if (currentPath === '/reset-password' || currentPath === '/forgot-password') {
      return (
        <ResetPasswordPage
          onNavigate={(page, param) => navigate(page, param)}
        />
      );
    }

    // Account & Profile Portal
    if (currentPath === '/account' || currentPath === '/profile') {
      return (
        <AccountPage
          currency={currentCurrency}
          onNavigate={(page, param) => navigate(page, param)}
          onOpenWishlist={openWishlist}
        />
      );
    }

    // 1. Confirmation Screen: /booking/confirmation/:bookingReference
    if (confirmationReference) {
      if (confirmedBooking?.bookingReference === confirmationReference) {
        return (
          <BookingConfirmationPage
            booking={confirmedBooking}
            currency={currentCurrency}
            onNavigate={(page, param) => navigate(page, param)}
          />
        );
      }

      return (
        <main role="alert" className="min-h-[60vh] bg-[#FAF8F5] px-4 py-20 text-center">
          <h1 className="font-display text-2xl font-bold text-stone-900">Verify your booking to view the voucher</h1>
          <p className="mx-auto mt-3 max-w-xl text-sm leading-6 text-stone-600">
            For your security, booking details cannot be displayed from a reference alone. Enter the booking reference and the email address or phone number used when you reserved.
          </p>
          <p className="mt-2 text-xs text-stone-500">Reference: {confirmationReference}</p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <a href={`/my-booking?ref=${encodeURIComponent(confirmationReference)}`} className="rounded-xl bg-[#0A6C74] px-5 py-3 text-sm font-semibold text-white">Verify and view my voucher</a>
            <a href="/contact" className="rounded-xl border border-stone-300 px-5 py-3 text-sm font-semibold text-stone-800">Contact our team</a>
          </div>
        </main>
      );
    }

    // Dedicated destination pages are backed only by published Supabase destinations and tours.
    if (destinationDetailSlug) {
      if (currentDestination) {
        const destinationTours = liveTours.filter(
          (tour) => tour.destination.toLowerCase() === currentDestination.name.toLowerCase()
        );
        return (
          <DestinationDetailPage
            destination={currentDestination}
            tours={destinationTours}
            currency={currentCurrency}
            onViewTour={handleViewTour}
            onBookTour={handleStartBooking}
            onViewAllExcursions={() => navigate('/excursions')}
          />
        );
      }
      if (loadingDestinations || loadingTours) {
        return (
          <div className="min-h-[50vh] flex items-center justify-center text-stone-600">
            Loading destination information...
          </div>
        );
      }
      return (
        <NotFoundPage
          popularTours={liveTours}
          currency={currentCurrency}
          onNavigateHome={() => navigate('/')}
          onNavigateExcursions={() => navigate('/excursions')}
          onSelectTour={handleViewTour}
          onOpenMyBooking={() => navigate('/my-booking')}
        />
      );
    }

    if (currentPath === '/support' || currentPath.startsWith('/support/')) {
      return <Suspense fallback={<PublicPageLoadingFallback />}><SupportPage /></Suspense>;
    }

    // Exclusive trips have a separate fixed-price-per-trip booking flow.
    if (currentPath === '/exclusive') {
      return <Suspense fallback={<PublicPageLoadingFallback />}><ExclusiveTripsPage /></Suspense>;
    }

    // Awesome Adventure Tours Journal: /blog and /blog/:slug
    if (currentPath === '/blog' || currentPath.startsWith('/blog/')) {
      const blogSlug = currentPath.startsWith('/blog/') ? currentPath.slice('/blog/'.length).replace(/\/$/, '') : undefined;
      return <BlogPage slug={blogSlug} onNavigate={(path) => navigate(path)} />;
    }

    // Public CMS pages must be resolved before the booking route so /booking-conditions
    // is not mistaken for the multi-step booking application.
    if (staticPage) {
      return <StaticContentPage page={staticPage} />;
    }

    // 2. Booking Multi-Step Experience: /booking or /booking?tour=:slug
    if (currentPath === '/booking' || currentPath.startsWith('/booking/')) {
      if (loadingTours && liveTours.length === 0) {
        return <BookingPageSkeleton />;
      }

      return (
        <BookingPage
          tours={liveTours}
          initialTourSlug={bookingTourSlug}
          currency={currentCurrency}
          onBookingSuccess={handleBookingSuccess}
          onNavigate={(page, param) => navigate(page, param)}
        />
      );
    }

    // 3. Customer Portal: /my-booking or /my-booking/:bookingReference
    if (currentPath.startsWith('/my-booking')) {
      return (
        <MyBookingPage
          initialReference={myBookingReference}
          currency={currentCurrency}
          onNavigate={(page, param) => navigate(page, param)}
        />
      );
    }

    // 4. Tour Detail Page: /excursions/:slug
    if (tourDetailSlug) {
      if (currentTourDetail && currentTourDetail.slug === tourDetailSlug) {
        return (
          <TourDetailPage
            key={tourDetailSlug}
            tour={currentTourDetail}
            allTours={liveTours}
            currency={currentCurrency}
            onNavigateHome={() => navigate('/')}
            onNavigateExcursions={() => navigate('/excursions')}
            onViewTour={handleViewTour}
            onBookTour={handleBookFromPanel}
            onDirectBookNow={handleStartBooking}
          />
        );
      }

      if (resolvedTourDetailSlug !== tourDetailSlug) {
        return <TourDetailSkeleton />;
      }

      return (
          <div className="min-h-[60vh] max-w-xl mx-auto px-4 py-20 text-center">
            <div className="w-14 h-14 rounded-full bg-stone-100 text-[#0A6C74] flex items-center justify-center mx-auto mb-4 border border-stone-200">
              <Compass className="w-7 h-7" />
            </div>
            <h2 className="font-display text-2xl font-bold text-stone-900 mb-2">Excursion Not Found</h2>
            <p className="text-xs sm:text-sm text-stone-600 mb-6">
              The excursion "{tourDetailSlug}" could not be located in our fleet schedule. It may have been updated or concluded for the season.
            </p>
            <div className="flex justify-center gap-3">
              <button
                type="button"
                onClick={() => navigate('/excursions')}
                className="px-5 py-2.5 bg-[#0A6C74] hover:bg-[#08565C] text-white text-xs font-semibold rounded-full transition-colors cursor-pointer"
              >
                Browse All Excursions
              </button>
              <button
                type="button"
                onClick={() => navigate('/')}
                className="px-5 py-2.5 bg-stone-100 hover:bg-stone-200 text-stone-800 text-xs font-semibold rounded-full transition-colors cursor-pointer"
              >
                Return Home
              </button>
            </div>
          </div>
        );
    }

    // 5. Excursions Discovery Page: /excursions
    if (currentPath === '/excursions') {
      return (
        <ExcursionsPage
          currency={currentCurrency}
          tours={liveTours}
          isLoading={loadingTours}
          error={toursError}
          onRetry={refreshPublishedTours}
          initialDestination={initialSearchFilter.destination}
          initialCategory={initialSearchFilter.category}
          destinations={liveDestinations}
          categories={liveCategories}
          onNavigateHome={() => navigate('/')}
          onViewTour={handleViewTour}
          onBookTour={handleStartBooking}
        />
      );
    }

    // Published destination directory: /destinations
    if (currentPath === '/destinations') {
      return (
        <main className="flex-1 bg-[#FAF8F5] dark:bg-[#0A1118]">
          <section className="max-w-7xl mx-auto px-4 sm:px-8 pt-12 sm:pt-16 pb-4">
            <p className="text-xs font-bold uppercase tracking-wider text-[#0A6C74] dark:text-[#60C3CC] mb-2">Explore Egypt</p>
            <h1 className="font-display text-3xl sm:text-5xl font-semibold text-[#0E1B2A] dark:text-white tracking-tight">Our Destinations</h1>
            <p className="max-w-3xl text-stone-600 dark:text-slate-300 mt-4 leading-relaxed">
              Explore the destinations served by Awesome Adventure Tours. Discover each location, review available excursions and find the right experience for your trip.
            </p>
          </section>
          <DestinationsSection
            destinations={liveDestinations}
            isLoading={loadingDestinations}
            error={destinationsError}
            onRetry={refreshPublishedDestinations}
            onSelectDestination={handleSelectHomeDestination}
          />
        </main>
      );
    }

    // Public experience discovery page: /experiences
    if (currentPath === '/experiences') {
      return (
        <main className="flex-1 bg-[#FAF8F5] dark:bg-[#0A1118]">
          <section className="max-w-7xl mx-auto px-4 sm:px-8 pt-12 sm:pt-16 pb-4">
            <p className="text-xs font-bold uppercase tracking-wider text-[#0A6C74] dark:text-[#60C3CC] mb-2">Discover the Red Sea</p>
            <h1 className="font-display text-3xl sm:text-5xl font-semibold text-[#0E1B2A] dark:text-white tracking-tight">Experiences & Adventures</h1>
            <p className="max-w-3xl text-stone-600 dark:text-slate-300 mt-4 leading-relaxed">
              Explore published boat trips, island escapes, snorkeling, diving and desert adventures across Egypt’s Red Sea coast. Choose an experience to see matching excursions and booking details.
            </p>
          </section>
          <ExperienceCategories
            categories={liveCategories}
            isLoading={loadingCategories}
            error={categoriesError}
            onRetry={refreshPublishedCategories}
            onSelectCategory={handleSelectHomeCategory}
          />
        </main>
      );
    }

    // 6. Homepage: /
    if (currentPath === '/') {
      return (
        <main className="flex-1">
          {/* Hero Section */}
          <Hero
            onSearch={handleHeroSearch}
            resultCount={liveTours.length}
          />

          <DeferredHomeSection minHeight="clamp(22rem, 48vw, 34rem)" onEnter={refreshPublishedDestinations}>
            <DestinationsSection
              destinations={liveDestinations}
              isLoading={loadingDestinations}
              error={destinationsError}
              onRetry={refreshPublishedDestinations}
              onSelectDestination={handleSelectHomeDestination}
            />
          </DeferredHomeSection>

          <DeferredHomeSection minHeight="clamp(34rem, 72vw, 52rem)">
            <PopularTours
              tours={liveTours.slice(0, 8)}
              currency={currentCurrency}
              isLoading={loadingTours}
              onSelectTour={handleViewTour}
              onQuickBook={handleStartBooking}
              onViewAllExcursions={() => navigate('/excursions')}
            />
          </DeferredHomeSection>

          <DeferredHomeSection minHeight="clamp(24rem, 52vw, 38rem)" onEnter={refreshPublishedCategories}>
            <ExperienceCategories
              categories={liveCategories}
              isLoading={loadingCategories}
              error={categoriesError}
              onRetry={refreshPublishedCategories}
              onSelectCategory={handleSelectHomeCategory}
            />
          </DeferredHomeSection>

          <DeferredHomeSection minHeight="clamp(18rem, 35vw, 26rem)"><WhyChooseUs /></DeferredHomeSection>
          <DeferredHomeSection minHeight="clamp(24rem, 48vw, 36rem)"><ReviewsSection /></DeferredHomeSection>
          {currentLocale === 'en' && <DeferredHomeSection minHeight="clamp(20rem, 42vw, 32rem)"><HomeFAQ /></DeferredHomeSection>}
          <DeferredHomeSection minHeight="16rem">
            <FinalCTA
              onExploreTours={() => navigate('/excursions')}
              onOpenMyBooking={() => navigate('/my-booking')}
            />
          </DeferredHomeSection>
        </main>
      );
    }

    // 7. Unknown / Unmatched Route -> 404 Not Found Page
    return (
      <NotFoundPage
        popularTours={liveTours}
        currency={currentCurrency}
        onNavigateHome={() => navigate('/')}
        onNavigateExcursions={() => navigate('/excursions')}
        onSelectTour={handleViewTour}
        onOpenMyBooking={() => navigate('/my-booking')}
      />
    );
  };

  return (
    <div className={`public-site min-h-screen flex flex-col bg-[#FAF8F5] dark:bg-[#0A1118] text-[#111A24] dark:text-[#F1F5F9] transition-colors duration-200 ${currentPath.startsWith('/admin') ? 'public-site-admin-route' : ''}`}>
      {deferredUiReady && (
        <Suspense fallback={null}>
          <SiteMotionSystem />
          <CookieConsent />
          <VisitorAnalyticsTracker path={currentPath} />
        </Suspense>
      )}
      {/* Global Header */}
      <Header
        currentCurrency={currentCurrency}
        onCurrencyChange={setCurrentCurrency}
        onOpenMyBooking={() => navigate('/my-booking')}
        onNavigateHome={() => navigate('/')}
        onNavigateExcursions={() => navigate('/excursions')}
        onNavigateLogin={() => navigate('/login')}
        onNavigateRegister={() => navigate('/register')}
        onNavigateAccount={() => navigate('/account')}
        onNavigateAdmin={() => navigate('/admin')}
        onNavigateSection={handleNavigateSection}
        onOpenWishlist={() => setIsWishlistOpen(true)}
        onOpenCompare={openCompare}
        onOpenHelpInquiry={() => {
          setHelpSelectedTour(null);
          setIsHelpInquiryOpen(true);
        }}
      />

      {/* Keep the subtle page transition in CSS so the motion runtime is not required at startup. */}
      <div key={currentPath} className="page-transition-enter flex-1 flex flex-col">
        <Suspense fallback={<PublicPageLoadingFallback />}>{renderCurrentView()}</Suspense>
      </div>

      {/* Global Commercial Footer is code-split and loaded only as visitors approach it. */}
      <DeferredHomeSection minHeight="16rem">
        <Suspense fallback={<div aria-hidden="true" style={{ minHeight: '16rem' }} />}>
          <Footer
        onSelectDestination={(dest) => {
          setInitialSearchFilter({ destination: dest, category: 'All' });
          navigate('/excursions');
        }}
        onSelectCategory={(cat) => {
          setInitialSearchFilter({ destination: 'All', category: cat });
          navigate('/excursions');
        }}
        onOpenMyBooking={() => navigate('/my-booking')}
        onOpenLogin={() => navigate('/login')}
        onOpenRegister={() => navigate('/register')}
        onOpenResetPassword={() => navigate('/reset-password')}
        onOpenAdmin={() => navigate('/admin')}
        onOpenHelpInquiry={() => {
          setHelpSelectedTour(null);
          setIsHelpInquiryOpen(true);
        }}
          onOpenCookieSettings={() => { window.dispatchEvent(new Event('awesome:open-cookie-settings')); }}
          />
        </Suspense>
      </DeferredHomeSection>



      {/* Slide-over Saved Excursions (Wishlist) Drawer */}
      {isWishlistOpen && (
        <Suspense fallback={null}>
          <WishlistDrawer
            isOpen={isWishlistOpen}
            onClose={() => setIsWishlistOpen(false)}
            allTours={liveTours}
            currency={currentCurrency}
            onSelectTour={handleViewTour}
            onBookTour={handleStartBooking}
          />
        </Suspense>
      )}

      {/* Side-by-Side Excursions Comparison Modal */}
      {isCompareOpen && (
        <Suspense fallback={null}>
          <CompareModal
            isOpen={isCompareOpen}
            onClose={() => setIsCompareOpen(false)}
            allTours={liveTours}
            currency={currentCurrency}
            onSelectTour={handleViewTour}
            onBookTour={handleStartBooking}
          />
        </Suspense>
      )}

      {/* Floating Comparison Sticky Trigger Bar */}
      {deferredUiReady && !isAdminRoute && (
        <Suspense fallback={null}>
          <CompareFloatingBar
            allTours={liveTours}
            onOpenCompareModal={openCompare}
          />
        </Suspense>
      )}

      {/* Global Help & Support Inquiry Modal */}
      {isHelpInquiryOpen && (
        <Suspense fallback={null}>
          <HelpInquiryModal
            isOpen={isHelpInquiryOpen}
            onClose={() => {
              setIsHelpInquiryOpen(false);
              setHelpSelectedTour(null);
            }}
            selectedTour={helpSelectedTour}
            tours={liveTours}
          />
        </Suspense>
      )}
    </div>
  );
}

export default function App() {
  return (
    <AppErrorBoundary>
      <ThemeProvider>
        <LanguageProvider>
          <ToastProvider>
            <WishlistProvider>
              <ComparisonProvider>
                <AuthProvider>
                  <MainApp />
                </AuthProvider>
              </ComparisonProvider>
            </WishlistProvider>
          </ToastProvider>
        </LanguageProvider>
      </ThemeProvider>
    </AppErrorBoundary>
  );
}
