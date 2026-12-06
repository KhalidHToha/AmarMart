/**
 * Image URL Sanitization Utility
 *
 * Allows:
 * - Any valid https:// URL (for Unsplash, DummyJSON, PayPal, custom CDN, etc.)
 * - Safe raster data URLs: data:image/(png|jpeg|webp|gif);base64,...
 *
 * Blocks:
 * - javascript: URLs
 * - data:text/html, data:image/svg+xml, and other non-raster data URLs
 * - Invalid or malformed URLs
 */

const SAFE_RASTER_MIME_TYPES = ['image/png', 'image/jpeg', 'image/webp', 'image/gif'] as const;
type SafeRasterMimeType = (typeof SAFE_RASTER_MIME_TYPES)[number];

/**
 * Validates if a MIME type is a safe raster format
 */
function isSafeRasterMimeType(mimeType: string): mimeType is SafeRasterMimeType {
  return SAFE_RASTER_MIME_TYPES.includes(mimeType as SafeRasterMimeType);
}

/**
 * Parses and validates a data URL, returning the MIME type if valid and safe
 */
function parseDataUrl(dataUrl: string): { mimeType: string; base64: string } | null {
  const match = dataUrl.match(/^data:([a-zA-Z0-9+/.-]+);base64,(.+)$/);
  if (!match) return null;

  const [, mimeType, base64] = match;
  return { mimeType: mimeType.toLowerCase(), base64 };
}

/**
 * Validates a URL is a well-formed HTTPS URL
 */
function isValidHttpsUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

/**
 * Sanitizes an image URL, allowing only safe HTTPS URLs and safe raster data URLs.
 *
 * @param url - The image URL to sanitize
 * @returns The sanitized URL if valid, null if invalid/unsafe
 */
export function sanitizeImageUrl(url: string | null | undefined): string | null {
  if (!url || typeof url !== 'string') return null;

  const trimmed = url.trim();
  if (!trimmed) return null;

  // Block javascript: URLs immediately
  if (trimmed.toLowerCase().startsWith('javascript:')) {
    return null;
  }

  // Handle data URLs
  if (trimmed.startsWith('data:')) {
    const parsed = parseDataUrl(trimmed);
    if (!parsed) return null;

    const { mimeType } = parsed;
    // Only allow safe raster MIME types
    if (!isSafeRasterMimeType(mimeType)) {
      return null;
    }

    // Additional validation: ensure base64 is valid
    try {
      // This will throw if base64 is invalid
      atob(parsed.base64);
    } catch {
      return null;
    }

    return trimmed;
  }

  // Handle regular URLs - only allow HTTPS
  if (!isValidHttpsUrl(trimmed)) {
    return null;
  }

  return trimmed;
}

/**
 * Sanitizes an image URL with a fallback.
 * Returns the sanitized URL if valid, otherwise returns the fallback.
 */
export function sanitizeImageUrlWithFallback(
  url: string | null | undefined,
  fallback: string
): string {
  const sanitized = sanitizeImageUrl(url);
  return sanitized ?? fallback;
}

/**
 * Validates if a URL is a safe image URL (for pre-validation)
 */
export function isSafeImageUrl(url: string | null | undefined): boolean {
  return sanitizeImageUrl(url) !== null;
}