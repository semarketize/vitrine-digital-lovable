import { defineConfig, Plugin } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { componentTagger } from "lovable-tagger";
import { VitePWA } from "vite-plugin-pwa";

// Plugin: emite /version.json no build com BUILD_ID único — usado pelo kill switch
function buildVersionPlugin(buildId: string): Plugin {
  return {
    name: "vite-plugin-build-version",
    apply: "build",
    generateBundle() {
      this.emitFile({
        type: "asset",
        fileName: "version.json",
        source: JSON.stringify({ buildId, builtAt: new Date().toISOString() }),
      });
    },
  };
}


// Plugin para adicionar CSP header
function cspPlugin(): Plugin {
  return {
    name: 'vite-plugin-csp',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        res.setHeader(
          'Content-Security-Policy',
          [
            "default-src 'self'",
            "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://vercel.live https://*.vercel.live https://static.cloudflareinsights.com https://cdn.gpteng.co https://*.gpteng.co",
            "style-src 'self' 'unsafe-inline'",
            "img-src 'self' data: https: blob:",
            "font-src 'self' data:",
            "connect-src 'self' https://minhavitrinedigital.com.br https://www.minhavitrinedigital.com.br https://trcnjujwlvdizhtryyks.supabase.co wss://trcnjujwlvdizhtryyks.supabase.co https://api.whatsapp.com https://web.whatsapp.com https://wa.me https://viacep.com.br https://api.bigdatacloud.net https://api-bdc.io https://vercel.live https://*.vercel.live https://static.cloudflareinsights.com https://cdn.gpteng.co https://*.gpteng.co",
            "frame-src 'self'",
            "media-src 'self' blob: data:",
            "object-src 'none'",
            "base-uri 'self'",
            "form-action 'self'",
          ].join('; ')
        );
        next();
      });
    },
  };
}

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => {
  const BUILD_ID = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const SUPABASE_URL = process.env.VITE_SUPABASE_URL?.trim();
  const SUPABASE_PUBLISHABLE_KEY = process.env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim();
  const SUPABASE_PROJECT_ID = process.env.VITE_SUPABASE_PROJECT_ID?.trim();

  return ({
  define: {
    'import.meta.env.VITE_BUILD_ID': JSON.stringify(BUILD_ID),
    ...(SUPABASE_URL ? { 'import.meta.env.VITE_SUPABASE_URL': JSON.stringify(SUPABASE_URL) } : {}),
    ...(SUPABASE_PUBLISHABLE_KEY ? { 'import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY': JSON.stringify(SUPABASE_PUBLISHABLE_KEY) } : {}),
    ...(SUPABASE_PROJECT_ID ? { 'import.meta.env.VITE_SUPABASE_PROJECT_ID': JSON.stringify(SUPABASE_PROJECT_ID) } : {}),
  },
  server: {
    host: "::",
    port: 8080,
  },
  plugins: [
    react(), 
    mode === "development" && componentTagger(), 
    cspPlugin(),
    buildVersionPlugin(BUILD_ID),
    VitePWA({
      registerType: 'prompt', // Não força atualização automática
      injectRegister: false, // DESABILITADO: evita que SW intercepte requisições na primeira visita
      includeAssets: ['favicon.png', 'favicon.ico', 'robots.txt'],
      manifest: {
        name: 'Vitrine Digital',
        short_name: 'Vitrine',
        description: 'Sua Loja Online Completa - Marketplace de lojas locais',
        theme_color: '#2C4C6A',
        background_color: '#ffffff',
        display: 'standalone',
        orientation: 'portrait-primary',
        start_url: '/',
        scope: '/',
        icons: [
          {
            src: '/pwa-192x192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'any'
          },
          {
            src: '/pwa-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any'
          },
          {
            src: '/pwa-maskable-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable'
          }
        ],
        categories: ['shopping', 'lifestyle', 'business'],
        shortcuts: [
          {
            name: 'Ver Lojas',
            url: '/',
            icons: [{ src: '/pwa-192x192.png', sizes: '192x192' }]
          }
        ]
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,ico,png,svg,woff,woff2}'],
        // Cache ID único para forçar invalidação
        cacheId: 'vitrine-digital-v2.2.0',
        // Forçar limpeza de caches antigos e atualização imediata
        cleanupOutdatedCaches: true,
        skipWaiting: true,
        clientsClaim: true,
        runtimeCaching: [
          // HTML pages - always fetch from network first
          {
            urlPattern: ({ request }) => request.mode === 'navigate',
            handler: 'NetworkFirst',
            options: {
              cacheName: 'html-pages',
              networkTimeoutSeconds: 5,
              expiration: {
                maxEntries: 50,
                maxAgeSeconds: 60 * 5 // 5 minutes
              },
              cacheableResponse: {
                statuses: [0, 200]
              }
            }
          },
          // Supabase storage images
          {
            urlPattern: /^https:\/\/trcnjujwlvdizhtryyks\.supabase\.co\/storage\/.*/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'supabase-images',
              expiration: {
                maxEntries: 100,
                maxAgeSeconds: 60 * 60 * 24 * 30 // 30 days
              },
              cacheableResponse: {
                statuses: [0, 200]
              }
            }
          },
          // ViaCEP API
          {
            urlPattern: /^https:\/\/viacep\.com\.br\/.*/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'viacep-api',
              expiration: {
                maxEntries: 100,
                maxAgeSeconds: 60 * 60 * 24 * 7 // 7 days
              }
            }
          }
        ],
        navigateFallback: '/index.html',
        // More conservative: don't use navigateFallback for JS/CSS chunks or store pages
        navigateFallbackDenylist: [/^\/api/, /^\/supabase/, /^\/store\/.*/, /\.js$/, /\.css$/, /\.json$/]
      },
      devOptions: {
        enabled: false
      }
    })
  ].filter(Boolean),
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  build: {
    chunkSizeWarningLimit: 600,
    rollupOptions: {
      output: {
        manualChunks: {
          'react-vendor': ['react', 'react-dom', 'react-router-dom'],
          'ui-vendor': ['@radix-ui/react-dialog', '@radix-ui/react-dropdown-menu', '@radix-ui/react-select'],
          'supabase-vendor': ['@supabase/supabase-js'],
          'charts-vendor': ['recharts'],
          'motion-vendor': ['framer-motion'],
        },
      },
    },
    cssCodeSplit: true,
    minify: 'terser',
    terserOptions: {
      compress: {
        drop_console: mode === 'production',
        dead_code: true,
        unused: true,
      },
    },
  },
});
});
