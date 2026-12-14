export type TransformationCategory =
  | "All"
  | "Cinema"
  | "Editorial"
  | "Nostalgia"
  | "Sci-Fi"
  | "Fantasy";

export interface TransformationStyle {
  id: string;
  slug: string;
  name: string;
  tagline: string;
  description: string;
  editorialNote: string;
  category: Exclude<TransformationCategory, "All">;
  moodTags: string[];
  image: string;
  accentGradient: string;
  lighting: string;
  creditCost: number;
  popular?: boolean;
  trending?: boolean;
}

export interface SampleResultItem {
  id: string;
  title: string;
  styleId: string;
  styleName: string;
  creatorHandle: string;
  aspectLabel: string;
  cameraNote: string;
  image: string;
  createdAtLabel: string;
  isPlaceholderSample: true;
}

export interface PricingTier {
  id: "free" | "starter" | "premium" | "era-plus";
  name: string;
  price: string;
  cadence: string;
  badge?: string;
  tagline: string;
  creditsLabel: string;
  features: string[];
  highlighted?: boolean;
  ctaLabel: string;
}

export const TRANSFORMATIONS: TransformationStyle[] = [
  {
    id: "gta-loading",
    slug: "gta-loading",
    name: "GTA Loading Screen",
    tagline: "Iconic sunset poster & bold ink outlines",
    description:
      "Turn yourself into a legendary Vice City / Leonida loading-screen hero beside palm trees, classic cars, and neon sunsets.",
    editorialNote: "Cel-Shaded Ink Art · Miami Sunset · Pop-Art Poster",
    category: "Cinema",
    moodTags: ["Trending", "GTA Wave", "Cel Shaded"],
    image: "/images/style-gta.jpg",
    accentGradient: "from-orange-500/25 via-fuchsia-500/15 to-transparent",
    lighting: "Vibrant neon magenta & tropical sunset rim lighting",
    creditCost: 1,
    popular: true,
    trending: true,
  },
  {
    id: "action-figure",
    slug: "action-figure",
    name: "Action Figure Box",
    tagline: "3D collectible doll inside blister packaging",
    description:
      "See yourself as a glossy 3D collectible figure inside a real toy blister pack alongside tiny signature accessories.",
    editorialNote: "3D Vinyl Sculpt · Toy Blister Pack · Macro Studio",
    category: "Editorial",
    moodTags: ["Trending", "Toy Box", "3D Collectible"],
    image: "/images/style-action-figure.jpg",
    accentGradient: "from-amber-300/25 via-stone-400/15 to-transparent",
    lighting: "Clean glossy macro studio product lighting",
    creditCost: 1,
    popular: true,
    trending: true,
  },
  {
    id: "bollywood-protagonist",
    slug: "bollywood-protagonist",
    name: "Bollywood Hero",
    tagline: "Main character golden-hour moment",
    description:
      "Step onto a grand palace terrace at sunset with dramatic outfits, warm glow, and pure big-screen lead energy.",
    editorialNote: "Heritage Gold · Silk Motion · 85mm Sunset Flare",
    category: "Cinema",
    moodTags: ["Main Character", "Golden Hour", "Viral Pick"],
    image: "/images/style-bollywood.jpg",
    accentGradient: "from-rose-500/25 via-amber-400/15 to-transparent",
    lighting: "Warm backlit sandstone sunset with golden rim",
    creditCost: 2,
    popular: true,
    trending: true,
  },
  {
    id: "instagram-baddie",
    slug: "instagram-baddie",
    name: "Instagram Baddie",
    tagline: "Golden-hour rooftop & clean-girl glam",
    description:
      "Step onto a sunset city rooftop with sculpted glam styling, dainty gold jewelry, and effortless influencer glow.",
    editorialNote: "50mm Sunset Rim · Sculpted Glam · Honey Highlights",
    category: "Editorial",
    moodTags: ["Trending", "Golden Hour", "Clean Glam"],
    image: "/images/style-baddie.jpg",
    accentGradient: "from-amber-400/25 via-rose-400/15 to-transparent",
    lighting: "Warm golden-hour rooftop rim light with glossy catchlights",
    creditCost: 1,
    popular: true,
    trending: true,
  },
  {
    id: "retro-90s",
    slug: "retro-90s",
    name: "90s Celebrity",
    tagline: "Rooftop flash & off-duty cool",
    description:
      "Get that effortless 1990s paparazzi snapshot vibe—candid rooftop party lighting, vintage denim, and instant film nostalgia.",
    editorialNote: "Contax T2 Flash · Portra 400 · Rooftop Archive",
    category: "Nostalgia",
    moodTags: ["90s Flash", "Throwback", "Candid"],
    image: "/images/hero-retro90s.jpg",
    accentGradient: "from-yellow-300/20 via-stone-400/10 to-transparent",
    lighting: "Direct on-camera 35mm flash against twilight sky",
    creditCost: 1,
    popular: true,
    trending: true,
  },
  {
    id: "dark-academia",
    slug: "dark-academia",
    name: "Dark Academia",
    tagline: "Historic library & tailored tweed energy",
    description:
      "Moody oak-paneled university library lighting, tailored camel tweed over black knitwear, and timeless scholarly cinema vibes.",
    editorialNote: "35mm Library Light · Brass Lamp Glow · Tweed Couture",
    category: "Editorial",
    moodTags: ["Trending", "Scholarly", "Autumn Film"],
    image: "/images/style-academia.jpg",
    accentGradient: "from-amber-700/25 via-stone-400/10 to-transparent",
    lighting: "Arched window daylight balanced with warm brass desk lamp",
    creditCost: 1,
    popular: true,
    trending: true,
  },
  {
    id: "college-yearbook",
    slug: "college-yearbook",
    name: "College Yearbook",
    tagline: "The viral 90s photo-day studio look",
    description:
      "Classic mottled studio backdrop, varsity sweater over a crisp collar, and warm retro flash straight from a 1999 yearbook.",
    editorialNote: "85mm Studio Flash · Mottled Slate Canvas · Portra 400",
    category: "Nostalgia",
    moodTags: ["Trending", "90s Yearbook", "Varsity"],
    image: "/images/style-yearbook.jpg",
    accentGradient: "from-sky-400/20 via-emerald-400/10 to-transparent",
    lighting: "Classic two-point softbox studio portrait lighting",
    creditCost: 1,
    popular: true,
    trending: true,
  },
  {
    id: "ps2-retro",
    slug: "ps2-retro",
    name: "PS2 Game Character",
    tagline: "2004 low-poly NPC & rainy neon vibe",
    description:
      "Step straight into an early-2000s PlayStation 2 open-world game with low-poly geometry, retro textures, and foggy midnight streets.",
    editorialNote: "2004 Low-Poly Engine · Retro Console Textures · Night Fog",
    category: "Sci-Fi",
    moodTags: ["Trending", "PS2 Filter", "2004 Gaming"],
    image: "/images/style-ps2.jpg",
    accentGradient: "from-cyan-400/20 via-indigo-500/15 to-transparent",
    lighting: "Moody 2004 urban streetlight glow with console fog",
    creditCost: 1,
    popular: true,
    trending: true,
  },
  {
    id: "ghibli-dream",
    slug: "ghibli-dream",
    name: "Storybook Anime",
    tagline: "Painterly coastal watercolor anime film",
    description:
      "Breezy wildflower meadows, towering sunlit clouds, and warm hand-painted watercolor anime artistry inspired by classic storybook cinema.",
    editorialNote: "Watercolor Gouache · Sunlit Cel Linework · Breezy Sky",
    category: "Fantasy",
    moodTags: ["Trending", "Watercolor Anime", "Cozy"],
    image: "/images/style-storybook-anime.jpg",
    accentGradient: "from-emerald-300/25 via-sky-300/15 to-transparent",
    lighting: "Warm breezy coastal afternoon sunlight",
    creditCost: 1,
    popular: true,
    trending: true,
  },
  {
    id: "y2k-digicam",
    slug: "y2k-digicam",
    name: "Y2K Digicam",
    tagline: "2004 pocket flash & wired earphones",
    description:
      "Authentic early-2000s Sony digicam direct flash, metallic silver track jackets, tinted shades, and nostalgic night-out CCD glow.",
    editorialNote: "2004 CCD Flash · Metallic Y2K · Raw Night Snapshot",
    category: "Nostalgia",
    moodTags: ["Trending", "Y2K", "Digicam Flash"],
    image: "/images/style-y2k-digicam.jpg",
    accentGradient: "from-pink-400/25 via-slate-300/15 to-transparent",
    lighting: "Direct pocket digicam xenon flash with soft CCD bloom",
    creditCost: 1,
    popular: true,
    trending: true,
  },
  {
    id: "editorial-fashion",
    slug: "editorial-fashion",
    name: "Vogue Cover",
    tagline: "Front-page fashion icon energy",
    description:
      "Look like you just walked off a flagship magazine cover with crisp studio portraits, sharp tailoring, and luxury confidence.",
    editorialNote: "Medium-Format Studio · Hasselblad Clarity · Couture",
    category: "Editorial",
    moodTags: ["Magazine Cover", "High Fashion", "Studio"],
    image: "/images/hero-editorial.jpg",
    accentGradient: "from-stone-200/25 via-amber-100/10 to-transparent",
    lighting: "Hard-edged beauty dish key with alabaster backdrop",
    creditCost: 1,
    popular: true,
    trending: true,
  },
  {
    id: "anime-inspired",
    slug: "anime-inspired",
    name: "Anime Version of You",
    tagline: "Turn into your favorite animated lead",
    description:
      "Reimagine yourself inside a theatrical anime scene with glowing twilight clouds, expressive art, and iconic city horizons.",
    editorialNote: "Twilight Cel · Volumetric Clouds · Painterly Glow",
    category: "Fantasy",
    moodTags: ["Anime Lead", "Illustrated", "Tokyo Dusk"],
    image: "/images/style-anime.jpg",
    accentGradient: "from-indigo-400/25 via-pink-400/15 to-transparent",
    lighting: "Luminous dusk sky gradient with crisp rim highlight",
    creditCost: 1,
    trending: true,
  },
  {
    id: "cinematic",
    slug: "cinematic",
    name: "Become a Movie Star",
    tagline: "Your own late-night film scene",
    description:
      "Step into an unforgettable movie still—rainy city lights, moody shadows, and the feeling of an opening scene built around you.",
    editorialNote: "Anamorphic 35mm · Night Drama · Warm & Teal Grade",
    category: "Cinema",
    moodTags: ["Movie Still", "Moody", "Night Scene"],
    image: "/images/hero-cinematic.jpg",
    accentGradient: "from-amber-400/25 via-teal-500/10 to-transparent",
    lighting: "Streetlamp amber key with cool dusk ambient fill",
    creditCost: 1,
    popular: true,
  },
  {
    id: "cyberpunk",
    slug: "cyberpunk",
    name: "Future You",
    tagline: "Neon Tokyo rain & sci-fi glow",
    description:
      "See yourself in a neon-soaked future city with glowing cyan reflections, bold street techwear, and midnight electric energy.",
    editorialNote: "2077 Nocturne · Dual Neon Rim · Wet Glass Reflections",
    category: "Sci-Fi",
    moodTags: ["Neon", "Techwear", "Midnight"],
    image: "/images/hero-cyberpunk.jpg",
    accentGradient: "from-fuchsia-500/25 via-cyan-400/15 to-transparent",
    lighting: "Dual violet and cyan specular rim lighting",
    creditCost: 2,
    popular: true,
  },
  {
    id: "vintage",
    slug: "vintage",
    name: "Your 90s Self",
    tagline: "Sun-soaked retro film memories",
    description:
      "Warm throwback film tones, effortless summer styling, and soft golden light that feels straight out of a classic photo album.",
    editorialNote: "Kodachrome 64 · Coastal Daylight · Analog Grain",
    category: "Nostalgia",
    moodTags: ["Throwback", "Golden Hour", "Film Album"],
    image: "/images/style-vintage.jpg",
    accentGradient: "from-amber-200/25 via-orange-400/10 to-transparent",
    lighting: "Late afternoon coastal sunlight with soft bounce",
    creditCost: 1,
    popular: true,
  },
  {
    id: "dream-world",
    slug: "dream-world",
    name: "Dream World",
    tagline: "Floating clouds & soft pastel glow",
    description:
      "A surreal, weightless portrait framed by dreamy pastel skies, soft rainbow light, and calm ethereal beauty.",
    editorialNote: "Prism Haze · Pastel Silk · Soft Focus",
    category: "Fantasy",
    moodTags: ["Dreamy", "Soft Aesthetic", "Pastel"],
    image: "/images/style-dreamworld.jpg",
    accentGradient: "from-violet-300/25 via-rose-300/15 to-transparent",
    lighting: "Soft diffused prism refractions at dusk",
    creditCost: 1,
  },
  {
    id: "fantasy",
    slug: "fantasy",
    name: "Fantasy Hero",
    tagline: "Mythic armor & enchanted forest",
    description:
      "Transform into a dark-fantasy protagonist surrounded by misty woods, sculpted silver armor, and glowing embers.",
    editorialNote: "Mythic Dusk · Volumetric Fog · Ember Glow",
    category: "Fantasy",
    moodTags: ["Fantasy", "Epic", "Atmospheric"],
    image: "/images/style-fantasy.jpg",
    accentGradient: "from-emerald-400/20 via-amber-400/15 to-transparent",
    lighting: "Cool woodland mist balanced with warm ember glow",
    creditCost: 2,
  },
  {
    id: "futuristic",
    slug: "futuristic",
    name: "2099 Chrome Icon",
    tagline: "Clean sci-fi fashion from the future",
    description:
      "Sculptural metallic styling inside a luminous 2099 skyline—sleek, minimal, and unmistakably from another century.",
    editorialNote: "2099 Pavilion · Pearl Chrome · Architectural Light",
    category: "Sci-Fi",
    moodTags: ["Avant-Garde", "Minimal", "2099"],
    image: "/images/style-futuristic.jpg",
    accentGradient: "from-slate-200/25 via-sky-300/10 to-transparent",
    lighting: "Diffused overhead architectural skylight",
    creditCost: 2,
  },
];

