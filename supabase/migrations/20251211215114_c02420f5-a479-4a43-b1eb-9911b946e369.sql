-- =====================================================
-- FASE 1: FORTALECER POLÍTICAS RLS
-- =====================================================

-- 1.1 Tabela CUSTOMERS - Remover políticas existentes
DROP POLICY IF EXISTS "Usuários podem ver seu próprio perfil" ON public.customers;
DROP POLICY IF EXISTS "Usuários podem atualizar seu próprio perfil" ON public.customers;
DROP POLICY IF EXISTS "Usuários podem inserir seu próprio perfil" ON public.customers;
DROP POLICY IF EXISTS "Admins can view all customers" ON public.customers;

-- Recriar com TO authenticated explícito
CREATE POLICY "Users can view own customer record"
ON public.customers FOR SELECT
TO authenticated
USING (auth.uid() = id);

CREATE POLICY "Users can update own customer record"
ON public.customers FOR UPDATE
TO authenticated
USING (auth.uid() = id)
WITH CHECK (auth.uid() = id);

CREATE POLICY "Users can insert own customer record"
ON public.customers FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = id);

CREATE POLICY "Admins can view all customers"
ON public.customers FOR SELECT
TO authenticated
USING (has_role(auth.uid(), 'admin'::app_role));

-- Store owners podem ver clientes que fizeram pedidos em suas lojas
CREATE POLICY "Store owners can view order customers"
ON public.customers FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM orders o
    JOIN stores s ON o.store_id = s.id
    WHERE o.customer_id = customers.id
    AND s.user_id = auth.uid()
  )
);

-- 1.2 Tabela CUSTOMER_ADDRESSES - Remover políticas existentes
DROP POLICY IF EXISTS "Users can view own addresses" ON public.customer_addresses;
DROP POLICY IF EXISTS "Users can insert own addresses" ON public.customer_addresses;
DROP POLICY IF EXISTS "Users can update own addresses" ON public.customer_addresses;
DROP POLICY IF EXISTS "Users can delete own addresses" ON public.customer_addresses;

-- Recriar com TO authenticated explícito
CREATE POLICY "Users can view own addresses"
ON public.customer_addresses FOR SELECT
TO authenticated
USING (auth.uid() = customer_id);

CREATE POLICY "Users can insert own addresses"
ON public.customer_addresses FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = customer_id);

CREATE POLICY "Users can update own addresses"
ON public.customer_addresses FOR UPDATE
TO authenticated
USING (auth.uid() = customer_id)
WITH CHECK (auth.uid() = customer_id);

CREATE POLICY "Users can delete own addresses"
ON public.customer_addresses FOR DELETE
TO authenticated
USING (auth.uid() = customer_id);

-- 1.3 Tabela PROFILES - Remover políticas existentes
DROP POLICY IF EXISTS "Users can view own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users can insert own profile" ON public.profiles;

-- Recriar com TO authenticated explícito
CREATE POLICY "Users can view own profile"
ON public.profiles FOR SELECT
TO authenticated
USING (auth.uid() = id);

CREATE POLICY "Users can insert own profile"
ON public.profiles FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = id);

CREATE POLICY "Users can update own profile"
ON public.profiles FOR UPDATE
TO authenticated
USING (auth.uid() = id)
WITH CHECK (auth.uid() = id);

-- 1.4 Tabela ORDER_ITEMS - Adicionar política para clientes
CREATE POLICY "Customers can view own order items"
ON public.order_items FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM orders
    WHERE orders.id = order_items.order_id
    AND orders.customer_id = auth.uid()
  )
);

-- =====================================================
-- FASE 2: FORÇAR RLS PARA TODAS AS CONEXÕES
-- =====================================================
ALTER TABLE public.customers FORCE ROW LEVEL SECURITY;
ALTER TABLE public.customer_addresses FORCE ROW LEVEL SECURITY;
ALTER TABLE public.profiles FORCE ROW LEVEL SECURITY;