-- Permitir que usuários anônimos vejam lojas não bloqueadas
-- Isso é necessário para que as políticas RLS de products, product_variants, etc. funcionem
-- pois elas fazem subconsultas (EXISTS) na tabela stores

CREATE POLICY "Anonymous users can view public stores" ON public.stores
FOR SELECT
TO anon
USING (
  (is_blocked = false OR is_blocked IS NULL)
);