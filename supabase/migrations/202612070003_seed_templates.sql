-- ==============================================================================
-- ERA Migration 003: Seed 10 Curated Transformation Templates
-- ==============================================================================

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
    'Cinematic',
    'Rich tungsten-and-teal color grading, shallow anamorphic bokeh, and rain-kissed reflections worthy of an A24 opening frame.',
    'Cinema',
    '/images/hero-cinematic.jpg',
    'Preserve subject identity; re-stage as anamorphic 35mm night cinema still with warm amber streetlamps, cool teal shadows, rain reflections, shallow depth of field.',
    1,
    true
  ),
  (
    'vintage',
    'Vintage',
    'Warm Kodachrome highlights, effortless Mediterranean tailoring, and soft halation that feels lifted from an heirloom summer archive.',
    'Nostalgia',
    '/images/style-vintage.jpg',
    'Preserve subject identity; 1960s Italian Riviera editorial portrait on Kodachrome 64 analog film, warm afternoon coastal sunlight, refined linen styling.',
    1,
    true
  ),
  (
    'cyberpunk',
    'Cyberpunk',
    'High-contrast midnight rain, electric magenta and cyan rim light, and sleek technical outerwear built for a future metropolis.',
    'Sci-Fi',
    '/images/hero-cyberpunk.jpg',
    'Preserve subject identity; Neo-Tokyo midnight portrait in matte technical outerwear, dual violet and cyan neon rim lighting against rain-speckled glass.',
    1,
    true
  ),
  (
    'bollywood-protagonist',
    'Bollywood protagonist',
    'Sweeping heritage silhouettes, warm sunset lens flare, and timeless leading-role charisma sculpted in dramatic cinema light.',
    'Cinema',
    '/images/style-bollywood.jpg',
    'Preserve subject identity; golden-hour sandstone heritage palace courtyard portrait, contemporary silk couture, windswept hair, warm sunset lens flare.',
    1,
    true
  ),
  (
    'anime-inspired',
    'Anime-inspired',
    'Hand-painted theatrical skies, crisp expressive linework, and glowing urban horizons inspired by modern feature animation.',
    'Fantasy',
    '/images/style-anime.jpg',
    'Preserve facial likeness; theatrical Japanese anime-inspired cel-shaded portrait overlooking twilight city skyline beneath volumetric pink-indigo clouds.',
    1,
    true
  ),
  (
    'editorial-fashion',
    'Editorial fashion',
    'Sculpted studio shadows, architectural tailoring, and ultra-crisp Hasselblad clarity straight out of a flagship fashion issue.',
    'Editorial',
    '/images/hero-editorial.jpg',
    'Preserve subject identity; high-fashion medium-format studio portrait, sculpted directional key lighting, architectural tailoring against warm alabaster backdrop.',
    1,
    true
  ),
  (
    'retro-90s',
    'Retro 90s',
    'Direct 35mm point-and-shoot flash, Portra 400 grain, and effortless 1990s off-duty rooftop confidence.',
    'Nostalgia',
    '/images/hero-retro90s.jpg',
    'Preserve subject identity; 1990s Contax T2 35mm direct on-camera flash portrait on a city rooftop at twilight, Kodak Portra 400 grain and warm halation.',
    1,
    true
  ),
  (
    'fantasy',
    'Fantasy',
    'Mythic dark-fantasy portraiture bathed in enchanted forest fog, brushed silver detailing, and drifting bioluminescent embers.',
    'Fantasy',
    '/images/style-fantasy.jpg',
    'Preserve subject identity; dark-fantasy protagonist in matte obsidian and brushed silver minimalist coat inside misty twilight forest with glowing embers.',
    1,
    true
  ),
  (
    'futuristic',
    'Futuristic',
    'Sculptural liquid-chrome silhouettes inside serene brutalist light pavilions—clean, optimistic, and forward-century editorial.',
    'Sci-Fi',
    '/images/style-futuristic.jpg',
    'Preserve subject identity; 2099 architectural fashion portrait in sculptural pearl-white and liquid chrome couture inside a sunlit concrete pavilion.',
    1,
    true
  ),
  (
    'dream-world',
    'Dream world',
    'Poetic pastel refractions, sheer floating textures, and weightless soft-focus serenity suspended between memory and imagination.',
    'Fantasy',
    '/images/style-dreamworld.jpg',
    'Preserve subject identity; ethereal fine-art portrait softly lit by pastel iridescent prism refractions, sheer silk, and soft-focus dusk clouds.',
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
