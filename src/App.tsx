import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { lazy, Suspense } from "react";
import { LoadingCard } from "@/components/ui/loading-skeleton";
import { MarketplaceProvider } from "@/contexts/MarketplaceContext";
import Marketplace from "./pages/Marketplace";
import MarketplaceCity from "./pages/MarketplaceCity";
import MarketplaceStore from "./pages/MarketplaceStore";
import MarketplaceProduct from "./pages/MarketplaceProduct";
import MarketplacePromotions from "./pages/MarketplacePromotions";
import ForMerchants from "./pages/ForMerchants";
import ParaEmpresas from "./pages/ParaEmpresas";
import CustomerAuth from "./pages/CustomerAuth";
import { Navigate } from "react-router-dom";
import MyAccount from "./pages/MyAccount";
import Store from "./pages/Store";
import AboutStore from "./pages/AboutStore";
import ProductDetails from "./pages/ProductDetails";
import AdminLayout from "./pages/admin/AdminLayout";
import SuperAdminLayout from "./pages/superadmin/SuperAdminLayout";
import NotFound from "./pages/NotFound";
import { ProtectedRoute } from "./components/ProtectedRoute";
import { SuperAdminRoute } from "./components/SuperAdminRoute";

// Lazy load admin pages for better performance
const Dashboard = lazy(() => import("./pages/admin/Dashboard"));
const Settings = lazy(() => import("./pages/admin/Settings"));
const Products = lazy(() => import("./pages/admin/Products"));
const Orders = lazy(() => import("./pages/admin/Orders"));
const Coupons = lazy(() => import("./pages/admin/Coupons"));
const Profile = lazy(() => import("./pages/admin/Profile"));
const Reports = lazy(() => import("./pages/admin/Reports"));
const StorePreview = lazy(() => import("./pages/admin/StorePreview"));

// Lazy load super admin pages
const SuperAdminDashboard = lazy(() => import("./pages/superadmin/Dashboard"));
const SuperAdminUsers = lazy(() => import("./pages/superadmin/Users"));
const SuperAdminStores = lazy(() => import("./pages/superadmin/Stores"));
const SuperAdminMarketplace = lazy(() => import("./pages/superadmin/Marketplace"));
const SuperAdminReports = lazy(() => import("./pages/superadmin/Reports"));
const SuperAdminMarketing = lazy(() => import("./pages/superadmin/Marketing"));
const SuperAdminSettings = lazy(() => import("./pages/superadmin/Settings"));

const queryClient = new QueryClient();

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

const App = () => (
  <ErrorBoundary>
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Sonner position="top-right" />
        <BrowserRouter>
          <MarketplaceProvider>
            <Routes>
              {/* Static routes first to avoid conflicts with dynamic :city route */}
              <Route path="/para-lojistas" element={<ForMerchants />} />
              <Route path="/para-empresas" element={<ForMerchants />} />
              <Route path="/para-empresas/auth" element={<ParaEmpresas />} />
              
              {/* Redirect old routes to new merchant auth */}
              <Route path="/login" element={<Navigate to="/para-empresas/auth" replace />} />
              <Route path="/signup" element={<Navigate to="/para-empresas/auth?tab=signup" replace />} />
              
              {/* Customer routes */}
              <Route path="/cliente/auth" element={<CustomerAuth />} />
              <Route 
                path="/minha-conta" 
                element={
                  <ProtectedRoute requiredRole="customer">
                    <MyAccount />
                  </ProtectedRoute>
                } 
              />
              
              {/* Direct store links (for merchants to share) */}
              <Route path="/store/:slug" element={<Store />} />
              <Route path="/store/:slug/product/:productId" element={<ProductDetails />} />
              <Route path="/store/:slug/about" element={<AboutStore />} />
              
              {/* Admin routes */}
              <Route path="/admin" element={<ProtectedRoute><AdminLayout /></ProtectedRoute>}>
                <Route index element={<Suspense fallback={<LoadingFallback />}><Dashboard /></Suspense>} />
                <Route path="products" element={<Suspense fallback={<LoadingFallback />}><Products /></Suspense>} />
                <Route path="orders" element={<Suspense fallback={<LoadingFallback />}><Orders /></Suspense>} />
                <Route path="coupons" element={<Suspense fallback={<LoadingFallback />}><Coupons /></Suspense>} />
                <Route path="reports" element={<Suspense fallback={<LoadingFallback />}><Reports /></Suspense>} />
                <Route path="settings" element={<Suspense fallback={<LoadingFallback />}><Settings /></Suspense>} />
                <Route path="profile" element={<Suspense fallback={<LoadingFallback />}><Profile /></Suspense>} />
              </Route>
              <Route path="/admin/preview" element={<ProtectedRoute><Suspense fallback={<LoadingFallback />}><StorePreview /></Suspense></ProtectedRoute>} />
              
              {/* Super Admin routes */}
              <Route path="/superadmin" element={<SuperAdminRoute><SuperAdminLayout /></SuperAdminRoute>}>
                <Route index element={<Suspense fallback={<LoadingFallback />}><SuperAdminDashboard /></Suspense>} />
                <Route path="users" element={<Suspense fallback={<LoadingFallback />}><SuperAdminUsers /></Suspense>} />
                <Route path="stores" element={<Suspense fallback={<LoadingFallback />}><SuperAdminStores /></Suspense>} />
                <Route path="marketplace" element={<Suspense fallback={<LoadingFallback />}><SuperAdminMarketplace /></Suspense>} />
                <Route path="reports" element={<Suspense fallback={<LoadingFallback />}><SuperAdminReports /></Suspense>} />
                <Route path="marketing" element={<Suspense fallback={<LoadingFallback />}><SuperAdminMarketing /></Suspense>} />
                <Route path="settings" element={<Suspense fallback={<LoadingFallback />}><SuperAdminSettings /></Suspense>} />
              </Route>
              
              {/* Marketplace routes (dynamic, must be last) */}
              <Route path="/" element={<Marketplace />} />
              <Route path="/:city" element={<MarketplaceCity />} />
              <Route path="/:city/promocoes" element={<MarketplacePromotions />} />
              <Route path="/:city/store/:slug" element={<MarketplaceStore />} />
              <Route path="/:city/store/:slug/product/:productId" element={<MarketplaceProduct />} />
              
              {/* 404 catch-all */}
              <Route path="*" element={<NotFound />} />
            </Routes>
          </MarketplaceProvider>
        </BrowserRouter>
      </TooltipProvider>
    </QueryClientProvider>
  </ErrorBoundary>
);

export default App;
