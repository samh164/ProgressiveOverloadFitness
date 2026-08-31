/**
 * Hand-written Supabase database types, matching `supabase/migrations/`
 * exactly as of the 20260830* migration set.
 *
 * These were written by hand instead of generated because `supabase gen
 * types typescript` requires a local Docker/Podman runtime that isn't
 * available on this machine, even with `--db-url` pointed at the live
 * project. Once Docker (or an equivalent CI environment) is available, this
 * file can be regenerated and diffed against for drift:
 *
 *   npx supabase gen types typescript --db-url <connection-string> > src/lib/supabase/database.types.ts
 */
export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          display_name: string | null;
          preferred_weight_unit: string;
          default_rest_seconds: number;
          training_phase: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          display_name?: string | null;
          preferred_weight_unit?: string;
          default_rest_seconds?: number;
          training_phase?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["profiles"]["Insert"]>;
        Relationships: [];
      };
      exercises: {
        Row: {
          id: string;
          source: string | null;
          source_key: string | null;
          owner_user_id: string | null;
          name: string;
          slug: string;
          primary_muscle: string | null;
          secondary_muscles: string[];
          equipment: string | null;
          force: string | null;
          mechanic: string | null;
          category: string | null;
          level: string | null;
          tracking_mode: string;
          instructions: string[];
          image_urls: string[];
          load_multiplier: number;
          preferred_increment_kg: number | null;
          is_custom: boolean;
          archived: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          source?: string | null;
          source_key?: string | null;
          owner_user_id?: string | null;
          name: string;
          slug: string;
          primary_muscle?: string | null;
          secondary_muscles?: string[];
          equipment?: string | null;
          force?: string | null;
          mechanic?: string | null;
          category?: string | null;
          level?: string | null;
          tracking_mode: string;
          instructions?: string[];
          image_urls?: string[];
          load_multiplier?: number;
          preferred_increment_kg?: number | null;
          is_custom?: boolean;
          archived?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["exercises"]["Insert"]>;
        Relationships: [];
      };
      workout_templates: {
        Row: {
          id: string;
          user_id: string;
          name: string;
          notes: string | null;
          default_rest_seconds: number | null;
          archived: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          name: string;
          notes?: string | null;
          default_rest_seconds?: number | null;
          archived?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<
          Database["public"]["Tables"]["workout_templates"]["Insert"]
        >;
        Relationships: [];
      };
      workout_template_exercises: {
        Row: {
          id: string;
          template_id: string;
          exercise_id: string;
          sort_order: number;
          superset_group_id: string | null;
          target_sets: number | null;
          target_rep_min: number | null;
          target_rep_max: number | null;
          target_rir_min: number | null;
          target_rir_max: number | null;
          default_load_kg: number | null;
          rest_seconds: number | null;
          preferred_increment_kg: number | null;
          notes: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          template_id: string;
          exercise_id: string;
          sort_order: number;
          superset_group_id?: string | null;
          target_sets?: number | null;
          target_rep_min?: number | null;
          target_rep_max?: number | null;
          target_rir_min?: number | null;
          target_rir_max?: number | null;
          default_load_kg?: number | null;
          rest_seconds?: number | null;
          preferred_increment_kg?: number | null;
          notes?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<
          Database["public"]["Tables"]["workout_template_exercises"]["Insert"]
        >;
        Relationships: [];
      };
      programs: {
        Row: {
          id: string;
          user_id: string;
          name: string;
          notes: string | null;
          is_active: boolean;
          archived: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          name: string;
          notes?: string | null;
          is_active?: boolean;
          archived?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["programs"]["Insert"]>;
        Relationships: [];
      };
      program_workouts: {
        Row: {
          id: string;
          program_id: string;
          workout_template_id: string;
          sort_order: number;
          weekday_hint: number | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          program_id: string;
          workout_template_id: string;
          sort_order: number;
          weekday_hint?: number | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<
          Database["public"]["Tables"]["program_workouts"]["Insert"]
        >;
        Relationships: [];
      };
      workout_sessions: {
        Row: {
          id: string;
          user_id: string;
          source_template_id: string | null;
          name: string;
          status: string;
          started_at: string;
          ended_at: string | null;
          notes: string | null;
          training_phase_snapshot: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          source_template_id?: string | null;
          name: string;
          status?: string;
          started_at?: string;
          ended_at?: string | null;
          notes?: string | null;
          training_phase_snapshot: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<
          Database["public"]["Tables"]["workout_sessions"]["Insert"]
        >;
        Relationships: [];
      };
      session_exercises: {
        Row: {
          id: string;
          session_id: string;
          exercise_id: string;
          source_template_exercise_id: string | null;
          sort_order: number;
          superset_group_id: string | null;
          notes: string | null;
          rest_seconds: number | null;
          target_sets_snapshot: number | null;
          target_rep_min_snapshot: number | null;
          target_rep_max_snapshot: number | null;
          preferred_increment_kg_snapshot: number | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          session_id: string;
          exercise_id: string;
          source_template_exercise_id?: string | null;
          sort_order: number;
          superset_group_id?: string | null;
          notes?: string | null;
          rest_seconds?: number | null;
          target_sets_snapshot?: number | null;
          target_rep_min_snapshot?: number | null;
          target_rep_max_snapshot?: number | null;
          preferred_increment_kg_snapshot?: number | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<
          Database["public"]["Tables"]["session_exercises"]["Insert"]
        >;
        Relationships: [];
      };
      sets: {
        Row: {
          id: string;
          session_exercise_id: string;
          sort_order: number;
          set_type: string;
          weight_kg: number | null;
          reps: number | null;
          duration_seconds: number | null;
          rir: number | null;
          rpe: number | null;
          is_completed: boolean;
          completed_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          session_exercise_id: string;
          sort_order: number;
          set_type?: string;
          weight_kg?: number | null;
          reps?: number | null;
          duration_seconds?: number | null;
          rir?: number | null;
          rpe?: number | null;
          is_completed?: boolean;
          completed_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["sets"]["Insert"]>;
        Relationships: [];
      };
      bodyweight_entries: {
        Row: {
          id: string;
          user_id: string;
          measured_at: string;
          weight_kg: number;
          notes: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          measured_at?: string;
          weight_kg: number;
          notes?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<
          Database["public"]["Tables"]["bodyweight_entries"]["Insert"]
        >;
        Relationships: [];
      };
      exercise_session_metrics: {
        Row: {
          id: string;
          session_exercise_id: string;
          user_id: string;
          exercise_id: string;
          working_set_count: number;
          total_reps: number | null;
          max_load_kg: number | null;
          total_volume_kg: number | null;
          best_e1rm_kg: number | null;
          relative_strength: number | null;
          performance_state: string;
          previous_best_e1rm_kg: number | null;
          recent_90d_best_e1rm_kg: number | null;
          all_time_best_e1rm_kg: number | null;
          analysis_version: number;
          calculated_at: string;
        };
        Insert: {
          id?: string;
          session_exercise_id: string;
          user_id: string;
          exercise_id: string;
          working_set_count?: number;
          total_reps?: number | null;
          max_load_kg?: number | null;
          total_volume_kg?: number | null;
          best_e1rm_kg?: number | null;
          relative_strength?: number | null;
          performance_state: string;
          previous_best_e1rm_kg?: number | null;
          recent_90d_best_e1rm_kg?: number | null;
          all_time_best_e1rm_kg?: number | null;
          analysis_version?: number;
          calculated_at?: string;
        };
        Update: Partial<
          Database["public"]["Tables"]["exercise_session_metrics"]["Insert"]
        >;
        Relationships: [];
      };
      personal_records: {
        Row: {
          id: string;
          user_id: string;
          exercise_id: string;
          session_exercise_id: string;
          record_type: string;
          value: number;
          secondary_value: number | null;
          achieved_at: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          exercise_id: string;
          session_exercise_id: string;
          record_type: string;
          value: number;
          secondary_value?: number | null;
          achieved_at?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<
          Database["public"]["Tables"]["personal_records"]["Insert"]
        >;
        Relationships: [];
      };
      progression_targets: {
        Row: {
          id: string;
          user_id: string;
          exercise_id: string;
          source_session_exercise_id: string;
          suggested_weight_kg: number | null;
          suggested_rep_min: number | null;
          suggested_rep_max: number | null;
          suggested_total_rep_delta: number | null;
          reason_code: string;
          reason_text: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          exercise_id: string;
          source_session_exercise_id: string;
          suggested_weight_kg?: number | null;
          suggested_rep_min?: number | null;
          suggested_rep_max?: number | null;
          suggested_total_rep_delta?: number | null;
          reason_code: string;
          reason_text: string;
          created_at?: string;
        };
        Update: Partial<
          Database["public"]["Tables"]["progression_targets"]["Insert"]
        >;
        Relationships: [];
      };
    };
    Views: { [_ in never]: never };
    Functions: { [_ in never]: never };
    Enums: { [_ in never]: never };
    CompositeTypes: { [_ in never]: never };
  };
}
