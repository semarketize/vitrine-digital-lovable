import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { LogOut, User, Phone, MapPin, Building2, Globe, FileText, Mail, Calendar } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { performFullLogout } from "@/lib/authUtils";
import { SEOHead } from "@/components/SEOHead";
import { ChangePasswordCard } from "@/components/shared/ChangePasswordCard";

const Profile = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [isLoading, setIsLoading] = useState(false);

  const { data: user } = useQuery({
    queryKey: ["user"],
    queryFn: async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");
      return user;
    },
  });

  const { data: profile, refetch } = useQuery({
    queryKey: ["profile", user?.id],
    enabled: !!user?.id,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", user!.id)
        .maybeSingle();
      
      if (error && error.code !== "PGRST116") throw error;
      return data;
    },
  });

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsLoading(true);

    const formData = new FormData(e.currentTarget);
    const updates = {
      id: user!.id,
      phone: formData.get("phone") as string,
      address: formData.get("address") as string,
      bio: formData.get("bio") as string,
      company: formData.get("company") as string,
      website: formData.get("website") as string,
    };

    const { error } = await supabase
      .from("profiles")
      .upsert(updates);

    if (error) {
      toast.error("Erro ao atualizar perfil");
    } else {
      toast.success("Perfil atualizado com sucesso");
      refetch();
    }

    setIsLoading(false);
  };

  const handleLogout = async () => {
    await performFullLogout(queryClient, navigate, "/para-empresas/auth");
    toast.success("Logout realizado com sucesso");
  };

  return (
    <>
      <SEOHead title="Perfil - Admin" description="Gerencie suas informações pessoais" noindex={true} />
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
            <span className="text-gradient-primary">Perfil</span>
          </h1>
          <p className="text-muted-foreground text-sm mt-1">Gerencie suas informações pessoais</p>
        </div>
        <Button variant="outline" onClick={handleLogout} className="shadow-sm hover:shadow-md transition-all">
          <LogOut className="mr-2 h-4 w-4" />
          Sair
        </Button>
      </div>

      <Card className="shadow-sm hover:shadow-md transition-all duration-200">
        <CardHeader className="border-b">
          <div className="flex items-center gap-4">
            <div className="p-4 rounded-full bg-primary/10 text-primary">
              <User className="w-6 h-6" />
            </div>
            <div>
              <CardTitle>Suas Informações</CardTitle>
              <CardDescription>{user?.email}</CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="pt-6">
        <div className="grid gap-4 sm:grid-cols-2 mb-6 p-4 bg-muted/50 rounded-lg">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-primary/10">
              <Mail className="w-4 h-4 text-primary" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Email</p>
              <p className="font-medium text-sm">{user?.email}</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-primary/10">
              <Calendar className="w-4 h-4 text-primary" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Membro desde</p>
              <p className="font-medium text-sm">
                {user?.created_at && format(new Date(user.created_at), "dd 'de' MMMM 'de' yyyy", { locale: ptBR })}
              </p>
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="phone" className="flex items-center gap-2">
              <Phone className="w-4 h-4 text-muted-foreground" />
              Telefone
            </Label>
            <Input
              id="phone"
              name="phone"
              type="tel"
              defaultValue={profile?.phone || ""}
              placeholder="(00) 00000-0000"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="address" className="flex items-center gap-2">
              <MapPin className="w-4 h-4 text-muted-foreground" />
              Endereço
            </Label>
            <Input
              id="address"
              name="address"
              defaultValue={profile?.address || ""}
              placeholder="Rua, número, bairro, cidade"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="bio" className="flex items-center gap-2">
              <FileText className="w-4 h-4 text-muted-foreground" />
              Biografia
            </Label>
            <Textarea
              id="bio"
              name="bio"
              defaultValue={profile?.bio || ""}
              placeholder="Conte um pouco sobre você..."
              rows={4}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="company" className="flex items-center gap-2">
              <Building2 className="w-4 h-4 text-muted-foreground" />
              Empresa
            </Label>
            <Input
              id="company"
              name="company"
              defaultValue={profile?.company || ""}
              placeholder="Nome da sua empresa"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="website" className="flex items-center gap-2">
              <Globe className="w-4 h-4 text-muted-foreground" />
              Website
            </Label>
            <Input
              id="website"
              name="website"
              type="url"
              defaultValue={profile?.website || ""}
              placeholder="https://seusite.com"
            />
          </div>

          <Button type="submit" disabled={isLoading} className="shadow-sm hover:shadow-md transition-all">
            {isLoading ? "Salvando..." : "Salvar Alterações"}
          </Button>
        </form>
        </CardContent>
      </Card>

      <ChangePasswordCard />
      </div>
    </>
  );
};

export default Profile;