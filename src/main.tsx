import { createRoot } from "react-dom/client";
import { HelmetProvider } from "react-helmet-async";
import { CartProvider } from "./contexts/CartContext";
import App from "./App.tsx";
import "./index.css";

// PWA is now handled by vite-plugin-pwa automatically
// No manual service worker registration needed

createRoot(document.getElementById("root")!).render(
  <HelmetProvider>
    <CartProvider>
      <App />
    </CartProvider>
  </HelmetProvider>
);
