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
import { Checkbox } from "@/components/ui/checkbox";
import { Store, ArrowLeft, ShoppingBag, TrendingUp, BarChart3, Zap, Loader2, CheckCircle2, AlertCircle, Info, MessageCircle } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";

import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { SegmentSelector } from "@/components/shared/SegmentSelector";
import vitrineLogo from "@/assets/vitrine-digital-logo.png";
import { SEOHead } from "@/components/SEOHead";
import { cn, generateCitySlug } from "@/lib/utils";
import { getCityFromZipCode, formatZipCode } from "@/lib/shipping";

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
  zipCode: z.string()
    .trim()
    .min(8, "CEP é obrigatório")
    .regex(/^\d{5}-?\d{3}$/, "CEP inválido"),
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

interface LoginErrors {
  email?: string;
  password?: string;
}

interface SignupErrors {
  storeName?: string;
  whatsapp?: string;
  zipCode?: string;
  state?: string;
  city?: string;
  businessSegment?: string;
  email?: string;
  password?: string;
}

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
  const [loginErrors, setLoginErrors] = useState<LoginErrors>({});

  // Forgot password states
  const [showForgotPassword, setShowForgotPassword] = useState(false);
  const [forgotEmail, setForgotEmail] = useState("");
  const [isResettingPassword, setIsResettingPassword] = useState(false);
  const [forgotEmailError, setForgotEmailError] = useState<string | undefined>();

  // Signup states
  const [signupEmail, setSignupEmail] = useState("");
  const [signupPassword, setSignupPassword] = useState("");
  const [storeName, setStoreName] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [zipCode, setZipCode] = useState("");
  const [stateValue, setStateValue] = useState("");
  const [city, setCity] = useState("");
  const [businessSegment, setBusinessSegment] = useState("");
  const [description, setDescription] = useState("");
  const [streetValue, setStreetValue] = useState("");
  const [neighborhoodValue, setNeighborhoodValue] = useState("");
  const [streetNumberValue, setStreetNumberValue] = useState("");
  const [complementValue, setComplementValue] = useState("");
  const [isLoadingCep, setIsLoadingCep] = useState(false);
  const [isCepVerified, setIsCepVerified] = useState(false);
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [signupErrors, setSignupErrors] = useState<SignupErrors>({});

  useEffect(() => {
    // Check if user is already logged in
    const checkUser = async () => {
      const { data: { session }, error } = await supabase.auth.getSession();
      
      // Se não há sessão válida ou houve erro, resetar estados
      if (error || !session?.user) {
        setIsLoggedInWithoutStore(false);
        setCurrentUserEmail("");
        return;
      }

      // Verificar se já tem loja
      const { data: storeData } = await supabase
        .from("stores")
        .select("id")
        .eq("user_id", session.user.id)
        .maybeSingle();
      
      if (storeData) {
        // JÁ tem loja → ir para admin
        navigate("/admin");
      } else {
        // NÃO tem loja → ficar na página e mostrar apenas cadastro de loja
        setIsLoggedInWithoutStore(true);
        setCurrentUserEmail(session.user.email || "");
      }
    };

    checkUser();

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_OUT') {
        // Limpar estados quando usuário faz logout
        setIsLoggedInWithoutStore(false);
        setCurrentUserEmail("");
      } else if (session?.user && (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED')) {
        // Recheck store on sign in or token refresh
        checkUser();
      }
    });

    return () => subscription.unsubscribe();
  }, [navigate]);

  // Clear login error when user types
  const clearLoginError = (field: keyof LoginErrors) => {
    if (loginErrors[field]) {
      setLoginErrors(prev => ({ ...prev, [field]: undefined }));
    }
  };

  // Clear signup error when user types
  const clearSignupError = (field: keyof SignupErrors) => {
    if (signupErrors[field]) {
      setSignupErrors(prev => ({ ...prev, [field]: undefined }));
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setLoginErrors({});

    const result = loginSchema.safeParse({
      email: loginEmail,
      password: loginPassword,
    });

    if (!result.success) {
      const newErrors: LoginErrors = {};
      result.error.issues.forEach((issue) => {
        const field = issue.path[0] as keyof LoginErrors;
        newErrors[field] = issue.message;
      });
      setLoginErrors(newErrors);
      setIsLoading(false);
      return;
    }

    const { data, error } = await supabase.auth.signInWithPassword({
      email: result.data.email,
      password: result.data.password,
    });

    if (error) {
      if (error.message.includes("Invalid login credentials")) {
        setLoginErrors({
          email: "Email ou senha incorretos",
          password: "Email ou senha incorretos"
        });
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
      .maybeSingle();

    if (!storeData) {
      // Manter o usuário logado e permitir criar a loja
      setIsLoggedInWithoutStore(true);
      setCurrentUserEmail(data.user.email || "");
      toast.info("Você ainda não tem uma loja. Complete o cadastro abaixo para criar!");
      setIsLoading(false);
      return;
    }

    toast.success("Login realizado com sucesso!");
    // Navigation handled by onAuthStateChange
  };

  const handleForgotPassword = async () => {
    setForgotEmailError(undefined);
    
    if (!forgotEmail) {
      setForgotEmailError("Digite seu email");
      return;
    }

    const emailValidation = z.string().email().safeParse(forgotEmail);
    if (!emailValidation.success) {
      setForgotEmailError("Email inválido");
      return;
    }

    setIsResettingPassword(true);

    const { error } = await supabase.auth.resetPasswordForEmail(forgotEmail, {
      redirectTo: `${window.location.origin}/reset-password`,
    });

    if (error) {
      setForgotEmailError("Erro ao enviar email de recuperação");
      toast.error("Erro ao enviar email de recuperação: " + error.message);
    } else {
      toast.success("Email de recuperação enviado! Verifique sua caixa de entrada.");
      setShowForgotPassword(false);
      setForgotEmail("");
    }

    setIsResettingPassword(false);
  };

  const checkMarketplaceCoverage = async (cityName: string) => {
    const slug = generateCitySlug(cityName);

    const { data } = await supabase
      .from('marketplace_cities')
      .select('name, stores_count')
      .eq('slug', slug)
      .maybeSingle();

    return data;
  };

  const handleCepLookup = async (cepValue: string) => {
    const cleaned = cepValue.replace(/\D/g, '');
    if (cleaned.length !== 8) return;
    
    setIsLoadingCep(true);
    setIsCepVerified(false);
    
    const cityData = await getCityFromZipCode(cleaned);
    
    if (cityData) {
      setCity(cityData.city);
      setStateValue(cityData.state);
      setStreetValue(cityData.street || "");
      setNeighborhoodValue(cityData.neighborhood || "");
      setIsCepVerified(true);
      clearSignupError("zipCode");
      clearSignupError("city");
      clearSignupError("state");
      
      // Check marketplace coverage
      const marketplaceCity = await checkMarketplaceCoverage(cityData.city);
      
      if (marketplaceCity && marketplaceCity.stores_count > 0) {
        toast.success(`${cityData.city}/${cityData.state} - ${marketplaceCity.stores_count} loja(s) já no marketplace!`);
      } else {
        toast.info(`${cityData.city}/${cityData.state} - Você será a primeira loja nesta cidade!`, {
          duration: 5000,
          icon: '🎉',
        });
      }
    } else {
      setSignupErrors(prev => ({ ...prev, zipCode: "CEP não encontrado" }));
      toast.error("CEP não encontrado. Verifique se digitou corretamente.");
      setIsCepVerified(false);
    }
    
    setIsLoadingCep(false);
  };

  const handleZipCodeChange = (value: string) => {
    const formatted = formatZipCode(value);
    setZipCode(formatted);
    setIsCepVerified(false);
    clearSignupError("zipCode");
    
    // Auto-lookup when CEP is complete
    if (value.replace(/\D/g, '').length === 8) {
      handleCepLookup(value);
    }
  };

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setSignupErrors({});
    
    if (!acceptedTerms) {
      toast.error("Você precisa aceitar os Termos de Uso e Política de Privacidade");
      return;
    }

    setIsLoading(true);

    const schemaToUse = isLoggedInWithoutStore 
      ? signupSchema.omit({ email: true, password: true })
      : signupSchema;

    const dataToValidate = isLoggedInWithoutStore
      ? { storeName, whatsapp, zipCode, state: stateValue, city, businessSegment, description: description || undefined }
      : { storeName, whatsapp, zipCode, state: stateValue, city, businessSegment, description: description || undefined, email: signupEmail, password: signupPassword };

    const result = schemaToUse.safeParse(dataToValidate);

    if (!result.success) {
      const newErrors: SignupErrors = {};
      result.error.issues.forEach((issue) => {
        const field = issue.path[0] as keyof SignupErrors;
        newErrors[field] = issue.message;
      });
      setSignupErrors(newErrors);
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
        email: signupEmail,
        password: signupPassword,
        options: {
          emailRedirectTo: redirectUrl,
        },
      });

      if (authError) {
        if (authError.message.includes("already registered")) {
          setSignupErrors({ email: "Este email já está cadastrado" });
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

    // Usar cidade diretamente da API (já normalizada)
    const { error: storeError } = await supabase
      .from("stores")
      .insert({
        user_id: userId,
        name: result.data.storeName,
        slug: slug,
        whatsapp: result.data.whatsapp,
        state: result.data.state,
        city: result.data.city,
        zip_code: result.data.zipCode.replace(/\D/g, ''),
        street: streetValue || null,
        neighborhood: neighborhoodValue || null,
        street_number: streetNumberValue || null,
        complement: complementValue || null,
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

    // Plano Básico é atribuído automaticamente pelo trigger do banco

    toast.success("Loja criada com sucesso!");
    navigate("/admin");
  };

  // Error message component
  const FieldError = ({ message }: { message?: string }) => {
    if (!message) return null;
    return (
      <p className="text-sm text-destructive flex items-center gap-1.5 mt-1">
        <AlertCircle className="h-3.5 w-3.5 flex-shrink-0" />
        {message}
      </p>
    );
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

              <div className="relative w-full h-full flex flex-col items-center justify-center px-12 py-16 text-primary-foreground">
                <div className="max-w-xl text-center space-y-6">
                  <div className="inline-block p-2.5 bg-white/10 rounded-2xl backdrop-blur-sm">
                    <Store className="h-12 w-12 text-primary-foreground" />
                  </div>
                  <h1 className="text-4xl font-bold leading-tight">
                    Está quase lá!
                  </h1>
                  <p className="text-lg text-primary-foreground/90 leading-relaxed">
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

                <Alert className="mb-6 border-primary/30 bg-primary/5">
                  <Info className="h-4 w-4 text-primary" />
                  <AlertDescription className="text-sm text-foreground">
                    Você está logado como <span className="font-semibold">{currentUserEmail}</span>. 
                    Sua loja será vinculada a esta mesma conta — assim você gerencia tudo em um só lugar!
                  </AlertDescription>
                </Alert>

                <div className="text-center mb-8">
                  <h2 className="text-2xl font-bold mb-2">Complete seu cadastro</h2>
                  <p className="text-sm text-muted-foreground">
                    Conta: <span className="font-medium text-foreground">{currentUserEmail}</span>
                  </p>
                  <Button 
                    type="button"
                    variant="link" 
                    size="sm" 
                    className="text-muted-foreground hover:text-foreground mt-1"
                    onClick={async () => {
                      try {
                        await supabase.auth.signOut();
                      } catch (e) {
                        console.warn("SignOut warning:", e);
                      }
                      // Clear all Supabase tokens from storage
                      const keysToRemove = Object.keys(localStorage).filter(
                        key => key.startsWith('sb-') || key.includes('supabase')
                      );
                      keysToRemove.forEach(key => localStorage.removeItem(key));
                      const sessionKeys = Object.keys(sessionStorage).filter(
                        key => key.startsWith('sb-') || key.includes('supabase')
                      );
                      sessionKeys.forEach(key => sessionStorage.removeItem(key));
                      
                      setIsLoggedInWithoutStore(false);
                      setCurrentUserEmail("");
                      toast.info("Você foi desconectado");
                    }}
                  >
                    Usar outra conta
                  </Button>
                </div>

                <form onSubmit={handleSignup} className="space-y-4">
                  <div className="grid md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="storeName">Nome da Loja *</Label>
                      <Input
                        id="storeName"
                        value={storeName}
                        onChange={(e) => {
                          setStoreName(e.target.value);
                          clearSignupError("storeName");
                        }}
                        placeholder="Minha Loja"
                        required
                        className={cn(
                          signupErrors.storeName && "border-destructive focus-visible:ring-destructive"
                        )}
                      />
                      <FieldError message={signupErrors.storeName} />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="whatsapp">WhatsApp *</Label>
                      <Input
                        id="whatsapp"
                        value={whatsapp}
                        onChange={(e) => {
                          setWhatsapp(e.target.value.replace(/\D/g, ""));
                          clearSignupError("whatsapp");
                        }}
                        placeholder="11999999999"
                        required
                        className={cn(
                          signupErrors.whatsapp && "border-destructive focus-visible:ring-destructive"
                        )}
                      />
                      <FieldError message={signupErrors.whatsapp} />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="zipCode" className="flex items-center gap-2">
                      CEP *
                      {isLoadingCep && <Loader2 className="h-3 w-3 animate-spin" />}
                      {isCepVerified && <CheckCircle2 className="h-3 w-3 text-green-500" />}
                    </Label>
                    <Input
                      id="zipCode"
                      value={zipCode}
                      onChange={(e) => handleZipCodeChange(e.target.value)}
                      placeholder="00000-000"
                      maxLength={9}
                      required
                      className={cn(
                        signupErrors.zipCode && "border-destructive focus-visible:ring-destructive"
                      )}
                    />
                    <FieldError message={signupErrors.zipCode} />
                    {!signupErrors.zipCode && (
                      <p className="text-xs text-muted-foreground">
                        Digite o CEP para preencher automaticamente cidade e estado
                      </p>
                    )}
                  </div>

                  <div className="grid md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="city" className="flex items-center gap-2">
                        Cidade *
                        {isCepVerified && <span className="text-xs text-green-600">✓ Verificada</span>}
                      </Label>
                      <Input
                        id="city"
                        value={city}
                        readOnly
                        className={cn("bg-muted/50", !city && "text-muted-foreground")}
                        placeholder="Preenchido pelo CEP"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="state" className="flex items-center gap-2">
                        Estado *
                        {isCepVerified && <span className="text-xs text-green-600">✓ Verificado</span>}
                      </Label>
                      <Input
                        id="state"
                        value={stateValue ? BRAZILIAN_STATES.find(s => s.uf === stateValue)?.name || stateValue : ""}
                        readOnly
                        className={cn("bg-muted/50", !stateValue && "text-muted-foreground")}
                        placeholder="Preenchido pelo CEP"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label className="flex items-center gap-2">
                      Rua
                      {isCepVerified && streetValue && <span className="text-xs text-green-600">✓</span>}
                    </Label>
                    <Input
                      value={streetValue}
                      onChange={(e) => setStreetValue(e.target.value)}
                      className={cn(isCepVerified && streetValue && "bg-muted/50")}
                      placeholder="Preenchido pelo CEP ou digite manualmente"
                    />
                  </div>

                  <div className="grid md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label className="flex items-center gap-2">
                        Bairro
                        {isCepVerified && neighborhoodValue && <span className="text-xs text-green-600">✓</span>}
                      </Label>
                      <Input
                        value={neighborhoodValue}
                        onChange={(e) => setNeighborhoodValue(e.target.value)}
                        className={cn(isCepVerified && neighborhoodValue && "bg-muted/50")}
                        placeholder="Preenchido pelo CEP"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="streetNumber">Número</Label>
                      <Input
                        id="streetNumber"
                        value={streetNumberValue}
                        onChange={(e) => setStreetNumberValue(e.target.value)}
                        placeholder="Ex: 123"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="complement">Complemento</Label>
                    <Input
                      id="complement"
                      value={complementValue}
                      onChange={(e) => setComplementValue(e.target.value)}
                      placeholder="Ex: Sala 101, Bloco A (opcional)"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label>Segmento do Negócio *</Label>
                    <SegmentSelector
                      value={businessSegment}
                      onChange={(val) => {
                        setBusinessSegment(val);
                        clearSignupError("businessSegment");
                      }}
                      required
                      showLabels={false}
                    />
                    <FieldError message={signupErrors.businessSegment} />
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


                  <div className="flex items-start space-x-3 pt-2">
                    <Checkbox 
                      id="merchant-terms-simple" 
                      checked={acceptedTerms}
                      onCheckedChange={(checked) => setAcceptedTerms(checked === true)}
                    />
                    <Label htmlFor="merchant-terms-simple" className="text-sm text-muted-foreground leading-tight cursor-pointer">
                      Li e aceito os{" "}
                      <Link to="/termos" target="_blank" className="text-primary hover:underline">
                        Termos de Uso
                      </Link>{" "}
                      e a{" "}
                      <Link to="/privacidade" target="_blank" className="text-primary hover:underline">
                        Política de Privacidade
                      </Link>
                    </Label>
                  </div>

                  <Button type="submit" className="w-full h-11" disabled={isLoading || !acceptedTerms}>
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
              <div className="relative w-full h-full flex flex-col items-center justify-center px-12 py-16 text-primary-foreground">
                <div className="max-w-xl space-y-6">
                  {/* Título Principal */}
                  <div className="space-y-4">
                    <div className="inline-block p-2.5 bg-white/10 rounded-2xl backdrop-blur-sm">
                      <Store className="h-10 w-10 text-primary-foreground" />
                    </div>
                    <h1 className="text-4xl font-bold leading-tight">
                      Simplifique a gestão<br />com nosso painel
                    </h1>
                    <p className="text-lg text-primary-foreground/90 leading-relaxed">
                      Gerencie seu e-commerce de forma intuitiva com nosso dashboard amigável para lojistas
                    </p>
                  </div>

                  {/* Lista de Benefícios */}
                  <div className="space-y-3">
                    <div className="flex items-start gap-3 p-4 bg-white/10 rounded-xl backdrop-blur-sm border border-white/20 hover:bg-white/15 transition-all">
                      <div className="p-2 bg-white/20 rounded-lg">
                        <ShoppingBag className="h-5 w-5" />
                      </div>
                      <div>
                        <h3 className="font-semibold mb-0.5">Catálogo Completo</h3>
                        <p className="text-primary-foreground/80 text-sm">
                          Gerencie produtos, categorias e estoque facilmente
                        </p>
                      </div>
                    </div>

                    <div className="flex items-start gap-3 p-4 bg-white/10 rounded-xl backdrop-blur-sm border border-white/20 hover:bg-white/15 transition-all">
                      <div className="p-2 bg-white/20 rounded-lg">
                        <TrendingUp className="h-5 w-5" />
                      </div>
                      <div>
                        <h3 className="font-semibold mb-0.5">Vendas em Tempo Real</h3>
                        <p className="text-primary-foreground/80 text-sm">
                          Acompanhe pedidos e receitas instantaneamente
                        </p>
                      </div>
                    </div>

                    <div className="flex items-start gap-3 p-4 bg-white/10 rounded-xl backdrop-blur-sm border border-white/20 hover:bg-white/15 transition-all">
                      <div className="p-2 bg-white/20 rounded-lg">
                        <BarChart3 className="h-5 w-5" />
                      </div>
                      <div>
                        <h3 className="font-semibold mb-0.5">Relatórios Detalhados</h3>
                        <p className="text-primary-foreground/80 text-sm">
                          Analise o desempenho da sua loja com dados precisos
                        </p>
                      </div>
                    </div>

                    <div className="flex items-start gap-3 p-4 bg-white/10 rounded-xl backdrop-blur-sm border border-white/20 hover:bg-white/15 transition-all">
                      <div className="p-2 bg-white/20 rounded-lg">
                        <Zap className="h-5 w-5" />
                      </div>
                      <div>
                        <h3 className="font-semibold mb-0.5">Configuração Rápida</h3>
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

              <div className="w-full max-w-md space-y-6">
                {/* Logo e Boas-vindas */}
                <div className="text-center space-y-3">
                  <img src={vitrineLogo} alt="Vitrine Digital" className="h-10 w-auto mx-auto" />
                  <div>
                    <h2 className="text-2xl font-bold mb-1">Bem-vindo de volta</h2>
                    <p className="text-sm text-muted-foreground">
                      Faça login na sua conta de lojista
                    </p>
                  </div>
                </div>

                <div className="w-full space-y-6">
                  <form onSubmit={handleLogin} className="space-y-4">
                    <div className="space-y-1.5">
                      <Label htmlFor="login-email">Email</Label>
                      <Input
                        id="login-email"
                        type="email"
                        value={loginEmail}
                        onChange={(e) => {
                          setLoginEmail(e.target.value);
                          clearLoginError("email");
                        }}
                        placeholder="seu@email.com"
                        className={cn(
                          "h-10",
                          loginErrors.email && "border-destructive focus-visible:ring-destructive"
                        )}
                        required
                      />
                      <FieldError message={loginErrors.email} />
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="login-password">Senha</Label>
                      <Input
                        id="login-password"
                        type="password"
                        value={loginPassword}
                        onChange={(e) => {
                          setLoginPassword(e.target.value);
                          clearLoginError("password");
                        }}
                        placeholder="••••••••"
                        className={cn(
                          "h-10",
                          loginErrors.password && "border-destructive focus-visible:ring-destructive"
                        )}
                        required
                      />
                      <FieldError message={loginErrors.password} />
                    </div>

                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={() => setShowForgotPassword(true)}
                        className="text-sm text-primary hover:underline"
                      >
                        Esqueci minha senha
                      </button>
                    </div>

                    <Button 
                      type="submit" 
                      className="w-full h-10" 
                      disabled={isLoading}
                    >
                      {isLoading ? "Entrando..." : "Entrar"}
                    </Button>
                  </form>

                  <div className="text-center pt-3 border-t">
                    <p className="text-sm text-muted-foreground">
                      É cliente?{" "}
                      <Link to="/cliente/auth" className="text-primary hover:underline font-medium">
                        Compre aqui
                      </Link>
                    </p>
                  </div>

                  {/* WhatsApp CTA for new merchants */}
                  <div className="pt-4 border-t space-y-3">
                    <p className="text-sm text-center text-muted-foreground">
                      Ainda não tem conta? Fale conosco pelo WhatsApp
                    </p>
                    <a 
                      href="https://wa.me/5575992794737?text=Olá! Tenho interesse em cadastrar minha empresa na Vitrine Digital. Gostaria de saber mais! 😊" 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="block"
                    >
                      <Button 
                        type="button"
                        variant="outline" 
                        className="w-full h-10 gap-2 border-green-500 text-green-600 hover:bg-green-50 hover:text-green-700"
                      >
                        <MessageCircle className="h-4 w-4" />
                        Cadastrar via WhatsApp
                      </Button>
                    </a>
                  </div>
                </div>
                        <Label htmlFor="login-email">Email</Label>
                        <Input
                          id="login-email"
                          type="email"
                          value={loginEmail}
                          onChange={(e) => {
                            setLoginEmail(e.target.value);
                            clearLoginError("email");
                          }}
                          placeholder="seu@email.com"
                          className={cn(
                            "h-10",
                            loginErrors.email && "border-destructive focus-visible:ring-destructive"
                          )}
                          required
                        />
                        <FieldError message={loginErrors.email} />
                      </div>

                      <div className="space-y-1.5">
                        <Label htmlFor="login-password">Senha</Label>
                        <Input
                          id="login-password"
                          type="password"
                          value={loginPassword}
                          onChange={(e) => {
                            setLoginPassword(e.target.value);
                            clearLoginError("password");
                          }}
                          placeholder="••••••••"
                          className={cn(
                            "h-10",
                            loginErrors.password && "border-destructive focus-visible:ring-destructive"
                          )}
                          required
                        />
                        <FieldError message={loginErrors.password} />
                      </div>

                      <div className="flex justify-end">
                        <button
                          type="button"
                          onClick={() => setShowForgotPassword(true)}
                          className="text-sm text-primary hover:underline"
                        >
                          Esqueci minha senha
                        </button>
                      </div>

                      <Button 
                        type="submit" 
                        className="w-full h-10" 
                        disabled={isLoading}
                      >
                        {isLoading ? "Entrando..." : "Entrar"}
                      </Button>
                    </form>

                    <div className="text-center pt-3 border-t">
                      <p className="text-sm text-muted-foreground">
                        É cliente?{" "}
                        <Link to="/cliente/auth" className="text-primary hover:underline font-medium">
                          Compre aqui
                        </Link>
                      </p>
                    </div>
                  </TabsContent>

                  <TabsContent value="signup" className="space-y-3">
                    <form onSubmit={handleSignup} className="space-y-3">
                      <div className="space-y-1.5">
                        <Label htmlFor="storeName">Nome da Loja</Label>
                        <Input
                          id="storeName"
                          value={storeName}
                          onChange={(e) => {
                            setStoreName(e.target.value);
                            clearSignupError("storeName");
                          }}
                          placeholder="Minha Loja"
                          className={cn(
                            "h-10",
                            signupErrors.storeName && "border-destructive focus-visible:ring-destructive"
                          )}
                          required
                        />
                        <FieldError message={signupErrors.storeName} />
                      </div>

                      <div className="space-y-1.5">
                        <Label htmlFor="whatsapp">WhatsApp</Label>
                        <Input
                          id="whatsapp"
                          value={whatsapp}
                          onChange={(e) => {
                            setWhatsapp(e.target.value.replace(/\D/g, ""));
                            clearSignupError("whatsapp");
                          }}
                          placeholder="11999999999"
                          className={cn(
                            "h-10",
                            signupErrors.whatsapp && "border-destructive focus-visible:ring-destructive"
                          )}
                          required
                        />
                        <FieldError message={signupErrors.whatsapp} />
                      </div>

                      <div className="space-y-1.5">
                        <Label htmlFor="signup-zipCode" className="flex items-center gap-2">
                          CEP
                          {isLoadingCep && <Loader2 className="h-3 w-3 animate-spin" />}
                          {isCepVerified && <CheckCircle2 className="h-3 w-3 text-green-500" />}
                        </Label>
                        <Input
                          id="signup-zipCode"
                          value={zipCode}
                          onChange={(e) => handleZipCodeChange(e.target.value)}
                          placeholder="00000-000"
                          maxLength={9}
                          className={cn(
                            "h-10",
                            signupErrors.zipCode && "border-destructive focus-visible:ring-destructive"
                          )}
                          required
                        />
                        <FieldError message={signupErrors.zipCode} />
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-1.5">
                          <Label htmlFor="signup-city">Cidade</Label>
                          <Input
                            id="signup-city"
                            value={city}
                            readOnly
                            className={cn("h-10 bg-muted/50", !city && "text-muted-foreground")}
                            placeholder="Via CEP"
                          />
                        </div>
                        <div className="space-y-1.5">
                          <Label htmlFor="signup-state">Estado</Label>
                          <Input
                            id="signup-state"
                            value={stateValue}
                            readOnly
                            className={cn("h-10 bg-muted/50", !stateValue && "text-muted-foreground")}
                            placeholder="Via CEP"
                          />
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <Label className="flex items-center gap-2">
                          Rua
                          {isCepVerified && streetValue && <span className="text-xs text-green-600">✓</span>}
                        </Label>
                        <Input
                          value={streetValue}
                          onChange={(e) => setStreetValue(e.target.value)}
                          className={cn("h-10", isCepVerified && streetValue && "bg-muted/50")}
                          placeholder="Via CEP ou digite"
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-1.5">
                          <Label className="flex items-center gap-2">
                            Bairro
                            {isCepVerified && neighborhoodValue && <span className="text-xs text-green-600">✓</span>}
                          </Label>
                          <Input
                            value={neighborhoodValue}
                            onChange={(e) => setNeighborhoodValue(e.target.value)}
                            className={cn("h-10", isCepVerified && neighborhoodValue && "bg-muted/50")}
                            placeholder="Via CEP"
                          />
                        </div>
                        <div className="space-y-1.5">
                          <Label htmlFor="signup-streetNumber">Número</Label>
                          <Input
                            id="signup-streetNumber"
                            value={streetNumberValue}
                            onChange={(e) => setStreetNumberValue(e.target.value)}
                            className="h-10"
                            placeholder="Ex: 123"
                          />
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <Label htmlFor="signup-complement">Complemento (opcional)</Label>
                        <Input
                          id="signup-complement"
                          value={complementValue}
                          onChange={(e) => setComplementValue(e.target.value)}
                          className="h-10"
                          placeholder="Sala, Bloco..."
                        />
                      </div>

                      <div className="space-y-1.5">
                        <Label>Segmento do Negócio *</Label>
                        <SegmentSelector
                          value={businessSegment}
                          onChange={(val) => {
                            setBusinessSegment(val);
                            clearSignupError("businessSegment");
                          }}
                          required
                          showLabels={false}
                        />
                        <FieldError message={signupErrors.businessSegment} />
                      </div>

                      <div className="space-y-1.5">
                        <Label htmlFor="description">Descrição (opcional)</Label>
                        <Input
                          id="description"
                          value={description}
                          onChange={(e) => setDescription(e.target.value)}
                          placeholder="Breve descrição da sua loja"
                          className="h-10"
                          maxLength={200}
                        />
                      </div>


                      <div className="space-y-1.5">
                        <Label htmlFor="signup-email">Email</Label>
                        <Input
                          id="signup-email"
                          type="email"
                          value={signupEmail}
                          onChange={(e) => {
                            setSignupEmail(e.target.value);
                            clearSignupError("email");
                          }}
                          placeholder="seu@email.com"
                          className={cn(
                            "h-10",
                            signupErrors.email && "border-destructive focus-visible:ring-destructive"
                          )}
                          required
                        />
                        <FieldError message={signupErrors.email} />
                      </div>

                      <div className="space-y-1.5">
                        <Label htmlFor="signup-password">Senha</Label>
                        <Input
                          id="signup-password"
                          type="password"
                          value={signupPassword}
                          onChange={(e) => {
                            setSignupPassword(e.target.value);
                            clearSignupError("password");
                          }}
                          placeholder="Mínimo 8 caracteres"
                          className={cn(
                            "h-10",
                            signupErrors.password && "border-destructive focus-visible:ring-destructive"
                          )}
                          required
                          minLength={8}
                        />
                        <FieldError message={signupErrors.password} />
                      </div>

                      <div className="flex items-start space-x-3 pt-2">
                        <Checkbox 
                          id="merchant-terms" 
                          checked={acceptedTerms}
                          onCheckedChange={(checked) => setAcceptedTerms(checked === true)}
                        />
                        <Label htmlFor="merchant-terms" className="text-sm text-muted-foreground leading-tight cursor-pointer">
                          Li e aceito os{" "}
                          <Link to="/termos" target="_blank" className="text-primary hover:underline">
                            Termos de Uso
                          </Link>{" "}
                          e a{" "}
                          <Link to="/privacidade" target="_blank" className="text-primary hover:underline">
                            Política de Privacidade
                          </Link>
                        </Label>
                      </div>

                      <Button 
                        type="submit" 
                        className="w-full h-10 mt-2" 
                        disabled={isLoading}
                      >
                        <Store className="h-4 w-4 mr-2" />
                        {isLoading ? "Criando conta..." : "Criar Minha Loja"}
                      </Button>
                    </form>
                  </TabsContent>
                </Tabs>
              </div>
            </div>
          </>
        )}

        {/* Forgot Password Dialog */}
        <Dialog open={showForgotPassword} onOpenChange={(open) => {
          setShowForgotPassword(open);
          if (!open) setForgotEmailError(undefined);
        }}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Recuperar Senha</DialogTitle>
              <DialogDescription>
                Digite seu email para receber um link de recuperação de senha
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 pt-4">
              <div className="space-y-2">
                <Label htmlFor="forgot-email-merchant">Email</Label>
                <Input
                  id="forgot-email-merchant"
                  type="email"
                  value={forgotEmail}
                  onChange={(e) => {
                    setForgotEmail(e.target.value);
                    if (forgotEmailError) setForgotEmailError(undefined);
                  }}
                  placeholder="seu@email.com"
                  className={cn(
                    "h-12",
                    forgotEmailError && "border-destructive focus-visible:ring-destructive"
                  )}
                />
                <FieldError message={forgotEmailError} />
              </div>
              <Button 
                onClick={handleForgotPassword} 
                disabled={isResettingPassword}
                className="w-full h-12"
              >
                {isResettingPassword ? "Enviando..." : "Enviar Link de Recuperação"}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </>
  );
}
