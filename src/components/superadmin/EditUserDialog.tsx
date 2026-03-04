import { useState, useEffect } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { supabase } from "@/integrations/supabase/client";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Loader2, User, Shield, KeyRound, AlertTriangle, Store } from "lucide-react";
import { toast } from "sonner";

const profileFormSchema = z.object({
  name: z.string().min(2, "Mínimo 2 caracteres").max(100, "Máximo 100 caracteres"),
  phone: z.string().min(10, "Telefone inválido").max(20, "Telefone inválido"),
});

const storeFormSchema = z.object({
  store_name: z.string().min(3, "Mínimo 3 caracteres").max(100),
  whatsapp: z.string().optional(),
  city: z.string().optional(),
  business_segment: z.string().optional(),
  description: z.string().optional(),
});

type ProfileFormData = z.infer<typeof profileFormSchema>;
type StoreFormData = z.infer<typeof storeFormSchema>;

interface UserWithDetails {
  id: string;
  email: string;
  customer_name?: string;
  customer_phone?: string;
  is_customer: boolean;
  is_store_owner?: boolean;
  store_name?: string;
  store_id?: string;
  store_city?: string;
}

interface EditUserDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  user: UserWithDetails | null;
  onSuccess: () => void;
}

export function EditUserDialog({ open, onOpenChange, user, onSuccess }: EditUserDialogProps) {
  const [activeTab, setActiveTab] = useState("info");
  const queryClient = useQueryClient();

  // Fetch store details for store owners
  const { data: storeDetails } = useQuery({
    queryKey: ["store-details-edit", user?.id],
    queryFn: async () => {
      if (!user?.is_store_owner) return null;
      const { data, error } = await supabase
        .from("stores")
        .select("id, name, whatsapp, city, business_segment, description")
        .eq("user_id", user.id)
        .single();
      if (error) throw error;
      return data;
    },
    enabled: open && !!user?.is_store_owner,
  });

  const profileForm = useForm<ProfileFormData>({
    resolver: zodResolver(profileFormSchema),
    defaultValues: { name: "", phone: "" },
  });

  const storeForm = useForm<StoreFormData>({
    resolver: zodResolver(storeFormSchema),
    defaultValues: { store_name: "", whatsapp: "", city: "", business_segment: "", description: "" },
  });

  // Reset forms when user/storeDetails change
  useEffect(() => {
    if (user) {
      profileForm.reset({
        name: user.customer_name || "",
        phone: user.customer_phone || "",
      });
    }
  }, [user]);

  useEffect(() => {
    if (storeDetails) {
      storeForm.reset({
        store_name: storeDetails.name || "",
        whatsapp: storeDetails.whatsapp || "",
        city: storeDetails.city || "",
        business_segment: storeDetails.business_segment || "",
        description: storeDetails.description || "",
      });
    }
  }, [storeDetails]);

  const updateProfileMutation = useMutation({
    mutationFn: async (data: ProfileFormData) => {
      if (!user) throw new Error("Usuário não encontrado");
      const { data: response, error } = await supabase.functions.invoke("admin-user-operations", {
        body: { action: "update_profile", user_id: user.id, data: { name: data.name, phone: data.phone } },
      });
      if (error) throw error;
      if (response?.error) throw new Error(response.error);
      return response;
    },
    onSuccess: () => {
      toast.success("Dados pessoais atualizados!");
      queryClient.invalidateQueries({ queryKey: ["superadmin-users"] });
      onSuccess();
    },
    onError: (error) => toast.error("Erro: " + error.message),
  });

  const updateStoreMutation = useMutation({
    mutationFn: async (data: StoreFormData) => {
      if (!user) throw new Error("Usuário não encontrado");
      const { data: response, error } = await supabase.functions.invoke("admin-user-operations", {
        body: {
          action: "update_store",
          user_id: user.id,
          data: {
            store_name: data.store_name,
            whatsapp: data.whatsapp,
            city: data.city,
            business_segment: data.business_segment,
            description: data.description,
          },
        },
      });
      if (error) throw error;
      if (response?.error) throw new Error(response.error);
      return response;
    },
    onSuccess: () => {
      toast.success("Dados da loja atualizados!");
      queryClient.invalidateQueries({ queryKey: ["superadmin-users"] });
      queryClient.invalidateQueries({ queryKey: ["store-details-edit"] });
      onSuccess();
    },
    onError: (error) => toast.error("Erro: " + error.message),
  });

  const resetPasswordMutation = useMutation({
    mutationFn: async () => {
      if (!user) throw new Error("Usuário não encontrado");
      const { data: response, error } = await supabase.functions.invoke("admin-user-operations", {
        body: { action: "reset_password", user_id: user.id },
      });
      if (error) throw error;
      if (response?.error) throw new Error(response.error);
      return response;
    },
    onSuccess: () => toast.success("Email de redefinição de senha enviado!"),
    onError: (error) => toast.error("Erro: " + error.message),
  });

  if (!user) return null;

  const tabCount = user.is_store_owner ? 3 : 2;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <User className="w-5 h-5" />
            Editar Usuário
          </DialogTitle>
          <DialogDescription>{user.email}</DialogDescription>
        </DialogHeader>

        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className={`grid w-full grid-cols-${tabCount}`}>
            <TabsTrigger value="info" className="flex items-center gap-2">
              <User className="w-4 h-4" />
              Pessoal
            </TabsTrigger>
            {user.is_store_owner && (
              <TabsTrigger value="store" className="flex items-center gap-2">
                <Store className="w-4 h-4" />
                Loja
              </TabsTrigger>
            )}
            <TabsTrigger value="security" className="flex items-center gap-2">
              <Shield className="w-4 h-4" />
              Segurança
            </TabsTrigger>
          </TabsList>

          {/* Personal Info Tab */}
          <TabsContent value="info" className="space-y-4 mt-4">
            {!user.is_customer ? (
              <Alert>
                <AlertTriangle className="h-4 w-4" />
                <AlertDescription>
                  Este usuário não possui um perfil de cliente. Não é possível editar nome e telefone.
                </AlertDescription>
              </Alert>
            ) : (
              <Form {...profileForm}>
                <form onSubmit={profileForm.handleSubmit((data) => updateProfileMutation.mutate(data))} className="space-y-4">
                  <FormField
                    control={profileForm.control}
                    name="name"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Nome</FormLabel>
                        <FormControl>
                          <Input placeholder="Nome completo" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={profileForm.control}
                    name="phone"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Telefone</FormLabel>
                        <FormControl>
                          <Input placeholder="(00) 00000-0000" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <DialogFooter>
                    <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                      Cancelar
                    </Button>
                    <Button type="submit" disabled={updateProfileMutation.isPending}>
                      {updateProfileMutation.isPending ? (
                        <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Salvando...</>
                      ) : "Salvar Alterações"}
                    </Button>
                  </DialogFooter>
                </form>
              </Form>
            )}
          </TabsContent>

          {/* Store Tab */}
          {user.is_store_owner && (
            <TabsContent value="store" className="space-y-4 mt-4">
              <Form {...storeForm}>
                <form onSubmit={storeForm.handleSubmit((data) => updateStoreMutation.mutate(data))} className="space-y-4">
                  <FormField
                    control={storeForm.control}
                    name="store_name"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Nome da Loja</FormLabel>
                        <FormControl>
                          <Input placeholder="Nome da loja" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={storeForm.control}
                    name="whatsapp"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>WhatsApp</FormLabel>
                        <FormControl>
                          <Input placeholder="(00) 00000-0000" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={storeForm.control}
                    name="city"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Cidade</FormLabel>
                        <FormControl>
                          <Input placeholder="Ex: São Paulo" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={storeForm.control}
                    name="business_segment"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Segmento de Negócio</FormLabel>
                        <FormControl>
                          <Input placeholder="Ex: Moda, Eletrônicos" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={storeForm.control}
                    name="description"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Descrição</FormLabel>
                        <FormControl>
                          <Textarea placeholder="Breve descrição da loja..." rows={3} {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <DialogFooter>
                    <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                      Cancelar
                    </Button>
                    <Button type="submit" disabled={updateStoreMutation.isPending}>
                      {updateStoreMutation.isPending ? (
                        <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Salvando...</>
                      ) : "Salvar Loja"}
                    </Button>
                  </DialogFooter>
                </form>
              </Form>
            </TabsContent>
          )}

          {/* Security Tab */}
          <TabsContent value="security" className="space-y-4 mt-4">
            <div className="space-y-4">
              <div className="border rounded-lg p-4 space-y-3">
                <div className="flex items-center gap-2">
                  <KeyRound className="w-5 h-5 text-muted-foreground" />
                  <h4 className="font-medium">Redefinir Senha</h4>
                </div>
                <p className="text-sm text-muted-foreground">
                  Enviar um email para o usuário com um link para redefinir a senha.
                </p>
                <Button
                  variant="outline"
                  onClick={() => resetPasswordMutation.mutate()}
                  disabled={resetPasswordMutation.isPending}
                >
                  {resetPasswordMutation.isPending ? (
                    <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Enviando...</>
                  ) : "Enviar Email de Reset"}
                </Button>
              </div>

              <Alert>
                <AlertTriangle className="h-4 w-4" />
                <AlertDescription>
                  O email de reset será enviado para <strong>{user.email}</strong>. O link expira em 24 horas.
                </AlertDescription>
              </Alert>
            </div>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}
