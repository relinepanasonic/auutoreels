-- ============================================================================
-- 03.modular_planning.sql
-- Stores each client workspace's Modular Content Plan (Goals + HOOK x BODY x CTA)
-- clearly separating `first_plan` (Initial Baseline) and `auto_plan` (AI Data Review).
-- ============================================================================

create table if not exists public.content_plans (
  id uuid primary key default gen_random_uuid(),
  client_id uuid unique not null references public.clients(id) on delete cascade,
  goal text not null default 'Awareness & Retention',
  funnel_type text not null default 'standard' check (funnel_type in ('standard', 'lead_dm', 'high_ticket_video_page')),
  awareness_levels jsonb not null default '["Belum sadar masalah", "Sadar masalah", "Kenal solusi"]'::jsonb,
  first_plan jsonb not null default '{
    "hooks": [],
    "bodies": [],
    "ctas": []
  }'::jsonb,
  auto_plan jsonb not null default '{
    "diagnosis": null,
    "hooks": [],
    "bodies": [],
    "ctas": [],
    "updatedAt": null
  }'::jsonb,
  updated_at timestamptz not null default now()
);
