/**
 * Utility functions for clearing browser cache and service workers
 * Used to force updates when new versions are deployed
 */

export async function clearAllCaches(): Promise<void> {
  console.log('[Cache] Iniciando limpeza completa de cache...');
  
  // Clear all Cache Storage caches
  if ('caches' in window) {
    try {
      const cacheNames = await caches.keys();
      console.log('[Cache] Caches encontrados:', cacheNames);
      await Promise.all(
        cacheNames.map(cacheName => {
          console.log('[Cache] Deletando cache:', cacheName);
          return caches.delete(cacheName);
        })
      );
      console.log('[Cache] Todos os caches foram limpos');
    } catch (error) {
      console.error('[Cache] Erro ao limpar caches:', error);
    }
  }
  
  // Unregister all service workers
  if ('serviceWorker' in navigator) {
    try {
      const registrations = await navigator.serviceWorker.getRegistrations();
      console.log('[Cache] Service Workers encontrados:', registrations.length);
      await Promise.all(
        registrations.map(registration => {
          console.log('[Cache] Removendo Service Worker:', registration.scope);
          return registration.unregister();
        })
      );
      console.log('[Cache] Todos os Service Workers foram removidos');
    } catch (error) {
      console.error('[Cache] Erro ao remover Service Workers:', error);
    }
  }
}

export async function forceAppUpdate(): Promise<void> {
  console.log('[Cache] Forçando atualização do app...');
  await clearAllCaches();
  
  // Clear localStorage version to trigger fresh start
  localStorage.removeItem('app_version');
  
  // Force hard reload
  window.location.reload();
}
