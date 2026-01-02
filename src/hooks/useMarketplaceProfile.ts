import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export interface ContactFormFieldConfig {
  enabled: boolean;
  required: boolean;
  label: string;
  placeholder: string;
}

export interface CustomField {
  id: string;
  label: string;
  placeholder: string;
  type: 'text' | 'textarea' | 'select' | 'radio' | 'checkbox';
  required: boolean;
  options: string[];
  order: number;
}

export interface ContactFormConfig {
  title: string;
  success_message: string;
  fields: {
    customer_name: ContactFormFieldConfig;
    customer_phone: ContactFormFieldConfig;
    customer_email: ContactFormFieldConfig;
    message: ContactFormFieldConfig;
  };
  require_contact_method: boolean;
  custom_fields?: CustomField[];
}

export interface MarketplaceBusinessProfile {
  id: string;
  user_id: string;
  store_id: string | null;
  name: string;
  slug: string;
  description: string | null;
  city: string;
  state: string | null;
  whatsapp: string | null;
  logo_url: string | null;
  banner_url: string | null;
  business_type: string;
  business_segment: string | null;
  business_hours: Record<string, any>;
  social_links: Record<string, any>;
  show_offers: boolean;
  show_coupons: boolean;
  show_reviews: boolean;
  show_business_hours: boolean;
  cta_button_label: string;
  cta_button_url: string | null;
  show_cta_button: boolean;
  is_published: boolean;
  is_verified: boolean;
  rating_average: number;
  rating_count: number;
  zip_code: string | null;
  street: string | null;
  neighborhood: string | null;
  street_number: string | null;
  complement: string | null;
  show_gallery: boolean;
  show_contact_form: boolean;
  use_store_data: boolean;
  contact_form_config: ContactFormConfig | null;
  created_at: string;
  updated_at: string;
}

export interface MarketplaceItem {
  id: string;
  profile_id: string;
  product_id: string | null;
  name: string;
  description: string | null;
  item_type: string;
  current_price: number;
  original_price: number | null;
  is_promotion: boolean;
  is_featured: boolean;
  promotion_start_date: string | null;
  promotion_end_date: string | null;
  images: string[];
  category: string | null;
  tags: string[] | null;
  is_active: boolean;
  order_position: number;
  created_at: string;
  updated_at: string;
  is_synced?: boolean;
}

export interface MarketplaceCoupon {
  id: string;
  profile_id: string;
  coupon_id: string | null;
  code: string;
  description: string | null;
  discount_type: string;
  discount_value: number;
  min_order_value: number | null;
  max_uses: number | null;
  used_count: number;
  start_date: string | null;
  end_date: string | null;
  is_active: boolean;
  created_at: string;
  is_synced?: boolean;
}

