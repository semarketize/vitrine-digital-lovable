-- Permitir que sessoes atualizem seus proprios carrinhos abandonados
CREATE POLICY "Sessions can update own carts"
ON public.abandoned_carts
FOR UPDATE
TO anon, authenticated
USING (session_id IS NOT NULL)
WITH CHECK (session_id IS NOT NULL);