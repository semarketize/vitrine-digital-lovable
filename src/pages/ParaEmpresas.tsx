import { useState, useEffect } from "react";
import { useNavigate, Link, useSearchParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { z } from "zod";
import { Store, ArrowLeft, Check, ChevronsUpDown, ShoppingBag, TrendingUp, BarChart3, Zap } from "lucide-react";
import vitrineLogo from "@/assets/vitrine-digital-logo.png";
import { SEOHead } from "@/components/SEOHead";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { cn, normalizeCity } from "@/lib/utils";

const BRAZILIAN_STATES = [
  { uf: "AC", name: "Acre" },
  { uf: "AL", name: "Alagoas" },
  { uf: "AP", name: "Amapá" },
  { uf: "AM", name: "Amazonas" },
  { uf: "BA", name: "Bahia" },
  { uf: "CE", name: "Ceará" },
  { uf: "DF", name: "Distrito Federal" },
  { uf: "ES", name: "Espírito Santo" },
  { uf: "GO", name: "Goiás" },
  { uf: "MA", name: "Maranhão" },
  { uf: "MT", name: "Mato Grosso" },
  { uf: "MS", name: "Mato Grosso do Sul" },
  { uf: "MG", name: "Minas Gerais" },
  { uf: "PA", name: "Pará" },
  { uf: "PB", name: "Paraíba" },
  { uf: "PR", name: "Paraná" },
  { uf: "PE", name: "Pernambuco" },
  { uf: "PI", name: "Piauí" },
  { uf: "RJ", name: "Rio de Janeiro" },
  { uf: "RN", name: "Rio Grande do Norte" },
  { uf: "RS", name: "Rio Grande do Sul" },
  { uf: "RO", name: "Rondônia" },
  { uf: "RR", name: "Roraima" },
  { uf: "SC", name: "Santa Catarina" },
  { uf: "SP", name: "São Paulo" },
  { uf: "SE", name: "Sergipe" },
  { uf: "TO", name: "Tocantins" },
];

const loginSchema = z.object({
  email: z.string().email("Email inválido"),
  password: z.string().min(1, "Senha é obrigatória"),
});

const signupSchema = z.object({
  storeName: z.string()
    .trim()
    .min(3, "Nome da loja deve ter no mínimo 3 caracteres")
    .max(50, "Nome da loja deve ter no máximo 50 caracteres"),
  whatsapp: z.string()
    .trim()
    .min(10, "WhatsApp deve ter no mínimo 10 caracteres")
    .regex(/^[0-9]+$/, "WhatsApp deve conter apenas números"),
  state: z.string().min(2, "Estado é obrigatório"),
  city: z.string()
    .trim()
    .min(2, "Cidade é obrigatória")
    .max(100, "Nome da cidade deve ter no máximo 100 caracteres"),
  businessSegment: z.string()
    .trim()
    .min(2, "Segmento de negócio é obrigatório")
    .max(50, "Segmento deve ter no máximo 50 caracteres"),
  description: z.string()
    .trim()
    .max(200, "Descrição deve ter no máximo 200 caracteres")
    .optional(),
  email: z.string().email("Email inválido"),
  password: z.string()
    .min(8, "Senha deve ter no mínimo 8 caracteres")
    .regex(/[A-Z]/, "Senha deve conter ao menos uma letra maiúscula")
    .regex(/[a-z]/, "Senha deve conter ao menos uma letra minúscula")
    .regex(/[0-9]/, "Senha deve conter ao menos um número"),
});

export default function ParaEmpresas() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [isLoading, setIsLoading] = useState(false);
  const [isLoggedInWithoutStore, setIsLoggedInWithoutStore] = useState(false);
  const [currentUserEmail, setCurrentUserEmail] = useState("");
  const defaultTab = searchParams.get("tab") === "signup" ? "signup" : "login";

  // Login states
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");

  // Signup states
  const [signupEmail, setSignupEmail] = useState("");
  const [signupPassword, setSignupPassword] = useState("");
  const [storeName, setStoreName] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [stateValue, setStateValue] = useState("");
  const [stateOpen, setStateOpen] = useState(false);
  const [city, setCity] = useState("");
  const [businessSegment, setBusinessSegment] = useState("");
  const [description, setDescription] = useState("");

  useEffect(() => {
    // Check if user is already logged in
    const checkUser = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (session?.user) {
        // Verificar se já tem loja
        const { data: storeData } = await supabase
          .from("stores")
          .select("id")
          .eq("user_id", session.user.id)
          .single();
        
        if (storeData) {
          // JÁ tem loja → ir para admin
          navigate("/admin");
        } else {
          // NÃO tem loja → ficar na página e mostrar apenas cadastro de loja
          setIsLoggedInWithoutStore(true);
          setCurrentUserEmail(session.user.email || "");
        }
      }
    };

    checkUser();

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (session?.user && event === 'SIGNED_IN') {
        // Recheck store on sign in
        checkUser();
      }
    });

    return () => subscription.unsubscribe();
  }, [navigate]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    const result = loginSchema.safeParse({
      email: loginEmail,
      password: loginPassword,
    });

    if (!result.success) {
      toast.error(result.error.issues[0].message);
      setIsLoading(false);
      return;
    }

    const { data, error } = await supabase.auth.signInWithPassword({
      email: result.data.email,
      password: result.data.password,
    });

    if (error) {
      if (error.message.includes("Invalid login credentials")) {
        toast.error("Email ou senha incorretos");
      } else {
        toast.error("Erro ao fazer login: " + error.message);
      }
      setIsLoading(false);
      return;
    }

    // Verificar se é um lojista
    const { data: storeData } = await supabase
      .from("stores")
      .select("id")
      .eq("user_id", data.user.id)
      .single();

    if (!storeData) {
      await supabase.auth.signOut();
      toast.error("Esta conta não possui uma loja cadastrada.", {
        action: {
          label: "Área do Cliente",
          onClick: () => navigate("/cliente/auth")
        }
      });
      setIsLoading(false);
      return;
    }

    toast.success("Login realizado com sucesso!");
    // Navigation handled by onAuthStateChange
  };

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    const result = signupSchema.safeParse({
      storeName,
      whatsapp,
      state: stateValue,
      city,
      businessSegment,
      description: description || undefined,
      email: signupEmail,
      password: signupPassword,
    });

    if (!result.success) {
      toast.error(result.error.issues[0].message);
      setIsLoading(false);
      return;
    }

    const redirectUrl = `${window.location.origin}/admin`;

    let userId: string;

    if (isLoggedInWithoutStore) {
      // Usuário já está logado, apenas criar loja
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.user) {
        toast.error("Sessão expirada. Faça login novamente.");
        setIsLoading(false);
        return;
      }
      userId = session.user.id;
    } else {
      // Criar novo usuário
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email: result.data.email,
        password: result.data.password,
        options: {
          emailRedirectTo: redirectUrl,
        },
      });

      if (authError) {
        if (authError.message.includes("already registered")) {
          toast.error("Este email já está cadastrado. Faça login.");
        } else {
          toast.error("Erro ao criar conta: " + authError.message);
        }
        setIsLoading(false);
        return;
      }

      if (!authData.user) {
        toast.error("Erro ao criar usuário");
        setIsLoading(false);
        return;
      }

      userId = authData.user.id;
    }

    // Criar loja
    const slug = result.data.storeName
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');

    const { error: storeError } = await supabase
      .from("stores")
      .insert({
        user_id: userId,
        name: result.data.storeName,
        slug: slug,
        whatsapp: result.data.whatsapp,
        state: result.data.state,
        city: normalizeCity(result.data.city),
        business_segment: result.data.businessSegment,
        description: result.data.description || null,
        primary_color: "#2253dd",
        secondary_color: "#10b981",
      });

    if (storeError) {
      toast.error("Erro ao criar loja: " + storeError.message);
      setIsLoading(false);
      return;
    }

    toast.success("Loja criada com sucesso!");
    navigate("/admin");
  };

  return (
    <>
      <SEOHead
        title="Para Empresas - Vitrine Digital"
        description="Crie sua conta e gerencie sua loja online"
      />

      <div className="min-h-screen flex">
        {isLoggedInWithoutStore ? (
          // Formulário simplificado para usuário já logado sem loja
          <>
            {/* Lado Esquerdo - Benefícios */}
            <div className="hidden lg:flex flex-1 bg-gradient-to-br from-primary via-primary/95 to-primary/90 relative overflow-hidden">
              <Link 
                to="/para-empresas" 
                className="absolute top-8 left-8 inline-flex items-center gap-2 text-sm text-primary-foreground/80 hover:text-primary-foreground transition-colors z-10"
              >
                <ArrowLeft className="h-4 w-4" />
                Voltar
              </Link>

              <div className="absolute inset-0 bg-grid-white/[0.05] bg-[size:32px_32px]" />
              <div className="absolute inset-0 bg-gradient-to-br from-primary/20 via-transparent to-transparent" />

              <div className="relative w-full h-full flex flex-col items-center justify-center px-16 py-20 text-primary-foreground">
                <div className="max-w-xl text-center space-y-8">
                  <div className="inline-block p-3 bg-white/10 rounded-2xl backdrop-blur-sm">
                    <Store className="h-16 w-16 text-primary-foreground" />
                  </div>
                  <h1 className="text-5xl font-bold leading-tight">
                    Está quase lá!
                  </h1>
                  <p className="text-xl text-primary-foreground/90 leading-relaxed">
                    Complete os dados da sua loja e comece a vender online hoje mesmo
                  </p>
                </div>
                
                <div className="absolute top-10 right-10 w-72 h-72 bg-white/5 rounded-full blur-3xl" />
                <div className="absolute bottom-10 left-10 w-96 h-96 bg-white/5 rounded-full blur-3xl" />
              </div>
            </div>

            {/* Lado Direito - Formulário */}
            <div className="flex-1 flex items-center justify-center p-8 bg-background">
              <Card className="p-8 max-w-2xl w-full border-none shadow-lg">
                <div className="flex items-center justify-center mb-6">
                  <img src={vitrineLogo} alt="Vitrine Digital" className="h-12 w-auto" />
                </div>

                <div className="text-center mb-8">
                  <h2 className="text-2xl font-bold mb-2">Complete seu cadastro</h2>
                  <p className="text-sm text-muted-foreground">
                    Conta: <span className="font-medium text-foreground">{currentUserEmail}</span>
                  </p>
                </div>

                <form onSubmit={handleSignup} className="space-y-4">
                  <div className="grid md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="storeName">Nome da Loja *</Label>
                      <Input
                        id="storeName"
                        value={storeName}
                        onChange={(e) => setStoreName(e.target.value)}
                        placeholder="Minha Loja"
                        required
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="whatsapp">WhatsApp *</Label>
                      <Input
                        id="whatsapp"
                        value={whatsapp}
                        onChange={(e) => setWhatsapp(e.target.value.replace(/\D/g, ""))}
                        placeholder="11999999999"
                        required
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label>Estado *</Label>
                    <Popover open={stateOpen} onOpenChange={setStateOpen}>
                      <PopoverTrigger asChild>
                        <Button
                          variant="outline"
                          role="combobox"
                          aria-expanded={stateOpen}
                          className="w-full justify-between"
                        >
                          {stateValue 
                            ? BRAZILIAN_STATES.find((state) => state.uf === stateValue)?.name 
                            : "Selecione o estado..."}
                          <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-full p-0" align="start">
                        <Command>
                          <CommandInput placeholder="Buscar estado..." />
                          <CommandList>
                            <CommandEmpty>Nenhum estado encontrado.</CommandEmpty>
                            <CommandGroup>
                              {BRAZILIAN_STATES.map((state) => (
                                <CommandItem
                                  key={state.uf}
                                  value={`${state.uf} ${state.name}`}
                                  onSelect={() => {
                                    setStateValue(state.uf);
                                    setStateOpen(false);
                                  }}
                                >
                                  <Check
                                    className={cn(
                                      "mr-2 h-4 w-4",
                                      stateValue === state.uf ? "opacity-100" : "opacity-0"
                                    )}
                                  />
                                  {state.uf} - {state.name}
                                </CommandItem>
                              ))}
                            </CommandGroup>
                          </CommandList>
                        </Command>
                      </PopoverContent>
                    </Popover>
                  </div>

                  <div className="grid md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="city">Cidade *</Label>
                      <Input
                        id="city"
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        placeholder="Ex: Feira de Santana"
                        required
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="businessSegment">Segmento *</Label>
                      <Input
                        id="businessSegment"
                        value={businessSegment}
                        onChange={(e) => setBusinessSegment(e.target.value)}
                        placeholder="Ex: Moda, Alimentação..."
                        required
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="description">Descrição</Label>
                    <Input
                      id="description"
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      placeholder="Breve descrição da sua loja"
                      maxLength={200}
                    />
                  </div>

                  <Button type="submit" className="w-full h-11" disabled={isLoading}>
                    <Store className="h-4 w-4 mr-2" />
                    {isLoading ? "Criando loja..." : "Criar Minha Loja"}
                  </Button>
                </form>
              </Card>
            </div>
          </>
        ) : (
          <>
            {/* Lado Esquerdo - Benefícios para Lojistas */}
            <div className="hidden lg:flex flex-1 bg-gradient-to-br from-primary via-primary/95 to-primary/90 relative overflow-hidden">
              <Link 
                to="/para-empresas" 
                className="absolute top-8 left-8 inline-flex items-center gap-2 text-sm text-primary-foreground/80 hover:text-primary-foreground transition-colors z-10"
              >
                <ArrowLeft className="h-4 w-4" />
                Voltar
              </Link>

              {/* Padrão de grade decorativo sutil */}
              <div className="absolute inset-0 bg-grid-white/[0.05] bg-[size:32px_32px]" />
              
              {/* Overlay com gradiente suave */}
              <div className="absolute inset-0 bg-gradient-to-br from-primary/20 via-transparent to-transparent" />

              {/* Conteúdo */}
              <div className="relative w-full h-full flex flex-col items-center justify-center px-16 py-20 text-primary-foreground">
                <div className="max-w-xl space-y-10">
                  {/* Título Principal */}
                  <div className="space-y-6">
                    <div className="inline-block p-3 bg-white/10 rounded-2xl backdrop-blur-sm">
                      <Store className="h-12 w-12 text-primary-foreground" />
                    </div>
                    <h1 className="text-5xl font-bold leading-tight">
                      Simplifique a gestão<br />com nosso painel
                    </h1>
                    <p className="text-xl text-primary-foreground/90 leading-relaxed">
                      Gerencie seu e-commerce de forma intuitiva com nosso dashboard amigável para lojistas
                    </p>
                  </div>

                  {/* Lista de Benefícios */}
                  <div className="space-y-5">
                    <div className="flex items-start gap-4 p-5 bg-white/10 rounded-2xl backdrop-blur-sm border border-white/20 hover:bg-white/15 transition-all">
                      <div className="p-2.5 bg-white/20 rounded-xl">
                        <ShoppingBag className="h-6 w-6" />
                      </div>
                      <div>
                        <h3 className="font-semibold text-lg mb-1">Catálogo Completo</h3>
                        <p className="text-primary-foreground/80 text-sm">
                          Gerencie produtos, categorias e estoque facilmente
                        </p>
                      </div>
                    </div>

                    <div className="flex items-start gap-4 p-5 bg-white/10 rounded-2xl backdrop-blur-sm border border-white/20 hover:bg-white/15 transition-all">
                      <div className="p-2.5 bg-white/20 rounded-xl">
                        <TrendingUp className="h-6 w-6" />
                      </div>
                      <div>
                        <h3 className="font-semibold text-lg mb-1">Vendas em Tempo Real</h3>
                        <p className="text-primary-foreground/80 text-sm">
                          Acompanhe pedidos e receitas instantaneamente
                        </p>
                      </div>
                    </div>

                    <div className="flex items-start gap-4 p-5 bg-white/10 rounded-2xl backdrop-blur-sm border border-white/20 hover:bg-white/15 transition-all">
                      <div className="p-2.5 bg-white/20 rounded-xl">
                        <BarChart3 className="h-6 w-6" />
                      </div>
                      <div>
                        <h3 className="font-semibold text-lg mb-1">Relatórios Detalhados</h3>
                        <p className="text-primary-foreground/80 text-sm">
                          Analise o desempenho da sua loja com dados precisos
                        </p>
                      </div>
                    </div>

                    <div className="flex items-start gap-4 p-5 bg-white/10 rounded-2xl backdrop-blur-sm border border-white/20 hover:bg-white/15 transition-all">
                      <div className="p-2.5 bg-white/20 rounded-xl">
                        <Zap className="h-6 w-6" />
                      </div>
                      <div>
                        <h3 className="font-semibold text-lg mb-1">Configuração Rápida</h3>
                        <p className="text-primary-foreground/80 text-sm">
                          Sua loja online funcionando em minutos
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Elementos decorativos */}
                <div className="absolute top-10 right-10 w-72 h-72 bg-white/5 rounded-full blur-3xl" />
                <div className="absolute bottom-10 left-10 w-96 h-96 bg-white/5 rounded-full blur-3xl" />
              </div>
            </div>

            {/* Lado Direito - Formulário */}
            <div className="flex-1 flex items-center justify-center p-8 lg:p-12 bg-background">
              <Link 
                to="/para-empresas" 
                className="lg:hidden absolute top-6 left-6 inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors"
              >
                <ArrowLeft className="h-4 w-4" />
                Voltar
              </Link>

              <div className="w-full max-w-md space-y-8">
                {/* Logo e Boas-vindas */}
                <div className="text-center space-y-4">
                  <img src={vitrineLogo} alt="Vitrine Digital" className="h-12 w-auto mx-auto" />
                  <div>
                    <h2 className="text-3xl font-bold mb-2">Bem-vindo de volta</h2>
                    <p className="text-muted-foreground">
                      Faça login na sua conta de lojista
                    </p>
                  </div>
                </div>

                <Tabs defaultValue={defaultTab} className="w-full">
                  <TabsList className="grid w-full grid-cols-2 mb-8 h-11">
                    <TabsTrigger value="login" className="text-base">
                      Entrar
                    </TabsTrigger>
                    <TabsTrigger value="signup" className="text-base">
                      Criar Conta
                    </TabsTrigger>
                  </TabsList>

                  <TabsContent value="login" className="space-y-5">
                    <form onSubmit={handleLogin} className="space-y-5">
                      <div className="space-y-2">
                        <Label htmlFor="login-email">Email</Label>
                        <Input
                          id="login-email"
                          type="email"
                          value={loginEmail}
                          onChange={(e) => setLoginEmail(e.target.value)}
                          placeholder="seu@email.com"
                          className="h-12"
                          required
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
                          className="h-12"
                          required
                        />
                      </div>

                      <Button 
                        type="submit" 
                        className="w-full h-12 text-base" 
                        disabled={isLoading}
                      >
                        {isLoading ? "Entrando..." : "Entrar"}
                      </Button>
                    </form>

                    <div className="text-center pt-4 border-t">
                      <p className="text-sm text-muted-foreground">
                        É cliente?{" "}
                        <Link to="/cliente/auth" className="text-primary hover:underline font-medium">
                          Compre aqui
                        </Link>
                      </p>
                    </div>
                  </TabsContent>

                  <TabsContent value="signup" className="space-y-4">
                    <form onSubmit={handleSignup} className="space-y-4">
                      <div className="space-y-2">
                        <Label htmlFor="storeName">Nome da Loja</Label>
                        <Input
                          id="storeName"
                          value={storeName}
                          onChange={(e) => setStoreName(e.target.value)}
                          placeholder="Minha Loja"
                          className="h-11"
                          required
                        />
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="whatsapp">WhatsApp</Label>
                        <Input
                          id="whatsapp"
                          value={whatsapp}
                          onChange={(e) => setWhatsapp(e.target.value.replace(/\D/g, ""))}
                          placeholder="11999999999"
                          className="h-11"
                          required
                        />
                      </div>

                      <div className="space-y-2">
                        <Label>Estado</Label>
                        <Popover open={stateOpen} onOpenChange={setStateOpen}>
                          <PopoverTrigger asChild>
                            <Button
                              variant="outline"
                              role="combobox"
                              aria-expanded={stateOpen}
                              className="w-full justify-between h-11 font-normal"
                            >
                              {stateValue 
                                ? BRAZILIAN_STATES.find((state) => state.uf === stateValue)?.name 
                                : "Selecione o estado..."}
                              <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                            </Button>
                          </PopoverTrigger>
                          <PopoverContent className="w-full p-0" align="start">
                            <Command>
                              <CommandInput placeholder="Buscar estado..." />
                              <CommandList>
                                <CommandEmpty>Nenhum estado encontrado.</CommandEmpty>
                                <CommandGroup>
                                  {BRAZILIAN_STATES.map((state) => (
                                    <CommandItem
                                      key={state.uf}
                                      value={`${state.uf} ${state.name}`}
                                      onSelect={() => {
                                        setStateValue(state.uf);
                                        setStateOpen(false);
                                      }}
                                    >
                                      <Check
                                        className={cn(
                                          "mr-2 h-4 w-4",
                                          stateValue === state.uf ? "opacity-100" : "opacity-0"
                                        )}
                                      />
                                      {state.uf} - {state.name}
                                    </CommandItem>
                                  ))}
                                </CommandGroup>
                              </CommandList>
                            </Command>
                          </PopoverContent>
                        </Popover>
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="city">Cidade</Label>
                        <Input
                          id="city"
                          value={city}
                          onChange={(e) => setCity(e.target.value)}
                          placeholder="Ex: Feira de Santana"
                          className="h-11"
                          required
                        />
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="businessSegment">Segmento</Label>
                        <Input
                          id="businessSegment"
                          value={businessSegment}
                          onChange={(e) => setBusinessSegment(e.target.value)}
                          placeholder="Ex: Moda, Alimentação..."
                          className="h-11"
                          required
                        />
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="description">Descrição (opcional)</Label>
                        <Input
                          id="description"
                          value={description}
                          onChange={(e) => setDescription(e.target.value)}
                          placeholder="Breve descrição da sua loja"
                          className="h-11"
                          maxLength={200}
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
                          className="h-11"
                          required
                        />
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="signup-password">Senha</Label>
                        <Input
                          id="signup-password"
                          type="password"
                          value={signupPassword}
                          onChange={(e) => setSignupPassword(e.target.value)}
                          placeholder="Mínimo 8 caracteres"
                          className="h-11"
                          required
                          minLength={8}
                        />
                      </div>

                      <Button 
                        type="submit" 
                        className="w-full h-11" 
                        disabled={isLoading}
                      >
                        <Store className="h-4 w-4 mr-2" />
                        {isLoading ? "Criando conta..." : "Criar Minha Loja"}
                      </Button>

                      <p className="text-xs text-muted-foreground text-center pt-2">
                        Ao cadastrar-se, você concorda com os Termos de Uso
                      </p>
                    </form>
                  </TabsContent>
                </Tabs>
              </div>
            </div>
          </>
        )}
      </div>
    </>
  );
}
