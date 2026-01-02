import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { ScrollToTop } from "@/components/ScrollToTop";
import GlobalErrorBoundary from "@/components/GlobalErrorBoundary";
import { lazy, Suspense, useEffect } from "react";
import { LoadingCard } from "@/components/ui/loading-skeleton";
import { supabase } from "@/integrations/supabase/client";
import { MarketplaceProvider } from "@/contexts/MarketplaceContext";
import { MarketplaceAuthProvider } from "@/contexts/MarketplaceAuthContext";
import { LoginPromptModal } from "@/components/marketplace/LoginPromptModal";
import { ProtectedRoute } from "./components/ProtectedRoute";
import { SuperAdminRoute } from "./components/SuperAdminRoute";
import { InstallPrompt, OfflineIndicator, UpdatePrompt } from "@/components/pwa";
import { clearAllCaches } from "@/lib/clearCache";

// App version - increment this to force cache clear on all clients
const APP_VERSION = '2.0.8';

// Log version at startup for debugging (only in development)
if (import.meta.env.DEV) {
  console.log(`[App] ====== VITRINE DIGITAL v${APP_VERSION} ======`);
  console.log(`[App] Build timestamp: ${new Date().toISOString()}`);
  console.log(`[App] Environment: ${import.meta.env.MODE}`);
}

// Eagerly load only the main marketplace page (homepage)
import Marketplace from "./pages/Marketplace";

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
const Store = lazy(() => import("./pages/Store"));
const AboutStore = lazy(() => import("./pages/AboutStore"));
const ProductDetails = lazy(() => import("./pages/ProductDetails"));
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
      retry: 1, // Apenas 1 retry
    },
  },
});

// Debug: Capturar erros não tratados (apenas em desenvolvimento)
if (import.meta.env.DEV) {
  window.addEventListener('error', (event) => {
    if (event.message.includes('current_price') || event.message.includes('original_price')) {
      console.error('🔴 ERRO DE PREÇO DETECTADO:', {
        message: event.message,
        filename: event.filename,
        lineno: event.lineno,
        colno: event.colno
      });
    }
  });
}

const LoadingFallback = () => (
  <div className="min-h-screen flex items-center justify-center p-8">
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 w-full max-w-6xl">
      <LoadingCard />
      <LoadingCard />
      <LoadingCard />
    </div>
  </div>
);

// Version check component that clears cache if version changed
// Uses a background approach to avoid page redirects detected by Lighthouse
const VersionCheck = () => {
  useEffect(() => {
    const savedVersion = localStorage.getItem('app_version');
    
    if (savedVersion !== APP_VERSION) {
      // Save new version first
      localStorage.setItem('app_version', APP_VERSION);
      
      // Clear caches in background without reload
      // This avoids the redirect penalty in Lighthouse
      clearAllCaches().catch(() => {
        // Silent fail - cache will clear on next visit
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
        <Sonner position="top-right" />
        <InstallPrompt />
        <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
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
                
                {/* Direct store links (for merchants to share) */}
                <Route path="/store/:slug" element={<Suspense fallback={<LoadingFallback />}><Store /></Suspense>} />
                <Route path="/store/:slug/product/:productId" element={<Suspense fallback={<LoadingFallback />}><ProductDetails /></Suspense>} />
                <Route path="/store/:slug/about" element={<Suspense fallback={<LoadingFallback />}><AboutStore /></Suspense>} />
                
                {/* Admin routes */}
                <Route path="/admin" element={<ProtectedRoute><Suspense fallback={<LoadingFallback />}><AdminLayout /></Suspense></ProtectedRoute>}>
                  <Route index element={<Suspense fallback={<LoadingFallback />}><Dashboard /></Suspense>} />
                  <Route path="products" element={<Suspense fallback={<LoadingFallback />}><Products /></Suspense>} />
                  <Route path="orders" element={<Suspense fallback={<LoadingFallback />}><Orders /></Suspense>} />
                  <Route path="coupons" element={<Suspense fallback={<LoadingFallback />}><Coupons /></Suspense>} />
                  <Route path="reports" element={<Suspense fallback={<LoadingFallback />}><Reports /></Suspense>} />
                  <Route path="reviews" element={<Suspense fallback={<LoadingFallback />}><Reviews /></Suspense>} />
                  <Route path="my-plan" element={<Suspense fallback={<LoadingFallback />}><MyPlan /></Suspense>} />
                  <Route path="marketplace" element={<Suspense fallback={<LoadingFallback />}><MyMarketplace /></Suspense>} />
                  <Route path="settings" element={<Suspense fallback={<LoadingFallback />}><Settings /></Suspense>} />
                  <Route path="profile" element={<Suspense fallback={<LoadingFallback />}><Profile /></Suspense>} />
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
