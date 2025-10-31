-- ===================================================
-- HABILITAR REALTIME PARA TABELA ORDERS
-- ===================================================

-- Habilitar replicação completa para capturar todas as mudanças
ALTER TABLE public.orders REPLICA IDENTITY FULL;

-- Adicionar tabela à publicação do realtime
ALTER PUBLICATION supabase_realtime ADD TABLE public.orders;