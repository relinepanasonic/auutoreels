-- ============================================================================
-- 02.workspace_lifecycle.sql
-- Adds 3-state Workspace Lifecycle:
--   'sample'    -> New client reviewing sample Reels (automation LOCKED OFF)
--   'active'    -> Sample approved, daily Vercel Crons & Auto-Publish LIVE
--   'suspended' -> Paused / Kill-switch (all crons & auto-publish halted)
-- ============================================================================

alter table public.clients
  add column if not exists automation_status text not null default 'sample'
    check (automation_status in ('sample', 'active', 'suspended'));

alter table public.clients
  add column if not exists sample_approved boolean not null default false;

-- Sync existing clients: if auto_publish was already true, mark active; else sample
update public.clients
set
  automation_status = case when auto_publish then 'active' else 'sample' end,
  sample_approved = case when auto_publish then true else false end
where automation_status = 'sample';
