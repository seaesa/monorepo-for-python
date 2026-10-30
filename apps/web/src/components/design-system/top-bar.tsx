import type { ReactNode } from 'react';

/** The signed-in header: a ruled bar with its items spread across the page column. */
export function TopBar({ children }: { children: ReactNode }) {
  return (
    <header className="border-b">
      <div className="mx-auto flex h-14 max-w-3xl items-center justify-between px-4">
        {children}
      </div>
    </header>
  );
}
