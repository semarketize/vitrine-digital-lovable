import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

/**
 * Sleep for a given number of milliseconds
 */
function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Try AwesomeAPI first
 */
async function tryAwesomeApi(cep: string): Promise<{ lat: number; lng: number } | null> {
  try {
    const response = await fetch(`https://cep.awesomeapi.com.br/json/${cep}`, {
      method: "GET",
      headers: { "Accept": "application/json" },
    });
    
    if (response.status === 429 || !response.ok) {
      return null;
    }
    
    const data = await response.json();
    const lat = parseFloat(data.lat);
    const lng = parseFloat(data.lng);
    
    if (!isNaN(lat) && !isNaN(lng)) {
      console.log(`[geocode-store] AwesomeAPI success: ${cep} -> (${lat}, ${lng})`);
      return { lat, lng };
    }
  } catch (error) {
    console.log(`[geocode-store] AwesomeAPI failed for ${cep}:`, error);
  }
  return null;
}

/**
 * Fallback: Use ViaCEP to get address, then Nominatim for coordinates
 */
async function tryViaCepWithNominatim(cep: string): Promise<{ lat: number; lng: number } | null> {
  try {
    // Step 1: Get address from ViaCEP
    console.log(`[geocode-store] Trying ViaCEP for ${cep}...`);
    const viaCepResponse = await fetch(`https://viacep.com.br/ws/${cep}/json/`);
    
    if (!viaCepResponse.ok) {
      console.log(`[geocode-store] ViaCEP failed: HTTP ${viaCepResponse.status}`);
      return null;
    }
    
    const viaCepData = await viaCepResponse.json();
    
    if (viaCepData.erro) {
      console.log(`[geocode-store] ViaCEP: CEP not found`);
      return null;
    }
    
    const { logradouro, bairro, localidade, uf } = viaCepData;
    
    // Build search query for Nominatim
    const searchParts = [bairro, localidade, uf, "Brasil"].filter(Boolean);
    const searchQuery = searchParts.join(", ");
    
    console.log(`[geocode-store] Searching Nominatim for: "${searchQuery}"`);
    
    // Step 2: Geocode with Nominatim (free, no rate limit issues for low volume)
    await sleep(1000); // Be polite to Nominatim
    
    const nominatimResponse = await fetch(
      `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(searchQuery)}&format=json&limit=1&countrycodes=br`,
      {
        headers: {
          "User-Agent": "VitrineDigital/1.0 (https://vitrinedigital.app)",
          "Accept": "application/json",
        },
      }
    );
    
    if (!nominatimResponse.ok) {
      console.log(`[geocode-store] Nominatim failed: HTTP ${nominatimResponse.status}`);
      return null;
    }
    
    const nominatimData = await nominatimResponse.json();
    
    if (!nominatimData || nominatimData.length === 0) {
      console.log(`[geocode-store] Nominatim: No results for "${searchQuery}"`);
      return null;
    }
    
    const lat = parseFloat(nominatimData[0].lat);
    const lng = parseFloat(nominatimData[0].lon);
    
    if (!isNaN(lat) && !isNaN(lng)) {
      console.log(`[geocode-store] ViaCEP+Nominatim success: ${cep} -> (${lat}, ${lng})`);
      return { lat, lng };
    }
  } catch (error) {
    console.error(`[geocode-store] ViaCEP+Nominatim failed for ${cep}:`, error);
  }
  return null;
}

/**
 * Geocode a CEP using multiple providers with fallback
 */
async function geocodeCep(cep: string): Promise<{ lat: number; lng: number } | null> {
  const normalizedCep = cep.replace(/\D/g, "").slice(0, 8);
  
  if (normalizedCep.length !== 8) {
    console.log(`[geocode-store] Invalid CEP format: ${cep}`);
    return null;
  }
  
  console.log(`[geocode-store] Geocoding CEP: ${normalizedCep}`);
  
  // Try AwesomeAPI first (has coordinates directly)
  let result = await tryAwesomeApi(normalizedCep);
  if (result) return result;
  
  // Wait before trying fallback
  await sleep(500);
  
  // Fallback to ViaCEP + Nominatim
  result = await tryViaCepWithNominatim(normalizedCep);
  if (result) return result;
  
  console.log(`[geocode-store] ❌ All providers failed for CEP ${normalizedCep}`);
  return null;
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
      
      let cep = zip_code;
      if (!cep) {
        const { data: store, error } = await supabase
          .from("stores")
          .select("zip_code, name")
          .eq("id", store_id)
          .single();
        
        if (error || !store?.zip_code) {
          return new Response(
            JSON.stringify({ error: "Store not found or no ZIP code", success: false }),
            { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } }
          );
        }
        cep = store.zip_code;
        console.log(`[geocode-store] Store "${store.name}" has CEP: ${cep}`);
      }
      
      const coords = await geocodeCep(cep);
      
      if (!coords) {
        return new Response(
          JSON.stringify({ error: "Could not geocode CEP", success: false }),
          { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      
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
        JSON.stringify({ success: true, store_id, latitude: coords.lat, longitude: coords.lng }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }
    
    // Action 2: Batch geocode all stores without coordinates
    if (action === "geocode_batch") {
      console.log(`[geocode-store] 🚀 Starting batch geocoding...`);
      
      const { data: stores, error: fetchError } = await supabase
        .from("stores")
        .select("id, zip_code, name")
        .not("zip_code", "is", null)
        .or("latitude.is.null,longitude.is.null")
        .limit(20);
      
      if (fetchError) {
        console.error(`[geocode-store] Error fetching stores:`, fetchError);
        return new Response(
          JSON.stringify({ error: "Failed to fetch stores", success: false }),
          { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      
      if (!stores || stores.length === 0) {
        return new Response(
          JSON.stringify({ success: true, message: "No stores to geocode", processed: 0, failed: 0 }),
          { headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      
      console.log(`[geocode-store] Found ${stores.length} stores to geocode`);
      
      let processed = 0;
      let failed = 0;
      const results: { id: string; name: string; success: boolean; error?: string; coords?: { lat: number; lng: number } }[] = [];
      
      for (const store of stores) {
        console.log(`[geocode-store] Processing: "${store.name}" (${store.zip_code})`);
        
        if (!store.zip_code) {
          failed++;
          results.push({ id: store.id, name: store.name, success: false, error: "No ZIP code" });
          continue;
        }
        
        // Wait between stores to be polite to APIs
        if (processed > 0 || failed > 0) {
          await sleep(2000);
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
        results.push({ id: store.id, name: store.name, success: true, coords });
        console.log(`[geocode-store] ✅ Updated "${store.name}": (${coords.lat}, ${coords.lng})`);
      }
      
      console.log(`[geocode-store] 🏁 Batch complete. Processed: ${processed}, Failed: ${failed}`);
      
      return new Response(
        JSON.stringify({ success: true, processed, failed, total: stores.length, results }),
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
