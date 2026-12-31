export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      app_roles: {
        Row: {
          created_at: string
          email: string
          id: string
          role: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          role: string
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          role?: string
        }
        Relationships: []
      }
      app_secrets: {
        Row: {
          created_at: string
          name: string
          value: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          name: string
          value: string
        }
        Update: {
          created_at?: string
          name?: string
          value?: string
        }
        Relationships: []
      }
      featured_cards: {
        Row: {
          artwork_artist: string
          artwork_source: string | null
          artwork_title: string
          clicks: number
          created_at: string
          headline_bottom: string
          headline_top: string
          id: string
          image_url: string
          is_active: boolean
          is_sponsored: boolean
          kicker: string
          link_label: string
          link_url: string
          subtext: string
        }
        ComputedFields: never
        Insert: {
          artwork_artist?: string
          artwork_source?: string | null
          artwork_title?: string
          clicks?: number
          created_at?: string
          headline_bottom?: string
          headline_top: string
          id?: string
          image_url: string
          is_active?: boolean
          is_sponsored?: boolean
          kicker?: string
          link_label: string
          link_url: string
          subtext?: string
        }
        Update: {
          artwork_artist?: string
          artwork_source?: string | null
          artwork_title?: string
          clicks?: number
          created_at?: string
          headline_bottom?: string
          headline_top?: string
          id?: string
          image_url?: string
          is_active?: boolean
          is_sponsored?: boolean
          kicker?: string
          link_label?: string
          link_url?: string
          subtext?: string
        }
        Relationships: []
      }
      goal_streaks: {
        Row: {
          created_at: string
          habit_id: string | null
          id: string
          title: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          habit_id?: string | null
          id?: string
          title: string
          user_id?: string
        }
        Update: {
          created_at?: string
          habit_id?: string | null
          id?: string
          title?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "goal_streaks_habit_id_fkey"
            columns: ["habit_id"]
            isOneToOne: false
            referencedRelation: "habits"
            referencedColumns: ["id"]
          },
        ]
      }
      habits: {
        Row: {
          amount: number
          created_at: string
          end_date: string | null
          id: string
          start_date: string
          target_id: string | null
          title: string
          updated_at: string
          user_id: string
          weekdays: number[]
        }
        ComputedFields: never
        Insert: {
          amount?: number
          created_at?: string
          end_date?: string | null
          id?: string
          start_date?: string
          target_id?: string | null
          title: string
          updated_at?: string
          user_id?: string
          weekdays?: number[]
        }
        Update: {
          amount?: number
          created_at?: string
          end_date?: string | null
          id?: string
          start_date?: string
          target_id?: string | null
          title?: string
          updated_at?: string
          user_id?: string
          weekdays?: number[]
        }
        Relationships: [
          {
            foreignKeyName: "habits_target_id_fkey"
            columns: ["target_id"]
            isOneToOne: false
            referencedRelation: "weekly_targets"
            referencedColumns: ["id"]
          },
        ]
      }
      journal_entries: {
        Row: {
          body: string
          created_at: string
          entry_date: string
          id: string
          photos: string[]
          title: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          body?: string
          created_at?: string
          entry_date?: string
          id?: string
          photos?: string[]
          title?: string
          updated_at?: string
          user_id?: string
        }
        Update: {
          body?: string
          created_at?: string
          entry_date?: string
          id?: string
          photos?: string[]
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      notification_tests: {
        Row: {
          attempted_at: string | null
          created_at: string
          id: string
          message: string | null
          mode: string
          status: string
          subscription_id: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          attempted_at?: string | null
          created_at?: string
          id?: string
          message?: string | null
          mode: string
          status?: string
          subscription_id?: string | null
          user_id: string
        }
        Update: {
          attempted_at?: string | null
          created_at?: string
          id?: string
          message?: string | null
          mode?: string
          status?: string
          subscription_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notification_tests_subscription_id_fkey"
            columns: ["subscription_id"]
            isOneToOne: false
            referencedRelation: "push_subscriptions"
            referencedColumns: ["id"]
          },
        ]
      }
      push_subscriptions: {
        Row: {
          auth: string
          created_at: string
          endpoint: string
          id: string
          p256dh: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          auth: string
          created_at?: string
          endpoint: string
          id?: string
          p256dh: string
          updated_at?: string
          user_id?: string
        }
        Update: {
          auth?: string
          created_at?: string
          endpoint?: string
          id?: string
          p256dh?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      streak_checkins: {
        Row: {
          date: string
          goal_streak_id: string
          id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          date: string
          goal_streak_id: string
          id?: string
          user_id?: string
        }
        Update: {
          date?: string
          goal_streak_id?: string
          id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "streak_checkins_goal_streak_id_fkey"
            columns: ["goal_streak_id"]
            isOneToOne: false
            referencedRelation: "goal_streaks"
            referencedColumns: ["id"]
          },
        ]
      }
      streak_events: {
        Row: {
          at: string
          created_at: string
          id: string
          kind: string
          note: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          at?: string
          created_at?: string
          id?: string
          kind: string
          note?: string | null
          user_id?: string
        }
        Update: {
          at?: string
          created_at?: string
          id?: string
          kind?: string
          note?: string | null
          user_id?: string
        }
        Relationships: []
      }
      tasks: {
        Row: {
          amount: number
          app_url: string | null
          carried: boolean
          created_at: string
          date: string
          done: boolean
          habit_id: string | null
          id: string
          last_reminded_at: string | null
          target_id: string | null
          title: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount?: number
          app_url?: string | null
          carried?: boolean
          created_at?: string
          date?: string
          done?: boolean
          habit_id?: string | null
          id?: string
          last_reminded_at?: string | null
          target_id?: string | null
          title: string
          updated_at?: string
          user_id?: string
        }
        Update: {
          amount?: number
          app_url?: string | null
          carried?: boolean
          created_at?: string
          date?: string
          done?: boolean
          habit_id?: string | null
          id?: string
          last_reminded_at?: string | null
          target_id?: string | null
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "tasks_habit_id_fkey"
            columns: ["habit_id"]
            isOneToOne: false
            referencedRelation: "habits"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tasks_target_id_fkey"
            columns: ["target_id"]
            isOneToOne: false
            referencedRelation: "weekly_targets"
            referencedColumns: ["id"]
          },
        ]
      }
      user_profiles: {
        Row: {
          age_group: string
          avatar_url: string
          birth_date: string | null
          country: string
          created_at: string
          email: string
          full_name: string
          gender: string
          heard_from: string
          language: string
          last_seen_at: string
          onboarding_completed: boolean
          user_id: string
        }
        ComputedFields: never
        Insert: {
          age_group?: string
          avatar_url?: string
          birth_date?: string | null
          country?: string
          created_at?: string
          email?: string
          full_name?: string
          gender?: string
          heard_from?: string
          language?: string
          last_seen_at?: string
          onboarding_completed?: boolean
          user_id?: string
        }
        Update: {
          age_group?: string
          avatar_url?: string
          birth_date?: string | null
          country?: string
          created_at?: string
          email?: string
          full_name?: string
          gender?: string
          heard_from?: string
          language?: string
          last_seen_at?: string
          onboarding_completed?: boolean
          user_id?: string
        }
        Relationships: []
      }
      weekly_targets: {
        Row: {
          created_at: string
          goal: number
          id: string
          title: string
          unit: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          goal: number
          id?: string
          title: string
          unit?: string
          updated_at?: string
          user_id?: string
        }
        Update: {
          created_at?: string
          goal?: number
          id?: string
          title?: string
          unit?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      prepare_day: { Args: { p_date: string }; Returns: undefined }
      record_featured_card_click: { Args: { card_id: string }; Returns: undefined }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const
