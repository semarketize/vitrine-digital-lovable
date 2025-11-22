import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { lazy, Suspense } from "react";
import { LoadingCard } from "@/components/ui/loading-skeleton";
import Index from "./pages/Index";
import Login from "./pages/Login";
import Signup from "./pages/Signup";
import Store from "./pages/Store";
import AboutStore from "./pages/AboutStore";
import ProductDetails from "./pages/ProductDetails";
import AdminLayout from "./pages/admin/AdminLayout";
import NotFound from "./pages/NotFound";
import { ProtectedRoute } from "./components/ProtectedRoute";

// Lazy load admin pages for better performance
const Dashboard = lazy(() => import("./pages/admin/Dashboard"));
const Settings = lazy(() => import("./pages/admin/Settings"));
const Products = lazy(() => import("./pages/admin/Products"));
const Orders = lazy(() => import("./pages/admin/Orders"));
const Coupons = lazy(() => import("./pages/admin/Coupons"));
const Profile = lazy(() => import("./pages/admin/Profile"));
const Reports = lazy(() => import("./pages/admin/Reports"));
const StorePreview = lazy(() => import("./pages/admin/StorePreview"));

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
          <Routes>
            <Route path="/" element={<Index />} />
            <Route path="/login" element={<Login />} />
            <Route path="/signup" element={<Signup />} />
            <Route path="/store/:slug" element={<Store />} />
            <Route path="/store/:slug/product/:productId" element={<ProductDetails />} />
            <Route path="/store/:slug/about" element={<AboutStore />} />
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
            {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
            <Route path="*" element={<NotFound />} />
          </Routes>
        </BrowserRouter>
      </TooltipProvider>
    </QueryClientProvider>
  </ErrorBoundary>
);

export default App;
