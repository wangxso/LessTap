import { describe, it, expect } from 'vitest';

describe('Test Setup', () => {
  it('should have Chrome API mocked', () => {
    expect(chrome).toBeDefined();
    expect(chrome.storage).toBeDefined();
    expect(chrome.runtime).toBeDefined();
  });

  it('should run basic assertions', () => {
    expect(1 + 1).toBe(2);
  });
});
