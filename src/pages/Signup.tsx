import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import { Store } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

const Signup = () => {
  const navigate = useNavigate();
  const [isLoading, setIsLoading] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [storeName, setStoreName] = useState("");

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    const { data: authData, error: authError } = await supabase.auth.signUp({
      email,
      password,
    });

    if (authError) {
      toast.error("Erro ao criar conta: " + authError.message);
      setIsLoading(false);
      return;
    }

    if (authData.user) {
      // Criar loja
      const slug = storeName.toLowerCase().replace(/\s+/g, "-");
      const { error: storeError } = await supabase
        .from("stores")
        .insert({
          user_id: authData.user.id,
          name: storeName,
          slug: slug,
          whatsapp: "",
        });

      if (storeError) {
        toast.error("Erro ao criar loja: " + storeError.message);
      } else {
        toast.success("Conta criada com sucesso!");
        navigate("/admin");
      }
    }

    setIsLoading(false);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary via-primary to-[hsl(var(--primary))] flex items-center justify-center p-4">
      <Card className="w-full max-w-md p-8">
        <div className="flex items-center justify-center gap-3 mb-8">
          <Store className="w-10 h-10 text-primary" />
          <div>
            <div className="text-2xl font-bold text-primary">Vitrine</div>
            <div className="text-2xl font-bold text-primary">Digital</div>
          </div>
        </div>

        <h1 className="text-2xl font-bold text-center mb-6">Criar Conta</h1>

        <form onSubmit={handleSignup} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="storeName">Nome da Loja</Label>
            <Input
              id="storeName"
              value={storeName}
              onChange={(e) => setStoreName(e.target.value)}
              placeholder="Minha Loja"
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="seu@email.com"
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="password">Senha</Label>
            <Input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              required
              minLength={6}
            />
            <p className="text-xs text-muted-foreground">Mínimo 6 caracteres</p>
          </div>

          <Button type="submit" className="w-full" disabled={isLoading}>
            {isLoading ? "Criando conta..." : "Criar Conta"}
          </Button>
        </form>

        <div className="mt-6 text-center text-sm">
          <span className="text-muted-foreground">Já tem uma conta? </span>
          <Link to="/login" className="text-primary font-semibold hover:underline">
            Entre aqui
          </Link>
        </div>
      </Card>
    </div>
  );
};

export default Signup;
