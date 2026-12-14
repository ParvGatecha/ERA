-- ==============================================================================
-- ERA Migration 008: Seed Online Viral Wave Themes (GTA, Action Figure, PS2, Storybook Anime, Y2K Digicam)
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
    'gta-loading',
    'GTA Loading Screen',
    'Turn yourself into a legendary Vice City / Leonida loading-screen hero beside palm trees, classic cars, and neon sunsets.',
    'Cinema',
    '/images/style-gta.jpg',
    'Preserve subject identity; Vice City / Leonida loading-screen cel-shaded vector illustration with bold crisp ink outlines, classic convertible, palm trees, and vibrant sunset neon sky.',
    1,
    true
  ),
  (
    'action-figure',
    'Action Figure Box',
    'See yourself as a glossy 3D collectible figure inside a real toy blister pack alongside tiny signature accessories.',
    'Editorial',
    '/images/style-action-figure.jpg',
    'Sculpt likeness into stylized 3D glossy collectible vinyl doll figure sealed inside clear plastic retail blister packaging with miniature camera, iced latte, and sunglasses accessories.',
    1,
    true
  ),
  (
    'ps2-retro',
    'PS2 Game Character',
    'Step straight into an early-2000s PlayStation 2 open-world game with low-poly geometry, retro textures, and foggy midnight streets.',
    'Sci-Fi',
    '/images/style-ps2.jpg',
    'Convert subject likeness into an authentic 2004 PlayStation 2 low-poly 3D game character portrait standing on a rainy neon-lit midnight street with early-2000s console textures.',
    1,
    true
  ),
  (
    'ghibli-dream',
    'Storybook Anime',
    'Breezy wildflower meadows, towering sunlit clouds, and warm hand-painted watercolor anime artistry inspired by classic storybook cinema.',
    'Fantasy',
    '/images/style-storybook-anime.jpg',
    'Translate facial likeness into peaceful hand-painted Japanese storybook anime artwork on a sunlit wildflower coastal hillside overlooking ocean waves and towering white cumulus clouds.',
    1,
    true
  ),
  (
    'y2k-digicam',
    'Y2K Digicam',
    'Authentic early-2000s Sony digicam direct flash, metallic silver track jackets, tinted shades, and nostalgic night-out CCD glow.',
    'Nostalgia',
    '/images/style-y2k-digicam.jpg',
    'Preserve subject identity; candid 2004 compact digital camera direct-flash night street portrait wearing metallic silver Y2K track jacket, tinted shades pushed onto head, and wired earphones.',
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
