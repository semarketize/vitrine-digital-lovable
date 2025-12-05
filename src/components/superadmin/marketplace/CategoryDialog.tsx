import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { IconPicker, getIconComponent } from "./IconPicker";
import { Loader2, Upload, X, Image as ImageIcon } from "lucide-react";
import { compressImage, formatFileSize } from "@/lib/imageCompression";

const categorySchema = z.object({
  name: z.string().min(1, "Nome é obrigatório"),
  label: z.string().min(1, "Label é obrigatório"),
  slug: z.string().min(1, "Slug é obrigatório")
    .regex(/^[a-z0-9-]+$/, "Slug deve conter apenas letras minúsculas, números e hífens"),
  icon: z.string().min(1, "Ícone é obrigatório"),
  color: z.string().min(1, "Cor é obrigatória"),
  description: z.string().optional(),
  order_position: z.number().int().min(0),
  is_active: z.boolean(),
  show_in_carousel: z.boolean(),
  parent_category_id: z.string().nullable(),
  display_type: z.enum(["icon", "image"]),
  image_url: z.string().nullable(),
});

type CategoryFormData = z.infer<typeof categorySchema>;

interface Category {
  id: string;
  name: string;
  label: string;
  slug: string;
  icon: string;
  color: string;
  description: string | null;
  order_position: number;
  is_active: boolean;
  show_in_carousel: boolean;
  stores_count: number;
  parent_category_id?: string | null;
  level?: number;
  display_type?: string;
  image_url?: string | null;
}

interface CategoryDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  category: Category | null;
  categories: Category[];
  parentCategoryId?: string | null;
  parentCategoryName?: string | null;
}

const defaultColors = [
  "#f97316", // orange
  "#10b981", // emerald
  "#ec4899", // pink
  "#a855f7", // purple
  "#3b82f6", // blue
  "#ef4444", // red
  "#f59e0b", // amber
  "#14b8a6", // teal
  "#f43f5e", // rose
  "#6366f1", // indigo
  "#52525b", // zinc
  "#06b6d4", // cyan
];

