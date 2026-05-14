import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate, Outlet } from "react-router-dom";
import { ScrollToTop } from "@/components/ScrollToTop";
import GlobalErrorBoundary from "@/components/GlobalErrorBoundary";
import { lazy, Suspense, useEffect, ComponentType } from "react";
import { LoadingCard } from "@/components/ui/loading-skeleton";
import { supabase } from "@/integrations/supabase/client";
import { MarketplaceProvider } from "@/contexts/MarketplaceContext";
import { MarketplaceAuthProvider } from "@/contexts/MarketplaceAuthContext";
import { LoginPromptModal } from "@/components/marketplace/LoginPromptModal";
import { ProtectedRoute } from "./components/ProtectedRoute";
import { SuperAdminRoute } from "./components/SuperAdminRoute";
import { InstallPrompt, OfflineIndicator, UpdatePrompt } from "@/components/pwa";
import { clearAllCaches } from "@/lib/clearCache";
import { StoreRouteBoundary } from "@/components/store/StoreRouteBoundary";

// App version - increment this to force cache clear on all clients
const APP_VERSION = '2.1.1';

// Log version at startup for debugging (only in development)
if (import.meta.env.DEV) {
  console.log(`[App] ====== VITRINE DIGITAL v${APP_VERSION} ======`);
  console.log(`[App] Build timestamp: ${new Date().toISOString()}`);
  console.log(`[App] Environment: ${import.meta.env.MODE}`);
}

// Lazy load with retry mechanism for chunk loading failures
// CRITICAL: Never propagate chunk errors to ErrorBoundary - always auto-recover
function lazyWithRetry<T extends ComponentType<any>>(
  importFn: () => Promise<{ default: T }>,
  retries = 3,
  delay = 1000
): React.LazyExoticComponent<T> {
  return lazy(async () => {
    let lastError: Error | null = null;
    
    for (let i = 0; i < retries; i++) {
      try {
        return await importFn();
      } catch (error: any) {
        lastError = error;
        const isChunkError = 
          error?.message?.includes('Loading chunk') ||
          error?.message?.includes('Failed to fetch dynamically') ||
          error?.message?.includes('Loading module') ||
          error?.message?.includes('Importing a module') ||
          error?.message?.includes('dynamically imported module') ||
          error?.name === 'ChunkLoadError';
        
        // If not a chunk error, don't retry - but still don't propagate
        if (!isChunkError) {
          console.error('[LazyLoad] Non-chunk error, will reload page:', error);
          break;
        }
        
        if (i < retries - 1) {
          console.warn(`[LazyLoad] Retry ${i + 1}/${retries} for chunk loading...`);
          
          // Wait before retry with exponential backoff
          await new Promise(r => setTimeout(r, delay * (i + 1)));
          
          // Clear caches to ensure fresh chunks
          if ('caches' in window) {
            try {
              const keys = await caches.keys();
              await Promise.all(keys.map(k => caches.delete(k)));
            } catch (e) {
              // Silent fail
            }
          }
        }
      }
    }
    
    // All retries failed - reload page instead of throwing error
    // This prevents ErrorBoundary from showing error screen
    console.error('[LazyLoad] All retries failed, forcing page reload...');
    
    // Clear all caches before reload
    if ('caches' in window) {
      try {
        const keys = await caches.keys();
        await Promise.all(keys.map(k => caches.delete(k)));
      } catch (e) {}
    }
    
    // Force reload with cache bypass
    window.location.reload();
    
    // Return a promise that never resolves (page will reload)
    return new Promise(() => {});
  });
}

// Eagerly load only the main marketplace page (homepage)
import Marketplace from "./pages/Marketplace";

// Lazy load with retry for critical store pages
const Store = lazyWithRetry(() => import("./pages/Store"));
const ProductDetails = lazyWithRetry(() => import("./pages/ProductDetails"));
const AboutStore = lazyWithRetry(() => import("./pages/AboutStore"));

// Lazy load all other pages for better initial load performance
const MarketplaceCity = lazy(() => import("./pages/MarketplaceCity"));
const MarketplaceCategory = lazy(() => import("./pages/MarketplaceCategory"));
const MarketplaceBusiness = lazy(() => import("./pages/MarketplaceBusiness"));
const MarketplaceBusinessProfile = lazy(() => import("./pages/MarketplaceBusinessProfile"));
const MarketplacePromotions = lazy(() => import("./pages/MarketplacePromotions"));
const MarketplaceCoupons = lazy(() => import("./pages/MarketplaceCoupons"));
const MarketplaceSearch = lazy(() => import("./pages/MarketplaceSearch"));
const ForMerchants = lazy(() => import("./pages/ForMerchants"));
const ParaEmpresas = lazy(() => import("./pages/ParaEmpresas"));
const CustomerAuth = lazy(() => import("./pages/CustomerAuth"));
const MyAccount = lazy(() => import("./pages/MyAccount"));
const ResetPassword = lazy(() => import("./pages/ResetPassword"));
const TermsOfService = lazy(() => import("./pages/TermsOfService"));
const PrivacyPolicy = lazy(() => import("./pages/PrivacyPolicy"));
const About = lazy(() => import("./pages/About"));
const HelpCenter = lazy(() => import("./pages/HelpCenter"));
const NotFound = lazy(() => import("./pages/NotFound"));

