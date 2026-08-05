import { useEffect, useState } from "react";
import { Navigate, Link, useLocation } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { AlertCircle, Ban, Store, User } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { fetchAccountStatus } from "@/lib/accountStatus";

interface ProtectedRouteProps {
  children: React.ReactNode;
  requiredRole?: "admin" | "customer";
}

export const ProtectedRoute = ({ 
  children, 
  requiredRole = "admin" 
}: ProtectedRouteProps) => {
  const location = useLocation();
  const [userId, setUserId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUserId(session?.user?.id || null);
      setIsLoading(false);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_OUT') {
        setUserId(null);
        setIsLoading(false);
      } else {
        setUserId(session?.user?.id || null);
        setIsLoading(false);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  // Check account status (role + blocked/suspended enforcement)
  const { data: status, isLoading: isLoadingRole } = useQuery({
    queryKey: ["account-status", userId, requiredRole],
    queryFn: async () => {
      if (!userId) return null;
      return fetchAccountStatus(userId, requiredRole);
    },
    enabled: !!userId,
    retry: 2,
    staleTime: 30_000,
  });

  if (isLoading || isLoadingRole) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-pulse text-muted-foreground">Carregando...</div>
      </div>
    );
  }

  if (!userId) {
    const currentPath = encodeURIComponent(location.pathname + location.search);
    const authUrl = requiredRole === "customer" 
      ? `/cliente/auth?redirect=${currentPath}` 
      : `/para-empresas/auth?redirect=${currentPath}`;
    return <Navigate to={authUrl} replace />;
  }

  // Blocked store / suspended account: hard stop and end the session
  if (status && !status.allowed && (status.reason === "store-blocked" || status.reason === "user-suspended")) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <div className="max-w-md w-full space-y-4">
          <Alert variant="destructive">
            <Ban className="h-4 w-4" />
            <AlertTitle>Conta suspensa</AlertTitle>
            <AlertDescription>
              {status.reason === "store-blocked"
                ? "O acesso da sua loja foi bloqueado pela administração da plataforma. Entre em contato com o suporte para regularizar a situação."
                : "Sua conta foi suspensa pela administração da plataforma. Entre em contato com o suporte para mais informações."}
            </AlertDescription>
          </Alert>

          <div className="flex flex-col gap-2">
            <a
              href="https://wa.me/5575992794737?text=Olá! Minha conta na Vitrine Digital está bloqueada e gostaria de regularizar."
              target="_blank"
              rel="noopener noreferrer"
            >
              <Button className="w-full gap-2">Falar com o suporte</Button>
            </a>
            <Button
              variant="outline"
              onClick={async () => {
                await supabase.auth.signOut();
                window.location.href = "/";
              }}
            >
              Sair
            </Button>
          </div>
        </div>
      </div>
    );
  }

  // Show feedback instead of silent redirect when user lacks required role
  if (status && !status.allowed) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <div className="max-w-md w-full space-y-4">
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertTitle>Acesso Negado</AlertTitle>
            <AlertDescription>
              {requiredRole === "customer" 
                ? "Você precisa criar um perfil de comprador para acessar esta área."
                : "Você não tem uma loja cadastrada para acessar esta área."}
            </AlertDescription>
          </Alert>


          <div className="flex flex-col gap-2">
            {requiredRole === "customer" ? (
              <>
                <Button asChild>
                  <Link to={`/cliente/auth?tab=signup&redirect=${encodeURIComponent(location.pathname)}`}>
                    <User className="mr-2 h-4 w-4" />
                    Criar Perfil de Comprador
                  </Link>
                </Button>
                <Button variant="outline" asChild>
                  <Link to="/admin">
                    <Store className="mr-2 h-4 w-4" />
                    Ir para Painel da Loja
                  </Link>
                </Button>
              </>
            ) : (
              <>
                <a href="https://wa.me/5575992794737?text=Olá! Tenho interesse em cadastrar minha empresa na Vitrine Digital. Gostaria de saber mais! 😊" target="_blank" rel="noopener noreferrer">
                  <Button className="w-full gap-2">
                    <Store className="h-4 w-4" />
                    Cadastrar via WhatsApp
                  </Button>
                </a>
                <Button variant="outline" asChild>
                  <Link to="/">Voltar ao Marketplace</Link>
                </Button>
              </>
            )}
          </div>
        </div>
      </div>
    );
  }

  return <>{children}</>;
};
