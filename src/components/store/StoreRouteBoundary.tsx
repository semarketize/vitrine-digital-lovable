import React, { Component, ReactNode } from "react";

interface Props {
  children: ReactNode;
  storeName?: string;
}

interface State {
  retryKey: number;
}

/**
 * StoreRouteBoundary - Minimal Error Boundary for Store Routes
 * 
 * This boundary is intentionally minimal and transparent.
 * It does NOT show error screens - instead it auto-recovers silently.
 * 
 * The actual loading/error states are handled by:
 * - React Query (data fetching states)
 * - Suspense (lazy loading states)
 * - Individual page components (Store.tsx, ProductDetails.tsx)
 */
export class StoreRouteBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = {
      retryKey: 0,
    };
  }

  static getDerivedStateFromError(): null {
    // Intentionally return null - do NOT set hasError
    // Let componentDidCatch handle the recovery
    return null;
  }

  componentDidCatch(error: Error) {
    // Log for debugging only
    console.warn("[StoreRouteBoundary] Caught error, auto-recovering:", error.message);

    // Check if it's a chunk/lazy loading error
    const isChunkError = this.isChunkLoadError(error);
    
    if (isChunkError) {
      // For chunk errors, clear cache and reload
      this.handleChunkError();
    } else {
      // For other errors, just increment key to force re-mount
      // This will trigger React Query to refetch data
      this.setState(prev => ({ retryKey: prev.retryKey + 1 }));
    }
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
    // Always render children - never show an error screen
    // Use key to force re-mount after error recovery
    return <div key={this.state.retryKey}>{this.props.children}</div>;
  }
}
