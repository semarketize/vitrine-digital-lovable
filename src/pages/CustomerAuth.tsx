import { useState } from "react";
import { useNavigate, useSearchParams, Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import vitrineLogo from "@/assets/vitrine-digital-logo.png";
import { z } from "zod";
import { ShoppingBag, Package, Truck, Heart, Star, MapPin, ArrowLeft } from "lucide-react";

const loginSchema = z.object({
  email: z.string().email("Email inválido"),
  password: z.string().min(6, "Senha deve ter no mínimo 6 caracteres"),
});

const signupSchema = z.object({
  name: z.string().min(3, "Nome deve ter no mínimo 3 caracteres"),
  email: z.string().email("Email inválido"),
  phone: z.string().min(10, "Telefone inválido"),
  password: z.string().min(6, "Senha deve ter no mínimo 6 caracteres"),
});

const CustomerAuth = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [isLoading, setIsLoading] = useState(false);
  
  // Login state
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  
  // Signup state
  const [signupName, setSignupName] = useState(searchParams.get("name") || "");
  const [signupEmail, setSignupEmail] = useState(searchParams.get("email") || "");
  const [signupPhone, setSignupPhone] = useState(searchParams.get("phone") || "");
  const [signupPassword, setSignupPassword] = useState("");

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      loginSchema.parse({ email: loginEmail, password: loginPassword });

      const { data, error } = await supabase.auth.signInWithPassword({
        email: loginEmail,
        password: loginPassword,
      });

      if (error) throw error;

      // Verificar se é um cliente
      const { data: customerData } = await supabase
        .from("customers")
        .select("id")
        .eq("id", data.user.id)
        .single();

      if (!customerData) {
        // Verificar se é lojista
        const { data: storeData } = await supabase
          .from("stores")
          .select("id")
          .eq("user_id", data.user.id)
          .single();

        await supabase.auth.signOut();
        
        if (storeData) {
          toast.error("Você é um lojista. Use a área de lojistas para entrar.", {
            action: {
              label: "Ir para área de lojistas",
              onClick: () => navigate("/para-empresas/auth")
            }
          });
        } else {
          toast.error("Esta conta não possui cadastro. Por favor, cadastre-se.");
        }
        setIsLoading(false);
        return;
      }

      toast.success("Login realizado com sucesso!");
      navigate("/minha-conta");
    } catch (error: any) {
      if (error instanceof z.ZodError) {
        toast.error(error.errors[0].message);
      } else {
        toast.error("Erro ao fazer login: " + error.message);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      signupSchema.parse({
        name: signupName,
        email: signupEmail,
        phone: signupPhone,
        password: signupPassword,
      });

      const { data, error } = await supabase.auth.signUp({
        email: signupEmail,
        password: signupPassword,
      });

      if (error) {
        if (error.message.includes("already registered")) {
          toast.error("Este email já está cadastrado. Faça login ou use outra conta.");
        } else {
          throw error;
        }
        setIsLoading(false);
        return;
      }
      
      if (!data.user) throw new Error("Erro ao criar usuário");

      // Criar registro na tabela customers
      const { error: customerError } = await supabase
        .from("customers")
        .insert({
          id: data.user.id,
          name: signupName,
          email: signupEmail,
          phone: signupPhone,
        });

      if (customerError) throw customerError;

      // Se veio de um pedido, vincular o pedido ao customer_id
      const orderId = searchParams.get("order_id");
      if (orderId) {
        await supabase
          .from("orders")
          .update({ customer_id: data.user.id })
          .eq("id", orderId);
      }

      toast.success("Conta criada com sucesso!");
      navigate("/minha-conta");
    } catch (error: any) {
      if (error instanceof z.ZodError) {
        toast.error(error.errors[0].message);
      } else {
        toast.error("Erro ao criar conta: " + error.message);
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex">
      {/* Lado Esquerdo - Formulários */}
      <div className="flex-1 flex items-center justify-center p-8 lg:p-16 bg-background relative">
        <Link 
          to="/" 
          className="absolute top-6 left-6 inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          Voltar
        </Link>

        <div className="w-full max-w-md">
          <div className="mb-10">
            <img src={vitrineLogo} alt="Vitrine Digital" className="h-10 w-auto mb-8" />
            <h1 className="text-4xl font-bold tracking-tight mb-3">
              Bem-vindo de volta
            </h1>
            <p className="text-lg text-muted-foreground">
              Faça login para continuar suas compras
            </p>
          </div>

          <Tabs defaultValue="login" className="w-full">
            <TabsList className="grid w-full grid-cols-2 mb-6 bg-muted/50">
              <TabsTrigger value="login" className="data-[state=active]:bg-background">
                Entrar
              </TabsTrigger>
              <TabsTrigger value="signup" className="data-[state=active]:bg-background">
                Cadastrar
              </TabsTrigger>
            </TabsList>

            <TabsContent value="login" className="space-y-5">
              <form onSubmit={handleLogin} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="login-email" className="text-sm font-medium">
                    Email
                  </Label>
                  <Input
                    id="login-email"
                    type="email"
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    placeholder="seu@email.com"
                    className="h-11"
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="login-password" className="text-sm font-medium">
                    Senha
                  </Label>
                  <Input
                    id="login-password"
                    type="password"
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder="••••••••"
                    className="h-11"
                    required
                  />
                </div>

                <Button 
                  type="submit" 
                  className="w-full h-11 text-base font-medium bg-gradient-to-r from-orange-500 to-orange-600 hover:from-orange-600 hover:to-orange-700" 
                  disabled={isLoading}
                >
                  {isLoading ? "Entrando..." : "Entrar"}
                </Button>
              </form>

              <div className="pt-4 text-center">
                <p className="text-sm text-muted-foreground">
                  É lojista?{" "}
                  <Link to="/para-empresas/auth" className="text-orange-600 hover:underline font-medium">
                    Acesse aqui
                  </Link>
                </p>
              </div>
            </TabsContent>

            <TabsContent value="signup" className="space-y-4">
              <form onSubmit={handleSignup} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="signup-name" className="text-sm font-medium">
                    Nome Completo
                  </Label>
                  <Input
                    id="signup-name"
                    type="text"
                    value={signupName}
                    onChange={(e) => setSignupName(e.target.value)}
                    placeholder="João Silva"
                    className="h-11"
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="signup-email" className="text-sm font-medium">
                    Email
                  </Label>
                  <Input
                    id="signup-email"
                    type="email"
                    value={signupEmail}
                    onChange={(e) => setSignupEmail(e.target.value)}
                    placeholder="seu@email.com"
                    className="h-11"
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="signup-phone" className="text-sm font-medium">
                    Telefone
                  </Label>
                  <Input
                    id="signup-phone"
                    type="tel"
                    value={signupPhone}
                    onChange={(e) => setSignupPhone(e.target.value)}
                    placeholder="(11) 99999-9999"
                    className="h-11"
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="signup-password" className="text-sm font-medium">
                    Senha
                  </Label>
                  <Input
                    id="signup-password"
                    type="password"
                    value={signupPassword}
                    onChange={(e) => setSignupPassword(e.target.value)}
                    placeholder="Mínimo 6 caracteres"
                    className="h-11"
                    required
                  />
                </div>

                <Button 
                  type="submit" 
                  className="w-full h-11 text-base font-medium bg-gradient-to-r from-orange-500 to-orange-600 hover:from-orange-600 hover:to-orange-700" 
                  disabled={isLoading}
                >
                  {isLoading ? "Criando conta..." : "Criar Conta"}
                </Button>

                <p className="text-xs text-muted-foreground text-center pt-2">
                  Ao cadastrar-se, você concorda com os Termos de Uso
                </p>
              </form>
            </TabsContent>
          </Tabs>
        </div>
      </div>

      {/* Lado Direito - Visual com tema laranja */}
      <div className="hidden lg:flex flex-1 bg-gradient-to-br from-orange-500 via-orange-600 to-red-500 relative overflow-hidden">
        {/* Padrão decorativo */}
        <div className="absolute inset-0 bg-grid-white/[0.05] bg-[size:40px_40px]" />
        
        {/* Overlay suave */}
        <div className="absolute inset-0 bg-gradient-to-tr from-orange-600/30 via-transparent to-red-600/30" />
        
        {/* Conteúdo central */}
        <div className="relative w-full h-full flex flex-col items-center justify-center p-16 text-white">
          <div className="max-w-lg text-center mb-12">
            <h2 className="text-5xl font-bold mb-4 leading-tight">
              Compre nas melhores lojas da sua cidade
            </h2>
            <p className="text-xl text-white/90">
              Descubra produtos incríveis de comerciantes locais
            </p>
          </div>

          {/* Grid de ícones decorativos */}
          <div className="grid grid-cols-3 gap-8 mb-12">
            <div className="flex flex-col items-center gap-3 text-center">
              <div className="w-16 h-16 bg-white/20 backdrop-blur-sm rounded-2xl flex items-center justify-center border border-white/20">
                <ShoppingBag className="w-8 h-8" />
              </div>
              <p className="text-sm font-medium">Compre Online</p>
            </div>

            <div className="flex flex-col items-center gap-3 text-center">
              <div className="w-16 h-16 bg-white/20 backdrop-blur-sm rounded-2xl flex items-center justify-center border border-white/20">
                <Truck className="w-8 h-8" />
              </div>
              <p className="text-sm font-medium">Entrega Rápida</p>
            </div>

            <div className="flex flex-col items-center gap-3 text-center">
              <div className="w-16 h-16 bg-white/20 backdrop-blur-sm rounded-2xl flex items-center justify-center border border-white/20">
                <Package className="w-8 h-8" />
              </div>
              <p className="text-sm font-medium">Produtos Locais</p>
            </div>
          </div>

          {/* Badges de features */}
          <div className="flex flex-wrap gap-3 justify-center">
            <div className="flex items-center gap-2 bg-white/10 backdrop-blur-sm px-4 py-2 rounded-full border border-white/20">
              <Heart className="w-4 h-4" />
              <span className="text-sm font-medium">Favoritos</span>
            </div>
            <div className="flex items-center gap-2 bg-white/10 backdrop-blur-sm px-4 py-2 rounded-full border border-white/20">
              <Star className="w-4 h-4" />
              <span className="text-sm font-medium">Avaliações</span>
            </div>
            <div className="flex items-center gap-2 bg-white/10 backdrop-blur-sm px-4 py-2 rounded-full border border-white/20">
              <MapPin className="w-4 h-4" />
              <span className="text-sm font-medium">Perto de Você</span>
            </div>
          </div>
        </div>

        {/* Círculos decorativos de fundo */}
        <div className="absolute -top-20 -right-20 w-96 h-96 bg-white/10 rounded-full blur-3xl" />
        <div className="absolute -bottom-20 -left-20 w-96 h-96 bg-red-600/20 rounded-full blur-3xl" />
      </div>
    </div>
  );
};

export default CustomerAuth;
