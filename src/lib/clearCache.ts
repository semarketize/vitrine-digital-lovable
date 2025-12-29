/**
 * Utility functions for clearing browser cache and service workers
 * Used to force updates when new versions are deployed
 */

export async function clearAllCaches(): Promise<void> {
  // Clear all Cache Storage caches
  if ('caches' in window) {
    try {
      const cacheNames = await caches.keys();
      await Promise.all(
        cacheNames.map(cacheName => caches.delete(cacheName))
      );
    } catch (error) {
      console.error('[Cache] Erro ao limpar caches:', error);
    }
  }
  
  // Unregister all service workers
  if ('serviceWorker' in navigator) {
    try {
      const registrations = await navigator.serviceWorker.getRegistrations();
      await Promise.all(
        registrations.map(registration => registration.unregister())
      );
    } catch (error) {
      console.error('[Cache] Erro ao remover Service Workers:', error);
    }
  }
}

export async function forceAppUpdate(): Promise<void> {
  await clearAllCaches();
  
  // Clear localStorage version to trigger fresh start
  localStorage.removeItem('app_version');
  
  // Force hard reload
  window.location.reload();
}
