export interface ChallengeUrlOptions {
  origin: string;
  shareSlug?: string | null;
  templateSlug: string;
  challengerName?: string | null;
  referralCode?: string | null;
  aspectRatio?: string | null;
}

export interface RecreateHrefOptions {
  templateSlug: string;
  referralCode?: string | null;
  challengerName?: string | null;
  shareSlug?: string | null;
  isChallenge?: boolean;
  ratio?: string | null;
}

function sanitizeHandle(raw?: string | null): string | null {
  if (!raw) return null;
  const cleaned = raw.trim().replace(/^@+/, "").slice(0, 32);
  return cleaned.length > 0 ? cleaned : null;
}

function sanitizeRef(raw?: string | null): string | null {
  if (!raw) return null;
  const cleaned = raw.trim().toUpperCase();
  return /^[A-Z0-9_-]{4,24}$/.test(cleaned) ? cleaned : null;
}

/**
 * Builds the /create href for recreating a style or accepting a friend challenge,
 * preserving style, optional aspect ratio, referral attribution, and challenge origin.
 */
export function buildRecreateHref(options: RecreateHrefOptions): string {
  const params = new URLSearchParams();
  params.set("style", options.templateSlug || "cinematic");

  if (options.ratio) {
    params.set("ratio", options.ratio);
  }

  const ref = sanitizeRef(options.referralCode);
  if (ref) {
    params.set("ref", ref);
  }

  if (options.isChallenge) {
    params.set("challenge", "1");
    const challenger = sanitizeHandle(options.challengerName);
    if (challenger) {
      params.set("challenger", challenger);
    }
  }

  if (options.shareSlug) {
    params.set("share", options.shareSlug);
  }

  return `/create?${params.toString()}`;
}

/**
 * Builds an absolute shareable Friend Challenge URL.
 * When a public share exists, links to /share/[slug]?challenge=1 so friends
 * see the transformation showcase first; otherwise routes directly to /create.
 */
export function buildChallengeShareUrl(options: ChallengeUrlOptions): string {
  const baseOrigin = options.origin.replace(/\/+$/, "");
  const challenger = sanitizeHandle(options.challengerName);
  const ref = sanitizeRef(options.referralCode);

  if (options.shareSlug) {
    const params = new URLSearchParams();
    params.set("challenge", "1");
    if (challenger) params.set("challenger", challenger);
    if (ref) params.set("ref", ref);
    return `${baseOrigin}/share/${encodeURIComponent(
      options.shareSlug
    )}?${params.toString()}`;
  }

  return `${baseOrigin}${buildRecreateHref({
    templateSlug: options.templateSlug,
    referralCode: ref,
    challengerName: challenger,
    isChallenge: true,
    ratio: options.aspectRatio,
  })}`;
}

export function buildChallengeShareMessage(options: {
  templateName: string;
  challengerName?: string | null;
  challengeUrl: string;
  rewardCredits?: number;
}): string {
  const who = sanitizeHandle(options.challengerName);
  const intro = who
    ? `@${who} challenged you to try the ${options.templateName} ERA!`
    : `ERA Friend Challenge: Try the ${options.templateName} transformation!`;
  const bonus =
    options.rewardCredits && options.rewardCredits > 0
      ? ` Try it with 1 free credit:`
      : ` Discover your version:`;
  return `${intro}${bonus} ${options.challengeUrl}`;
}

export function buildInstagramStoryCaption(options: {
  templateName: string;
  shareUrl?: string | null;
  referralCode?: string | null;
  isChallenge?: boolean;
}): string {
  const lead = options.isChallenge
    ? `Your turn — try the ${options.templateName} ERA challenge ✨`
    : `My ${options.templateName} ERA ✨ Discover yours`;
  const refPart = sanitizeRef(options.referralCode)
    ? ` · Code: ${sanitizeRef(options.referralCode)}`
    : "";
  const linkPart = options.shareUrl ? ` ${options.shareUrl}` : "";
  return `${lead}${refPart}${linkPart}`;
}

export function buildAuthWithNextHref(
  authPath: "/login" | "/register",
  nextPath: string,
  referralCode?: string | null
): string {
  const params = new URLSearchParams();
  if (nextPath && nextPath.startsWith("/")) {
    params.set("next", nextPath);
  }
  const ref = sanitizeRef(referralCode);
  if (ref) {
    params.set("ref", ref);
  }
  const query = params.toString();
  return query ? `${authPath}?${query}` : authPath;
}
