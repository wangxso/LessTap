/**
 * Sanitize user input to prevent XSS attacks
 * Removes or escapes dangerous HTML/script tags
 */
export function sanitizeInput(input: string): string {
  if (!input || typeof input !== 'string') {
    return '';
  }

  // Create a temporary div element to leverage browser's HTML parsing
  const temp = document.createElement('div');
  temp.textContent = input;
  
  // Get the text content which automatically escapes HTML entities
  return temp.innerHTML;
}

/**
 * Sanitize HTML content by removing script tags and dangerous attributes
 * More permissive than sanitizeInput, allows some HTML but removes dangerous parts
 */
export function sanitizeHTML(html: string): string {
  if (!html || typeof html !== 'string') {
    return '';
  }

  // Remove script tags and their content
  let sanitized = html.replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '');
  
  // Remove event handler attributes (onclick, onerror, etc.)
  sanitized = sanitized.replace(/\s*on\w+\s*=\s*["'][^"']*["']/gi, '');
  sanitized = sanitized.replace(/\s*on\w+\s*=\s*[^\s>]*/gi, '');
  
  // Remove javascript: protocol from href and src
  sanitized = sanitized.replace(/href\s*=\s*["']javascript:[^"']*["']/gi, 'href="#"');
  sanitized = sanitized.replace(/src\s*=\s*["']javascript:[^"']*["']/gi, 'src=""');
  
  return sanitized;
}
