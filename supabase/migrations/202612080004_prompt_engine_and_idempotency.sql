-- ==============================================================================
-- ERA Migration 004: Structured Prompt Engine, Idempotency & Retry Safety
-- ==============================================================================

alter table public.templates
  add column if not exists prompt_spec jsonb not null default '{}'::jsonb;

alter table public.transformations
  add column if not exists idempotency_key text,
  add column if not exists credit_charged boolean not null default false,
  add column if not exists credits_refunded boolean not null default false,
  add column if not exists image_width integer,
  add column if not exists image_height integer,
  add column if not exists provider text,
  add column if not exists model text,
  add column if not exists retry_count integer not null default 0;

create unique index if not exists idx_transformations_user_idempotency
  on public.transformations(user_id, idempotency_key)
  where idempotency_key is not null;

-- Update the 10 curated templates with structured prompt specifications & credit costs
insert into public.templates (
  slug,
  name,
  description,
  category,
  preview_image,
  prompt_template,
  credit_cost,
  is_active
)
values
  (
    'cinematic',
    'Cinematic protagonist',
    'Rich tungsten-and-teal color grading, shallow anamorphic bokeh, and rain-kissed reflections worthy of an opening film frame.',
    'Cinema',
    '/images/hero-cinematic.jpg',
    'Anamorphic 35mm night cinema still with warm amber streetlamps, deep teal shadows, rain reflections, and tailored charcoal wool overcoat.',
    1,
    true
  ),
  (
    'retro-90s',
    'Vintage 1990s',
    'Direct 35mm point-and-shoot flash, Portra 400 grain, and effortless 1990s off-duty rooftop confidence.',
    'Nostalgia',
    '/images/hero-retro90s.jpg',
    '1990s Contax T2 35mm direct on-camera flash portrait on a twilight city rooftop with Kodak Portra 400 grain and vintage leather jacket.',
    1,
    true
  ),
  (
    'cyberpunk',
    'Cyberpunk universe',
    'High-contrast midnight rain, electric magenta and cyan rim light, and sleek technical outerwear built for a future metropolis.',
    'Sci-Fi',
    '/images/hero-cyberpunk.jpg',
    'Neo-Tokyo midnight portrait in matte technical outerwear with dual violet and cyan neon rim lighting against rain-speckled glass.',
    2,
    true
  ),
  (
    'editorial-fashion',
    'Luxury editorial',
    'Sculpted studio shadows, architectural tailoring, and ultra-crisp Hasselblad clarity straight out of a flagship fashion issue.',
    'Editorial',
    '/images/hero-editorial.jpg',
    'Medium-format luxury fashion editorial studio portrait with sculpted directional beauty-dish lighting and asymmetric couture tailoring.',
    1,
    true
  ),
  (
    'bollywood-protagonist',
    'Bollywood movie poster',
    'Sweeping heritage silhouettes, warm sunset lens flare, and timeless leading-role charisma sculpted in dramatic cinema light.',
    'Cinema',
    '/images/style-bollywood.jpg',
    'Grand golden-hour heritage sandstone palace courtyard portrait in contemporary crimson silk couture with backlit sunset lens flare.',
    2,
    true
  ),
  (
    'anime-inspired',
    'Anime-inspired illustration',
    'Hand-painted theatrical skies, crisp expressive linework, and glowing urban horizons inspired by modern feature animation.',
    'Fantasy',
    '/images/style-anime.jpg',
    'Theatrical Japanese anime feature illustration overlooking glowing twilight Tokyo skyline beneath luminous pink-indigo clouds.',
    1,
    true
  ),
  (
    'fantasy',
    'Fantasy universe',
    'Mythic dark-fantasy portraiture bathed in enchanted forest fog, brushed silver detailing, and drifting bioluminescent embers.',
    'Fantasy',
    '/images/style-fantasy.jpg',
    'Dark-fantasy protagonist in sculpted obsidian and brushed silver coat amidst misty twilight forest with floating amber embers.',
    2,
    true
  ),
  (
    'futuristic',
    'Futuristic city',
    'Sculptural liquid-chrome silhouettes inside serene brutalist light pavilions overlooking a 2099 skyline.',
    'Sci-Fi',
    '/images/style-futuristic.jpg',
    '2099 architectural luxury sci-fi portrait in pearl-white and liquid-chrome couture inside a sunlit concrete glass pavilion.',
    2,
    true
  ),
  (
    'vintage',
    'Retro magazine cover',
    'Sun-drenched 1960s Riviera Kodachrome editorial portrait with effortless coastal tailoring and warm print nostalgia.',
    'Nostalgia',
    '/images/style-vintage.jpg',
    '1960s European Riviera print portrait on Kodachrome 64 analog film with coastal stone terrace sunlight and cream linen styling.',
    1,
    true
  ),
  (
    'dream-world',
    'Dream world',
    'Poetic pastel refractions, sheer floating textures, and weightless soft-focus serenity suspended between memory and imagination.',
    'Fantasy',
    '/images/style-dreamworld.jpg',
    'Ethereal fine-art surreal portrait bathed in pastel iridescent prism light, flowing sheer silk, and soft-focus dusk clouds.',
    1,
    true
  )
on conflict (slug) do update
set
  name = excluded.name,
  description = excluded.description,
  category = excluded.category,
  preview_image = excluded.preview_image,
  prompt_template = excluded.prompt_template,
  credit_cost = excluded.credit_cost,
  is_active = excluded.is_active;
