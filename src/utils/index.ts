export { generateUUID } from './uuid';
export { isValidURL } from './validation';
export { sanitizeInput, sanitizeHTML } from './sanitization';
export { filterBookmarks, highlightMatches } from '../services/search-service';
export { 
  getFavicon, 
  getFaviconFromTab, 
  getChromeFaviconUrl, 
  getGoogleFaviconUrl,
  getDefaultFavicon,
  clearFaviconCache,
  isFaviconCached,
  getFaviconCacheSize
} from './favicon';
