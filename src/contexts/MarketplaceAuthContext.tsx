import React, { createContext, useContext, useState, useCallback, ReactNode } from "react";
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

export const MarketplaceAuthProvider = ({ children }: MarketplaceAuthProviderProps) => {
  const { isAuthenticated, isLoading } = useUnifiedAuth();
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [pendingAction, setPendingAction] = useState<(() => void) | null>(null);

  const openLoginModal = useCallback((action?: () => void) => {
    if (action) {
      setPendingAction(() => action);
    }
    setShowLoginModal(true);
  }, []);

  const closeLoginModal = useCallback(() => {
    setShowLoginModal(false);
    setPendingAction(null);
  }, []);

  const requireAuth = useCallback((action: () => void) => {
    if (isAuthenticated) {
      action();
    } else {
      openLoginModal(action);
    }
  }, [isAuthenticated, openLoginModal]);

  const executePendingAction = useCallback(() => {
    if (pendingAction) {
      pendingAction();
      setPendingAction(null);
      setShowLoginModal(false);
    }
  }, [pendingAction]);

  // Auto-execute pending action after authentication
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