export function useMarketplaceProfile(userId?: string) {
  const queryClient = useQueryClient();

  const { data: profile, isLoading: isLoadingProfile } = useQuery({
    queryKey: ["marketplace-profile", userId],
    enabled: !!userId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("marketplace_business_profiles")
        .select("*")
        .eq("user_id", userId!)
        .maybeSingle();
      
      if (error) throw error;
      if (!data) return null;
      
      // Cast with proper typing for contact_form_config
      return {
        ...data,
        contact_form_config: data.contact_form_config as unknown as ContactFormConfig | null,
      } as MarketplaceBusinessProfile;
    },
  });

  // Fetch synced items (from VIEW that combines vitrine + marketplace)
  const { data: items, isLoading: isLoadingItems } = useQuery({
    queryKey: ["marketplace-synced-items", profile?.id],
    enabled: !!profile?.id,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("marketplace_synced_items")
        .select("*")
        .eq("profile_id", profile!.id)
        .order("order_position", { ascending: true });
      
      if (error) throw error;
      
      // Transform images from jsonb to string array
      return (data || []).map((item: any) => ({
        ...item,
        images: item.images 
          ? (item.images as any[]).map((img: any) => img.url || img) 
          : [],
      })) as (MarketplaceItem & { is_synced: boolean })[];
    },
  });

  // Fetch synced coupons (from VIEW that combines vitrine + marketplace)
  const { data: coupons, isLoading: isLoadingCoupons } = useQuery({
    queryKey: ["marketplace-synced-coupons", profile?.id],
    enabled: !!profile?.id,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("marketplace_synced_coupons")
        .select("*")
        .eq("profile_id", profile!.id)
        .order("created_at", { ascending: false });
      
      if (error) throw error;
      return data as (MarketplaceCoupon & { is_synced: boolean })[];
    },
  });

  const createProfileMutation = useMutation({
    mutationFn: async (profileData: { 
      name: string; 
      slug: string; 
      city: string; 
      business_type?: string; 
      business_segment?: string | null; 
      state?: string | null; 
      whatsapp?: string | null; 
      description?: string | null; 
      zip_code?: string | null;
      use_store_data?: boolean;
    }) => {
      // Buscar dados da loja para pré-popular e vincular
      const { data: store } = await supabase
        .from("stores")
        .select("id, name, logo_url, city, state, whatsapp, business_segment, description, zip_code, business_hours, street, neighborhood, street_number, complement")
        .eq("user_id", userId!)
        .maybeSingle();
      
      const useStoreData = profileData.use_store_data ?? true;
      
      const { data, error } = await supabase
        .from("marketplace_business_profiles")
        .insert({
          user_id: userId!,
          store_id: store?.id || null,
          // Se usar dados da loja, preencher com dados da loja
          name: useStoreData && store?.name ? store.name : profileData.name,
          slug: profileData.slug,
          city: useStoreData && store?.city ? store.city : profileData.city,
          state: useStoreData && store?.state ? store.state : profileData.state,
          whatsapp: useStoreData && store?.whatsapp ? store.whatsapp : profileData.whatsapp,
          business_segment: useStoreData && store?.business_segment ? store.business_segment : profileData.business_segment,
          description: useStoreData && store?.description ? store.description : profileData.description,
          zip_code: useStoreData && store?.zip_code ? store.zip_code : profileData.zip_code,
          street: useStoreData ? store?.street : null,
          neighborhood: useStoreData ? store?.neighborhood : null,
          street_number: useStoreData ? store?.street_number : null,
          complement: useStoreData ? store?.complement : null,
          logo_url: useStoreData ? store?.logo_url : null,
          business_hours: useStoreData ? store?.business_hours : null,
          business_type: profileData.business_type || 'product',
          use_store_data: useStoreData,
        })
        .select()
        .single();
      
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["marketplace-profile", userId] });
      toast.success("Perfil criado com sucesso!");
    },
    onError: (error: Error) => {
      toast.error("Erro ao criar perfil: " + error.message);
    },
  });

  const updateProfileMutation = useMutation({
    mutationFn: async (profileData: Partial<MarketplaceBusinessProfile>) => {
      if (!profile?.id) throw new Error("Perfil não encontrado");
      
      // Convert ContactFormConfig to JSON for Supabase
      const updateData = { ...profileData } as any;
      if (profileData.contact_form_config) {
        updateData.contact_form_config = profileData.contact_form_config as unknown as Record<string, unknown>;
      }
      
      const { data, error } = await supabase
        .from("marketplace_business_profiles")
        .update(updateData)
        .eq("id", profile.id)
        .select()
        .single();
      
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["marketplace-profile", userId] });
      toast.success("Perfil atualizado!");
    },
    onError: (error: Error) => {
      toast.error("Erro ao atualizar perfil: " + error.message);
    },
  });

  // Items mutations
  const createItemMutation = useMutation({
    mutationFn: async (itemData: { name: string; current_price: number; description?: string | null; item_type?: string; original_price?: number | null; is_promotion?: boolean; category?: string | null; images?: string[]; is_active?: boolean }) => {
      if (!profile?.id) throw new Error("Perfil não encontrado");
      
      const { data, error } = await supabase
        .from("marketplace_items")
        .insert({
          profile_id: profile.id,
          name: itemData.name,
          current_price: itemData.current_price,
          description: itemData.description,
          item_type: itemData.item_type || 'product',
          original_price: itemData.original_price,
          is_promotion: itemData.is_promotion || false,
          category: itemData.category,
          images: itemData.images || [],
          is_active: itemData.is_active ?? true,
        })
        .select()
        .single();
      
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["marketplace-synced-items", profile?.id] });
      toast.success("Item adicionado!");
    },
    onError: (error: Error) => {
      toast.error("Erro ao adicionar item: " + error.message);
    },
  });

  const updateItemMutation = useMutation({
    mutationFn: async ({ id, ...itemData }: Partial<MarketplaceItem> & { id: string }) => {
      const { data, error } = await supabase
        .from("marketplace_items")
        .update(itemData)
        .eq("id", id)
        .select()
        .single();
      
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["marketplace-synced-items", profile?.id] });
      toast.success("Item atualizado!");
    },
    onError: (error: Error) => {
      toast.error("Erro ao atualizar item: " + error.message);
    },
  });

  const deleteItemMutation = useMutation({
    mutationFn: async (itemId: string) => {
      const { error } = await supabase
        .from("marketplace_items")
        .delete()
        .eq("id", itemId);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["marketplace-synced-items", profile?.id] });
      toast.success("Item removido!");
    },
    onError: (error: Error) => {
      toast.error("Erro ao remover item: " + error.message);
    },
  });

  // Coupon mutations
  const createCouponMutation = useMutation({
    mutationFn: async (couponData: { code: string; discount_value: number; discount_type?: string; description?: string | null; min_order_value?: number | null; max_uses?: number | null; end_date?: string | null; usage_type?: string }) => {
      if (!profile?.id) throw new Error("Perfil não encontrado");
      
      const { data, error } = await supabase
        .from("marketplace_coupons")
        .insert({
          profile_id: profile.id,
          code: couponData.code,
          discount_value: couponData.discount_value,
          discount_type: couponData.discount_type || 'percentage',
          description: couponData.description,
          min_order_value: couponData.min_order_value,
          max_uses: couponData.max_uses,
          end_date: couponData.end_date,
          usage_type: couponData.usage_type || 'in_store',
        })
        .select()
        .single();
      
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["marketplace-synced-coupons", profile?.id] });
      toast.success("Cupom criado!");
    },
    onError: (error: Error) => {
      toast.error("Erro ao criar cupom: " + error.message);
    },
  });

  const deleteCouponMutation = useMutation({
    mutationFn: async (couponId: string) => {
      const { error } = await supabase
        .from("marketplace_coupons")
        .delete()
        .eq("id", couponId);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["marketplace-synced-coupons", profile?.id] });
      toast.success("Cupom removido!");
    },
    onError: (error: Error) => {
      toast.error("Erro ao remover cupom: " + error.message);
    },
  });

  return {
    profile,
    items,
    coupons,
    isLoading: isLoadingProfile || isLoadingItems || isLoadingCoupons,
    hasProfile: !!profile,
    
    // Profile actions
    createProfile: createProfileMutation.mutateAsync,
    updateProfile: updateProfileMutation.mutateAsync,
    isCreatingProfile: createProfileMutation.isPending,
    isUpdatingProfile: updateProfileMutation.isPending,
    
    // Items actions
    createItem: createItemMutation.mutateAsync,
    updateItem: updateItemMutation.mutateAsync,
    deleteItem: deleteItemMutation.mutateAsync,
    
    // Coupon actions
    createCoupon: createCouponMutation.mutateAsync,
    deleteCoupon: deleteCouponMutation.mutateAsync,
  };
}
