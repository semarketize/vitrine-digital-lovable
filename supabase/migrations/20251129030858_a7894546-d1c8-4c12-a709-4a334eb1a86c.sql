-- Adicionar coluna state na tabela stores para armazenar a sigla do estado (UF)
ALTER TABLE stores ADD COLUMN IF NOT EXISTS state TEXT;