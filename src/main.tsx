import { Component, StrictMode, type ErrorInfo, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter } from 'react-router-dom';
import { SessionProvider } from './lib/auth';
import { hasSupabaseEnv } from './lib/supabase';
import { App } from './App';
import { registerSW } from './lib/pwa';
import './index.css';

registerSW();

const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: 1, refetchOnWindowFocus: false } },
});

function MissingEnvScreen() {
  return (
    <div className="app">
      <main className="main" style={{ display: 'grid', placeItems: 'center', minHeight: '100dvh' }}>
        <section className="panel" style={{ maxWidth: 760 }}>
          <h1 style={{ marginTop: 0 }}>Supabase configuration is missing</h1>
          <p>
            Create a <code>.env</code> file in the project root and add the required values:
          </p>
          <pre style={{ overflowX: 'auto' }}>
{`VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key`}
          </pre>
          <p style={{ marginBottom: 0 }}>
            After saving the file, restart the dev server.
          </p>
        </section>
      </main>
    </div>
  );
}

class RootErrorBoundary extends Component<{ children: ReactNode }, { hasError: boolean; message: string }> {
  state = { hasError: false, message: '' };

  static getDerivedStateFromError(error: unknown) {
    return { hasError: true, message: error instanceof Error ? error.message : 'Unknown error' };
  }

  componentDidCatch(error: unknown, info: ErrorInfo) {
    console.error('Unhandled app error:', error, info);
  }

  render() {
    if (!this.state.hasError) return this.props.children;
    return (
      <div className="app">
        <main className="main" style={{ display: 'grid', placeItems: 'center', minHeight: '100dvh' }}>
          <section className="panel" style={{ maxWidth: 760 }}>
            <h1 style={{ marginTop: 0 }}>Something went wrong</h1>
            <p>The app hit an unexpected runtime error and was safely recovered.</p>
            <p style={{ marginBottom: 0 }}>Error: <code>{this.state.message}</code></p>
          </section>
        </main>
      </div>
    );
  }
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <RootErrorBoundary>
      {hasSupabaseEnv ? (
        <QueryClientProvider client={queryClient}>
          <SessionProvider>
            <BrowserRouter>
              <App />
            </BrowserRouter>
          </SessionProvider>
        </QueryClientProvider>
      ) : (
        <MissingEnvScreen />
      )}
    </RootErrorBoundary>
  </StrictMode>,
);
