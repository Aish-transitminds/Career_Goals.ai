/**
 * AbroadPath AI - Application Layout Wrapper
 * File: src/components/common/AppLayout.tsx
 */

import React from 'react';
import { Navbar } from './Navbar';
import { Footer } from './Footer';

interface AppLayoutProps {
  children: React.ReactNode;
}

export const AppLayout: React.FC<AppLayoutProps> = ({ children }) => {
  return (
    <div className="min-h-screen flex flex-col bg-canvas text-ink w-full max-w-full pb-[calc(4rem+env(safe-area-inset-bottom))] lg:pb-0">
      <Navbar />
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-10 min-w-0">
        {children}
      </main>
      <Footer />
    </div>
  );
};
