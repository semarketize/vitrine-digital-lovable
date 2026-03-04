import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import { Loader2, Store, User, Eye, EyeOff } from "lucide-react";
import { Label } from "@/components/ui/label";
import { SegmentSelector } from "@/components/shared/SegmentSelector";

const formSchema = z.object({
  user_type: z.enum(["customer", "store_owner"]),
  email: z.string().email("Email inválido").max(255, "Email muito longo"),
  password: z.string().min(6, "Mínimo 6 caracteres").max(72, "Senha muito longa"),
  name: z.string().min(2, "Mínimo 2 caracteres").max(100, "Nome muito longo"),
  phone: z.string().optional(),
  store_name: z.string().optional(),
  store_slug: z.string().optional(),
  whatsapp: z.string().optional(),
  plan_id: z.string().optional(),
  city: z.string().optional(),
  business_segment: z.string().optional(),
  description: z.string().optional(),
}).refine((data) => {
  // For customers, phone is required
  if (data.user_type === "customer") {
    return data.phone && data.phone.length >= 10;
  }
  return true;
}, {
  message: "Telefone é obrigatório (mínimo 10 caracteres)",
  path: ["phone"],
}).refine((data) => {
  // For store owners, whatsapp is required
  if (data.user_type === "store_owner") {
    return data.whatsapp && data.whatsapp.length >= 10;
  }
  return true;
}, {
  message: "WhatsApp é obrigatório (mínimo 10 caracteres)",
  path: ["whatsapp"],
}).refine((data) => {
  if (data.user_type === "store_owner") {
    return data.store_name && data.store_name.length >= 3;
  }
  return true;
}, {
  message: "Nome da loja é obrigatório (mínimo 3 caracteres)",
  path: ["store_name"],
}).refine((data) => {
  if (data.user_type === "store_owner") {
    return data.store_slug && /^[a-z0-9-]+$/.test(data.store_slug);
  }
  return true;
}, {
  message: "Slug deve conter apenas letras minúsculas, números e hífens",
  path: ["store_slug"],
}).refine((data) => {
  if (data.user_type === "store_owner") {
    return data.business_segment && data.business_segment.length > 0;
  }
  return true;
}, {
  message: "Segmento de negócio é obrigatório",
  path: ["business_segment"],
});

type FormData = z.infer<typeof formSchema>;

interface CreateUserDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function CreateUserDialog({ open, onOpenChange }: CreateUserDialogProps) {
  const [showPassword, setShowPassword] = useState(false);
  const queryClient = useQueryClient();

