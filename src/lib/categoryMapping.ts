/**
 * Maps marketplace_categories.id (UUID) to business_segment (text name)
 * This is necessary because user preferences store category UUIDs,
 * but stores use business_segment text names.
 */

// Map of category UUID to business segment name
const CATEGORY_TO_SEGMENT: Record<string, string> = {
  "b444e52d-7b0e-48f3-aee4-9968a553c2de": "Restaurante",
  "d9ace2c5-3662-40ce-b5d3-8e9768f20b36": "Mercado",
  "bf2dcf49-2ba5-430b-a294-b43e8f8a3317": "Moda",
  "405bfbe2-3b65-439d-8ba5-52aeb0d3fc36": "Beleza",
  "5f48e08f-fe51-4b3f-b71d-1d4a44dd6bc6": "Serviços",
  "f809a60f-3aee-456d-865b-5b5d5ade3718": "Farmácia",
  "cafde6eb-6d6f-4d62-957e-867e6055947c": "Fitness",
  "67d63c99-2bf0-42da-94a1-d3298163efd4": "Pet",
  "5d80b5b6-f1b6-4966-a062-d1b984f60581": "Presentes",
  "271296f9-4ac5-4afa-bbb8-04d28e927ca8": "Livraria",
  "49516945-25ed-4114-ac3d-779227d994c3": "Automotivo",
  "9053c614-7380-4067-955c-812972165a18": "Casa",
  "7da53dd4-d515-468d-bb24-f775753758b4": "Pizzarias",
};

// Reverse map for segment to category ID
const SEGMENT_TO_CATEGORY: Record<string, string> = Object.fromEntries(
  Object.entries(CATEGORY_TO_SEGMENT).map(([id, segment]) => [segment, id])
);

/**
 * Convert an array of category IDs to their corresponding business segments
 */
export function mapCategoryIdsToSegments(categoryIds: string[]): string[] {
  return categoryIds
    .map((id) => CATEGORY_TO_SEGMENT[id])
    .filter((segment): segment is string => Boolean(segment));
}

/**
 * Convert a single category ID to its business segment
 */
export function getCategorySegment(categoryId: string): string | null {
  return CATEGORY_TO_SEGMENT[categoryId] || null;
}

/**
 * Convert a business segment to its category ID
 */
export function getSegmentCategoryId(segment: string): string | null {
  return SEGMENT_TO_CATEGORY[segment] || null;
}

/**
 * Check if a segment is in the user's preferred categories
 */
export function isPreferredSegment(
  segment: string | null | undefined,
  preferredCategoryIds: string[]
): boolean {
  if (!segment) return false;
  const preferredSegments = mapCategoryIdsToSegments(preferredCategoryIds);
  return preferredSegments.includes(segment);
}
