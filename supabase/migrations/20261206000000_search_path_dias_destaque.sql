-- Aviso do Security Advisor do Supabase: função sem search_path fixo.
alter function public.dias_destaque(text) set search_path = public;
