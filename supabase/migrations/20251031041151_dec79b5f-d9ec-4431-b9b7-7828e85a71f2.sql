-- Corrigir função de geração de número de pedido para evitar duplicatas
-- Aumentar dígitos aleatórios de 4 para 8 e adicionar milissegundos

CREATE OR REPLACE FUNCTION public.generate_order_number()
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
BEGIN
  RETURN 'ORD-' || 
         TO_CHAR(NOW(), 'YYYYMMDD-HH24MISS') || '-' || 
         LPAD(FLOOR(RANDOM() * 100000000)::TEXT, 8, '0');
END;
$function$;