import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface AwesomeApiResponse {
  cep: string;
  address_type: string;
  address_name: string;
  address: string;
  state: string;
  district: string;
  lat: string;
  lng: string;
  city: string;
  city_ibge: string;
  ddd: string;
}

/**
 * Geocode a CEP using AwesomeAPI
 */
async function geocodeCep(cep: string): Promise<{ lat: number; lng: number } | null> {
  const normalizedCep = cep.replace(/\D/g, "").slice(0, 8);
  
  if (normalizedCep.length !== 8) {
    console.log(`[geocode-store] Invalid CEP format: ${cep}`);
    return null;
  }
  
  try {
    const response = await fetch(`https://cep.awesomeapi.com.br/json/${normalizedCep}`, {
      method: "GET",
      headers: { "Accept": "application/json" },
    });
    
    if (!response.ok) {
      if (response.status === 404) {
        console.log(`[geocode-store] CEP not found: ${normalizedCep}`);
        return null;
      }
      throw new Error(`HTTP ${response.status}`);
    }
    
    const data: AwesomeApiResponse = await response.json();
    
    const lat = parseFloat(data.lat);
    const lng = parseFloat(data.lng);
    
    if (isNaN(lat) || isNaN(lng)) {
      console.log(`[geocode-store] Invalid coordinates for CEP: ${normalizedCep}`);
      return null;
    }
    
    console.log(`[geocode-store] Geocoded ${normalizedCep} -> (${lat}, ${lng})`);
    return { lat, lng };
  } catch (error) {
    console.error(`[geocode-store] Error geocoding CEP ${normalizedCep}:`, error);
    return null;
  }
}

/**
 * Sleep for a given number of milliseconds
 */
function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

serve(async (req) => {
  // Handle CORS preflight
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    
    const supabase = createClient(supabaseUrl, supabaseServiceKey);
    
    const { action, store_id, zip_code } = await req.json();
    
    // Action 1: Geocode a single store
    if (action === "geocode_single" && store_id) {
      console.log(`[geocode-store] Geocoding single store: ${store_id}`);
      
      // Fetch store's CEP if not provided
      let cep = zip_code;
      if (!cep) {
        const { data: store, error } = await supabase
          .from("stores")
          .select("zip_code")
          .eq("id", store_id)
          .single();
        
        if (error || !store?.zip_code) {
          return new Response(
            JSON.stringify({ error: "Store not found or no ZIP code", success: false }),
            { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } }
          );
        }
        cep = store.zip_code;
      }
      
      // Geocode the CEP
      const coords = await geocodeCep(cep);
      
      if (!coords) {
        return new Response(
          JSON.stringify({ error: "Could not geocode CEP", success: false }),
          { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      
      // Update store with coordinates
      const { error: updateError } = await supabase
        .from("stores")
        .update({ latitude: coords.lat, longitude: coords.lng })
        .eq("id", store_id);
      
      if (updateError) {
        console.error(`[geocode-store] Error updating store:`, updateError);
        return new Response(
          JSON.stringify({ error: "Failed to update store", success: false }),
          { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      
      return new Response(
        JSON.stringify({ 
          success: true, 
          store_id, 
          latitude: coords.lat, 
          longitude: coords.lng 
        }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }
    
    // Action 2: Batch geocode all stores without coordinates
    if (action === "geocode_batch") {
      console.log(`[geocode-store] Starting batch geocoding...`);
      
      // Fetch all stores with CEP but without coordinates
      const { data: stores, error: fetchError } = await supabase
        .from("stores")
        .select("id, zip_code, name")
        .not("zip_code", "is", null)
        .or("latitude.is.null,longitude.is.null")
        .limit(100); // Process up to 100 at a time
      
      if (fetchError) {
        console.error(`[geocode-store] Error fetching stores:`, fetchError);
        return new Response(
          JSON.stringify({ error: "Failed to fetch stores", success: false }),
          { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      
      if (!stores || stores.length === 0) {
        return new Response(
          JSON.stringify({ 
            success: true, 
            message: "No stores to geocode", 
            processed: 0, 
            failed: 0 
          }),
          { headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      
      console.log(`[geocode-store] Found ${stores.length} stores to geocode`);
      
      let processed = 0;
      let failed = 0;
      const results: { id: string; name: string; success: boolean; error?: string }[] = [];
      
      for (const store of stores) {
        if (!store.zip_code) {
          failed++;
          results.push({ id: store.id, name: store.name, success: false, error: "No ZIP code" });
          continue;
        }
        
        // Rate limiting: wait 500ms between requests to respect AwesomeAPI limits
        if (processed > 0) {
          await sleep(500);
        }
        
        const coords = await geocodeCep(store.zip_code);
        
        if (!coords) {
          failed++;
          results.push({ id: store.id, name: store.name, success: false, error: "Geocoding failed" });
          continue;
        }
        
        const { error: updateError } = await supabase
          .from("stores")
          .update({ latitude: coords.lat, longitude: coords.lng })
          .eq("id", store.id);
        
        if (updateError) {
          failed++;
          results.push({ id: store.id, name: store.name, success: false, error: "Update failed" });
          continue;
        }
        
        processed++;
        results.push({ id: store.id, name: store.name, success: true });
        console.log(`[geocode-store] Processed ${store.name}: (${coords.lat}, ${coords.lng})`);
      }
      
      console.log(`[geocode-store] Batch complete. Processed: ${processed}, Failed: ${failed}`);
      
      return new Response(
        JSON.stringify({ 
          success: true, 
          processed, 
          failed, 
          total: stores.length,
          results 
        }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }
    
    return new Response(
      JSON.stringify({ error: "Invalid action. Use 'geocode_single' or 'geocode_batch'" }),
      { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
    
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    console.error("[geocode-store] Unexpected error:", error);
    return new Response(
      JSON.stringify({ error: errorMessage, success: false }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