export function CategoryDialog({ 
  open, 
  onOpenChange, 
  category,
  categories,
  parentCategoryId: initialParentId,
  parentCategoryName
}: CategoryDialogProps) {
  const queryClient = useQueryClient();
  const isEditing = !!category;
  const [selectedColor, setSelectedColor] = useState(category?.color || "#3b82f6");
  const [isUploading, setIsUploading] = useState(false);
  const [imagePreview, setImagePreview] = useState<string | null>(null);

  // Get available parent categories (only root level or one level up)
  const availableParents = categories.filter(c => 
    c.id !== category?.id && 
    (c.level ?? 0) < 2 && // Max depth of 2 levels
    c.name !== "all"
  );

  // Calculate level based on parent
  const getLevel = (parentId: string | null): number => {
    if (!parentId) return 0;
    const parent = categories.find(c => c.id === parentId);
    return parent ? (parent.level ?? 0) + 1 : 0;
  };

  const form = useForm<CategoryFormData>({
    resolver: zodResolver(categorySchema),
    defaultValues: {
      name: "",
      label: "",
      slug: "",
      icon: "Store",
      color: "#3b82f6",
      description: "",
      order_position: categories.length,
      is_active: true,
      show_in_carousel: true,
      parent_category_id: null,
      display_type: "icon",
      image_url: null,
    },
  });

  const watchParentId = form.watch("parent_category_id");
  const watchDisplayType = form.watch("display_type");
  const watchImageUrl = form.watch("image_url");
  const currentLevel = getLevel(watchParentId);

  useEffect(() => {
    if (category) {
      form.reset({
        name: category.name,
        label: category.label,
        slug: category.slug,
        icon: category.icon,
        color: category.color,
        description: category.description || "",
        order_position: category.order_position,
        is_active: category.is_active,
        show_in_carousel: category.show_in_carousel,
        parent_category_id: category.parent_category_id || null,
        display_type: (category.display_type as "icon" | "image") || "icon",
        image_url: category.image_url || null,
      });
      setSelectedColor(category.color);
      setImagePreview(category.image_url || null);
    } else {
      form.reset({
        name: "",
        label: "",
        slug: "",
        icon: "Store",
        color: "#3b82f6",
        description: "",
        order_position: categories.length,
        is_active: true,
        show_in_carousel: true,
        parent_category_id: initialParentId || null,
        display_type: "icon",
        image_url: null,
      });
      setSelectedColor("#3b82f6");
      setImagePreview(null);
    }
  }, [category, categories.length, form, initialParentId]);

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file type
    if (!file.type.startsWith("image/")) {
      toast.error("Por favor, selecione uma imagem válida");
      return;
    }

    setIsUploading(true);
    try {
      // Compress image
      const result = await compressImage(file, "logo");
      
      // Show compression feedback
      if (result.savings > 0) {
        toast.success(`Imagem otimizada: ${formatFileSize(result.originalSize)} → ${formatFileSize(result.compressedSize)}`);
      }

      // Upload to storage
      const fileName = `category-${Date.now()}.webp`;
      const { data: uploadData, error: uploadError } = await supabase.storage
        .from("marketing-assets")
        .upload(fileName, result.file, { upsert: true });

      if (uploadError) throw uploadError;

      // Get public URL
      const { data: { publicUrl } } = supabase.storage
        .from("marketing-assets")
        .getPublicUrl(fileName);

      form.setValue("image_url", publicUrl);
      setImagePreview(publicUrl);
      toast.success("Imagem enviada com sucesso");
    } catch (error) {
      console.error("Error uploading image:", error);
      toast.error("Erro ao enviar imagem");
    } finally {
      setIsUploading(false);
    }
  };

  const handleRemoveImage = () => {
    form.setValue("image_url", null);
    setImagePreview(null);
  };

  const saveMutation = useMutation({
    mutationFn: async (data: CategoryFormData) => {
      const level = getLevel(data.parent_category_id);
      
      if (isEditing && category) {
        const { error } = await supabase
          .from("marketplace_categories")
          .update({
            name: data.name,
            label: data.label,
            slug: data.slug,
            icon: data.icon,
            color: data.color,
            description: data.description || null,
            order_position: data.order_position,
            is_active: data.is_active,
            show_in_carousel: data.show_in_carousel,
            parent_category_id: data.parent_category_id,
            level,
            display_type: data.display_type,
            image_url: data.image_url,
          })
          .eq("id", category.id);
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from("marketplace_categories")
          .insert([{
            name: data.name,
            label: data.label,
            slug: data.slug,
            icon: data.icon,
            color: data.color,
            description: data.description || null,
            order_position: data.order_position,
            is_active: data.is_active,
            show_in_carousel: data.show_in_carousel,
            parent_category_id: data.parent_category_id,
            level,
            display_type: data.display_type,
            image_url: data.image_url,
          }]);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["marketplace-categories-admin"] });
      queryClient.invalidateQueries({ queryKey: ["marketplace-categories-carousel"] });
      toast.success(isEditing ? "Categoria atualizada" : "Categoria criada");
      onOpenChange(false);
    },
    onError: (error: any) => {
      if (error.message?.includes("duplicate key")) {
        toast.error("Já existe uma categoria com este slug");
      } else {
        toast.error("Erro ao salvar categoria");
      }
    },
  });

  const handleSubmit = (data: CategoryFormData) => {
    saveMutation.mutate(data);
  };

  // Auto-generate slug from name
  const handleNameChange = (name: string) => {
    form.setValue("name", name);
    if (!isEditing || form.getValues("slug") === "") {
      const slug = name
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/\s+/g, "-")
        .replace(/[^a-z0-9-]/g, "");
      form.setValue("slug", slug);
    }
  };

  const IconPreview = getIconComponent(form.watch("icon"));

  // Determine dialog title and description based on context
  const getDialogTitle = () => {
    if (isEditing) {
      return category?.level === 0 ? "Editar Categoria Principal" : "Editar Subcategoria";
    }
    if (initialParentId && parentCategoryName) {
      return `Nova Subcategoria`;
    }
    return "Nova Categoria Principal";
  };

  const getDialogDescription = () => {
    if (isEditing) {
      return "Atualize as informações da categoria";
    }
    if (initialParentId && parentCategoryName) {
      return (
        <span>
          Criando subcategoria dentro de <strong className="text-foreground">"{parentCategoryName}"</strong>
        </span>
      );
    }
    return "Crie uma categoria principal que aparecerá no carrossel do marketplace";
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {getDialogTitle()}
          </DialogTitle>
          <DialogDescription asChild>
            <div>{getDialogDescription()}</div>
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-6">
            {/* Preview */}
            <div className="flex items-center justify-center p-6 bg-muted/50 rounded-lg">
              <div className="flex flex-col items-center gap-2">
                {watchDisplayType === "image" && imagePreview ? (
                  <img 
                    src={imagePreview} 
                    alt="Preview"
                    className="w-14 h-14 rounded-full object-cover ring-2 ring-offset-2 ring-muted"
                  />
                ) : (
                  <div
                    className="w-14 h-14 rounded-full flex items-center justify-center transition-colors"
                    style={{ backgroundColor: selectedColor }}
                  >
                    <IconPreview className="h-6 w-6 text-white" />
                  </div>
                )}
                <span className="text-sm font-medium">
                  {form.watch("label") || "Label"}
                </span>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-muted-foreground">Preview</span>
                  {currentLevel > 0 && (
                    <Badge variant="outline" className="text-[10px]">
                      Nível {currentLevel}
                    </Badge>
                  )}
                </div>
              </div>
            </div>

            {/* Display Type Toggle */}
            <FormField
              control={form.control}
              name="display_type"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Tipo de Exibição</FormLabel>
                  <div className="flex gap-2">
                    <Button
                      type="button"
                      variant={field.value === "icon" ? "default" : "outline"}
                      size="sm"
                      onClick={() => field.onChange("icon")}
                      className="flex-1"
                    >
                      <IconPreview className="h-4 w-4 mr-2" />
                      Ícone
                    </Button>
                    <Button
                      type="button"
                      variant={field.value === "image" ? "default" : "outline"}
                      size="sm"
                      onClick={() => field.onChange("image")}
                      className="flex-1"
                    >
                      <ImageIcon className="h-4 w-4 mr-2" />
                      Imagem
                    </Button>
                  </div>
                  <FormDescription>
                    {field.value === "icon" 
                      ? "Use um ícone com cor de fundo" 
                      : "Use uma imagem personalizada circular"
                    }
                  </FormDescription>
                </FormItem>
              )}
            />

            {/* Conditional: Image Upload or Icon/Color Picker */}
            {watchDisplayType === "image" ? (
              <div className="space-y-3">
                <FormLabel>Imagem da Categoria</FormLabel>
                {imagePreview ? (
                  <div className="relative inline-block">
                    <img 
                      src={imagePreview} 
                      alt="Categoria"
                      className="w-24 h-24 rounded-full object-cover border-2 border-muted"
                    />
                    <Button
                      type="button"
                      variant="destructive"
                      size="icon"
                      className="absolute -top-2 -right-2 h-6 w-6 rounded-full"
                      onClick={handleRemoveImage}
                    >
                      <X className="h-3 w-3" />
                    </Button>
                  </div>
                ) : (
                  <label className="flex flex-col items-center justify-center w-24 h-24 rounded-full border-2 border-dashed border-muted-foreground/25 hover:border-primary cursor-pointer transition-colors">
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={handleImageUpload}
                      disabled={isUploading}
                    />
                    {isUploading ? (
                      <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                    ) : (
                      <>
                        <Upload className="h-6 w-6 text-muted-foreground" />
                        <span className="text-[10px] text-muted-foreground mt-1">Upload</span>
                      </>
                    )}
                  </label>
                )}
                <p className="text-xs text-muted-foreground">
                  Recomendado: 200x200px, formato quadrado para melhor resultado circular
                </p>
              </div>
            ) : (
              <>
                {/* Color Picker */}
                <FormField
                  control={form.control}
                  name="color"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Cor</FormLabel>
                      <FormControl>
                        <div className="space-y-3">
                          <div className="flex flex-wrap gap-2">
                            {defaultColors.map((color) => (
                              <button
                                key={color}
                                type="button"
                                onClick={() => {
                                  field.onChange(color);
                                  setSelectedColor(color);
                                }}
                                className={`w-8 h-8 rounded-full transition-transform hover:scale-110 ${
                                  field.value === color ? 'ring-2 ring-offset-2 ring-primary' : ''
                                }`}
                                style={{ backgroundColor: color }}
                              />
                            ))}
                          </div>
                          <div className="flex items-center gap-2">
                            <Input
                              type="color"
                              {...field}
                              onChange={(e) => {
                                field.onChange(e.target.value);
                                setSelectedColor(e.target.value);
                              }}
                              className="w-12 h-10 p-1 cursor-pointer"
                            />
                            <Input
                              value={field.value}
                              onChange={(e) => {
                                field.onChange(e.target.value);
                                setSelectedColor(e.target.value);
                              }}
                              placeholder="#3b82f6"
                              className="flex-1"
                            />
                          </div>
                        </div>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {/* Icon Picker */}
                <FormField
                  control={form.control}
                  name="icon"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Ícone</FormLabel>
                      <FormControl>
                        <IconPicker 
                          value={field.value} 
                          onChange={field.onChange}
                          color={selectedColor}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </>
            )}

            {/* Parent Category Selector */}
            <FormField
              control={form.control}
              name="parent_category_id"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Categoria Pai (opcional)</FormLabel>
                  <Select
                    value={field.value || "none"}
                    onValueChange={(value) => field.onChange(value === "none" ? null : value)}
                  >
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Selecione uma categoria pai" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="none">
                        <span className="text-muted-foreground">Nenhuma (categoria raiz)</span>
                      </SelectItem>
                      {availableParents.map((parent) => (
                        <SelectItem key={parent.id} value={parent.id}>
                          <div className="flex items-center gap-2">
                            {"—".repeat(parent.level ?? 0)}
                            <span>{parent.label}</span>
                            {(parent.level ?? 0) > 0 && (
                              <Badge variant="outline" className="text-[10px] ml-1">
                                Nível {parent.level}
                              </Badge>
                            )}
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormDescription>
                    {currentLevel === 0 
                      ? "Esta será uma categoria principal"
                      : `Esta será uma subcategoria de nível ${currentLevel}`
                    }
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Nome Interno</FormLabel>
                    <FormControl>
                      <Input 
                        {...field} 
                        onChange={(e) => handleNameChange(e.target.value)}
                        placeholder="Ex: Restaurante"
                      />
                    </FormControl>
                    <FormDescription>
                      Usado para associar lojas
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="label"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Label de Exibição</FormLabel>
                    <FormControl>
                      <Input {...field} placeholder="Ex: Restaurantes" />
                    </FormControl>
                    <FormDescription>
                      Exibido no carrossel
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="slug"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Slug (URL)</FormLabel>
                    <FormControl>
                      <Input {...field} placeholder="Ex: restaurantes" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="order_position"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Ordem de Exibição</FormLabel>
                    <FormControl>
                      <Input 
                        type="number" 
                        min={0}
                        {...field}
                        onChange={(e) => field.onChange(parseInt(e.target.value) || 0)}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Descrição (opcional)</FormLabel>
                  <FormControl>
                    <Textarea 
                      {...field} 
                      placeholder="Descrição da categoria..."
                      rows={2}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="is_active"
                render={({ field }) => (
                  <FormItem className="flex items-center justify-between rounded-lg border p-3">
                    <div className="space-y-0.5">
                      <FormLabel>Ativo</FormLabel>
                      <FormDescription>
                        Categoria disponível no marketplace
                      </FormDescription>
                    </div>
                    <FormControl>
                      <Switch
                        checked={field.value}
                        onCheckedChange={field.onChange}
                      />
                    </FormControl>
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="show_in_carousel"
                render={({ field }) => (
                  <FormItem className="flex items-center justify-between rounded-lg border p-3">
                    <div className="space-y-0.5">
                      <FormLabel>Mostrar no Carrossel</FormLabel>
                      <FormDescription>
                        Exibir no carrossel de categorias
                      </FormDescription>
                    </div>
                    <FormControl>
                      <Switch
                        checked={field.value}
                        onCheckedChange={field.onChange}
                      />
                    </FormControl>
                  </FormItem>
                )}
              />
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t">
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
              >
                Cancelar
              </Button>
              <Button type="submit" disabled={saveMutation.isPending}>
                {saveMutation.isPending && (
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                )}
                {isEditing ? "Salvar Alterações" : "Criar Categoria"}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
