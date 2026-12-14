-- ==============================================================================
-- ERA Migration 007: Seed Trending Gen-Z Themes (Instagram Baddie, Dark Academia, College Yearbook)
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
    'instagram-baddie',
    'Instagram Baddie',
    'Sunset rooftop glow, sculpted clean-girl glam, layered gold accents, and effortless influencer confidence.',
    'Editorial',
    '/images/style-baddie.jpg',
    'Preserve subject identity; luxury golden-hour rooftop lounge portrait with sculpted tailored styling, layered dainty gold jewelry, warm sunset rim light, and glossy editorial finish.',
    1,
    true
  ),
  (
    'dark-academia',
    'Dark Academia',
    'Candlelit historic library energy, tailored tweed and turtleneck layers, and moody espresso film tones.',
    'Editorial',
    '/images/style-academia.jpg',
    'Preserve subject identity; moody 35mm film portrait inside a historic oak-paneled university library lit by warm brass desk lamps and tall arched afternoon windows, tailored wool blazer over black turtleneck.',
    1,
    true
  ),
  (
    'college-yearbook',
    'College Yearbook',
    'The viral 90s studio yearbook look—soft blue-grey canvas backdrop, varsity knitwear, and retro flash warmth.',
    'Nostalgia',
    '/images/style-yearbook.jpg',
    'Preserve subject identity; nostalgic late-1990s/early-2000s studio yearbook portrait against a soft mottled slate-blue canvas backdrop wearing classic varsity knitwear over a crisp collar with two-point studio lighting.',
    1,
    true
  )
on conflict (slug) do update set
  name = excluded.name,
  description = excluded.description,
  category = excluded.category,
  preview_image = excluded.preview_image,
  prompt_template = excluded.prompt_template,
  credit_cost = excluded.credit_cost,
  is_active = true;
