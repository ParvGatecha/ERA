export type SubscriptionPlan = "free" | "starter" | "premium" | "era_plus";

export type TransformationStatus =
  | "pending"
  | "processing"
  | "completed"
  | "failed"
  | "awaiting_provider";

export type GenerationJobStatus =
  | "queued"
  | "running"
  | "completed"
  | "failed"
  | "cancelled";

export type TransactionStatus =
  | "pending"
  | "completed"
  | "failed"
  | "refunded";

export type ReferralStatus = "pending" | "qualified" | "rejected";

export type ProfileRow = {
  id: string;
  email: string;
  username: string | null;
  avatar_url: string | null;
  credits: number;
  subscription_plan: SubscriptionPlan;
  referral_code: string | null;
  referred_by: string | null;
  created_at: string;
};

export type TemplateRow = {
  id: string;
  slug: string;
  name: string;
  description: string;
  category: string;
  preview_image: string;
  prompt_template: string;
  prompt_spec: Record<string, unknown>;
  credit_cost: number;
  is_active: boolean;
  is_exclusive: boolean;
  created_at: string;
};

export type TransformationRow = {
  id: string;
  user_id: string;
  template_id: string;
  original_image_path: string | null;
  generated_image_path: string | null;
  status: TransformationStatus;
  generation_cost: number;
  aspect_ratio: "3:4" | "4:5" | "9:16" | "1:1";
  intensity: number;
  finish: string;
  likeness_permission_confirmed: boolean;
  training_opt_out: boolean;
  idempotency_key: string | null;
  credit_charged: boolean;
  credits_refunded: boolean;
  image_width: number | null;
  image_height: number | null;
  provider: string | null;
  model: string | null;
  retry_count: number;
  created_at: string;
};

export type GenerationJobRow = {
  id: string;
  user_id: string;
  transformation_id: string;
  status: GenerationJobStatus;
  error_message: string | null;
  created_at: string;
  completed_at: string | null;
};

export type TransactionRow = {
  id: string;
  user_id: string;
  amount: number;
  credits: number;
  payment_provider: string;
  payment_reference: string;
  plan_id: string | null;
  provider_order_id: string | null;
  provider_payment_id: string | null;
  failure_reason: string | null;
  status: TransactionStatus;
  created_at: string;
};

export type PaymentWebhookEventRow = {
  id: string;
  provider: string;
  event_id: string;
  event_type: string;
  processed_at: string;
};

export type SavedCollectionRow = {
  id: string;
  user_id: string;
  name: string;
  is_premium: boolean;
  created_at: string;
};

export type CollectionItemRow = {
  id: string;
  collection_id: string;
  transformation_id: string;
  created_at: string;
};

export type PublicShareRow = {
  id: string;
  share_slug: string;
  transformation_id: string;
  user_id: string;
  template_id: string;
  public_image_path: string;
  is_active: boolean;
  view_count: number;
  created_at: string;
};

export type ReferralRow = {
  id: string;
  referrer_id: string;
  referred_user_id: string;
  referral_code: string;
  status: ReferralStatus;
  reward_credits: number;
  qualifying_transformation_id: string | null;
  signup_ip_hash: string | null;
  created_at: string;
  qualified_at: string | null;
};

export type AnalyticsEventRow = {
  id: string;
  event_name: string;
  user_id: string | null;
  properties: Record<string, unknown>;
  created_at: string;
};

