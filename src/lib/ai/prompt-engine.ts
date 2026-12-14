import type {
  AspectRatio,
  BuiltPrompt,
  PromptTemplateSpec,
} from "./types.ts";

const BASE_IDENTITY_GUIDANCE =
  "Use the uploaded photograph as the primary likeness reference. Prioritize retaining the person's recognisable facial geometry, eye shape, brow line, nose structure, lip proportions, skin tone, and natural expression cues so the subject remains clearly identifiable as the same individual, while naturally adapting styling, lighting, and environment to the target aesthetic.";

export const PROMPT_TEMPLATE_SPECS: PromptTemplateSpec[] = [
  {
    slug: "cinematic",
    name: "Cinematic protagonist",
    category: "Cinema",
    creditCost: 1,
    visualStyle:
      "Modern prestige cinema still with tactile 35mm film realism and subtle anamorphic halation",
    lighting:
      "Warm amber streetlamp key light balanced against cool deep-teal dusk ambient shadows and soft specular catchlights",
    background:
      "Rain-slicked twilight metropolis avenue with out-of-focus storefront glow, wet asphalt reflections, and atmospheric mist",
    clothing:
      "Tailored charcoal wool overcoat layered over a minimalist dark knit turtleneck",
    composition:
      "Medium close-up portrait framed with generous negative headroom and balanced rule-of-thirds placement",
    cameraPerspective:
      "Eye-level 50mm anamorphic prime lens at f/1.8 with shallow depth of field and subtle horizontal bokeh",
    colourGrading:
      "Rich cinema tungsten-and-teal grade with deep velvet shadows, natural skin warmth, and gentle highlight roll-off",
    aspectRatio: "3:4",
    identityPreservation: BASE_IDENTITY_GUIDANCE,
  },
  {
    slug: "retro-90s",
    name: "Vintage 1990s",
    category: "Nostalgia",
    creditCost: 1,
    visualStyle:
      "Authentic 1990s candid 35mm point-and-shoot film photography with organic Kodak Portra 400 grain",
    lighting:
      "Direct on-camera Contax-style xenon flash illuminating the subject cleanly against a deep twilight horizon",
    background:
      "Urban rooftop terrace at dusk overlooking distant warm city lights and hazy cobalt sky",
    clothing:
      "Distressed vintage leather jacket over a ribbed neutral top with understated gold hoop or silver chain accents",
    composition:
      "Unposed waist-up editorial snapshot with natural posture and candid energy",
    cameraPerspective:
      "35mm compact film lens at slight eye-level tilt with crisp foreground focus and soft background falloff",
    colourGrading:
      "Warm nostalgic 90s analog palette with lifted matte blacks, soft skin highlights, and subtle film halation",
    aspectRatio: "3:4",
    identityPreservation: BASE_IDENTITY_GUIDANCE,
  },
  {
    slug: "cyberpunk",
    name: "Cyberpunk universe",
    category: "Sci-Fi",
    creditCost: 2,
    visualStyle:
      "Hyper-detailed Neo-Tokyo photographic sci-fi realism with wet reflective surfaces and sleek futuristic atmosphere",
    lighting:
      "Dual electric magenta and cool cyan neon rim lighting cutting across soft moody ambient shadow",
    background:
      "Rain-speckled glass balcony overlooking a dense futuristic vertical night skyline with glowing holographic signage bokeh",
    clothing:
      "High-collar matte-black technical outerwear with subtle iridescent reflective piping and modern cybernetic minimal details",
    composition:
      "Tight editorial portrait framing shoulders and face sharply against layered neon depth",
    cameraPerspective:
      "50mm cinema prime lens at f/1.4 creating creamy multi-color night bokeh",
    colourGrading:
      "High-contrast nocturnal teal, violet, and electric cyan with faithful, un-distorted natural skin undertones",
    aspectRatio: "3:4",
    identityPreservation: BASE_IDENTITY_GUIDANCE,
  },
  {
    slug: "editorial-fashion",
    name: "Luxury editorial",
    category: "Editorial",
    creditCost: 1,
    visualStyle:
      "Flagship high-fashion magazine cover editorial photographed on medium-format digital",
    lighting:
      "Sculpted directional studio beauty-dish key light with crisp shadow definition and subtle warm fill",
    background:
      "Textured warm alabaster canvas studio backdrop with clean architectural shadow gradients",
    clothing:
      "Sculptural ivory-and-charcoal tailored asymmetric couture blazer with refined minimalist styling",
    composition:
      "Poised three-quarter fashion portrait with commanding editorial posture",
    cameraPerspective:
      "80mm Hasselblad medium-format portrait lens with razor-sharp micro-contrast and natural skin texture",
    colourGrading:
      "Refined champagne, ivory, and obsidian neutral palette with timeless luxury print tonal balance",
    aspectRatio: "3:4",
    identityPreservation: BASE_IDENTITY_GUIDANCE,
  },
  {
    slug: "bollywood-protagonist",
    name: "Bollywood movie poster",
    category: "Cinema",
    creditCost: 2,
    visualStyle:
      "Grand contemporary Indian theatrical cinema hero/heroine portrait with sweeping romantic drama",
    lighting:
      "Dramatic golden-hour sunset backlight creating luminous hair rim glow and warm anamorphic lens flare",
    background:
      "Heritage sandstone palace arches and carved courtyard pillars bathed in late-afternoon golden mist",
    clothing:
      "Contemporary royal crimson silk or handloom jewel-toned formal couture with subtle antique gold accents",
    composition:
      "Heroic theatrical medium portrait with dynamic wind-swept fabric and hair movement",
    cameraPerspective:
      "85mm cinema portrait lens slightly below eye level to convey dramatic main-character presence",
    colourGrading:
      "Lush warm gold, deep crimson, and warm amber theatrical cinema grade",
    aspectRatio: "3:4",
    identityPreservation: BASE_IDENTITY_GUIDANCE,
  },
  {
    slug: "anime-inspired",
    name: "Anime-inspired illustration",
    category: "Fantasy",
    creditCost: 1,
    visualStyle:
      "High-craft modern theatrical Japanese anime feature film illustration with clean expressive linework and painterly skies",
    lighting:
      "Luminous twilight sky bounce with crisp anime rim highlights along hair and shoulders",
    background:
      "Elevated urban train platform overlooking a glowing twilight Tokyo horizon with towering volumetric pink-and-indigo clouds",
    clothing:
      "Stylish contemporary Japanese streetwear layering—relaxed trench or knit jacket with crisp collar detail",
    composition:
      "Balanced three-quarter character portrait integrating the subject harmoniously into the scenic sky",
    cameraPerspective:
      "Wide-angle 35mm theatrical animation framing with expansive atmospheric perspective",
    colourGrading:
      "Vibrant sunset rose, twilight indigo, and luminous sky-blue palette with clean cel-shaded clarity",
    aspectRatio: "3:4",
    identityPreservation:
      "Translate the person's recognisable facial proportions, hairstyle silhouette, eye expression, and distinct likeness cues from the reference photograph into clean theatrical anime art without erasing who they are.",
  },
  {
    slug: "fantasy",
    name: "Fantasy universe",
    category: "Fantasy",
    creditCost: 2,
    visualStyle:
      "Atmospheric dark-fantasy live-action film portrait with tactile metalwork and enchanted realism",
    lighting:
      "Soft cool twilight forest mist balanced by warm drifting bioluminescent amber embers illuminating the face",
    background:
      "Ancient mist-shrouded woodland clearing at blue hour with towering silhouettes and glowing ember particles",
    clothing:
      "Sculpted matte obsidian and brushed silver minimalist fantasy coat with subtle filigree armor accents",
    composition:
      "Centered heroic half-body portrait with atmospheric foreground and background depth",
    cameraPerspective:
      "65mm large-format cinema lens capturing crisp fabric, metal texture, and natural facial detail",
    colourGrading:
      "Moody emerald-slate shadows contrasted with warm molten gold highlights",
    aspectRatio: "3:4",
    identityPreservation: BASE_IDENTITY_GUIDANCE,
  },
  {
    slug: "futuristic",
    name: "Futuristic city",
    category: "Sci-Fi",
    creditCost: 2,
    visualStyle:
      "Optimistic 2099 architectural luxury sci-fi photography with clean minimalist precision",
    lighting:
      "Soft diffused overhead architectural skylight casting serene luminous reflections across chrome and skin",
    background:
      "Monumental sunlit brutalist concrete and glass light pavilion overlooking a sleek utopian skyline",
    clothing:
      "Sculptural pearl-white and liquid-chrome minimalist avant-garde couture with clean geometric seams",
    composition:
      "Poised editorial standing portrait framed by clean architectural lines",
    cameraPerspective:
      "50mm architectural portrait lens with crisp edge-to-edge clarity and balanced symmetry",
    colourGrading:
      "Cool alabaster, brushed platinum, and soft sky-silver tonal palette",
    aspectRatio: "3:4",
    identityPreservation: BASE_IDENTITY_GUIDANCE,
  },
  {
    slug: "vintage",
    name: "Retro magazine cover",
    category: "Nostalgia",
    creditCost: 1,
    visualStyle:
      "Classic 1960s–70s European Riviera print magazine portrait on authentic Kodachrome analog film (no overlaid magazine text)",
    lighting:
      "Warm late-afternoon Mediterranean coastal sunlight with natural bounce off stone walls",
    background:
      "Sun-drenched coastal stone terrace overlooking calm turquoise sea and distant cliffs",
    clothing:
      "Effortless tailored cream linen shirt or vintage silk blouse with classic tortoiseshell eyewear tucked cleanly",
    composition:
      "Classic timeless cover-ready portrait composition with relaxed Riviera poise (without adding text, mastheads, or watermarks)",
    cameraPerspective:
      "50mm vintage rangefinder prime lens with organic analog micro-contrast",
    colourGrading:
      "Warm Kodachrome 64 palette with sun-kissed highlights, rich coastal blues, and fine organic film grain",
    aspectRatio: "3:4",
    identityPreservation: BASE_IDENTITY_GUIDANCE,
  },
  {
    slug: "dream-world",
    name: "Dream world",
    category: "Fantasy",
    creditCost: 1,
    visualStyle:
      "Poetic fine-art surreal photography infused with soft prism refractions and weightless serenity",
    lighting:
      "Diffused twilight prism light creating gentle pastel rainbow flares and luminous soft-focus skin glow",
    background:
      "Ethereal pastel dusk sky blending into soft-focus meadow wildflowers and translucent drifting clouds",
    clothing:
      "Flowing sheer pearl-and-lavender silk drape catching soft breeze",
    composition:
      "Intimate dreamlike portrait surrounded by soft translucent foreground bokeh",
    cameraPerspective:
      "85mm vintage soft-focus portrait lens at f/1.4",
    colourGrading:
      "Iridescent lavender, blush rose, and warm champagne highlights with airy lifted shadows",
    aspectRatio: "3:4",
    identityPreservation: BASE_IDENTITY_GUIDANCE,
  },
  {
    slug: "instagram-baddie",
    name: "Instagram Baddie",
    category: "Editorial",
    creditCost: 1,
    visualStyle:
      "High-gloss contemporary luxury lifestyle & clean-girl influencer rooftop photography",
    lighting:
      "Warm golden-hour sunset rim light wrapping softly around cheekbones and hair with crisp natural eye catchlights",
    background:
      "Upscale city-view rooftop lounge at sunset with soft bokeh skyline buildings and warm glass railing highlights",
    clothing:
      "Chic sculpted espresso-black off-shoulder blazer top paired with dainty layered gold chain necklaces and small gold hoop earrings",
    composition:
      "Confident waist-up candid-editorial framing with relaxed poise and clean headroom",
    cameraPerspective:
      "50mm full-frame portrait lens at f/2.0 with creamy background compression and crisp facial micro-contrast",
    colourGrading:
      "Sun-bronzed honey highlights, rich espresso darks, and luminous warm skin tones",
    aspectRatio: "3:4",
    identityPreservation: BASE_IDENTITY_GUIDANCE,
  },
  {
    slug: "dark-academia",
    name: "Dark Academia",
    category: "Editorial",
    creditCost: 1,
    visualStyle:
      "Moody 35mm autumn-campus cinema & literary editorial portrait with tactile wool and wood textures",
    lighting:
      "Soft cool diffused daylight streaming from a tall arched gothic library window balanced with warm amber brass reading-lamp glow",
    background:
      "Grand oak-paneled historic university library lined with leather-bound bookshelves, wooden reading table, and open vintage books",
    clothing:
      "Tailored camel herringbone wool tweed blazer layered cleanly over a charcoal or black knit turtleneck",
    composition:
      "Seated three-quarter scholarly portrait leaning subtly near an antique wooden desk",
    cameraPerspective:
      "50mm vintage prime lens at f/2.0 with rich organic film depth",
    colourGrading:
      "Deep espresso browns, warm parchment cream, muted olive-gold highlights, and subtle 35mm grain",
    aspectRatio: "3:4",
    identityPreservation: BASE_IDENTITY_GUIDANCE,
  },
  {
    slug: "college-yearbook",
    name: "College Yearbook",
    category: "Nostalgia",
    creditCost: 1,
    visualStyle:
      "Authentic late-1990s and early-2000s high school and college photo-day studio portrait on Portra film",
    lighting:
      "Classic two-point portrait studio flash with clean softbox key light and subtle backdrop separation hair light",
    background:
      "Traditional soft blue-grey mottled hand-painted canvas portrait studio backdrop",
    clothing:
      "Classic forest-green and cream varsity V-neck knit sweater or collegiate blazer layered neatly over a crisp white collared shirt",
    composition:
      "Centered classic head-and-shoulders yearbook portrait with natural friendly smile and clean posture",
    cameraPerspective:
      "85mm classic studio portrait lens with crisp facial focus and gentle studio vignetting",
    colourGrading:
      "Nostalgic late-90s Portra 400 color science with warm natural skin tones and soft slate-blue background falloff",
    aspectRatio: "3:4",
    identityPreservation: BASE_IDENTITY_GUIDANCE,
  },
  {
    slug: "gta-loading",
    name: "GTA Loading Screen",
    category: "Cinema",
    creditCost: 1,
    visualStyle:
      "Iconic Rockstar-inspired Grand Theft Auto / Leonida loading-screen cel-shaded vector illustration with crisp bold black ink outlines and saturated pop-art warmth",
    lighting:
      "Vibrant neon magenta and golden Miami sunset rim lighting illuminating skin, leather jacket sheen, and sunglasses highlights",
    background:
      "Sun-drenched Vice City coastal boulevard framed by palm tree silhouettes, pastel Art Deco buildings, and a gleaming classic convertible",
    clothing:
      "Stylish black leather biker jacket layered over a crisp open-collar white shirt, subtle gold chain, and aviator sunglasses resting cleanly at the collar",
    composition:
      "Iconic hero-poster medium portrait leaning confidently against the car fender with bold graphic silhouette contrast",
    cameraPerspective:
      "Slightly low-angle 35mm hero character illustration framing with crisp vector contour lines",
    colourGrading:
      "Vibrant sunset tangerine, neon magenta, turquoise chrome reflections, and deep graphic ink shadows",
    aspectRatio: "3:4",
    identityPreservation:
      "Translate the person's exact facial features, hairstyle, expression, and recognisable likeness from the uploaded photo into crisp GTA loading-screen cel-shaded artwork without altering who they are.",
  },
  {
    slug: "action-figure",
    name: "Action Figure Box",
    category: "Editorial",
    creditCost: 1,
    visualStyle:
      "Hyper-realistic macro studio product photography of a stylized 3D glossy collectible vinyl doll figure sealed inside clear retail blister packaging",
    lighting:
      "Clean bright commercial studio softbox lighting creating crisp specular reflections on molded clear plastic packaging and vinyl figure finish",
    background:
      "Sleek unbranded matte charcoal-and-champagne cardboard backing inside a pristine clear plastic blister shell resting on a neutral seamless studio surface",
    clothing:
      "Trendy miniature streetwear bomber jacket, relaxed cargo pants, and chunky minimalist sneakers styled as sculpted 3D vinyl toy apparel alongside tiny camera, iced latte, and sunglasses accessories in molded compartments",
    composition:
      "Three-quarter product showcase framing the full sealed toy blister card vertically with clean unbranded packaging",
    cameraPerspective:
      "85mm macro product studio lens with tack-sharp focus across the plastic shell and miniature figure",
    colourGrading:
      "Clean neutral studio balance with warm champagne cardboard accents and glossy vinyl highlights",
    aspectRatio: "3:4",
    identityPreservation:
      "Sculpt the collectible 3D vinyl figure's face, hairstyle, skin tone, and expression so it clearly resembles the person in the reference photograph as a stylized collectible toy (with zero gibberish packaging text).",
  },
  {
    slug: "ps2-retro",
    name: "PS2 Game Character",
    category: "Sci-Fi",
    creditCost: 1,
    visualStyle:
      "Authentic 2004 PlayStation 2 era stylized low-poly 3D video game character screenshot with faceted shading and early-2000s console texture filtering",
    lighting:
      "Atmospheric 2004 urban streetlight glow mixed with cyan and magenta rainy neon reflections across angular character planes",
    background:
      "Foggy 2004 midnight city brick street corner with low-poly parked sedans, wet asphalt puddles, and glowing retro neon shop signs",
    clothing:
      "Structured early-2000s black leather biker jacket over a dark tee rendered with crisp slightly pixelated console-era fabric textures",
    composition:
      "Dramatic upper-body third-person game dialogue framing with authentic 2004 PS2 engine depth fog",
    cameraPerspective:
      "Virtual 50mm in-game cutscene camera perspective capturing crisp faceted geometry cleanly",
    colourGrading:
      "Compressed early-2000s game engine palette with muted misty slate shadows and retro neon blooms",
    aspectRatio: "3:4",
    identityPreservation:
      "Convert the subject's recognisable facial geometry, eyes, brows, and hair silhouette from the reference photo into an unmistakable 2004 PlayStation 2 low-poly 3D game character likeness.",
  },
  {
    slug: "ghibli-dream",
    name: "Storybook Anime",
    category: "Fantasy",
    creditCost: 1,
    visualStyle:
      "Hand-painted Japanese theatrical storybook anime illustration featuring delicate warm ink linework and luminous watercolor gouache backgrounds",
    lighting:
      "Soft breezy golden-afternoon sunlight with warm natural rim highlights along windblown hair and fabric",
    background:
      "Sunlit coastal wildflower hillside trail overlooking sparkling blue ocean waves beneath towering painterly white cumulus clouds",
    clothing:
      "Relaxed sage-green knit cardigan layered loosely over a crisp white linen shirt catching gentle seaside wind",
    composition:
      "Peaceful three-quarter portrait seamlessly integrated into an expansive hand-painted coastal sky",
    cameraPerspective:
      "35mm theatrical animation lens framing subject and rolling grassy cliffs in harmonious balance",
    colourGrading:
      "Warm sunlit pastels, lush meadow greens, sky cerulean, and soft watercolor cream highlights",
    aspectRatio: "3:4",
    identityPreservation:
      "Translate the person's distinctive facial features, eye warmth, hair flow, and calm expression from the uploaded photo into hand-drawn storybook anime artistry without losing their identity.",
  },
  {
    slug: "y2k-digicam",
    name: "Y2K Digicam",
    category: "Nostalgia",
    creditCost: 1,
    visualStyle:
      "Authentic 2004 compact Sony Cyber-shot CCD digital camera snapshot photography with real direct xenon flash bloom and candid nightlife grit",
    lighting:
      "Harsh direct compact-camera on-axis flash casting crisp high-contrast highlights on skin and metallic fabric against dark city shadows",
    background:
      "Early-2000s downtown night sidewalk with blurred storefront neon, parked traffic taillights, and dark midnight sky",
    clothing:
      "Metallic silver zip-up Y2K track jacket, pink-tinted rimless sunglasses pushed up cleanly onto the head, and classic white wired earphones",
    composition:
      "Unposed waist-up candid digicam street snapshot with authentic 2004 slight wide-angle closeness",
    cameraPerspective:
      "35mm early digital compact lens at eye level with sharp flash foreground and natural dark background falloff",
    colourGrading:
      "Slight cool-flash CCD digital grain, punchy nocturnal contrast, and natural glowing flash skin tones (with zero date stamp text)",
    aspectRatio: "3:4",
    identityPreservation: BASE_IDENTITY_GUIDANCE,
  },
];

