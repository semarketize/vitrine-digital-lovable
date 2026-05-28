import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const ALLOWED_ORIGINS = [
  "https://vitrine-digital-lovable.lovable.app",
  "https://id-preview--46eb318c-b534-4257-8085-cbb88ea7eb4f.lovable.app",
];

function getCorsHeaders(req: Request) {
  const origin = req.headers.get("Origin") || "";
  const allowedOrigin = ALLOWED_ORIGINS.includes(origin) ? origin : "";
  return {
    "Access-Control-Allow-Origin": allowedOrigin,
    "Access-Control-Allow-Headers":
      "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
    "Vary": "Origin",
  };
}

// Security: Allowed buckets whitelist
const ALLOWED_BUCKETS = ['store-logos', 'store-banners', 'product-images', 'marketing-assets'];

// Security: Allowed file extensions
const ALLOWED_EXTENSIONS = ['jpg', 'jpeg', 'png', 'webp', 'gif'];

// Security: Maximum image size (10MB in base64 is ~13.3MB string)
const MAX_IMAGE_SIZE_BYTES = 10 * 1024 * 1024;

// Security: Maximum filename length
const MAX_FILENAME_LENGTH = 255;

/**
 * Validates file name format to prevent path traversal and injection attacks
 */
function validateFileName(fileName: string): { valid: boolean; error?: string } {
  if (!fileName || typeof fileName !== 'string') {
    return { valid: false, error: 'File name is required' };
  }

  if (fileName.length > MAX_FILENAME_LENGTH) {
    return { valid: false, error: `File name must be less than ${MAX_FILENAME_LENGTH} characters` };
  }

  // Security: Check for path traversal attempts
  if (fileName.includes('..') || fileName.includes('/') || fileName.includes('\\')) {
    return { valid: false, error: 'Invalid characters in file name' };
  }

  // Security: Validate file extension
  const extension = fileName.split('.').pop()?.toLowerCase();
  if (!extension || !ALLOWED_EXTENSIONS.includes(extension)) {
    return { valid: false, error: `Invalid file extension. Allowed: ${ALLOWED_EXTENSIONS.join(', ')}` };
  }

  // Security: Allow only alphanumeric, underscores, hyphens, and dots
  const safeNamePattern = /^[a-zA-Z0-9_-]+\.[a-zA-Z]+$/;
  if (!safeNamePattern.test(fileName)) {
    return { valid: false, error: 'File name contains invalid characters. Use only letters, numbers, underscores, and hyphens.' };
  }

  return { valid: true };
}

/**
 * Validates image data to prevent DoS and ensure valid content
 */
function validateImageData(imageData: unknown): { valid: boolean; error?: string } {
  if (!imageData || typeof imageData !== 'string') {
    return { valid: false, error: 'Image data is required and must be a string' };
  }

  // Security: Check size limit (base64 string length)
  // Base64 encoding increases size by ~33%, so check accordingly
  const estimatedBytes = (imageData.length * 3) / 4;
  if (estimatedBytes > MAX_IMAGE_SIZE_BYTES) {
    return { valid: false, error: `Image too large. Maximum size is ${MAX_IMAGE_SIZE_BYTES / (1024 * 1024)}MB` };
  }

  // Security: Validate base64 format
  const base64Pattern = /^[A-Za-z0-9+/]*={0,2}$/;
  if (!base64Pattern.test(imageData)) {
    return { valid: false, error: 'Invalid base64 image data' };
  }

  return { valid: true };
}

/**
 * Detects content type from base64 image data
 */
