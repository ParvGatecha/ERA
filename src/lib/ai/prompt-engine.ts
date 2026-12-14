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
