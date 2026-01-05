import React, { Component, ErrorInfo, ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
  errorInfo: ErrorInfo | null;
}

class GlobalErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, error: null, errorInfo: null };
  }

  static getDerivedStateFromError(error: Error): Partial<State> {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    // Ignorar erros de Service Worker - não são críticos para a aplicação
    if (error.message.includes('active worker') || 
        error.message.includes('claim clients') ||
        error.message.includes('ServiceWorker') ||
        error.name === 'InvalidStateError') {
      console.warn('[ErrorBoundary] Erro de Service Worker ignorado:', error.message);
      // Reset state para não mostrar tela de erro
      this.setState({ hasError: false, error: null, errorInfo: null });
      return;
    }

    // Log detailed error information
    console.error('[GLOBAL ERROR BOUNDARY] =====================================');
    console.error('[GLOBAL ERROR BOUNDARY] Erro capturado:', error.message);
    console.error('[GLOBAL ERROR BOUNDARY] Nome do erro:', error.name);
    console.error('[GLOBAL ERROR BOUNDARY] Stack trace:', error.stack);
    console.error('[GLOBAL ERROR BOUNDARY] Component stack:', errorInfo.componentStack);
    console.error('[GLOBAL ERROR BOUNDARY] =====================================');
    
    // Check if it's error #310
    if (error.message.includes('310') || error.message.includes('Rendered more hooks')) {
      console.error('[GLOBAL ERROR BOUNDARY] ERRO #310 DETECTADO!');
      console.error('[GLOBAL ERROR BOUNDARY] Este erro ocorre quando:');
      console.error('  1. Hooks são chamados condicionalmente (após if/return)');
      console.error('  2. setState é chamado com callback (padrão antigo)');
      console.error('  3. Número de hooks muda entre renders');
      console.error('[GLOBAL ERROR BOUNDARY] Componente problemático:', errorInfo.componentStack?.split('\n')[1]);
    }

    this.setState({ error, errorInfo });
  }

  handleReload = () => {
    // Clear all caches before reload
    if ('caches' in window) {
      caches.keys().then(names => {
        names.forEach(name => caches.delete(name));
      });
    }
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.getRegistrations().then(registrations => {
        registrations.forEach(reg => reg.unregister());
      });
    }
    localStorage.removeItem('html_cache_version');
    localStorage.removeItem('app_version');
    setTimeout(() => window.location.reload(), 100);
  };

  render() {
    if (this.state.hasError) {
      const isError310 = this.state.error?.message.includes('310') || 
                         this.state.error?.message.includes('Rendered more hooks');
      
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
              {isError310 ? '⚠️ Erro de Atualização Detectado' : '❌ Algo deu errado'}
            </h1>
            
            <p style={{ marginBottom: '20px', color: '#ccc', lineHeight: 1.6 }}>
              {isError310 
                ? 'Detectamos uma versão desatualizada do aplicativo em cache. Clique no botão abaixo para limpar o cache e recarregar.'
                : 'Ocorreu um erro inesperado. Por favor, tente recarregar a página.'
              }
            </p>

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
                marginBottom: '20px'
              }}
            >
              🔄 Limpar Cache e Recarregar
            </button>

            {process.env.NODE_ENV === 'development' && (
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
