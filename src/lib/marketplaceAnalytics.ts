import { supabase } from "@/integrations/supabase/client";
import type { Json } from "@/integrations/supabase/types";

type MarketplaceEventType = 
  | 'marketplace_view'
  | 'link_click_whatsapp'
  | 'link_click_instagram'
  | 'link_click_facebook'
  | 'link_click_tiktok'
  | 'link_click_website'
  | 'link_click_maps'
  | 'highlight_click'
  | 'cta_scroll_to_form'
  | 'coupon_copied'
  | 'coupon_click_whatsapp'
  | 'coupon_click_store';

interface TrackEventParams {
  storeId: string;
  eventType: MarketplaceEventType;
  eventData?: Json;
}

// Generate or retrieve session ID
const getSessionId = (): string => {
  const key = 'marketplace_session_id';
  let sessionId = sessionStorage.getItem(key);
  if (!sessionId) {
    sessionId = crypto.randomUUID();
    sessionStorage.setItem(key, sessionId);
  }
  return sessionId;
};

export const trackMarketplaceEvent = async ({
  storeId,
  eventType,
  eventData = {},
}: TrackEventParams): Promise<void> => {
  // Don't attempt to insert if storeId is invalid
  if (!storeId || storeId === 'undefined' || storeId === 'null') {
    return;
  }
  
  try {
    const { error } = await supabase.from("store_analytics").insert([{
      store_id: storeId,
      event_type: eventType,
      event_data: eventData,
      session_id: getSessionId(),
      user_agent: navigator.userAgent,
    }]);
    
    if (error) {
      // Silently ignore foreign key violations (store doesn't exist)
      if (error.code === '23503') {
        return;
      }
      console.error("Failed to track marketplace event:", error);
    }
  } catch (error) {
    // Silent fail - analytics should not break user experience
    console.error("Failed to track marketplace event:", error);
  }
};
