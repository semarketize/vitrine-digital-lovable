import React, { Component, ErrorInfo, ReactNode } from "react";
import { AlertTriangle, RefreshCw, ArrowLeft, Home } from "lucide-react";
import { Button } from "@/components/ui/button";

interface Props {
  children: ReactNode;
  storeName?: string;
}

interface State {
  hasError: boolean;
  error: Error | null;
  errorInfo: ErrorInfo | null;
  isRecovering: boolean;
  retryKey: number;
}

export class StoreRouteBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = {
      hasError: false,
      error: null,
      errorInfo: null,
      isRecovering: false,
      retryKey: 0,
    };
  }

  static getDerivedStateFromError(error: Error): Partial<State> {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    // Check if it's a recoverable error - auto recover WITHOUT showing error screen
    if (this.isChunkLoadError(error) || this.isSuspenseError(error)) {
      console.warn("[StoreRouteBoundary] Recoverable error, auto-recovering:", error.message);
      this.handleAutoRecover();
      return;
    }

    // Log error for debugging (preserved even in production for ErrorBoundary)
    console.error("[StoreRouteBoundary] Error caught:", {
      message: error.message,
      stack: error.stack?.substring(0, 500),
      componentStack: errorInfo.componentStack?.substring(0, 300),
    });

    // Save to localStorage for debugging
    try {
      localStorage.setItem(
        "store_route_last_error",
        JSON.stringify({
          message: error.message,
          stack: error.stack?.substring(0, 500),
          componentStack: errorInfo.componentStack?.substring(0, 300),
          timestamp: new Date().toISOString(),
          url: window.location.href,
        })
      );
    } catch (e) {
      // Ignore localStorage errors
    }

    this.setState({ errorInfo });
  }

  isSuspenseError(error: Error): boolean {
    const message = error.message?.toLowerCase() || "";
    const name = error.name?.toLowerCase() || "";
    return (
      message.includes('suspense') ||
      message.includes('suspended') ||
      name.includes('suspense') ||
      // React internal suspense errors
      message.includes('a]') ||
      message.includes('loading') && message.includes('component')
    );
  }

  isChunkLoadError(error: Error): boolean {
    const message = error.message?.toLowerCase() || "";
    return (
      message.includes("loading chunk") ||
      message.includes("failed to fetch dynamically") ||
      message.includes("loading module") ||
      message.includes("importing a module") ||
      message.includes("failed to load") ||
      message.includes("dynamically imported module")
    );
  }

  handleAutoRecover = async () => {
    this.setState({ isRecovering: true });

    try {
      // Clear caches
      if ("caches" in window) {
        const keys = await caches.keys();
        await Promise.all(keys.map((k) => caches.delete(k)));
      }

      // Small delay then reload
      setTimeout(() => {
        window.location.reload();
      }, 500);
    } catch (e) {
      // If recovery fails, just reload
      window.location.reload();
    }
  };

  handleGoBack = () => {
    window.history.back();
  };

  handleGoHome = () => {
    // Simply reset error state and increment key to force re-render
    // React Router will show the correct route without page reload
    // This preserves cache and provides instant navigation
    this.setState({ 
      hasError: false, 
      error: null, 
      errorInfo: null, 
      retryKey: this.state.retryKey + 1 
    });
  };

  handleRetry = async () => {
    // Para erros de chunk, limpar cache e recarregar
    if (this.state.error && this.isChunkLoadError(this.state.error)) {
      this.handleAutoRecover();
      return;
    }
    
    // Para outros erros, tentar limpar cache do React Query
    try {
      // Clear React Query cache for store-related queries
      const queryClient = (window as any).__REACT_QUERY_CLIENT__;
      if (queryClient) {
        // Invalidate all queries instead of clearing to trigger refetch
        queryClient.invalidateQueries();
      }
    } catch (e) {
      // Silent fail - continue with retry
    }
    
    // Incrementar key para forçar re-mount completo dos children (refetch de dados)
    this.setState(prev => ({ 
      hasError: false, 
      error: null, 
      errorInfo: null,
      retryKey: prev.retryKey + 1 
    }));
  };

  handleReload = () => {
    window.location.reload();
  };

  render() {
    if (this.state.isRecovering) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-background">
          <div className="text-center p-6">
            <RefreshCw className="h-12 w-12 animate-spin text-primary mx-auto mb-4" />
            <p className="text-lg text-muted-foreground">Recuperando...</p>
          </div>
        </div>
      );
    }

    if (this.state.hasError) {
      const isChunkError = this.state.error && this.isChunkLoadError(this.state.error);

      return (
        <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 via-blue-50/30 to-indigo-50/20 dark:from-slate-900 dark:via-slate-800 dark:to-slate-900 p-4">
          <div className="max-w-md w-full bg-card rounded-2xl shadow-xl border border-border p-8 text-center">
            <div className="w-16 h-16 bg-amber-100 dark:bg-amber-900/30 rounded-full flex items-center justify-center mx-auto mb-6">
              <AlertTriangle className="h-8 w-8 text-amber-600 dark:text-amber-400" />
            </div>

            <h2 className="text-xl font-bold text-foreground mb-2">
              {isChunkError ? "Conexão instável" : "Erro ao carregar"}
            </h2>

            <p className="text-muted-foreground mb-6">
              {isChunkError
                ? "Houve um problema de conexão. Tente novamente."
                : "Não foi possível carregar esta página. Tente uma das opções abaixo."}
            </p>

            <div className="flex flex-col gap-3">
              <Button onClick={this.handleRetry} className="w-full">
                <RefreshCw className="h-4 w-4 mr-2" />
                Tentar novamente
              </Button>

              <Button variant="outline" onClick={this.handleGoBack} className="w-full">
                <ArrowLeft className="h-4 w-4 mr-2" />
                Voltar
              </Button>

              <Button variant="ghost" onClick={this.handleGoHome} className="w-full">
                <Home className="h-4 w-4 mr-2" />
                Ir para a loja
              </Button>
            </div>

            {process.env.NODE_ENV === "development" && this.state.error && (
              <details className="mt-6 text-left">
                <summary className="text-sm text-muted-foreground cursor-pointer">
                  Detalhes do erro
                </summary>
                <pre className="mt-2 p-3 bg-muted rounded text-xs overflow-auto max-h-40">
                  {this.state.error.message}
                  {"\n\n"}
                  {this.state.error.stack?.substring(0, 300)}
                </pre>
              </details>
            )}
          </div>
        </div>
      );
    }

    // Usar key para forçar re-mount quando retry (refaz todas as queries)
    return <div key={this.state.retryKey}>{this.props.children}</div>;
  }
}
