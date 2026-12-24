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
    PostgrestVersion: "17.2"
  }
  public: {
    Tables: {
      artists: {
        Row: {
          created_at: string
          genre: string
          id: string
          name: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          genre: string
          id?: string
          name: string
        }
        Update: {
          created_at?: string
          genre?: string
          id?: string
          name?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          battles: number
          created_at: string
          display_name: string
          id: string
          wins: number
          xp: number
        }
        ComputedFields: never
        Insert: {
          battles?: number
          created_at?: string
          display_name: string
          id: string
          wins?: number
          xp?: number
        }
        Update: {
          battles?: number
          created_at?: string
          display_name?: string
          id?: string
          wins?: number
          xp?: number
        }
        Relationships: []
      }
      room_players: {
        Row: {
          artist_name: string | null
          display_name: string
          id: string
          is_present: boolean
          joined_at: string
          last_seen: string
          ready: boolean
          room_id: string
          score: number
          seat: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          artist_name?: string | null
          display_name: string
          id?: string
          is_present?: boolean
          joined_at?: string
          last_seen?: string
          ready?: boolean
          room_id: string
          score?: number
          seat: number
          user_id: string
        }
        Update: {
          artist_name?: string | null
          display_name?: string
          id?: string
          is_present?: boolean
          joined_at?: string
          last_seen?: string
          ready?: boolean
          room_id?: string
          score?: number
          seat?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "room_players_room_id_fkey"
            columns: ["room_id"]
            isOneToOne: false
            referencedRelation: "rooms"
            referencedColumns: ["id"]
          },
        ]
      }
      rooms: {
        Row: {
          champion_id: string | null
          code: string
          created_at: string
          current_round: number
          current_turn: string | null
          host_id: string
          id: string
          max_seats: number
          mode: string
          preview_started_at: string | null
          preview_submission_id: string | null
          round_ends_at: string | null
          status: string
          tie_break: string
          timer_seconds: number
          topic: string
          total_rounds: number
          updated_at: string
          visibility: string
          winner_id: string | null
        }
        ComputedFields: never
        Insert: {
          champion_id?: string | null
          code: string
          created_at?: string
          current_round?: number
          current_turn?: string | null
          host_id: string
          id?: string
          max_seats?: number
          mode: string
          preview_started_at?: string | null
          preview_submission_id?: string | null
          round_ends_at?: string | null
          status?: string
          tie_break?: string
          timer_seconds?: number
          topic?: string
          total_rounds?: number
          updated_at?: string
          visibility?: string
          winner_id?: string | null
        }
        Update: {
          champion_id?: string | null
          code?: string
          created_at?: string
          current_round?: number
          current_turn?: string | null
          host_id?: string
          id?: string
          max_seats?: number
          mode?: string
          preview_started_at?: string | null
          preview_submission_id?: string | null
          round_ends_at?: string | null
          status?: string
          tie_break?: string
          timer_seconds?: number
          topic?: string
          total_rounds?: number
          updated_at?: string
          visibility?: string
          winner_id?: string | null
        }
        Relationships: []
      }
      rounds: {
        Row: {
          artist_options: string[] | null
          created_at: string
          id: string
          room_id: string
          round_number: number
          status: string
          vote_counts: NonNullable<Json>
          winner_id: string | null
          winner_submission_id: string | null
        }
        ComputedFields: never
        Insert: {
          artist_options?: string[] | null
          created_at?: string
          id?: string
          room_id: string
          round_number: number
          status?: string
          vote_counts?: NonNullable<Json>
          winner_id?: string | null
          winner_submission_id?: string | null
        }
        Update: {
          artist_options?: string[] | null
          created_at?: string
          id?: string
          room_id?: string
          round_number?: number
          status?: string
          vote_counts?: NonNullable<Json>
          winner_id?: string | null
          winner_submission_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "rounds_room_id_fkey"
            columns: ["room_id"]
            isOneToOne: false
            referencedRelation: "rooms"
            referencedColumns: ["id"]
          },
        ]
      }
      submissions: {
        Row: {
          artist_name: string
          created_at: string
          id: string
          room_id: string
          round_id: string
          song_title: string
          source_url: string
          user_id: string
          youtube_id: string
        }
        ComputedFields: never
        Insert: {
          artist_name: string
          created_at?: string
          id?: string
          room_id: string
          round_id: string
          song_title: string
          source_url: string
          user_id: string
          youtube_id: string
        }
        Update: {
          artist_name?: string
          created_at?: string
          id?: string
          room_id?: string
          round_id?: string
          song_title?: string
          source_url?: string
          user_id?: string
          youtube_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "submissions_room_id_fkey"
            columns: ["room_id"]
            isOneToOne: false
            referencedRelation: "rooms"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "submissions_round_id_fkey"
            columns: ["round_id"]
            isOneToOne: false
            referencedRelation: "rounds"
            referencedColumns: ["id"]
          },
        ]
      }
      votes: {
        Row: {
          created_at: string
          id: string
          room_id: string
          round_id: string
          submission_id: string
          voter_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          room_id: string
          round_id: string
          submission_id: string
          voter_id: string
        }
        Update: {
          created_at?: string
          id?: string
          room_id?: string
          round_id?: string
          submission_id?: string
          voter_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "votes_room_id_fkey"
            columns: ["room_id"]
            isOneToOne: false
            referencedRelation: "rooms"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "votes_round_id_fkey"
            columns: ["round_id"]
            isOneToOne: false
            referencedRelation: "rounds"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "votes_submission_id_fkey"
            columns: ["submission_id"]
            isOneToOne: false
            referencedRelation: "submissions"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      advance_room: { Args: { p_room_id: string }; Returns: undefined }
      cast_vote: {
        Args: { p_room_id: string; p_submission_id: string }
        Returns: undefined
      }
      claim_artist: {
        Args: { p_artist_name: string; p_room_id: string }
        Returns: undefined
      }
      create_room: {
        Args: {
          p_max_seats: number
          p_mode: string
          p_tie_break: string
          p_timer_seconds: number
          p_topic: string
          p_visibility: string
        }
        Returns: string
      }
      initialize_round: { Args: { p_room_id: string }; Returns: undefined }
      is_room_member: { Args: { p_room_id: string }; Returns: boolean }
      join_room: { Args: { p_code: string }; Returns: string }
      next_round: { Args: { p_room_id: string }; Returns: undefined }
      open_voting: { Args: { p_room_id: string }; Returns: undefined }
      resolve_round: {
        Args: { p_room_id: string; p_winner_submission_id?: string }
        Returns: undefined
      }
      set_ready: {
        Args: { p_ready: boolean; p_room_id: string }
        Returns: undefined
      }
      start_preview: {
        Args: { p_room_id: string; p_submission_id: string }
        Returns: undefined
      }
      start_room: { Args: { p_room_id: string }; Returns: undefined }
      submit_song: {
        Args: {
          p_artist_name: string
          p_room_id: string
          p_song_title: string
          p_source_url: string
        }
        Returns: string
      }
      touch_presence: { Args: { p_room_id: string }; Returns: undefined }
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
