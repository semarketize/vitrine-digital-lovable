import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import vitrineLogo from "@/assets/vitrine-digital-logo.png";
import { Lock, CheckCircle2, AlertCircle } from "lucide-react";
import { cn } from "@/lib/utils";

interface FieldErrors {
  password?: string;
  confirmPassword?: string;
}

const ResetPassword = () => {
  const navigate = useNavigate();
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [hasSession, setHasSession] = useState<boolean | null>(null);
  const [errors, setErrors] = useState<FieldErrors>({});

  useEffect(() => {
    // Set up auth state listener FIRST
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      console.log("Auth event:", event, "Session:", !!session);
      
      if (event === "PASSWORD_RECOVERY") {
        setHasSession(true);
      } else if (event === "SIGNED_IN" && session) {
        // User might have come from a recovery link
        setHasSession(true);
      }
    });

    // THEN check for existing session
    const checkSession = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      console.log("Initial session check:", !!session);
      
      if (session) {
        setHasSession(true);
      } else {
        // Check URL hash for recovery token (Supabase sometimes uses hash-based tokens)
        const hash = window.location.hash;
        if (hash && hash.includes("type=recovery")) {
          console.log("Recovery token found in URL hash");
          // Let the auth state change handler process it
        } else {
          setHasSession(false);
        }
      }
    };

    checkSession();

    return () => subscription.unsubscribe();
  }, []);

  // Clear field error when user types
  const clearError = (field: keyof FieldErrors) => {
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: undefined }));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrors({});

    if (password.length < 6) {
      setErrors({ password: "A senha deve ter no mínimo 6 caracteres" });
      return;
    }

    if (password !== confirmPassword) {
      setErrors({ confirmPassword: "As senhas não coincidem" });
      return;
    }

    setIsLoading(true);

    const { error } = await supabase.auth.updateUser({ password });

    if (error) {
      setErrors({ password: "Erro ao redefinir senha" });
      toast.error("Erro ao redefinir senha: " + error.message);
      setIsLoading(false);
      return;
    }

    setIsSuccess(true);
    toast.success("Senha redefinida com sucesso!");

    // Sign out and redirect to login
    await supabase.auth.signOut();
    
    setTimeout(() => {
      navigate("/cliente/auth");
    }, 2000);
  };

  // Error message component
  const FieldError = ({ message }: { message?: string }) => {
    if (!message) return null;
    return (
      <p className="text-sm text-destructive flex items-center gap-1.5 mt-1.5">
        <AlertCircle className="h-3.5 w-3.5 flex-shrink-0" />
        {message}
      </p>
    );
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-8 bg-gradient-to-br from-background to-muted/30">
      <Card className="p-8 max-w-md w-full border-none shadow-xl">
        {/* Logo */}
        <div className="flex justify-center mb-6">
          <img 
            src={vitrineLogo} 
            alt="Vitrine Digital" 
            className="h-12 w-auto"
          />
        </div>

        {isSuccess ? (
          <div className="text-center space-y-4">
            <div className="w-16 h-16 mx-auto rounded-full bg-green-100 flex items-center justify-center">
              <CheckCircle2 className="w-8 h-8 text-green-600" />
            </div>
            <h1 className="text-2xl font-bold text-green-600">Senha Redefinida!</h1>
            <p className="text-muted-foreground">
              Sua senha foi alterada com sucesso. Redirecionando para o login...
            </p>
          </div>
        ) : hasSession === false ? (
          <div className="text-center space-y-4">
            <div className="w-16 h-16 mx-auto rounded-full bg-destructive/10 flex items-center justify-center">
              <AlertCircle className="w-8 h-8 text-destructive" />
            </div>
            <h1 className="text-2xl font-bold">Link Expirado</h1>
            <p className="text-muted-foreground">
              Este link de recuperação é inválido ou já expirou.
            </p>
            <Button 
              onClick={() => navigate("/cliente/auth")} 
              className="w-full"
            >
              Voltar para o Login
            </Button>
          </div>
        ) : hasSession === null ? (
          <div className="text-center py-8">
            <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full mx-auto" />
            <p className="mt-4 text-muted-foreground">Verificando...</p>
          </div>
        ) : (
          <>
            <div className="text-center space-y-2 mb-8">
              <div className="w-16 h-16 mx-auto rounded-full bg-primary/10 flex items-center justify-center mb-4">
                <Lock className="w-8 h-8 text-primary" />
              </div>
              <h1 className="text-2xl font-bold">Redefinir Senha</h1>
              <p className="text-muted-foreground">
                Digite sua nova senha abaixo
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="password">Nova Senha</Label>
                <Input
                  id="password"
                  type="password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    clearError("password");
                  }}
                  placeholder="••••••••"
                  required
                  minLength={6}
                  className={cn(
                    "h-12",
                    errors.password && "border-destructive focus-visible:ring-destructive"
                  )}
                />
                <FieldError message={errors.password} />
              </div>

              <div className="space-y-2">
                <Label htmlFor="confirmPassword">Confirmar Nova Senha</Label>
                <Input
                  id="confirmPassword"
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => {
                    setConfirmPassword(e.target.value);
                    clearError("confirmPassword");
                  }}
                  placeholder="••••••••"
                  required
                  minLength={6}
                  className={cn(
                    "h-12",
                    errors.confirmPassword && "border-destructive focus-visible:ring-destructive"
                  )}
                />
                <FieldError message={errors.confirmPassword} />
              </div>

              <Button 
                type="submit" 
                className="w-full h-12 text-base font-semibold" 
                disabled={isLoading}
              >
                {isLoading ? "Redefinindo..." : "Redefinir Senha"}
              </Button>
            </form>
          </>
        )}
      </Card>
    </div>
  );
};

export default ResetPassword;