export type Database = {
  __InternalSupabase: {
    PostgrestVersion: "12";
  };
  public: {
    Tables: {
      profiles: {
        Row: ProfileRow;
        Insert: {
          id: string;
          email: string;
          username?: string | null;
          avatar_url?: string | null;
          credits?: number;
          subscription_plan?: SubscriptionPlan;
          referral_code?: string | null;
          referred_by?: string | null;
          created_at?: string;
        };
        Update: {
          email?: string;
          username?: string | null;
          avatar_url?: string | null;
          credits?: number;
          subscription_plan?: SubscriptionPlan;
          referral_code?: string | null;
          referred_by?: string | null;
        };
        Relationships: [];
      };
      templates: {
        Row: TemplateRow;
        Insert: {
          id?: string;
          slug: string;
          name: string;
          description: string;
          category: string;
          preview_image: string;
          prompt_template: string;
          prompt_spec?: Record<string, unknown>;
          credit_cost?: number;
          is_active?: boolean;
          is_exclusive?: boolean;
          created_at?: string;
        };
        Update: {
          slug?: string;
          name?: string;
          description?: string;
          category?: string;
          preview_image?: string;
          prompt_template?: string;
          prompt_spec?: Record<string, unknown>;
          credit_cost?: number;
          is_active?: boolean;
          is_exclusive?: boolean;
        };
        Relationships: [];
      };
      transformations: {
        Row: TransformationRow;
        Insert: {
          id?: string;
          user_id: string;
          template_id: string;
          original_image_path?: string | null;
          generated_image_path?: string | null;
          status?: TransformationStatus;
          generation_cost?: number;
          aspect_ratio?: "3:4" | "4:5" | "9:16" | "1:1";
          intensity?: number;
          finish?: string;
          likeness_permission_confirmed?: boolean;
          training_opt_out?: boolean;
          idempotency_key?: string | null;
          credit_charged?: boolean;
          credits_refunded?: boolean;
          image_width?: number | null;
          image_height?: number | null;
          provider?: string | null;
          model?: string | null;
          retry_count?: number;
          created_at?: string;
        };
        Update: {
          original_image_path?: string | null;
          generated_image_path?: string | null;
          status?: TransformationStatus;
          generation_cost?: number;
          aspect_ratio?: "3:4" | "4:5" | "9:16" | "1:1";
          intensity?: number;
          finish?: string;
          likeness_permission_confirmed?: boolean;
          training_opt_out?: boolean;
          credit_charged?: boolean;
          credits_refunded?: boolean;
          provider?: string | null;
          model?: string | null;
          retry_count?: number;
        };
        Relationships: [];
      };
      generation_jobs: {
        Row: GenerationJobRow;
        Insert: {
          id?: string;
          user_id: string;
          transformation_id: string;
          status?: GenerationJobStatus;
          error_message?: string | null;
          created_at?: string;
          completed_at?: string | null;
        };
        Update: {
          status?: GenerationJobStatus;
          error_message?: string | null;
          completed_at?: string | null;
        };
        Relationships: [];
      };
      transactions: {
        Row: TransactionRow;
        Insert: {
          id?: string;
          user_id: string;
          amount: number;
          credits: number;
          payment_provider: string;
          payment_reference: string;
          plan_id?: string | null;
          provider_order_id?: string | null;
          provider_payment_id?: string | null;
          failure_reason?: string | null;
          status?: TransactionStatus;
          created_at?: string;
        };
        Update: {
          status?: TransactionStatus;
          provider_order_id?: string | null;
          provider_payment_id?: string | null;
          failure_reason?: string | null;
        };
        Relationships: [];
      };
      payment_webhook_events: {
        Row: PaymentWebhookEventRow;
        Insert: {
          id?: string;
          provider: string;
          event_id: string;
          event_type: string;
          processed_at?: string;
        };
        Update: Record<string, never>;
        Relationships: [];
      };
      saved_collections: {
        Row: SavedCollectionRow;
        Insert: {
          id?: string;
          user_id: string;
          name: string;
          is_premium?: boolean;
          created_at?: string;
        };
        Update: {
          name?: string;
          is_premium?: boolean;
        };
        Relationships: [];
      };
      collection_items: {
        Row: CollectionItemRow;
        Insert: {
          id?: string;
          collection_id: string;
          transformation_id: string;
          created_at?: string;
        };
        Update: Record<string, never>;
        Relationships: [];
      };
      public_shares: {
        Row: PublicShareRow;
        Insert: {
          id?: string;
          share_slug: string;
          transformation_id: string;
          user_id: string;
          template_id: string;
          public_image_path: string;
          is_active?: boolean;
          view_count?: number;
          created_at?: string;
        };
        Update: {
          is_active?: boolean;
          view_count?: number;
        };
        Relationships: [];
      };
      referrals: {
        Row: ReferralRow;
        Insert: {
          id?: string;
          referrer_id: string;
          referred_user_id: string;
          referral_code: string;
          status?: ReferralStatus;
          reward_credits?: number;
          qualifying_transformation_id?: string | null;
          signup_ip_hash?: string | null;
          created_at?: string;
          qualified_at?: string | null;
        };
        Update: {
          status?: ReferralStatus;
          reward_credits?: number;
          qualifying_transformation_id?: string | null;
          qualified_at?: string | null;
        };
        Relationships: [];
      };
      analytics_events: {
        Row: AnalyticsEventRow;
        Insert: {
          id?: string;
          event_name: string;
          user_id?: string | null;
          properties?: Record<string, unknown>;
          created_at?: string;
        };
        Update: Record<string, never>;
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      deduct_user_credits: {
        Args: { p_user_id: string; p_amount: number };
        Returns: number;
      };
      refund_user_credits: {
        Args: { p_user_id: string; p_amount: number };
        Returns: number;
      };
      apply_completed_transaction: {
        Args: {
          p_payment_reference: string;
          p_new_plan?: string | null;
          p_provider_payment_id?: string | null;
        };
        Returns: TransactionRow;
      };
      qualify_referral_reward: {
        Args: {
          p_referred_user_id: string;
          p_qualifying_transformation_id?: string | null;
          p_reward_credits?: number;
        };
        Returns: boolean;
      };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};
