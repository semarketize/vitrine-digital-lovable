import React, { createContext, useContext, useState, useCallback, ReactNode, useRef, useEffect } from "react";
import { useUnifiedAuth } from "@/hooks/useUnifiedAuth";

interface MarketplaceAuthContextType {
  isAuthenticated: boolean;
  isLoading: boolean;
  showLoginModal: boolean;
  pendingAction: (() => void) | null;
  openLoginModal: (action?: () => void) => void;
  closeLoginModal: () => void;
  requireAuth: (action: () => void) => void;
  executePendingAction: () => void;
}

const MarketplaceAuthContext = createContext<MarketplaceAuthContextType | undefined>(undefined);

interface MarketplaceAuthProviderProps {
  children: ReactNode;
}

// Debug counter for hook tracking
let renderCount = 0;

export const MarketplaceAuthProvider = ({ children }: MarketplaceAuthProviderProps) => {
  const hookOrder = useRef<string[]>([]);
  const currentRender = ++renderCount;
  
  // Log hook order for debugging
  const logHook = (name: string) => {
    hookOrder.current.push(name);
    console.log(`[MarketplaceAuthProvider] Render #${currentRender} - Hook: ${name}, Order: [${hookOrder.current.join(', ')}]`);
  };
  
  // Reset hook order on each render
  useEffect(() => {
    hookOrder.current = [];
  });
  
  logHook('useUnifiedAuth-start');
  const { isAuthenticated, isLoading } = useUnifiedAuth();
  logHook('useUnifiedAuth-end');
  logHook('useState-showLoginModal');
  const [showLoginModal, setShowLoginModal] = useState(false);
  logHook('useState-pendingAction');
  const [pendingAction, setPendingAction] = useState<(() => void) | null>(null);

  logHook('useCallback-openLoginModal');
  const openLoginModal = useCallback((action?: () => void) => {
    if (action) {
      setPendingAction(() => action);
    }
    setShowLoginModal(true);
  }, []);

  logHook('useCallback-closeLoginModal');
  const closeLoginModal = useCallback(() => {
    setShowLoginModal(false);
    setPendingAction(null);
  }, []);

  logHook('useCallback-requireAuth');
  const requireAuth = useCallback((action: () => void) => {
    if (isAuthenticated) {
      action();
    } else {
      openLoginModal(action);
    }
  }, [isAuthenticated, openLoginModal]);

  logHook('useCallback-executePendingAction');
  const executePendingAction = useCallback(() => {
    if (pendingAction) {
      pendingAction();
      setPendingAction(null);
      setShowLoginModal(false);
    }
  }, [pendingAction]);

  // Auto-execute pending action after authentication
  logHook('useEffect-autoExecute');
  React.useEffect(() => {
    if (isAuthenticated && !isLoading && pendingAction && showLoginModal) {
      executePendingAction();
    }
  }, [isAuthenticated, isLoading, pendingAction, showLoginModal, executePendingAction]);

  return (
    <MarketplaceAuthContext.Provider
      value={{
        isAuthenticated,
        isLoading,
        showLoginModal,
        pendingAction,
        openLoginModal,
        closeLoginModal,
        requireAuth,
        executePendingAction,
      }}
    >
      {children}
    </MarketplaceAuthContext.Provider>
  );
};

export const useMarketplaceAuth = () => {
  const context = useContext(MarketplaceAuthContext);
  if (!context) {
    throw new Error("useMarketplaceAuth must be used within a MarketplaceAuthProvider");
  }
  return context;
};
