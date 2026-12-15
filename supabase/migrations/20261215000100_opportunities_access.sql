-- The optional public listing is served only by the Next.js advanced portal.
-- Do not allow direct Supabase requests to bypass the launch mode.
revoke execute on function public.published_opportunities(text,text,text) from public, anon, authenticated;
grant execute on function public.published_opportunities(text,text,text) to service_role;