// Lazy load admin layout and pages
const AdminLayout = lazy(() => import("./pages/admin/AdminLayout"));
const Dashboard = lazy(() => import("./pages/admin/Dashboard"));
const Settings = lazy(() => import("./pages/admin/Settings"));
const Products = lazy(() => import("./pages/admin/Products"));
const Orders = lazy(() => import("./pages/admin/Orders"));
const Coupons = lazy(() => import("./pages/admin/Coupons"));
const Profile = lazy(() => import("./pages/admin/Profile"));
const Reports = lazy(() => import("./pages/admin/Reports"));
const Reviews = lazy(() => import("./pages/admin/Reviews"));
const StorePreview = lazy(() => import("./pages/admin/StorePreview"));
const MyPlan = lazy(() => import("./pages/admin/MyPlan"));
const MyMarketplace = lazy(() => import("./pages/admin/MyMarketplace"));
const Customers = lazy(() => import("./pages/admin/Customers"));
const PDV = lazy(() => import("./pages/admin/PDV"));
const Integrations = lazy(() => import("./pages/admin/Integrations"));

// Lazy load super admin pages
const SuperAdminLayout = lazy(() => import("./pages/superadmin/SuperAdminLayout"));
const SuperAdminDashboard = lazy(() => import("./pages/superadmin/Dashboard"));
const SuperAdminUsers = lazy(() => import("./pages/superadmin/Users"));
const SuperAdminStores = lazy(() => import("./pages/superadmin/Stores"));
const SuperAdminMarketplace = lazy(() => import("./pages/superadmin/Marketplace"));
const SuperAdminReports = lazy(() => import("./pages/superadmin/Reports"));
const SuperAdminMarketing = lazy(() => import("./pages/superadmin/Marketing"));
const SuperAdminSettings = lazy(() => import("./pages/superadmin/Settings"));
const SuperAdminPlans = lazy(() => import("./pages/superadmin/Plans"));
const SuperAdminFinance = lazy(() => import("./pages/superadmin/Finance"));
const SuperAdminSecurity = lazy(() => import("./pages/superadmin/Security"));

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5, // 5 min cache global
      gcTime: 1000 * 60 * 30, // 30 min garbage collection
      refetchOnWindowFocus: false, // Evita refetch desnecessário
      refetchOnReconnect: 'always',
      retry: 2, // 2 retries for better reliability
    },
  },
});

// CRITICAL: Expose queryClient globally for ErrorBoundary recovery
if (typeof window !== 'undefined') {
  (window as any).__REACT_QUERY_CLIENT__ = queryClient;
}

// Global error listener for debugging (works in production too via localStorage)
window.addEventListener('error', (event) => {
  // Save all unhandled errors to localStorage for debugging
  try {
    const errors = JSON.parse(localStorage.getItem('unhandled_errors') || '[]');
    errors.unshift({
      message: event.message,
      filename: event.filename,
      lineno: event.lineno,
      colno: event.colno,
      timestamp: new Date().toISOString(),
      url: window.location.href
    });
    // Keep only last 5 errors
    localStorage.setItem('unhandled_errors', JSON.stringify(errors.slice(0, 5)));
  } catch (e) {
    // Ignore localStorage errors
  }

  if (import.meta.env.DEV) {
    if (event.message.includes('current_price') || event.message.includes('original_price')) {
      console.error('🔴 ERRO DE PREÇO DETECTADO:', {
        message: event.message,
        filename: event.filename,
        lineno: event.lineno,
        colno: event.colno
      });
    }
  }
});

// Generic loading fallback
const LoadingFallback = () => (
  <div className="min-h-screen flex items-center justify-center p-8">
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 w-full max-w-6xl">
      <LoadingCard />
      <LoadingCard />
      <LoadingCard />
    </div>
  </div>
);

