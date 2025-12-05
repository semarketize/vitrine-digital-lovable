-- Remove policy that exposes full customer profiles to store owners
-- Store owners already have customer contact info in the orders table
DROP POLICY IF EXISTS "Lojistas podem ver dados de clientes que compraram" ON public.customers;