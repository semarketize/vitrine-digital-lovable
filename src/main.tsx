import { createRoot } from "react-dom/client";
import { HelmetProvider } from "react-helmet-async";
import { CartProvider } from "./contexts/CartContext";
import App from "./App.tsx";
import "./index.css";
import { initKillSwitch } from "./lib/killSwitch";

// PWA is now handled by vite-plugin-pwa automatically
// Kill switch força atualização do SW/cache quando há novo deploy
initKillSwitch();

createRoot(document.getElementById("root")!).render(
  <HelmetProvider>
    <CartProvider>
      <App />
    </CartProvider>
  </HelmetProvider>
);
