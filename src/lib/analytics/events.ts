export const ERA_EVENTS = {
  LANDING_PAGE_VISITED: "landing_page_visited",
  USER_SIGNED_UP: "user_signed_up",
  PHOTO_UPLOADED: "photo_uploaded",
  TEMPLATE_SELECTED: "template_selected",
  GENERATION_STARTED: "generation_started",
  GENERATION_COMPLETED: "generation_completed",
  GENERATION_FAILED: "generation_failed",
  RESULT_DOWNLOADED: "result_downloaded",
  RESULT_SHARED: "result_shared",
  STORY_SHARED: "story_shared",
  CHALLENGE_CREATED: "challenge_created",
  CHALLENGE_ACCEPTED: "challenge_accepted",
  REFERRAL_SIGNUP: "referral_signup",
  CREDIT_PURCHASED: "credit_purchased",
  SUBSCRIPTION_CONVERTED: "subscription_converted",
} as const;

export type EraEventName = (typeof ERA_EVENTS)[keyof typeof ERA_EVENTS];

export const ALL_ERA_EVENT_NAMES: EraEventName[] = Object.values(ERA_EVENTS);