  const form = useForm<FormData>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      user_type: "customer",
      email: "",
      password: "",
      name: "",
      phone: "",
      store_name: "",
      store_slug: "",
      whatsapp: "",
      plan_id: "",
      city: "",
      business_segment: "",
      description: "",
    },
  });

  const userType = form.watch("user_type");

  // Auto-generate slug from store name
  const generateSlug = (name: string) => {
    return name
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/\s+/g, "-")
      .replace(/[^a-z0-9-]/g, "")
      .replace(/-+/g, "-")
      .trim();
  };

  // Fetch available plans
  const { data: plans } = useQuery({
    queryKey: ["subscription-plans"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("subscription_plans")
        .select("id, name, slug")
        .eq("is_active", true)
        .order("display_order");
      
      if (error) throw error;
      return data;
    },
  });

  const createUserMutation = useMutation({
    mutationFn: async (data: FormData) => {
      // For store owners, send whatsapp as phone too
      const payload = {
        ...data,
        phone: data.user_type === "store_owner" ? data.whatsapp : data.phone,
      };

      const { data: response, error } = await supabase.functions.invoke("create-user", {
        body: payload,
      });

      if (error) throw new Error(error.message || "Erro ao criar usuário");
      if (response?.error) throw new Error(response.error);
      return response;
    },
    onSuccess: (response) => {
      toast.success(response?.message || "Usuário criado com sucesso!");
      queryClient.invalidateQueries({ queryKey: ["superadmin-users"] });
      form.reset();
      onOpenChange(false);
    },
    onError: (error: Error) => {
      toast.error(error.message || "Erro ao criar usuário");
    },
  });

  const onSubmit = (data: FormData) => {
    createUserMutation.mutate(data);
  };

  const handleStoreNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const name = e.target.value;
    form.setValue("store_name", name);
    
    const currentSlug = form.getValues("store_slug");
    const expectedSlug = generateSlug(form.getValues("store_name") || "");
    if (!currentSlug || currentSlug === expectedSlug || currentSlug === generateSlug(name.slice(0, -1))) {
      form.setValue("store_slug", generateSlug(name));
    }
  };

  const getPasswordStrength = (password: string) => {
    let strength = 0;
    if (password.length >= 6) strength++;
    if (password.length >= 8) strength++;
    if (/[A-Z]/.test(password)) strength++;
    if (/[0-9]/.test(password)) strength++;
    if (/[^A-Za-z0-9]/.test(password)) strength++;
    return strength;
  };

  const passwordStrength = getPasswordStrength(form.watch("password"));
  const strengthColors = ["bg-red-500", "bg-orange-500", "bg-yellow-500", "bg-lime-500", "bg-green-500"];
  const strengthLabels = ["Muito fraca", "Fraca", "Média", "Boa", "Forte"];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Criar Novo Usuário</DialogTitle>
          <DialogDescription>
            Crie um novo cliente ou lojista no sistema. O usuário poderá fazer login com as credenciais definidas.
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            {/* User Type */}
            <FormField
              control={form.control}
              name="user_type"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Tipo de Usuário</FormLabel>
                  <FormControl>
                    <RadioGroup
                      onValueChange={field.onChange}
                      defaultValue={field.value}
                      className="flex gap-4"
                    >
                      <div className="flex items-center space-x-2">
                        <RadioGroupItem value="customer" id="customer" />
                        <Label htmlFor="customer" className="flex items-center gap-2 cursor-pointer">
                          <User className="h-4 w-4" />
                          Cliente
                        </Label>
                      </div>
                      <div className="flex items-center space-x-2">
                        <RadioGroupItem value="store_owner" id="store_owner" />
                        <Label htmlFor="store_owner" className="flex items-center gap-2 cursor-pointer">
                          <Store className="h-4 w-4" />
                          Lojista
                        </Label>
                      </div>
                    </RadioGroup>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Name */}
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Nome Completo</FormLabel>
                  <FormControl>
                    <Input placeholder="Nome do usuário" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Email */}
            <FormField
              control={form.control}
              name="email"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Email</FormLabel>
                  <FormControl>
                    <Input type="email" placeholder="email@exemplo.com" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Password */}
            <FormField
              control={form.control}
              name="password"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Senha</FormLabel>
                  <FormControl>
                    <div className="relative">
                      <Input 
                        type={showPassword ? "text" : "password"} 
                        placeholder="Mínimo 6 caracteres" 
                        {...field} 
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                        onClick={() => setShowPassword(!showPassword)}
                      >
                        {showPassword ? (
                          <EyeOff className="h-4 w-4 text-muted-foreground" />
                        ) : (
                          <Eye className="h-4 w-4 text-muted-foreground" />
                        )}
                      </Button>
                    </div>
                  </FormControl>
                  {field.value && (
                    <div className="space-y-1">
                      <div className="flex gap-1">
                        {[...Array(5)].map((_, i) => (
                          <div
                            key={i}
                            className={`h-1 flex-1 rounded ${
                              i < passwordStrength 
                                ? strengthColors[passwordStrength - 1] 
                                : "bg-muted"
                            }`}
                          />
                        ))}
                      </div>
                      <p className="text-xs text-muted-foreground">
                        Força: {strengthLabels[passwordStrength - 1] || "Muito fraca"}
                      </p>
                    </div>
                  )}
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Phone - only for customers */}
            {userType === "customer" && (
              <FormField
                control={form.control}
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
            )}

            {/* Store Owner Fields */}
            {userType === "store_owner" && (
              <>
                {/* WhatsApp - primary contact for store owners */}
                <FormField
                  control={form.control}
                  name="whatsapp"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>WhatsApp</FormLabel>
                      <FormControl>
                        <Input placeholder="(00) 00000-0000" {...field} />
                      </FormControl>
                      <FormDescription>
                        Contato principal da loja — onde receberá os pedidos
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {/* Store Name */}
                <FormField
                  control={form.control}
                  name="store_name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Nome da Loja</FormLabel>
                      <FormControl>
                        <Input 
                          placeholder="Nome da loja" 
                          {...field}
                          onChange={handleStoreNameChange}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {/* Store Slug */}
                <FormField
                  control={form.control}
                  name="store_slug"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Slug da Loja</FormLabel>
                      <FormControl>
                        <Input placeholder="nome-da-loja" {...field} />
                      </FormControl>
                      <FormDescription>
                        URL: vitrinedigital.com/loja/<strong>{field.value || "slug"}</strong>
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {/* City */}
                <FormField
                  control={form.control}
                  name="city"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Cidade</FormLabel>
                      <FormControl>
                        <Input placeholder="Ex: São Paulo" {...field} />
                      </FormControl>
                      <FormDescription>
                        Cidade onde a loja está localizada (cria perfil no marketplace automaticamente)
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {/* Business Segment - using SegmentSelector */}
                <FormField
                  control={form.control}
                  name="business_segment"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Segmento de Negócio</FormLabel>
                      <FormControl>
                        <SegmentSelector
                          value={field.value}
                          onChange={field.onChange}
                          required
                          showLabels={false}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {/* Description */}
                <FormField
                  control={form.control}
                  name="description"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Descrição (opcional)</FormLabel>
                      <FormControl>
                        <Textarea 
                          placeholder="Breve descrição da loja..." 
                          rows={3}
                          {...field} 
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {/* Plan */}
                <FormField
                  control={form.control}
                  name="plan_id"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Plano Inicial</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Selecione um plano" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {plans?.map((plan) => (
                            <SelectItem key={plan.id} value={plan.id}>
                              {plan.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormDescription>
                        Plano será atribuído automaticamente ao lojista
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </>
            )}

            <DialogFooter className="pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
                disabled={createUserMutation.isPending}
              >
                Cancelar
              </Button>
              <Button type="submit" disabled={createUserMutation.isPending}>
                {createUserMutation.isPending && (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                )}
                Criar Usuário
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
