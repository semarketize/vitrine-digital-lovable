-- Tornar o campo customer_document opcional na tabela orders
ALTER TABLE orders ALTER COLUMN customer_document DROP NOT NULL;