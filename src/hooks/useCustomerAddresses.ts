import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useCustomerAuth } from "./useCustomerAuth";
import { toast } from "sonner";

export interface CustomerAddress {
  id: string;
  customer_id: string;
  label: string;
  zip_code: string;
  street: string;
  number: string | null;
  complement: string | null;
  neighborhood: string;
  city: string;
  state: string;
  is_default: boolean;
  created_at: string;
  updated_at: string;
}

export interface AddressFormData {
  label: string;
  zip_code: string;
  street: string;
  number?: string;
  complement?: string;
  neighborhood: string;
  city: string;
  state: string;
  is_default?: boolean;
}

export const useCustomerAddresses = () => {
  const { customer, userId } = useCustomerAuth();
  const queryClient = useQueryClient();

  const { data: addresses = [], isLoading } = useQuery({
    queryKey: ["customer-addresses", userId],
    queryFn: async () => {
      if (!userId) return [];
      
      const { data, error } = await supabase
        .from("customer_addresses")
        .select("*")
        .eq("customer_id", userId)
        .order("is_default", { ascending: false })
        .order("created_at", { ascending: false });
      
      if (error) throw error;
      return data as CustomerAddress[];
    },
    enabled: !!userId,
  });

  const addAddressMutation = useMutation({
    mutationFn: async (addressData: AddressFormData) => {
      if (!userId) throw new Error("Usuário não autenticado");
      
      const { data, error } = await supabase
        .from("customer_addresses")
        .insert({
          customer_id: userId,
          ...addressData,
        })
        .select()
        .single();
      
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["customer-addresses"] });
      toast.success("Endereço adicionado com sucesso!");
    },
    onError: (error: Error) => {
      toast.error("Erro ao adicionar endereço: " + error.message);
    },
  });

  const updateAddressMutation = useMutation({
    mutationFn: async ({ id, ...addressData }: AddressFormData & { id: string }) => {
      if (!userId) throw new Error("Usuário não autenticado");
      
      const { data, error } = await supabase
        .from("customer_addresses")
        .update(addressData)
        .eq("id", id)
        .eq("customer_id", userId)
        .select()
        .single();
      
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["customer-addresses"] });
      toast.success("Endereço atualizado com sucesso!");
    },
    onError: (error: Error) => {
      toast.error("Erro ao atualizar endereço: " + error.message);
    },
  });

  const deleteAddressMutation = useMutation({
    mutationFn: async (id: string) => {
      if (!userId) throw new Error("Usuário não autenticado");
      
      const { error } = await supabase
        .from("customer_addresses")
        .delete()
        .eq("id", id)
        .eq("customer_id", userId);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["customer-addresses"] });
      toast.success("Endereço removido com sucesso!");
    },
    onError: (error: Error) => {
      toast.error("Erro ao remover endereço: " + error.message);
    },
  });

  const setDefaultAddressMutation = useMutation({
    mutationFn: async (id: string) => {
      if (!userId) throw new Error("Usuário não autenticado");
      
      const { error } = await supabase
        .from("customer_addresses")
        .update({ is_default: true })
        .eq("id", id)
        .eq("customer_id", userId);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["customer-addresses"] });
      toast.success("Endereço padrão atualizado!");
    },
    onError: (error: Error) => {
      toast.error("Erro ao definir endereço padrão: " + error.message);
    },
  });

  const defaultAddress = addresses.find((addr) => addr.is_default) || addresses[0] || null;

  return {
    addresses,
    defaultAddress,
    isLoading,
    addAddress: addAddressMutation.mutate,
    updateAddress: updateAddressMutation.mutate,
    deleteAddress: deleteAddressMutation.mutate,
    setDefaultAddress: setDefaultAddressMutation.mutate,
    isAdding: addAddressMutation.isPending,
    isUpdating: updateAddressMutation.isPending,
    isDeleting: deleteAddressMutation.isPending,
  };
};