export const HERO_PERSONA = {
  subjectName: "Aanya, 22",
  caption: "1 casual photo → 4 completely different versions of you",
  originalImage: "/images/hero-original.jpg",
  variants: [
    {
      styleId: "cinematic",
      label: "Become a Movie Star",
      sublabel: "Late-Night Film Scene",
      image: "/images/hero-cinematic.jpg",
    },
    {
      styleId: "editorial-fashion",
      label: "Vogue Cover",
      sublabel: "Magazine Cover Look",
      image: "/images/hero-editorial.jpg",
    },
    {
      styleId: "cyberpunk",
      label: "Future You",
      sublabel: "Neon Tokyo Night",
      image: "/images/hero-cyberpunk.jpg",
    },
    {
      styleId: "retro-90s",
      label: "90s Celebrity",
      sublabel: "Rooftop Party Flash",
      image: "/images/hero-retro90s.jpg",
    },
  ],
};

export const EXAMPLE_COMPARISONS = [
  {
    id: "comp-cinematic",
    title: "Selfie → Become a Movie Star",
    styleId: "cinematic",
    styleName: "Become a Movie Star",
    beforeImage: "/images/hero-original.jpg",
    afterImage: "/images/hero-cinematic.jpg",
    note: "Keeps your real face recognisable while stepping into movie-set lighting, wardrobe, and rain reflections.",
  },
  {
    id: "comp-editorial",
    title: "Selfie → Vogue Cover",
    styleId: "editorial-fashion",
    styleName: "Vogue Cover",
    beforeImage: "/images/hero-original.jpg",
    afterImage: "/images/hero-editorial.jpg",
    note: "Turns a casual portrait into a cover-ready luxury shoot with crisp studio lighting and styling.",
  },
];

