import { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useQuery } from "@tanstack/react-query";

interface ProtectedRouteProps {
  children: React.ReactNode;
  requiredRole?: "admin" | "customer";
}

export const ProtectedRoute = ({ 
  children, 
  requiredRole = "admin" 
}: ProtectedRouteProps) => {
  const [userId, setUserId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUserId(session?.user?.id || null);
      setIsLoading(false);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUserId(session?.user?.id || null);
    });

    return () => subscription.unsubscribe();
  }, []);

  // Verificar se o usuário tem o role correto
  const { data: hasRole, isLoading: isLoadingRole } = useQuery({
    queryKey: ["user-role", userId, requiredRole],
    queryFn: async () => {
      if (!userId) return false;

      // Verificar na tabela apropriada baseado no role
      if (requiredRole === "customer") {
        const { data, error } = await supabase
          .from("customers")
          .select("id")
          .eq("id", userId)
          .single();
        
        return !error && !!data;
      } else {
        // Admin: verificar se tem store
        const { data, error } = await supabase
          .from("stores")
          .select("id")
          .eq("user_id", userId)
          .single();
        
        return !error && !!data;
      }
    },
    enabled: !!userId,
  });

  if (isLoading || isLoadingRole) {
    return <div className="min-h-screen flex items-center justify-center">Carregando...</div>;
  }

  if (!userId) {
    return <Navigate to={requiredRole === "customer" ? "/cliente/auth" : "/login"} replace />;
  }

  if (hasRole === false) {
    return <Navigate to="/" replace />;
  }

  return <>{children}</>;
};