// Store-specific loading fallback for better UX
const StoreLoadingFallback = () => (
  <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50/30 to-indigo-50/20">
    <div className="h-16 bg-white shadow-sm animate-pulse" />
    <div className="container max-w-7xl mx-auto px-4 py-8">
      <div className="aspect-[3/1] bg-slate-200 rounded-lg mb-8 animate-pulse" />
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[...Array(8)].map((_, i) => (
          <div key={i} className="aspect-square bg-slate-200 rounded-lg animate-pulse" />
        ))}
      </div>
    </div>
  </div>
);

// Wrapper for all store routes - CRITICAL: Suspense OUTSIDE ErrorBoundary
// This allows Suspense to handle lazy loading errors, while ErrorBoundary
// only catches actual runtime errors in rendered components
const StoreRoutesWrapper = () => (
  <Suspense fallback={<StoreLoadingFallback />}>
    <StoreRouteBoundary>
      <Outlet />
    </StoreRouteBoundary>
  </Suspense>
);

// Version check component that clears cache if version changed
// Uses a background approach to avoid page redirects detected by Lighthouse
const VersionCheck = () => {
  useEffect(() => {
    const savedVersion = localStorage.getItem('app_version');
    
    if (savedVersion !== APP_VERSION) {
      // Clear caches in background without reload
      // This avoids the redirect penalty in Lighthouse
      clearAllCaches()
        .catch(() => {
          // Silent fail - cache will clear on next visit
        })
        .finally(() => {
          // Save only after cleanup so a failed/aborted first visit retries cleanup later.
          localStorage.setItem('app_version', APP_VERSION);
        });
    }
  }, []);
  
  return null;
};

// Global auth state listener to clear cache on logout
const AuthStateListener = () => {
  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_OUT') {
        // Clear React Query cache globally when user logs out
        queryClient.clear();
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  return null;
};