export const SAMPLE_RESULTS: SampleResultItem[] = [
  {
    id: "res-1",
    title: "Midnight Movie Lead",
    styleId: "cinematic",
    styleName: "Become a Movie Star",
    creatorHandle: "@aanya.frames",
    aspectLabel: "3:4 Portrait",
    cameraNote: "35mm Anamorphic · f/1.4",
    image: "/images/hero-cinematic.jpg",
    createdAtLabel: "Sample Preview",
    isPlaceholderSample: true,
  },
  {
    id: "res-2",
    title: "Magazine Cover Issue",
    styleId: "editorial-fashion",
    styleName: "Vogue Cover",
    creatorHandle: "@aanya.frames",
    aspectLabel: "3:4 Portrait",
    cameraNote: "Hasselblad 80mm · Sculpted Key",
    image: "/images/hero-editorial.jpg",
    createdAtLabel: "Sample Preview",
    isPlaceholderSample: true,
  },
  {
    id: "res-3",
    title: "Tokyo Midnight Glow",
    styleId: "cyberpunk",
    styleName: "Future You",
    creatorHandle: "@aanya.frames",
    aspectLabel: "3:4 Portrait",
    cameraNote: "Dual Neon Rim · 50mm",
    image: "/images/hero-cyberpunk.jpg",
    createdAtLabel: "Sample Preview",
    isPlaceholderSample: true,
  },
  {
    id: "res-4",
    title: "Rooftop Flash 1996",
    styleId: "retro-90s",
    styleName: "90s Celebrity",
    creatorHandle: "@aanya.frames",
    aspectLabel: "3:4 Portrait",
    cameraNote: "Portra 400 · Direct Flash",
    image: "/images/hero-retro90s.jpg",
    createdAtLabel: "Sample Preview",
    isPlaceholderSample: true,
  },
  {
    id: "res-5",
    title: "Summer 1994 Album",
    styleId: "vintage",
    styleName: "Your 90s Self",
    creatorHandle: "@kabir.film",
    aspectLabel: "3:4 Portrait",
    cameraNote: "Kodachrome 64 · Natural Sun",
    image: "/images/style-vintage.jpg",
    createdAtLabel: "Sample Preview",
    isPlaceholderSample: true,
  },
  {
    id: "res-6",
    title: "Jaipur Sunset Sequence",
    styleId: "bollywood-protagonist",
    styleName: "Bollywood Hero",
    creatorHandle: "@meera.archive",
    aspectLabel: "3:4 Portrait",
    cameraNote: "85mm Cinema · Golden Flare",
    image: "/images/style-bollywood.jpg",
    createdAtLabel: "Sample Preview",
    isPlaceholderSample: true,
  },
  {
    id: "res-7",
    title: "Neon Rain Reflection",
    styleId: "cyberpunk",
    styleName: "Future You",
    creatorHandle: "@ananya.night",
    aspectLabel: "3:4 Portrait",
    cameraNote: "50mm · Violet & Cyan Rim",
    image: "/images/community-1.jpg",
    createdAtLabel: "Sample Preview",
    isPlaceholderSample: true,
  },
  {
    id: "res-8",
    title: "Courtyard Golden Hour",
    styleId: "bollywood-protagonist",
    styleName: "Bollywood Hero",
    creatorHandle: "@roshni.cinema",
    aspectLabel: "3:4 Portrait",
    cameraNote: "85mm · Sunset Backlight",
    image: "/images/community-2.jpg",
    createdAtLabel: "Sample Preview",
    isPlaceholderSample: true,
  },
  {
    id: "res-9",
    title: "Prism Dusk Horizon",
    styleId: "dream-world",
    styleName: "Dream World",
    creatorHandle: "@tara.prism",
    aspectLabel: "3:4 Portrait",
    cameraNote: "Soft Prism · Pastel Silk",
    image: "/images/style-dreamworld.jpg",
    createdAtLabel: "Sample Preview",
    isPlaceholderSample: true,
  },
  {
    id: "res-10",
    title: "Pavilion 2099",
    styleId: "futuristic",
    styleName: "2099 Chrome Icon",
    creatorHandle: "@ira.monolith",
    aspectLabel: "3:4 Portrait",
    cameraNote: "Architectural Daylight · Chrome",
    image: "/images/style-futuristic.jpg",
    createdAtLabel: "Sample Preview",
    isPlaceholderSample: true,
  },
];

