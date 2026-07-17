'use client';

import { useEffect } from 'react';
import { ArrowRight } from '@/components/icons';

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}): React.ReactElement {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="grid min-h-dvh place-items-center px-6">
      <div className="max-w-md text-center">
        <p className="font-mono text-sm font-semibold uppercase tracking-widest text-danger">Error</p>
        <h1 className="mt-3 text-2xl font-semibold tracking-tight">Something went wrong</h1>
        <p className="mt-3 text-muted">
          An unexpected error occurred. You can try again, or head back home.
        </p>
        <button onClick={reset} className="btn-primary mt-8 inline-flex">
          Try again <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    </main>
  );
}
