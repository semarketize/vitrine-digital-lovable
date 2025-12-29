/**
 * Normalizes a URL by ensuring it has a protocol (https://)
 * This prevents URLs from being treated as relative paths
 */
export function normalizeUrl(url: string | null | undefined): string | null {
  if (!url || url.trim() === '') return null;
  
  const trimmed = url.trim();
  
  // Already has a protocol
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
    return trimmed;
  }
  
  // Handle tel: and mailto: protocols
  if (trimmed.startsWith('tel:') || trimmed.startsWith('mailto:')) {
    return trimmed;
  }
  
  // Add https:// by default
  return `https://${trimmed}`;
}

/**
 * Checks if a URL is valid and non-empty
 * Validates that the URL has a proper format
 */
export function isValidUrl(url: string | null | undefined): boolean {
  if (!url || url.trim() === '') return false;
  const trimmed = url.trim();
  
  // Check if it already has a valid protocol
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://') || 
      trimmed.startsWith('tel:') || trimmed.startsWith('mailto:')) {
    return true;
  }
  
  // Check if it has a basic domain pattern (word.word)
  return /^[\w-]+(\.[\w-]+)+/.test(trimmed);
}
