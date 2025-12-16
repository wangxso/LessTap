import React from 'react';
import ReactDOM from 'react-dom/client';
import '../index.css';
import { BookmarkProvider } from '../contexts/BookmarkContext';
import { CollectionProvider } from '../contexts/CollectionContext';
import { SettingsProvider } from '../contexts/SettingsContext';
import { ErrorBoundary, ToastProvider } from '../components';
import Popup from './Popup';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <ErrorBoundary>
      <ToastProvider>
        <SettingsProvider>
          <CollectionProvider>
            <BookmarkProvider>
              <Popup />
            </BookmarkProvider>
          </CollectionProvider>
        </SettingsProvider>
      </ToastProvider>
    </ErrorBoundary>
  </React.StrictMode>
);