export const PRICING_TIERS: PricingTier[] = [
  {
    id: "free",
    name: "Free",
    price: "₹0",
    cadence: "first try free",
    tagline: "Your first AI transformation on us—test any style right away.",
    creditsLabel: "1 free credit",
    features: [
      "1 free portrait transformation",
      "Instagram Story & Before/After exports",
      "Friend Challenge & referral link",
      "Private storage — delete anytime",
    ],
    ctaLabel: "Try Free First",
  },
  {
    id: "starter",
    name: "Starter",
    price: "₹49",
    cadence: "one-time pack",
    tagline: "Try 5 different ERAs without any subscription.",
    creditsLabel: "5 credits",
    features: [
      "5 portrait transformations",
      "Works across trending styles",
      "Shareable Instagram Story cards",
      "Full privacy & deletion controls",
    ],
    ctaLabel: "Get 5 Credits",
  },
  {
    id: "premium",
    name: "Premium",
    price: "₹99",
    cadence: "one-time pack",
    badge: "Best Value",
    highlighted: true,
    tagline:
      "Our favorite creator pack—15 transformations for friends, Stories, and challenges.",
    creditsLabel: "15 credits",
    features: [
      "15 portrait transformations",
      "Lowest per-look cost among one-time packs",
      "Priority generation queue",
      "Saved collections & Friend Challenges",
    ],
    ctaLabel: "Get 15 Credits",
  },
  {
    id: "era-plus",
    name: "ERA Plus",
    price: "₹199",
    cadence: "/ month",
    badge: "Optional Pass",
    tagline:
      "For power creators who drop new looks every week—optional monthly pass.",
    creditsLabel: "40 monthly credits",
    features: [
      "40 monthly generation credits",
      "Exclusive templates (2099 Chrome Icon, Fantasy Hero)",
      "Unlimited saved collections",
      "Early access to new trend drops",
    ],
    ctaLabel: "Explore ERA Plus",
  },
];

