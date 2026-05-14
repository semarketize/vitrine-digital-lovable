import { useEffect, useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useQuery } from "@tanstack/react-query";
import { Shield, AlertTriangle } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";

interface SuperAdminRouteProps {
  children: React.ReactNode;
}

export const SuperAdminRoute = ({ children }: SuperAdminRouteProps) => {
  const navigate = useNavigate();
  const [userId, setUserId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUserId(session?.user?.id || null);
      setIsLoading(false);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUserId(session?.user?.id || null);
      setIsLoading(false);
    });

    return () => subscription.unsubscribe();
  }, []);

  // Check if user has admin role
  const { data: isAdmin, isLoading: isLoadingRole } = useQuery({
    queryKey: ["is-admin", userId],
    queryFn: async () => {
      if (!userId) return false;
      
      const { data, error } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", userId)
        .eq("role", "admin")
        .maybeSingle();
      
      if (error) {
        console.error("Error checking admin role:", error);
        return false;
      }
      
      return !!data;
    },
    enabled: !!userId,
    retry: 2,
  });

  if (isLoading || isLoadingRole) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-purple-50 to-blue-50">
        <div className="text-center space-y-3">
          <Shield className="w-12 h-12 text-purple-600 animate-pulse mx-auto" />
          <div className="text-sm text-muted-foreground">Verificando permissões...</div>
        </div>
      </div>
    );
  }

  if (!userId) {
    return <Navigate to="/para-empresas/auth" replace />;
  }

  if (!isAdmin) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-red-50 to-orange-50">
        <div className="max-w-md w-full space-y-4">
          <Alert variant="destructive" className="border-red-200 bg-red-50">
            <AlertTriangle className="h-5 w-5" />
            <AlertTitle className="text-lg font-bold">Acesso Negado</AlertTitle>
            <AlertDescription className="text-sm">
              Você não possui permissões de administrador para acessar o Painel Master.
              Apenas super administradores podem visualizar esta área.
            </AlertDescription>
          </Alert>

          <div className="flex flex-col gap-2">
            <Button variant="outline" onClick={() => navigate("/")}>
              Voltar ao Marketplace
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return <>{children}</>;
};
