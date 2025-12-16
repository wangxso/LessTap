import { describe, it, expect } from 'vitest';
import * as fc from 'fast-check';
import { isValidURL } from './validation';

describe('URL Validation', () => {
  // Feature: bookmark-tab-manager, Property 1: URL validation before storage
  // Validates: Requirements 1.2, 5.3
  it('should only accept valid http/https URLs and reject invalid ones', () => {
    fc.assert(
      fc.property(
        fc.oneof(
          // Valid URLs
          fc.webUrl({ validSchemes: ['http', 'https'] }),
          // Invalid URLs - random strings
          fc.string(),
          // Invalid URLs - empty strings
          fc.constant(''),
          // Invalid URLs - other protocols
          fc.oneof(
            fc.constant('ftp://example.com'),
            fc.constant('file:///path/to/file'),
            fc.constant('javascript:alert(1)'),
            fc.constant('data:text/html,<script>alert(1)</script>')
          ),
          // Invalid URLs - malformed
          fc.oneof(
            fc.constant('not a url'),
            fc.constant('http://'),
            fc.constant('https://'),
            fc.constant('://example.com')
          )
        ),
        (url) => {
          const result = isValidURL(url);
          
          // If the result is true, verify it's actually a valid http/https URL
          if (result) {
            try {
              const urlObj = new URL(url);
              expect(['http:', 'https:']).toContain(urlObj.protocol);
            } catch {
              // If URL constructor throws, isValidURL should have returned false
              expect(result).toBe(false);
            }
          }
          
          // If it's a valid http/https URL, isValidURL should return true
          try {
            const urlObj = new URL(url);
            if (urlObj.protocol === 'http:' || urlObj.protocol === 'https:') {
              expect(result).toBe(true);
            } else {
              expect(result).toBe(false);
            }
          } catch {
            // If URL constructor throws, it's invalid
            expect(result).toBe(false);
          }
        }
      ),
      { numRuns: 100 }
    );
  });

  // Additional specific test cases for clarity
  it('should accept valid http URLs', () => {
    expect(isValidURL('http://example.com')).toBe(true);
    expect(isValidURL('http://www.example.com/path?query=value')).toBe(true);
  });

  it('should accept valid https URLs', () => {
    expect(isValidURL('https://example.com')).toBe(true);
    expect(isValidURL('https://www.example.com/path?query=value')).toBe(true);
  });

  it('should reject invalid URLs', () => {
    expect(isValidURL('')).toBe(false);
    expect(isValidURL('not a url')).toBe(false);
    expect(isValidURL('ftp://example.com')).toBe(false);
    expect(isValidURL('javascript:alert(1)')).toBe(false);
  });

  it('should reject non-string inputs', () => {
    expect(isValidURL(null as any)).toBe(false);
    expect(isValidURL(undefined as any)).toBe(false);
    expect(isValidURL(123 as any)).toBe(false);
  });
});
