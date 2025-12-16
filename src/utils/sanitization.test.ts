import { describe, it, expect } from 'vitest';
import * as fc from 'fast-check';
import { sanitizeInput, sanitizeHTML } from './sanitization';

describe('XSS Sanitization', () => {
  // Feature: bookmark-tab-manager, Property 27: XSS input sanitization
  // Validates: Requirements 10.5
  it('should remove or escape dangerous HTML/script tags from any input', () => {
    fc.assert(
      fc.property(
        fc.oneof(
          // Regular strings
          fc.string(),
          // Strings with HTML tags
          fc.string().map(s => `<div>${s}</div>`),
          // Strings with script tags
          fc.string().map(s => `<script>${s}</script>`),
          fc.constant('<script>alert("XSS")</script>'),
          fc.constant('<img src=x onerror="alert(1)">'),
          // Strings with event handlers
          fc.string().map(s => `<div onclick="${s}">test</div>`),
          fc.constant('<a href="javascript:alert(1)">click</a>'),
          // Mixed content
          fc.string().map(s => `Normal text <script>alert(1)</script> ${s}`)
        ),
        (input) => {
          const sanitized = sanitizeInput(input);
          
          // The sanitized output should not contain executable script tags
          // sanitizeInput escapes everything, so no HTML tags should be executable
          expect(sanitized).not.toMatch(/<script[^>]*>.*<\/script>/i);
          
          // If input contains <, it should be escaped to &lt;
          if (input.includes('<')) {
            expect(sanitized).toContain('&lt;');
          }
          
          // If input contains >, it should be escaped to &gt;
          if (input.includes('>')) {
            expect(sanitized).toContain('&gt;');
          }
        }
      ),
      { numRuns: 100 }
    );
  });

  it('should escape HTML entities in sanitizeInput', () => {
    expect(sanitizeInput('<script>alert(1)</script>')).toBe('&lt;script&gt;alert(1)&lt;/script&gt;');
    expect(sanitizeInput('<div>test</div>')).toBe('&lt;div&gt;test&lt;/div&gt;');
    expect(sanitizeInput('Normal text')).toBe('Normal text');
  });

  it('should handle empty and null inputs', () => {
    expect(sanitizeInput('')).toBe('');
    expect(sanitizeInput(null as any)).toBe('');
    expect(sanitizeInput(undefined as any)).toBe('');
  });

  // Feature: bookmark-tab-manager, Property 27: XSS input sanitization (HTML variant)
  // Validates: Requirements 10.5
  it('should remove dangerous tags and attributes from HTML while preserving safe content', () => {
    fc.assert(
      fc.property(
        fc.oneof(
          // HTML with script tags
          fc.string().map(s => `<div>${s}</div><script>alert(1)</script>`),
          fc.constant('<p>Safe text</p><script>alert("XSS")</script>'),
          // HTML with event handlers
          fc.string().map(s => `<div onclick="alert(1)">${s}</div>`),
          fc.constant('<img src="image.jpg" onerror="alert(1)">'),
          // HTML with javascript: protocol
          fc.string().map(s => `<a href="javascript:alert(1)">${s}</a>`),
          // Mixed safe and dangerous content
          fc.string().map(s => `<p>${s}</p><script>bad()</script><div>more text</div>`)
        ),
        (html) => {
          const sanitized = sanitizeHTML(html);
          
          // Should not contain script tags
          expect(sanitized).not.toMatch(/<script[^>]*>.*<\/script>/i);
          
          // Should not contain event handler attributes
          expect(sanitized).not.toMatch(/\son\w+\s*=/i);
          
          // Should not contain javascript: protocol
          expect(sanitized).not.toMatch(/javascript:/i);
        }
      ),
      { numRuns: 100 }
    );
  });

  it('should remove script tags from HTML', () => {
    expect(sanitizeHTML('<p>Safe</p><script>alert(1)</script>')).not.toContain('<script');
    expect(sanitizeHTML('<script>alert(1)</script><div>Content</div>')).toContain('<div>Content</div>');
  });

  it('should remove event handlers from HTML', () => {
    const result = sanitizeHTML('<div onclick="alert(1)">Click me</div>');
    expect(result).not.toMatch(/onclick/i);
    expect(result).toContain('Click me');
  });

  it('should remove javascript: protocol from links', () => {
    const result = sanitizeHTML('<a href="javascript:alert(1)">Link</a>');
    expect(result).not.toContain('javascript:');
    expect(result).toContain('href="#"');
  });
});