const App = () => (
  <GlobalErrorBoundary>
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <VersionCheck />
        <AuthStateListener />
        <OfflineIndicator />
        <UpdatePrompt />
        <Toaster />
        <Sonner />
        <InstallPrompt />
        <BrowserRouter>
          <ScrollToTop />
          <MarketplaceProvider>
            <MarketplaceAuthProvider>
                <Routes>
                {/* Static routes first to avoid conflicts with dynamic :city route */}
                <Route path="/para-lojistas" element={<Suspense fallback={<LoadingFallback />}><ForMerchants /></Suspense>} />
                <Route path="/para-empresas" element={<Suspense fallback={<LoadingFallback />}><ForMerchants /></Suspense>} />
                <Route path="/para-empresas/auth" element={<Suspense fallback={<LoadingFallback />}><ParaEmpresas /></Suspense>} />
                
                {/* Redirect old routes to new merchant auth */}
                <Route path="/login" element={<Navigate to="/para-empresas/auth" replace />} />
                <Route path="/signup" element={<Navigate to="/para-empresas/auth?tab=signup" replace />} />
                
                {/* Customer routes */}
                <Route path="/cliente/auth" element={<Suspense fallback={<LoadingFallback />}><CustomerAuth /></Suspense>} />
                <Route path="/reset-password" element={<Suspense fallback={<LoadingFallback />}><ResetPassword /></Suspense>} />
                <Route path="/termos" element={<Suspense fallback={<LoadingFallback />}><TermsOfService /></Suspense>} />
                <Route path="/privacidade" element={<Suspense fallback={<LoadingFallback />}><PrivacyPolicy /></Suspense>} />
                <Route path="/sobre" element={<Suspense fallback={<LoadingFallback />}><About /></Suspense>} />
                <Route path="/ajuda" element={<Suspense fallback={<LoadingFallback />}><HelpCenter /></Suspense>} />
                <Route path="/busca" element={<Suspense fallback={<LoadingFallback />}><MarketplaceSearch /></Suspense>} />
                <Route 
                  path="/minha-conta" 
                  element={
                    <ProtectedRoute requiredRole="customer">
                      <Suspense fallback={<LoadingFallback />}><MyAccount /></Suspense>
                    </ProtectedRoute>
                  } 
                />
                
                {/* Direct store links - Single StoreRouteBoundary for all store routes */}
                <Route path="/store/:slug" element={<StoreRoutesWrapper />}>
                  <Route index element={<Store />} />
                  <Route path="product/:productId" element={<ProductDetails />} />
                  <Route path="about" element={<AboutStore />} />
                </Route>
                
                {/* Admin routes */}
                <Route path="/admin" element={<ProtectedRoute><Suspense fallback={<LoadingFallback />}><AdminLayout /></Suspense></ProtectedRoute>}>
                  <Route index element={<Suspense fallback={<LoadingFallback />}><Dashboard /></Suspense>} />
                  <Route path="products" element={<Suspense fallback={<LoadingFallback />}><Products /></Suspense>} />
                  <Route path="orders" element={<Suspense fallback={<LoadingFallback />}><Orders /></Suspense>} />
                  <Route path="coupons" element={<Suspense fallback={<LoadingFallback />}><Coupons /></Suspense>} />
                  <Route path="customers" element={<Suspense fallback={<LoadingFallback />}><Customers /></Suspense>} />
                  <Route path="pdv" element={<Suspense fallback={<LoadingFallback />}><PDV /></Suspense>} />
                  <Route path="reports" element={<Suspense fallback={<LoadingFallback />}><Reports /></Suspense>} />
                  <Route path="reviews" element={<Suspense fallback={<LoadingFallback />}><Reviews /></Suspense>} />
                  <Route path="my-plan" element={<Suspense fallback={<LoadingFallback />}><MyPlan /></Suspense>} />
                  <Route path="marketplace" element={<Suspense fallback={<LoadingFallback />}><MyMarketplace /></Suspense>} />
                  <Route path="settings" element={<Suspense fallback={<LoadingFallback />}><Settings /></Suspense>} />
                  <Route path="profile" element={<Suspense fallback={<LoadingFallback />}><Profile /></Suspense>} />
                  <Route path="integrations" element={<Suspense fallback={<LoadingFallback />}><Integrations /></Suspense>} />
                </Route>
                <Route path="/admin/preview" element={<ProtectedRoute><Suspense fallback={<LoadingFallback />}><StorePreview /></Suspense></ProtectedRoute>} />
                
                {/* Super Admin routes */}
                <Route path="/superadmin" element={<SuperAdminRoute><Suspense fallback={<LoadingFallback />}><SuperAdminLayout /></Suspense></SuperAdminRoute>}>
                  <Route index element={<Suspense fallback={<LoadingFallback />}><SuperAdminDashboard /></Suspense>} />
                  <Route path="users" element={<Suspense fallback={<LoadingFallback />}><SuperAdminUsers /></Suspense>} />
                  <Route path="stores" element={<Suspense fallback={<LoadingFallback />}><SuperAdminStores /></Suspense>} />
                  <Route path="plans" element={<Suspense fallback={<LoadingFallback />}><SuperAdminPlans /></Suspense>} />
                  <Route path="marketplace" element={<Suspense fallback={<LoadingFallback />}><SuperAdminMarketplace /></Suspense>} />
                  <Route path="reports" element={<Suspense fallback={<LoadingFallback />}><SuperAdminReports /></Suspense>} />
                  <Route path="marketing" element={<Suspense fallback={<LoadingFallback />}><SuperAdminMarketing /></Suspense>} />
                  <Route path="finance" element={<Suspense fallback={<LoadingFallback />}><SuperAdminFinance /></Suspense>} />
                  <Route path="security" element={<Suspense fallback={<LoadingFallback />}><SuperAdminSecurity /></Suspense>} />
                  <Route path="settings" element={<Suspense fallback={<LoadingFallback />}><SuperAdminSettings /></Suspense>} />
                </Route>
                
                {/* Marketplace routes - specific paths before generic :city */}
                <Route path="/:city/busca" element={<Suspense fallback={<LoadingFallback />}><MarketplaceSearch /></Suspense>} />
                <Route path="/:city/categoria/:categorySlug/:subcategorySlug" element={<Suspense fallback={<LoadingFallback />}><MarketplaceCategory /></Suspense>} />
                <Route path="/:city/categoria/:categorySlug" element={<Suspense fallback={<LoadingFallback />}><MarketplaceCategory /></Suspense>} />
                <Route path="/:city/promocoes" element={<Suspense fallback={<LoadingFallback />}><MarketplacePromotions /></Suspense>} />
                <Route path="/:city/cupons" element={<Suspense fallback={<LoadingFallback />}><MarketplaceCoupons /></Suspense>} />
                <Route path="/:city/negocio/:slug" element={<Suspense fallback={<LoadingFallback />}><MarketplaceBusinessProfile /></Suspense>} />
                <Route path="/:city/:slug" element={<Suspense fallback={<LoadingFallback />}><MarketplaceBusiness /></Suspense>} />
                <Route path="/:city" element={<Suspense fallback={<LoadingFallback />}><MarketplaceCity /></Suspense>} />
                <Route path="/" element={<Marketplace />} />
                
                {/* 404 catch-all */}
                <Route path="*" element={<Suspense fallback={<LoadingFallback />}><NotFound /></Suspense>} />
              </Routes>
              <LoginPromptModal />
            </MarketplaceAuthProvider>
          </MarketplaceProvider>
        </BrowserRouter>
      </TooltipProvider>
    </QueryClientProvider>
  </GlobalErrorBoundary>
);

export default App;
