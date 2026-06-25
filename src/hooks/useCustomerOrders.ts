import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export const useCustomerOrders = (customerId: string | null) => {
  return useQuery({
    queryKey: ["customer-orders", customerId],
    queryFn: async () => {
      if (!customerId) return [];

      const { data, error } = await supabase
        .from("orders")
        .select(`
          id,
          order_number,
          status,
          customer_type,
          delivery_option,
          customer_name,
          customer_phone,
          customer_document,
          delivery_address,
          delivery_zip_code,
          subtotal,
          shipping_fee,
          discount_amount,
          payment_discount,
          total_amount,
          coupon_code,
          payment_method,
          created_at,
          store_id,
          order_items (
            id,
            product_name,
            quantity,
            unit_price,
            total_price,
            variant_name
          ),
          stores (
            name,
            slug,
            logo_url
          )
        `)
        .eq("customer_id", customerId)
        .order("created_at", { ascending: false });

      if (error) throw error;
      return data;
    },
    enabled: !!customerId,
  });
};
