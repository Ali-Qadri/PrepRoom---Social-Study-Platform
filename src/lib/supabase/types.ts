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
          username: string;
          avatar_url: string | null;
          bio: string | null;
          university: string | null;
          study_interests: string[];
          timezone: string;
          default_focus_duration: number;
          onboarding_completed: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          username: string;
          avatar_url?: string | null;
          bio?: string | null;
          university?: string | null;
          study_interests?: string[];
          timezone?: string;
          default_focus_duration?: number;
          onboarding_completed?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          username?: string;
          avatar_url?: string | null;
          bio?: string | null;
          university?: string | null;
          study_interests?: string[];
          timezone?: string;
          default_focus_duration?: number;
          onboarding_completed?: boolean;
          updated_at?: string;
        };
        Relationships: [];
      };
      rooms: {
        Row: {
          id: string;
          owner_id: string;
          name: string;
          description: string | null;
          subject: string;
          cover_theme: string;
          visibility: "public" | "private";
          mode: "silent" | "discussion" | "voice";
          capacity: number;
          focus_duration: number;
          status: "active" | "closed";
          invite_token: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          owner_id: string;
          name: string;
          description?: string | null;
          subject?: string;
          cover_theme?: string;
          visibility?: "public" | "private";
          mode?: "silent" | "discussion" | "voice";
          capacity?: number;
          focus_duration?: number;
          status?: "active" | "closed";
          invite_token?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          name?: string;
          description?: string | null;
          subject?: string;
          cover_theme?: string;
          visibility?: "public" | "private";
          mode?: "silent" | "discussion" | "voice";
          capacity?: number;
          focus_duration?: number;
          status?: "active" | "closed";
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "rooms_owner_id_fkey";
            columns: ["owner_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      room_members: {
        Row: {
          id: string;
          room_id: string;
          user_id: string;
          role: "owner" | "moderator" | "member";
          muted: boolean;
          joined_at: string;
        };
        Insert: {
          id?: string;
          room_id: string;
          user_id: string;
          role?: "owner" | "moderator" | "member";
          muted?: boolean;
          joined_at?: string;
        };
        Update: {
          role?: "owner" | "moderator" | "member";
          muted?: boolean;
        };
        Relationships: [
          {
            foreignKeyName: "room_members_room_id_fkey";
            columns: ["room_id"];
            isOneToOne: false;
            referencedRelation: "rooms";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "room_members_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      study_sessions: {
        Row: {
          id: string;
          room_id: string;
          status: "focus" | "break" | "paused" | "completed";
          duration_seconds: number;
          remaining_seconds: number | null;
          started_at: string;
          ends_at: string | null;
          completed_at: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          room_id: string;
          status?: "focus" | "break" | "paused" | "completed";
          duration_seconds: number;
          remaining_seconds?: number | null;
          started_at?: string;
          ends_at?: string | null;
          completed_at?: string | null;
          created_at?: string;
        };
        Update: {
          status?: "focus" | "break" | "paused" | "completed";
          remaining_seconds?: number | null;
          ends_at?: string | null;
          completed_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "study_sessions_room_id_fkey";
            columns: ["room_id"];
            isOneToOne: false;
            referencedRelation: "rooms";
            referencedColumns: ["id"];
          },
        ];
      };
      room_messages: {
        Row: {
          id: string;
          room_id: string;
          user_id: string;
          content: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          room_id: string;
          user_id: string;
          content: string;
          created_at?: string;
        };
        Update: { [_ in never]: never };
        Relationships: [
          {
            foreignKeyName: "room_messages_room_id_fkey";
            columns: ["room_id"];
            isOneToOne: false;
            referencedRelation: "rooms";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "room_messages_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      study_goals: {
        Row: {
          id: string;
          user_id: string;
          title: string;
          status: "pending" | "in_progress" | "completed";
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          title: string;
          status?: "pending" | "in_progress" | "completed";
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          title?: string;
          status?: "pending" | "in_progress" | "completed";
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "study_goals_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      focus_records: {
        Row: {
          id: string;
          user_id: string;
          date: string;
          total_seconds: number;
          sessions_count: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          date: string;
          total_seconds?: number;
          sessions_count?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          total_seconds?: number;
          sessions_count?: number;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "focus_records_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      member_sessions: {
        Row: {
          id: string;
          user_id: string;
          room_id: string;
          joined_at: string;
          left_at: string | null;
        };
        Insert: {
          id?: string;
          user_id: string;
          room_id: string;
          joined_at?: string;
          left_at?: string | null;
        };
        Update: {
          left_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "member_sessions_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "member_sessions_room_id_fkey";
            columns: ["room_id"];
            isOneToOne: false;
            referencedRelation: "rooms";
            referencedColumns: ["id"];
          },
        ];
      };
      room_announcements: {
        Row: {
          id: string;
          room_id: string;
          created_by: string;
          content: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          room_id: string;
          created_by: string;
          content: string;
          created_at?: string;
        };
        Update: { [_ in never]: never };
        Relationships: [
          {
            foreignKeyName: "room_announcements_room_id_fkey";
            columns: ["room_id"];
            isOneToOne: false;
            referencedRelation: "rooms";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "room_announcements_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Views: { [_ in never]: never };
    Functions: { [_ in never]: never };
    Enums: { [_ in never]: never };
    CompositeTypes: { [_ in never]: never };
  };
}

// Convenience types
export type Profile = Database["public"]["Tables"]["profiles"]["Row"];
export type Room = Database["public"]["Tables"]["rooms"]["Row"];
export type RoomMember = Database["public"]["Tables"]["room_members"]["Row"];
export type StudySession = Database["public"]["Tables"]["study_sessions"]["Row"];
export type MemberSession = Database["public"]["Tables"]["member_sessions"]["Row"];
export type RoomMessage = Database["public"]["Tables"]["room_messages"]["Row"];
export type StudyGoal = Database["public"]["Tables"]["study_goals"]["Row"];
export type FocusRecord = Database["public"]["Tables"]["focus_records"]["Row"];
export type RoomAnnouncement = Database["public"]["Tables"]["room_announcements"]["Row"];

export type RoomWithOwner = Room & {
  owner: Pick<Profile, "id" | "username" | "avatar_url">;
  member_count: number;
};

export type MessageWithProfile = RoomMessage & {
  profile: Pick<Profile, "id" | "username" | "avatar_url">;
};

export type PresenceUser = {
  user_id: string;
  username: string;
  avatar_url: string | null;
  status: "studying" | "break" | "away";
  goal: string | null;
  online_at: string;
};
