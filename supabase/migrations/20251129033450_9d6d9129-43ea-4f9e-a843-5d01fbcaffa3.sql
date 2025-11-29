-- Criar tabela customers (sem política que referencia orders ainda)
CREATE TABLE IF NOT EXISTS customers (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL,
  email text NOT NULL,
  phone text NOT NULL,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Habilitar RLS
ALTER TABLE customers ENABLE ROW LEVEL SECURITY;

-- Adicionar coluna customer_id na tabela orders PRIMEIRO
ALTER TABLE orders 
  ADD COLUMN IF NOT EXISTS customer_id uuid REFERENCES customers(id) ON DELETE SET NULL;

-- Criar índice para otimizar consultas
CREATE INDEX IF NOT EXISTS idx_orders_customer_id ON orders(customer_id);

-- Agora criar as políticas RLS (incluindo a que referencia orders.customer_id)
CREATE POLICY "Usuários podem ver seu próprio perfil"
  ON customers FOR SELECT
  USING (auth.uid() = id);

CREATE POLICY "Usuários podem atualizar seu próprio perfil"
  ON customers FOR UPDATE
  USING (auth.uid() = id);

CREATE POLICY "Usuários podem inserir seu próprio perfil"
  ON customers FOR INSERT
  WITH CHECK (auth.uid() = id);

CREATE POLICY "Lojistas podem ver dados de clientes que compraram"
  ON customers FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM orders o
      JOIN stores s ON s.id = o.store_id
      WHERE o.customer_id = customers.id
        AND s.user_id = auth.uid()
    )
  );

-- Adicionar novo role ao enum
DO $$ 
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'app_role') THEN
    CREATE TYPE app_role AS ENUM ('admin', 'user', 'customer');
  ELSE
    BEGIN
      ALTER TYPE app_role ADD VALUE IF NOT EXISTS 'customer';
    EXCEPTION
      WHEN duplicate_object THEN NULL;
    END;
  END IF;
END $$;

-- Trigger para criar role automaticamente ao cadastrar cliente
CREATE OR REPLACE FUNCTION handle_new_customer()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO user_roles (user_id, role)
  VALUES (NEW.id, 'customer')
  ON CONFLICT (user_id, role) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_customer_created ON customers;
CREATE TRIGGER on_customer_created
  AFTER INSERT ON customers
  FOR EACH ROW
  EXECUTE FUNCTION handle_new_customer();

-- Trigger para atualizar updated_at
CREATE TRIGGER update_customers_updated_at
  BEFORE UPDATE ON customers
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();