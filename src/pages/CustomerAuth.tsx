import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import vitrineLogo from "@/assets/vitrine-digital-logo.png";
import { z } from "zod";
import { ShoppingBag, Heart, Package, Star, MapPin, Loader2 } from "lucide-react";
import { setZipCodeCookie } from "@/lib/cookies";

const loginSchema = z.object({
  email: z.string().email("Email inválido"),
  password: z.string().min(6, "Senha deve ter no mínimo 6 caracteres"),
});

const signupSchema = z.object({
  name: z.string().min(3, "Nome deve ter no mínimo 3 caracteres"),
  email: z.string().email("Email inválido"),
  phone: z.string().min(10, "Telefone inválido"),
  password: z.string().min(6, "Senha deve ter no mínimo 6 caracteres"),
  cep: z.string().regex(/^\d{5}-?\d{3}$/, "CEP inválido"),
});

// Formata CEP com máscara 00000-000
const formatCep = (value: string): string => {
  const digits = value.replace(/\D/g, "").slice(0, 8);
  if (digits.length <= 5) return digits;
  return `${digits.slice(0, 5)}-${digits.slice(5)}`;
};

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
  const [signupCep, setSignupCep] = useState("");
  const [signupCity, setSignupCity] = useState("");
  const [signupState, setSignupState] = useState("");
  const [isLoadingCep, setIsLoadingCep] = useState(false);
  
  // Tab state - respect URL param
  const [activeTab, setActiveTab] = useState(searchParams.get("tab") || "login");

  // Busca endereço pelo CEP via ViaCEP
  const handleCepChange = async (value: string) => {
    const formatted = formatCep(value);
    setSignupCep(formatted);
    
    const cleanCep = formatted.replace(/\D/g, "");
    if (cleanCep.length === 8) {
      setIsLoadingCep(true);
      try {
        const response = await fetch(`https://viacep.com.br/ws/${cleanCep}/json/`);
        const data = await response.json();
        
        if (!data.erro) {
          setSignupCity(data.localidade || "");
          setSignupState(data.uf || "");
        } else {
          setSignupCity("");
          setSignupState("");
        }
      } catch (error) {
        console.error("Erro ao buscar CEP:", error);
      } finally {
        setIsLoadingCep(false);
      }
    } else {
      setSignupCity("");
      setSignupState("");
    }
  };

  // Get redirect URL - prioritize: redirect param > selected city > home
  const getRedirectUrl = () => {
    const redirectParam = searchParams.get("redirect");
    if (redirectParam) return redirectParam;
    
    // Check for selected city in localStorage
    const savedCity = localStorage.getItem("selectedCity");
    if (savedCity) {
      try {
        const { slug } = JSON.parse(savedCity);
        if (slug) return `/${slug}`;
      } catch (e) {
        // Invalid JSON, ignore
      }
    }
    
    return "/";
  };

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
        .maybeSingle();

      if (!customerData) {
        // Verificar se é lojista
        const { data: storeData } = await supabase
          .from("stores")
          .select("id")
          .eq("user_id", data.user.id)
          .maybeSingle();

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
      navigate(getRedirectUrl());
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
        cep: signupCep,
      });

      const cleanCep = signupCep.replace(/\D/g, "");
      const redirectUrl = getRedirectUrl();
      const { data, error } = await supabase.auth.signUp({
        email: signupEmail,
        password: signupPassword,
        options: {
          emailRedirectTo: `${window.location.origin}${redirectUrl}`,
        },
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

      // Criar registro na tabela customers com CEP
      const { error: customerError } = await supabase
        .from("customers")
        .insert({
          id: data.user.id,
          name: signupName,
          email: signupEmail,
          phone: signupPhone,
          zip_code: cleanCep,
        });

      if (customerError) throw customerError;

      // Salvar CEP no cookie para uso imediato
      setZipCodeCookie(cleanCep);

      // Se veio de um pedido, vincular o pedido ao customer_id
      const orderId = searchParams.get("order_id");
      if (orderId) {
        await supabase
          .from("orders")
          .update({ customer_id: data.user.id })
          .eq("id", orderId);
      }

      toast.success("Conta criada com sucesso!");
      navigate(getRedirectUrl());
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
      {/* Left Side - Form */}
      <div className="flex-1 flex items-center justify-center p-8 bg-background">
        <div className="w-full max-w-md space-y-8">
          {/* Logo */}
          <div className="flex justify-center">
            <img 
              src={vitrineLogo} 
              alt="Vitrine Digital" 
              className="h-12 w-auto"
            />
          </div>

          {/* Header */}
          <div className="text-center space-y-2">
            <h1 className="text-3xl font-bold">Bem-vindo de volta!</h1>
            <p className="text-muted-foreground">
              Acesse sua conta de comprador
            </p>
          </div>

          {/* Tabs */}
          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="login">Entrar</TabsTrigger>
              <TabsTrigger value="signup">Cadastrar</TabsTrigger>
            </TabsList>

            {/* Login Form */}
            <TabsContent value="login" className="space-y-4 mt-6">
              <form onSubmit={handleLogin} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="login-email">Email</Label>
                  <Input
                    id="login-email"
                    type="email"
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    placeholder="seu@email.com"
                    required
                    className="h-12"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="login-password">Senha</Label>
                  <Input
                    id="login-password"
                    type="password"
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder="••••••••"
                    required
                    className="h-12"
                  />
                </div>

                <Button 
                  type="submit" 
                  className="w-full h-12 text-base font-semibold" 
                  disabled={isLoading}
                >
                  {isLoading ? "Entrando..." : "Entrar"}
                </Button>
              </form>

              <div className="text-center pt-4">
                <p className="text-sm text-muted-foreground">
                  Não tem uma conta?{" "}
                  <button
                    type="button"
                    onClick={() => {
                      const tabs = document.querySelector('[value="signup"]') as HTMLElement;
                      tabs?.click();
                    }}
                    className="text-primary hover:underline font-medium"
                  >
                    Cadastre-se agora
                  </button>
                </p>
              </div>
            </TabsContent>

            {/* Signup Form */}
            <TabsContent value="signup" className="space-y-4 mt-6">
              <form onSubmit={handleSignup} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="signup-name">Nome Completo</Label>
                  <Input
                    id="signup-name"
                    type="text"
                    value={signupName}
                    onChange={(e) => setSignupName(e.target.value)}
                    placeholder="João Silva"
                    required
                    className="h-12"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="signup-email">Email</Label>
                  <Input
                    id="signup-email"
                    type="email"
                    value={signupEmail}
                    onChange={(e) => setSignupEmail(e.target.value)}
                    placeholder="seu@email.com"
                    required
                    className="h-12"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="signup-phone">Telefone</Label>
                  <Input
                    id="signup-phone"
                    type="tel"
                    value={signupPhone}
                    onChange={(e) => setSignupPhone(e.target.value)}
                    placeholder="(11) 99999-9999"
                    required
                    className="h-12"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="signup-cep">CEP</Label>
                  <div className="relative">
                    <Input
                      id="signup-cep"
                      type="text"
                      value={signupCep}
                      onChange={(e) => handleCepChange(e.target.value)}
                      placeholder="00000-000"
                      required
                      className="h-12 pr-10"
                      maxLength={9}
                    />
                    {isLoadingCep && (
                      <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 animate-spin text-muted-foreground" />
                    )}
                  </div>
                  {signupCity && signupState && (
                    <div className="flex items-center gap-1.5 text-sm text-emerald-600">
                      <MapPin className="h-3.5 w-3.5" />
                      <span>{signupCity} - {signupState}</span>
                    </div>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="signup-password">Senha</Label>
                  <Input
                    id="signup-password"
                    type="password"
                    value={signupPassword}
                    onChange={(e) => setSignupPassword(e.target.value)}
                    placeholder="••••••••"
                    required
                    className="h-12"
                  />
                </div>

                <Button 
                  type="submit"
                  className="w-full h-12 text-base font-semibold" 
                  disabled={isLoading}
                >
                  {isLoading ? "Criando conta..." : "Criar Conta"}
                </Button>
              </form>

              <div className="text-center pt-4">
                <p className="text-sm text-muted-foreground">
                  Já tem uma conta?{" "}
                  <button
                    type="button"
                    onClick={() => {
                      const tabs = document.querySelector('[value="login"]') as HTMLElement;
                      tabs?.click();
                    }}
                    className="text-primary hover:underline font-medium"
                  >
                    Entre agora
                  </button>
                </p>
              </div>
            </TabsContent>
          </Tabs>

          {/* Footer Link */}
          <div className="text-center pt-4">
            <p className="text-sm text-muted-foreground">
              É lojista?{" "}
              <a 
                href="/para-empresas/auth" 
                className="text-primary hover:underline font-medium"
              >
                Acesse o painel de lojistas →
              </a>
            </p>
          </div>
        </div>
      </div>

      {/* Right Side - Decorative Pattern */}
      <div className="hidden lg:flex flex-1 bg-gradient-to-br from-primary via-primary/95 to-primary/90 relative overflow-hidden items-center justify-center">
        {/* Decorative Grid Pattern */}
        <div className="absolute inset-0 opacity-10">
          <div className="absolute inset-0" style={{
            backgroundImage: `repeating-linear-gradient(0deg, transparent, transparent 100px, rgba(255,255,255,0.1) 100px, rgba(255,255,255,0.1) 101px),
                             repeating-linear-gradient(90deg, transparent, transparent 100px, rgba(255,255,255,0.1) 100px, rgba(255,255,255,0.1) 101px)`
          }} />
        </div>

        {/* Decorative Blur Circles */}
        <div className="absolute top-20 right-20 w-64 h-64 bg-white/10 rounded-full blur-3xl" />
        <div className="absolute bottom-20 left-20 w-96 h-96 bg-white/5 rounded-full blur-3xl" />

        {/* Content */}
        <div className="relative z-10 text-white px-12 max-w-lg space-y-12">
          <div className="space-y-4">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-white/20 backdrop-blur-sm">
              <ShoppingBag className="w-8 h-8" />
            </div>
            <h2 className="text-4xl font-bold leading-tight">
              Compre nas melhores lojas da sua cidade
            </h2>
            <p className="text-lg text-white/90">
              Acesse produtos exclusivos, ofertas especiais e tenha uma experiência de compra única
            </p>
          </div>

          {/* Feature Cards */}
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-white/10 backdrop-blur-sm rounded-xl p-6 space-y-3 border border-white/20">
              <div className="w-10 h-10 rounded-lg bg-white/20 flex items-center justify-center">
                <Heart className="w-5 h-5" />
              </div>
              <h3 className="font-semibold">Favoritos</h3>
              <p className="text-sm text-white/80">
                Salve seus produtos preferidos
              </p>
            </div>

            <div className="bg-white/10 backdrop-blur-sm rounded-xl p-6 space-y-3 border border-white/20">
              <div className="w-10 h-10 rounded-lg bg-white/20 flex items-center justify-center">
                <Package className="w-5 h-5" />
              </div>
              <h3 className="font-semibold">Pedidos</h3>
              <p className="text-sm text-white/80">
                Acompanhe suas compras
              </p>
            </div>

            <div className="bg-white/10 backdrop-blur-sm rounded-xl p-6 space-y-3 border border-white/20">
              <div className="w-10 h-10 rounded-lg bg-white/20 flex items-center justify-center">
                <Star className="w-5 h-5" />
              </div>
              <h3 className="font-semibold">Ofertas</h3>
              <p className="text-sm text-white/80">
                Promoções exclusivas
              </p>
            </div>

            <div className="bg-white/10 backdrop-blur-sm rounded-xl p-6 space-y-3 border border-white/20">
              <div className="w-10 h-10 rounded-lg bg-white/20 flex items-center justify-center">
                <ShoppingBag className="w-5 h-5" />
              </div>
              <h3 className="font-semibold">Lojas Locais</h3>
              <p className="text-sm text-white/80">
                Apoie o comércio local
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CustomerAuth;
