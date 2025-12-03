import { createRoot } from "react-dom/client";
import { HelmetProvider } from "react-helmet-async";
import { CartProvider } from "./contexts/CartContext";
import App from "./App.tsx";
import "./index.css";

// Register Service Worker for PWA with force update
if ('serviceWorker' in navigator) {
  window.addEventListener('load', async () => {
    try {
      // Unregister old service workers first to ensure update
      const registrations = await navigator.serviceWorker.getRegistrations();
      for (const registration of registrations) {
        await registration.unregister();
        console.log('Old Service Worker unregistered');
      }
      
      // Register new service worker
      const registration = await navigator.serviceWorker.register('/sw.js');
      console.log('Service Worker registered');
      
      // Force update check
      registration.update();
    } catch (error) {
      console.log('Service Worker registration failed:', error);
    }
  });
}

createRoot(document.getElementById("root")!).render(
  <HelmetProvider>
    <CartProvider>
      <App />
    </CartProvider>
  </HelmetProvider>
);
