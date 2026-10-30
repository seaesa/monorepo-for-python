import type { ReactNode } from 'react';

/** A full-height screen with one centered column on a muted ground; `corner` sits top right. */
export function CenteredScreen({ corner, children }: { corner?: ReactNode; children: ReactNode }) {
  return (
    <main className="relative flex min-h-svh items-center justify-center bg-muted/40 p-6">
      {corner ? <div className="absolute top-4 right-4">{corner}</div> : null}
      <div className="w-full max-w-sm">{children}</div>
    </main>
  );
}
