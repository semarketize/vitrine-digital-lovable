import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import { Store } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { z } from "zod";
import vitrineLogo from "@/assets/vitrine-digital-logo.png";

const Signup = () => {
  const navigate = useNavigate();
  const [isLoading, setIsLoading] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [storeName, setStoreName] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [description, setDescription] = useState("");
  const [city, setCity] = useState("");
  const [businessSegment, setBusinessSegment] = useState("");

  const signupSchema = z.object({
    storeName: z.string()
      .trim()
      .min(3, "Nome da loja deve ter no mínimo 3 caracteres")
      .max(50, "Nome da loja deve ter no máximo 50 caracteres"),
    whatsapp: z.string()
      .trim()
      .min(10, "WhatsApp deve ter no mínimo 10 caracteres")
      .regex(/^[0-9]+$/, "WhatsApp deve conter apenas números"),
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
    email: z.string()
      .email("Email inválido"),
    password: z.string()
      .min(8, "Senha deve ter no mínimo 8 caracteres")
      .regex(/[A-Z]/, "Senha deve conter ao menos uma letra maiúscula")
      .regex(/[a-z]/, "Senha deve conter ao menos uma letra minúscula")
      .regex(/[0-9]/, "Senha deve conter ao menos um número")
  });

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    // Validar dados
    const result = signupSchema.safeParse({
      storeName,
      whatsapp,
      city,
      businessSegment,
      description: description || undefined,
      email,
      password
    });

    if (!result.success) {
      toast.error(result.error.issues[0].message);
      setIsLoading(false);
      return;
    }

    const { data: authData, error: authError } = await supabase.auth.signUp({
      email: result.data.email,
      password: result.data.password,
    });

    if (authError) {
      toast.error("Erro ao criar conta: " + authError.message);
      setIsLoading(false);
      return;
    }

    if (authData.user) {
      const slug = result.data.storeName
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '') // Remove acentos
        .replace(/[^a-z0-9]+/g, '-') // Substitui não alfanuméricos por -
        .replace(/^-+|-+$/g, ''); // Remove - do início/fim

      const { error: storeError } = await supabase
        .from("stores")
        .insert({
          user_id: authData.user.id,
          name: result.data.storeName,
          slug: slug,
          whatsapp: result.data.whatsapp,
          city: result.data.city,
          business_segment: result.data.businessSegment,
          description: result.data.description || null,
          primary_color: "#2253dd",
          secondary_color: "#10b981"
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
    <div className="min-h-screen bg-gradient-to-br from-[#2253dd] via-[#3264e8] to-[#4275f4] flex items-center justify-center p-4">
      <Card className="w-full max-w-sm p-6">
        <div className="flex items-center justify-center mb-6">
          <img 
            src={vitrineLogo} 
            alt="Vitrine Digital" 
            className="h-12 w-auto"
          />
        </div>

        <h1 className="text-xl font-bold text-center mb-5">Criar Conta</h1>

        <form onSubmit={handleSignup} className="space-y-3">
          <div className="space-y-1.5">
            <Label htmlFor="storeName" className="text-sm font-semibold">Nome da Loja</Label>
            <Input
              id="storeName"
              value={storeName}
              onChange={(e) => setStoreName(e.target.value)}
              placeholder="Minha Loja"
              required
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="whatsapp" className="text-sm font-semibold">WhatsApp</Label>
            <Input
              id="whatsapp"
              value={whatsapp}
              onChange={(e) => setWhatsapp(e.target.value.replace(/\D/g, ""))}
              placeholder="11999999999"
              required
            />
            <p className="text-[10px] text-muted-foreground">Apenas números, incluindo DDD</p>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="city" className="text-sm font-semibold">Cidade</Label>
            <Input
              id="city"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="Ex: Feira de Santana"
              required
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="businessSegment" className="text-sm font-semibold">Segmento de Negócio</Label>
            <Input
              id="businessSegment"
              value={businessSegment}
              onChange={(e) => setBusinessSegment(e.target.value)}
              placeholder="Ex: Moda, Alimentação, Serviços..."
              required
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="description" className="text-sm font-semibold">Descrição (opcional)</Label>
            <Input
              id="description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Breve descrição da sua loja"
              maxLength={200}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="email" className="text-sm font-semibold">Email</Label>
            <Input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="seu@email.com"
              required
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="password" className="text-sm font-semibold">Senha</Label>
            <Input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              required
              minLength={8}
            />
            <p className="text-[10px] text-muted-foreground">Mínimo 8 caracteres, 1 maiúscula, 1 minúscula e 1 número</p>
          </div>

          <Button type="submit" className="w-full" disabled={isLoading}>
            {isLoading ? "Criando conta..." : "Criar Conta"}
          </Button>
        </form>

        <div className="mt-5 text-center text-sm">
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