function detectContentType(imageData: string): string {
  // Check for common image magic bytes in base64
  if (imageData.startsWith('/9j/')) return 'image/jpeg';
  if (imageData.startsWith('iVBOR')) return 'image/png';
  if (imageData.startsWith('R0lGOD')) return 'image/gif';
  if (imageData.startsWith('UklGR')) return 'image/webp';
  
  // Default to jpeg if unknown
  return 'image/jpeg';
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: getCorsHeaders(req) });
  }

  try {
    // Security: Verify authentication header exists
    const authHeader = req.headers.get('authorization');
    if (!authHeader) {
      console.warn('Compress-image: Request without authorization header');
      return new Response(
        JSON.stringify({ error: 'Unauthorized' }),
        { status: 401, headers: { ...getCorsHeaders(req), 'Content-Type': 'application/json' } }
      );
    }

    let requestBody;
    try {
      requestBody = await req.json();
    } catch {
      console.warn('Compress-image: Invalid JSON in request body');
      return new Response(
        JSON.stringify({ error: 'Invalid JSON in request body' }),
        { status: 400, headers: { ...getCorsHeaders(req), 'Content-Type': 'application/json' } }
      );
    }

    const { image_data, file_name, bucket } = requestBody;
    
    // Security: Validate bucket against allowlist
    if (!bucket || typeof bucket !== 'string' || !ALLOWED_BUCKETS.includes(bucket)) {
      console.warn(`Compress-image: Invalid bucket attempted: ${bucket}`);
      return new Response(
        JSON.stringify({ error: 'Invalid or unauthorized bucket' }),
        { status: 400, headers: { ...getCorsHeaders(req), 'Content-Type': 'application/json' } }
      );
    }

    // Security: Validate file name
    const fileNameValidation = validateFileName(file_name);
    if (!fileNameValidation.valid) {
      console.warn(`Compress-image: Invalid file name: ${fileNameValidation.error}`);
      return new Response(
        JSON.stringify({ error: fileNameValidation.error }),
        { status: 400, headers: { ...getCorsHeaders(req), 'Content-Type': 'application/json' } }
      );
    }

    // Security: Validate image data
    const imageDataValidation = validateImageData(image_data);
    if (!imageDataValidation.valid) {
      console.warn(`Compress-image: Invalid image data: ${imageDataValidation.error}`);
      return new Response(
        JSON.stringify({ error: imageDataValidation.error }),
        { status: 400, headers: { ...getCorsHeaders(req), 'Content-Type': 'application/json' } }
      );
    }
    
    // Create Supabase client
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);
    
    // Security: Validate the JWT token
    const token = authHeader.replace('Bearer ', '');
    const { data: { user }, error: authError } = await supabase.auth.getUser(token);
    
    if (authError || !user) {
      console.warn('Compress-image: Invalid authentication token');
      return new Response(
        JSON.stringify({ error: 'Invalid authentication token' }),
        { status: 401, headers: { ...getCorsHeaders(req), 'Content-Type': 'application/json' } }
      );
    }

    // SECURITY: Per-bucket authorization. Service role bypasses storage RLS,
    // so we must enforce role/ownership checks here before uploading AND
    // scope the upload path to a prefix the caller actually owns.
    let uploadPath = file_name;
    if (bucket === 'marketing-assets') {
      const { data: isAdmin } = await supabase.rpc('has_role', {
        _user_id: user.id,
        _role: 'admin',
      });
      if (!isAdmin) {
        console.warn(`Compress-image: User ${user.id} attempted admin bucket upload`);
        return new Response(
          JSON.stringify({ error: 'Forbidden' }),
          { status: 403, headers: { ...getCorsHeaders(req), 'Content-Type': 'application/json' } }
        );
      }
    } else {
      // For store-logos, store-banners, product-images: require an owned store
      // and scope the destination path to `{store.id}/{file_name}` so a store
      // owner cannot overwrite another store's files via a chosen file_name.
      const { data: ownedStore } = await supabase
        .from('stores')
        .select('id')
        .eq('user_id', user.id)
        .maybeSingle();
      if (!ownedStore) {
        console.warn(`Compress-image: User ${user.id} has no store, denied bucket ${bucket}`);
        return new Response(
          JSON.stringify({ error: 'Forbidden' }),
          { status: 403, headers: { ...getCorsHeaders(req), 'Content-Type': 'application/json' } }
        );
      }
      uploadPath = `${ownedStore.id}/${file_name}`;
    }

    console.log(`Compress-image: Processing upload for user ${user.id}, bucket: ${bucket}, path: ${uploadPath}`);

    // Convert base64 to Uint8Array
    const imageBuffer = Uint8Array.from(atob(image_data), c => c.charCodeAt(0));

    // Detect content type from image data
    const contentType = detectContentType(image_data);

    const { data, error } = await supabase.storage
      .from(bucket)
      .upload(uploadPath, imageBuffer, {
        contentType,
        upsert: true,
      });

    if (error) {
      console.error('Compress-image: Storage upload error:', error);
      throw error;
    }

    const { data: urlData } = supabase.storage
      .from(bucket)
      .getPublicUrl(uploadPath);

    console.log(`Compress-image: Successfully uploaded ${uploadPath} to ${bucket}`);

    return new Response(
      JSON.stringify({ 
        success: true, 
        url: urlData.publicUrl,
      }),
      { headers: { ...getCorsHeaders(req), 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error('Compress-image: Unexpected error:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { status: 500, headers: { ...getCorsHeaders(req), 'Content-Type': 'application/json' } }
    );
  }
});