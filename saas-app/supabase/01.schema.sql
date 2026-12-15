-- ============================================================================
-- Automation Cartoon Reels — Multi-Tenant Supabase Schema
-- Run this in Supabase SQL Editor (Project -> SQL Editor -> New Query)
-- ============================================================================

create extension if not exists "pgcrypto";

-- 1. Clients (Multi-Tenant Brand Kits)
create table if not exists public.clients (
  id uuid primary key default gen_random_uuid(),
  client_slug text unique not null, -- e.g. 'umkm-menuju-digital'
  name text not null,
  handle text not null,             -- e.g. '@UMKMmenujuDigital'
  niche text not null default 'UMKM & E-Commerce Indonesia',
  brand_kit jsonb not null,         -- matches BrandKit JSON schema
  pillars jsonb not null default '["ARSIP DIGITAL", "RADAR UMKM", "DI BALIK KARYA"]'::jsonb,
  auto_publish boolean not null default false,
  posts_per_week int not null default 5,
  created_at timestamptz not null default now()
);

-- 2. Connected Social Accounts per Client (IG Reels, FB Reels, YT Shorts, TikTok)
create table if not exists public.social_accounts (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients(id) on delete cascade,
  platform text not null check (platform in ('instagram', 'facebook', 'youtube', 'tiktok')),
  account_id text not null,
  account_name text,
  access_token text not null,
  refresh_token text,
  token_expires_at timestamptz,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  unique(client_id, platform, account_id)
);

-- 3. Reels Production Queue (Research -> Script -> Cloud Render -> Auto-Upload)
create table if not exists public.reels_queue (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients(id) on delete cascade,
  episode_id text not null,         -- e.g. 'ep03-tokopedia-2009'
  pillar text not null,             -- e.g. 'ARSIP DIGITAL'
  title text not null,
  hook_text text not null,
  caption text not null default '',
  episode_json jsonb not null,      -- full EpisodeSpec for UniversalReel
  status text not null default 'draft' check (
    status in ('draft', 'approved', 'rendering', 'ready', 'published', 'failed')
  ),
  video_url text,
  thumbnail_url text,
  duration_seconds numeric,
  published_urls jsonb default '{}'::jsonb, -- { instagram: '...', youtube: '...' }
  platform_post_ids jsonb default '{}'::jsonb,
  scheduled_for timestamptz,
  published_at timestamptz,
  error_message text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(client_id, episode_id)
);

-- 4. Analytics & Self-Improving Hook Metrics (Feeds back into next Research/Script)
create table if not exists public.reels_metrics (
  id uuid primary key default gen_random_uuid(),
  reel_id uuid not null references public.reels_queue(id) on delete cascade,
  client_id uuid not null references public.clients(id) on delete cascade,
  platform text not null,
  views int not null default 0,
  likes int not null default 0,
  comments int not null default 0,
  shares int not null default 0,
  saves int not null default 0,
  hook_retention_3s numeric,        -- % of viewers still watching at 3s
  avg_watch_seconds numeric,
  completion_rate numeric,          -- % who watched to the end
  new_followers int not null default 0,
  synced_at timestamptz not null default now()
);

-- 5. Public Storage Bucket for Rendered 1080x1920 MP4s
insert into storage.buckets (id, name, public)
values ('reels-videos', 'reels-videos', true)
on conflict (id) do nothing;

-- Seed Client #1: UMKM Menuju Digital
insert into public.clients (client_slug, name, handle, niche, brand_kit, pillars, auto_publish, posts_per_week)
values (
  'umkm-menuju-digital',
  'UMKM Menuju Digital',
  '@UMKMmenujuDigital',
  'Sejarah E-Commerce, Berita Marketplace & Kisah UMKM Indonesia',
  '{
    "clientId": "umkm-menuju-digital",
    "name": "UMKM Menuju Digital",
    "handle": "@UMKMmenujuDigital",
    "watermarkText": "UMKMMENUJUDIGITAL",
    "colors": {
      "bgDark": "#070C14",
      "primary": "#10B981",
      "primaryLight": "#34D399",
      "gold": "#F5B82E",
      "goldLight": "#FDE047",
      "accent": "#F97316",
      "danger": "#EF4444",
      "info": "#38BDF8"
    },
    "hostVideo": "3d/host_medium.mp4",
    "audio": {
      "ttsProvider": "edge",
      "voice": "id-ID-ArdiNeural",
      "defaultRate": "+12%",
      "bgmBpm": 122,
      "bgmVolume": 0.24
    },
    "defaultCta": "FOLLOW @UMKMMENUJUDIGITAL"
  }'::jsonb,
  '["ARSIP DIGITAL", "RADAR UMKM", "DI BALIK KARYA"]'::jsonb,
  false,
  5
)
on conflict (client_slug) do nothing;