const FINISH_MODIFIERS: Record<string, string> = {
  "Editorial Raw": "Clean crisp editorial texture with balanced natural contrast.",
  "35mm Halation":
    "Subtle 35mm analog film grain with warm optical halation around bright highlights.",
  "Sculpted Studio":
    "Enhanced directional light sculpting with velvety shadow depth.",
  "Soft Prism":
    "Delicate optical glass prism light diffusion and airy highlights.",
};

export function getPromptTemplateSpec(
  slugOrName: string
): PromptTemplateSpec | null {
  const normalized = slugOrName.trim().toLowerCase();
  return (
    PROMPT_TEMPLATE_SPECS.find(
      (item) =>
        item.slug.toLowerCase() === normalized ||
        item.name.toLowerCase() === normalized
    ) ?? null
  );
}

export function buildStructuredPrompt(
  spec: PromptTemplateSpec,
  options?: {
    aspectRatio?: AspectRatio;
    intensity?: number;
    finish?: string;
    customTemplatePrompt?: string;
  }
): BuiltPrompt {
  const aspectRatio = options?.aspectRatio ?? spec.aspectRatio;
  const intensity = Math.min(100, Math.max(1, options?.intensity ?? 75));
  const finish = options?.finish?.trim() || "Editorial Raw";
  const finishDirective = FINISH_MODIFIERS[finish] ?? finish;

  const intensityInstruction =
    intensity <= 50
      ? "Keep styling, hair, and facial contours very close to the original photograph while subtly shifting lighting and color mood."
      : intensity <= 80
      ? "Apply a bold aesthetic, wardrobe, and environment transformation while carefully preserving recognisable facial features and identity."
      : "Commit fully to the creative universe, wardrobe, and dramatic staging while keeping the person's recognisable facial appearance clearly anchored to the reference photo.";

  const promptSections = [
    `Create an original, high-craft ${spec.name} portrait transformation based on the attached reference photograph.`,
    `Identity Preservation: ${spec.identityPreservation} ${intensityInstruction}`,
    `Visual Style: ${spec.visualStyle}.`,
    `Lighting: ${spec.lighting}.`,
    `Background & Environment: ${spec.background}.`,
    `Clothing & Styling: ${spec.clothing}.`,
    `Composition & Aspect Ratio: ${spec.composition} Target framing aspect ratio: ${aspectRatio}.`,
    `Camera Perspective: ${spec.cameraPerspective}.`,
    `Colour Grading & Finish: ${spec.colourGrading}. ${finishDirective}`,
    options?.customTemplatePrompt
      ? `Creative Direction Notes: ${options.customTemplatePrompt}`
      : "",
    "Quality Constraints: Natural anatomy, realistic hands/eyes, zero text overlays, zero watermarks, zero borders.",
  ].filter(Boolean);

  return {
    prompt: promptSections.join("\n"),
    templateSlug: spec.slug,
    templateName: spec.name,
    aspectRatio,
    intensity,
    finish,
    spec,
  };
}
