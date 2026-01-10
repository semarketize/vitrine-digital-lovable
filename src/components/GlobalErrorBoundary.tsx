import React, { Component, ErrorInfo, ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
  errorInfo: ErrorInfo | null;
  isRecovering: boolean;
}

// Helper to check if error is a chunk loading error
const isChunkLoadError = (error: Error): boolean => {
  return (
    error.message.includes('Loading chunk') ||
    error.message.includes('Failed to fetch dynamically') ||
    error.message.includes('Loading module') ||
    error.message.includes('Importing a module') ||
    error.message.includes('ChunkLoadError') ||
    error.message.includes('Unexpected token') ||
    error.name === 'ChunkLoadError'
  );
};

// Helper to clear all caches
const clearAllCachesAndReload = async () => {
  try {
    // Clear browser caches
    if ('caches' in window) {
      const keys = await caches.keys();
      await Promise.all(keys.map(k => caches.delete(k)));
    }
    
    // Unregister service workers
    if ('serviceWorker' in navigator) {
      const registrations = await navigator.serviceWorker.getRegistrations();
      await Promise.all(registrations.map(reg => reg.unregister()));
    }
    
    // Clear local storage version markers
    localStorage.removeItem('html_cache_version');
    localStorage.removeItem('app_version');
    
    // Small delay then reload
    setTimeout(() => {
      window.location.reload();
    }, 100);
  } catch (e) {
    // Fallback: just reload
    window.location.reload();
  }
};

class GlobalErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, error: null, errorInfo: null, isRecovering: false };
  }

  static getDerivedStateFromError(error: Error): Partial<State> {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    // Ignore Service Worker errors - not critical for application
    if (error.message.includes('active worker') || 
        error.message.includes('claim clients') ||
        error.message.includes('ServiceWorker') ||
        error.name === 'InvalidStateError') {
      console.warn('[ErrorBoundary] Service Worker error ignored:', error.message);
      this.setState({ hasError: false, error: null, errorInfo: null });
      return;
    }

    // ALWAYS save error to localStorage for debugging (even in production)
    try {
      localStorage.setItem('global_last_error', JSON.stringify({
        message: error.message,
        name: error.name,
        stack: error.stack?.substring(0, 800),
        componentStack: errorInfo.componentStack?.substring(0, 500),
        timestamp: new Date().toISOString(),
        url: window.location.href,
        userAgent: navigator.userAgent
      }));
    } catch (e) {
      // Ignore localStorage errors
    }

    // Handle chunk loading errors with automatic recovery
    if (isChunkLoadError(error)) {
      console.warn('[ErrorBoundary] Chunk loading error detected, attempting recovery...');
      this.setState({ isRecovering: true });
      
      // Auto-recover after 1 second
      setTimeout(() => {
        clearAllCachesAndReload();
      }, 1000);
      return;
    }

    // Log detailed error information (preserved even in production for ErrorBoundary)
    console.error('[GLOBAL ERROR BOUNDARY] =====================================');
    console.error('[GLOBAL ERROR BOUNDARY] Error caught:', error.message);
    console.error('[GLOBAL ERROR BOUNDARY] Error name:', error.name);
    console.error('[GLOBAL ERROR BOUNDARY] Stack trace:', error.stack);
    console.error('[GLOBAL ERROR BOUNDARY] Component stack:', errorInfo.componentStack);
    console.error('[GLOBAL ERROR BOUNDARY] =====================================');
    
    // Check if it's error #310
    if (error.message.includes('310') || error.message.includes('Rendered more hooks')) {
      console.error('[GLOBAL ERROR BOUNDARY] ERROR #310 DETECTED!');
      console.error('[GLOBAL ERROR BOUNDARY] This error occurs when:');
      console.error('  1. Hooks are called conditionally (after if/return)');
      console.error('  2. setState is called with callback (old pattern)');
      console.error('  3. Number of hooks changes between renders');
      console.error('[GLOBAL ERROR BOUNDARY] Problematic component:', errorInfo.componentStack?.split('\n')[1]);
    }

    this.setState({ error, errorInfo });
  }

  handleGoBack = () => {
    window.history.back();
  };

  handleGoHome = () => {
    window.location.href = '/';
  };

  handleReload = () => {
    clearAllCachesAndReload();
  };

  render() {
    // Show recovering state for chunk errors
    if (this.state.isRecovering) {
      return (
        <div style={{
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '20px',
          backgroundColor: '#f8fafc',
          color: '#334155'
        }}>
          <div style={{ textAlign: 'center' }}>
            <div style={{
              width: '48px',
              height: '48px',
              border: '4px solid #e2e8f0',
              borderTopColor: '#3b82f6',
              borderRadius: '50%',
              animation: 'spin 1s linear infinite',
              margin: '0 auto 16px'
            }} />
            <p style={{ fontSize: '16px' }}>Atualizando aplicação...</p>
            <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
          </div>
        </div>
      );
    }

    if (this.state.hasError) {
      const isError310 = this.state.error?.message.includes('310') || 
                         this.state.error?.message.includes('Rendered more hooks');
      const isChunkError = this.state.error && isChunkLoadError(this.state.error);
      
      return (
        <div style={{
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '20px',
          backgroundColor: '#1a1a2e',
          color: '#eee'
        }}>
          <div style={{
            maxWidth: '600px',
            textAlign: 'center',
            padding: '40px',
            borderRadius: '12px',
            backgroundColor: '#16213e',
            boxShadow: '0 4px 20px rgba(0,0,0,0.3)'
          }}>
            <h1 style={{ fontSize: '24px', marginBottom: '16px', color: '#e94560' }}>
              {isChunkError 
                ? '🔄 Atualização Necessária'
                : isError310 
                  ? '⚠️ Erro de Atualização Detectado' 
                  : '⚠️ Erro ao carregar'
              }
            </h1>
            
            <p style={{ marginBottom: '20px', color: '#ccc', lineHeight: 1.6 }}>
              {isChunkError
                ? 'Uma nova versão do aplicativo está disponível. Clique no botão abaixo para atualizar.'
                : isError310 
                  ? 'Detectamos uma versão desatualizada do aplicativo em cache. Clique no botão abaixo para limpar o cache e recarregar.'
                  : 'Ocorreu um erro inesperado. Tente uma das opções abaixo.'
              }
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginBottom: '20px' }}>
              <button
                onClick={this.handleReload}
                style={{
                  padding: '12px 32px',
                  fontSize: '16px',
                  fontWeight: 'bold',
                  color: '#fff',
                  backgroundColor: '#e94560',
                  border: 'none',
                  borderRadius: '8px',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px'
                }}
              >
                🔄 {isChunkError ? 'Atualizar Agora' : 'Limpar Cache e Recarregar'}
              </button>

              <button
                onClick={this.handleGoBack}
                style={{
                  padding: '12px 32px',
                  fontSize: '14px',
                  color: '#ccc',
                  backgroundColor: 'transparent',
                  border: '1px solid #444',
                  borderRadius: '8px',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px'
                }}
              >
                ← Voltar
              </button>

              <button
                onClick={this.handleGoHome}
                style={{
                  padding: '12px 32px',
                  fontSize: '14px',
                  color: '#888',
                  backgroundColor: 'transparent',
                  border: 'none',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px'
                }}
              >
                🏠 Ir para o início
              </button>
            </div>

            {import.meta.env.DEV && (
              <details style={{ textAlign: 'left', marginTop: '20px' }}>
                <summary style={{ cursor: 'pointer', color: '#888' }}>
                  Detalhes técnicos (dev only)
                </summary>
                <pre style={{
                  marginTop: '10px',
                  padding: '10px',
                  backgroundColor: '#0f0f23',
                  borderRadius: '4px',
                  fontSize: '11px',
                  overflow: 'auto',
                  maxHeight: '200px',
                  color: '#aaa'
                }}>
                  {this.state.error?.toString()}
                  {'\n\n'}
                  {this.state.errorInfo?.componentStack}
                </pre>
              </details>
            )}
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default GlobalErrorBoundary;
