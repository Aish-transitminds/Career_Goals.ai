/**
 * Footer with the data policy and privacy pledge
 * File: src/components/common/Footer.tsx
 */

import React from 'react';

export const Footer: React.FC = () => {
  return (
    <footer id="contact" className="mt-auto border-t border-line py-8">
      <div className="mx-auto max-w-6xl space-y-3 px-4 text-xs text-muted sm:px-6">
        <p className="max-w-3xl">
          Requirements we have not confirmed with a university are left out of your fit score. Always check deadlines,
          fees and entry requirements on the official site before you apply.
        </p>
        <p>© {new Date().getFullYear()} CareerGoals. Your profile is private and never shared.</p>
      </div>
    </footer>
  );
};
