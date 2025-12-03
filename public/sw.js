// Service Worker básico para PWA
const CACHE_NAME = 'vitrine-digital-v2';
const urlsToCache = [
  '/',
  '/manifest.json',
];

// Domínios externos que NÃO devem ser interceptados pelo SW
const EXTERNAL_DOMAINS = [
  'viacep.com.br',
  'api.bigdatacloud.net',
  'api-bdc.io',
  'api.whatsapp.com',
  'web.whatsapp.com',
  'wa.me',
  'supabase.co'
];

// Install event - cache assets
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => {
        console.log('Opened cache');
        return cache.addAll(urlsToCache);
      })
  );
  self.skipWaiting();
});

// Fetch event - serve from cache when offline (skip external APIs)
self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  
  // Se for um domínio externo, deixar passar sem interceptar
  const isExternal = EXTERNAL_DOMAINS.some(domain => url.hostname.includes(domain));
  
  if (isExternal) {
    // Não interceptar - deixar o browser fazer a requisição diretamente
    return;
  }
  
  event.respondWith(
    caches.match(event.request)
      .then((response) => {
        // Cache hit - return response
        if (response) {
          return response;
        }
        return fetch(event.request);
      }
    )
  );
});

// Activate event - clean up old caches
self.addEventListener('activate', (event) => {
  const cacheWhitelist = [CACHE_NAME];
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cacheName) => {
          if (cacheWhitelist.indexOf(cacheName) === -1) {
            return caches.delete(cacheName);
          }
        })
      );
    })
  );
  self.clients.claim();
});