export const FAQS = [
  {
    question: "Are my uploaded selfies kept private?",
    answer:
      "Yes. Uploaded photos live in private, row-level-protected storage, are never shown on public share pages or Story cards unless you choose private Before/After export, and are never used to train AI models. You can delete source photos anytime.",
  },
  {
    question: "How does \"Create yours. Challenge your friends.\" work?",
    answer:
      "Create your transformation, tap Share to Instagram Stories or WhatsApp Challenge, and send your public ERA link. Friends only see your watermarked transformation (never your selfie), tap Create Yours, and upload their photo to generate the same style.",
  },
  {
    question: "What kind of photo gives the best likeness?",
    answer:
      "Any clear selfie or portrait in decent light works great. Avoid heavy sunglasses or blurry motion shots so ERA keeps your facial features recognisable inside the new world.",
  },
  {
    question: "Do I have to subscribe, or can I just buy a ₹49 or ₹99 pack?",
    answer:
      "No subscription required. Start with 1 free transformation, and whenever you want more, grab a one-time ₹49 (5 credits) or ₹99 (15 credits) pack—or earn +2 bonus credits per friend via referrals.",
  },
  {
    question: "Which file formats are supported?",
    answer:
      "JPG, PNG, and WEBP photos up to 15 MB directly from your phone camera roll or desktop.",
  },
];
