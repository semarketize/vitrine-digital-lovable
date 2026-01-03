import { useState, useEffect, useCallback, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { CartItem } from '@/contexts/CartContext';

interface ReservationResult {
  success: boolean;
  message: string;
  expiresAt?: Date;
}

interface UseStockReservationReturn {
  isReserving: boolean;
  reservationError: string | null;
  reservationExpiresAt: Date | null;
  timeRemaining: number | null;
  reserveStock: (items: CartItem[], storeId: string) => Promise<ReservationResult>;
  releaseReservation: (storeId?: string) => Promise<void>;
  completeReservation: (storeId: string) => Promise<void>;
  getSessionId: () => string;
}

// Reservation duration in minutes
const RESERVATION_MINUTES = 5;

// Get or create session ID
const getOrCreateSessionId = (): string => {
  let sessionId = sessionStorage.getItem('stock_session_id');
  if (!sessionId) {
    sessionId = `stock_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    sessionStorage.setItem('stock_session_id', sessionId);
  }
  return sessionId;
};

export const useStockReservation = (): UseStockReservationReturn => {
  const [isReserving, setIsReserving] = useState(false);
  const [reservationError, setReservationError] = useState<string | null>(null);
  const [reservationExpiresAt, setReservationExpiresAt] = useState<Date | null>(null);
  const [timeRemaining, setTimeRemaining] = useState<number | null>(null);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  // Update time remaining countdown
  useEffect(() => {
    if (!reservationExpiresAt) {
      setTimeRemaining(null);
      return;
    }

    const updateTimer = () => {
      const now = new Date();
      const remaining = Math.max(0, Math.floor((reservationExpiresAt.getTime() - now.getTime()) / 1000));
      setTimeRemaining(remaining);

      if (remaining <= 0) {
        setReservationExpiresAt(null);
        setReservationError('Atenção! Sua reserva expirou. Finalize sua compra agora para garantir seus produtos!');
      }
    };

    updateTimer();
    timerRef.current = setInterval(updateTimer, 1000);

    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    };
  }, [reservationExpiresAt]);

  const getSessionId = useCallback(() => {
    return getOrCreateSessionId();
  }, []);

  const reserveStock = useCallback(async (
    items: CartItem[],
    storeId: string
  ): Promise<ReservationResult> => {
    if (items.length === 0) {
      return { success: true, message: 'Carrinho vazio' };
    }

    setIsReserving(true);
    setReservationError(null);

    try {
      const sessionId = getOrCreateSessionId();
      
      // Helper to validate if variant_id is a valid UUID
      const isValidUUID = (id: string | null | undefined): boolean => {
        if (!id) return false;
        return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
      };
      
      // Prepare items for reservation - only send valid UUIDs for variant_id
      const itemsPayload = items.map(item => ({
        product_id: item.product.id,
        variant_id: isValidUUID(item.variant?.id) ? item.variant?.id : null,
        quantity: item.quantity
      }));

      // Call the reserve_stock function
      const { data, error } = await supabase.rpc('reserve_stock', {
        p_session_id: sessionId,
        p_store_id: storeId,
        p_items: itemsPayload,
        p_reservation_minutes: RESERVATION_MINUTES
      });

      if (error) throw error;

      // Check the result
      const result = data?.[0];
      
      if (!result?.success) {
        const errorMessage = result?.message || 'Erro ao reservar estoque';
        setReservationError(errorMessage);
        return { success: false, message: errorMessage };
      }

      // Set expiration time
      const expiresAt = new Date(Date.now() + RESERVATION_MINUTES * 60 * 1000);
      setReservationExpiresAt(expiresAt);

      return {
        success: true,
        message: result.message,
        expiresAt
      };

    } catch (error: any) {
      const message = error.message || 'Erro ao reservar estoque';
      setReservationError(message);
      return { success: false, message };
    } finally {
      setIsReserving(false);
    }
  }, []);

  const releaseReservation = useCallback(async (storeId?: string) => {
    try {
      const sessionId = getOrCreateSessionId();
      
      await supabase.rpc('release_stock_reservation', {
        p_session_id: sessionId,
        p_store_id: storeId || null
      });

      setReservationExpiresAt(null);
      setReservationError(null);
    } catch (error) {
      console.error('Error releasing reservation:', error);
    }
  }, []);

  const completeReservation = useCallback(async (storeId: string) => {
    try {
      const sessionId = getOrCreateSessionId();
      
      await supabase.rpc('complete_stock_reservation', {
        p_session_id: sessionId,
        p_store_id: storeId
      });

      setReservationExpiresAt(null);
      setReservationError(null);
    } catch (error) {
      console.error('Error completing reservation:', error);
    }
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    };
  }, []);

  return {
    isReserving,
    reservationError,
    reservationExpiresAt,
    timeRemaining,
    reserveStock,
    releaseReservation,
    completeReservation,
    getSessionId
  };
};
