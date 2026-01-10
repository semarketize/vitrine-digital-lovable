import React, { Component, ReactNode } from "react";

interface Props {
  children: ReactNode;
  storeName?: string;
}

/**
 * StoreRouteBoundary - Minimal Error Boundary for Store Routes
 * 
 * This boundary is intentionally minimal and transparent.
 * It does NOT show error screens - instead it auto-recovers silently.
 * 
 * IMPORTANT: This boundary does NOT force re-mounts via retryKey anymore
 * to prevent race conditions that cause "Loja não encontrada" to flash.
 * 
 * The actual loading/error states are handled by:
 * - React Query (data fetching states)
 * - Suspense (lazy loading states)
 * - Individual page components (Store.tsx, ProductDetails.tsx)
 */
export class StoreRouteBoundary extends Component<Props> {
  static getDerivedStateFromError(): null {
    // Intentionally return null - do NOT set hasError
    // Let componentDidCatch handle the recovery
    return null;
  }

  componentDidCatch(error: Error) {
    // Log for debugging only
    console.warn("[StoreRouteBoundary] Caught error:", error.message);

    // Check if it's a chunk/lazy loading error
    const isChunkError = this.isChunkLoadError(error);
    
    if (isChunkError) {
      // For chunk errors, clear cache and reload
      this.handleChunkError();
    }
    // For other errors, do nothing - React Query will handle refetching
    // DO NOT force re-mount as this causes race conditions
  }

  isChunkLoadError(error: Error): boolean {
    const message = error.message?.toLowerCase() || "";
    return (
      message.includes("loading chunk") ||
      message.includes("failed to fetch dynamically") ||
      message.includes("loading module") ||
      message.includes("importing a module") ||
      message.includes("failed to load") ||
      message.includes("dynamically imported module")
    );
  }

  handleChunkError = async () => {
    try {
      // Clear caches
      if ("caches" in window) {
        const keys = await caches.keys();
        await Promise.all(keys.map((k) => caches.delete(k)));
      }
    } catch (e) {
      // Ignore cache errors
    }

    // Reload the page after a small delay
    setTimeout(() => {
      window.location.reload();
    }, 100);
  };

  render() {
    // Always render children transparently - no error screens, no forced re-mounts
    return <>{this.props.children}</>;
  }
}
