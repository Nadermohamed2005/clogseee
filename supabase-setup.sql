-- Run this in Supabase Dashboard > SQL Editor.
-- Allows anonymous customers to INSERT orders only; it does not grant SELECT access.
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;

GRANT INSERT ON TABLE public.orders TO anon;

DROP POLICY IF EXISTS "Allow public order submissions" ON public.orders;
CREATE POLICY "Allow public order submissions"
ON public.orders
FOR INSERT
TO anon
WITH CHECK (true);
