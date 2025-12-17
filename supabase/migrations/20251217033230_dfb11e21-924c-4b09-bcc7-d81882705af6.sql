-- Permitir visualização pública de cupons ativos no marketplace
CREATE POLICY "Public can view active coupons" 
ON discount_coupons FOR SELECT 
TO public
USING (
  is_active = true 
  AND (valid_until IS NULL OR valid_until >= now())
);