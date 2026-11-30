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
    PostgrestVersion: "14.18"
  }
  public: {
    Tables: {
      admin_audit_logs: {
        Row: {
          action: string
          changes: Json
          created_at: string
          entity_id: string | null
          entity_type: string
          id: string
          session_id: string | null
        }
        Insert: {
          action: string
          changes?: Json
          created_at?: string
          entity_id?: string | null
          entity_type: string
          id?: string
          session_id?: string | null
        }
        Update: {
          action?: string
          changes?: Json
          created_at?: string
          entity_id?: string | null
          entity_type?: string
          id?: string
          session_id?: string | null
        }
        Relationships: []
      }
      admin_login_limits: {
        Row: {
          attempts: number
          key_hash: string
          window_start: string
        }
        Insert: {
          attempts?: number
          key_hash: string
          window_start?: string
        }
        Update: {
          attempts?: number
          key_hash?: string
          window_start?: string
        }
        Relationships: []
      }
      admin_sessions: {
        Row: {
          created_at: string
          expires_at: string
          id: string
          revoked: boolean
          token_hash: string
          user_id: string
        }
        Insert: {
          created_at?: string
          expires_at: string
          id?: string
          revoked?: boolean
          token_hash: string
          user_id: string
        }
        Update: {
          created_at?: string
          expires_at?: string
          id?: string
          revoked?: boolean
          token_hash?: string
          user_id?: string
        }
        Relationships: []
      }
      api_keys: {
        Row: {
          brand_id: string | null
          created_at: string
          id: string
          key_hash: string
          key_prefix: string
          label: string
          last_used_at: string | null
          merchant_id: string
          mode: string
          revoked: boolean
        }
        Insert: {
          brand_id?: string | null
          created_at?: string
          id?: string
          key_hash: string
          key_prefix: string
          label?: string
          last_used_at?: string | null
          merchant_id: string
          mode: string
          revoked?: boolean
        }
        Update: {
          brand_id?: string | null
          created_at?: string
          id?: string
          key_hash?: string
          key_prefix?: string
          label?: string
          last_used_at?: string | null
          merchant_id?: string
          mode?: string
          revoked?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "api_keys_brand_id_fkey"
            columns: ["brand_id"]
            isOneToOne: false
            referencedRelation: "brands"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "api_keys_merchant_id_fkey"
            columns: ["merchant_id"]
            isOneToOne: false
            referencedRelation: "merchants"
            referencedColumns: ["id"]
          },
        ]
      }
      brand_controls: {
        Row: {
          brand_id: string
          suspended: boolean
        }
        Insert: {
          brand_id: string
          suspended?: boolean
        }
        Update: {
          brand_id?: string
          suspended?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "brand_controls_brand_id_fkey"
            columns: ["brand_id"]
            isOneToOne: true
            referencedRelation: "brands"
            referencedColumns: ["id"]
          },
        ]
      }
      brands: {
        Row: {
          active: boolean
          charge_amount: number
          charge_type: string
          created_at: string
          currency: string
          custom_css: string | null
          custom_js: string | null
          domain: string | null
          facebook_id: string | null
          id: string
          mail_service: boolean
          merchant_id: string
          mobile_number: string | null
          name: string
          page_design: string
          page_language: string
          payment_pending: boolean
          slug: string
          support_email: string | null
          whatsapp_number: string | null
        }
        Insert: {
          active?: boolean
          charge_amount?: number
          charge_type?: string
          created_at?: string
          currency?: string
          custom_css?: string | null
          custom_js?: string | null
          domain?: string | null
          facebook_id?: string | null
          id?: string
          mail_service?: boolean
          merchant_id: string
          mobile_number?: string | null
          name: string
          page_design?: string
          page_language?: string
          payment_pending?: boolean
          slug: string
          support_email?: string | null
          whatsapp_number?: string | null
        }
        Update: {
          active?: boolean
          charge_amount?: number
          charge_type?: string
          created_at?: string
          currency?: string
          custom_css?: string | null
          custom_js?: string | null
          domain?: string | null
          facebook_id?: string | null
          id?: string
          mail_service?: boolean
          merchant_id?: string
          mobile_number?: string | null
          name?: string
          page_design?: string
          page_language?: string
          payment_pending?: boolean
          slug?: string
          support_email?: string | null
          whatsapp_number?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "brands_merchant_id_fkey"
            columns: ["merchant_id"]
            isOneToOne: false
            referencedRelation: "merchants"
            referencedColumns: ["id"]
          },
        ]
      }
      device_transactions: {
        Row: {
          amount: number
          created_at: string
          device_id: string | null
          id: string
          matched_payment_id: string | null
          merchant_id: string
          provider: string
          received_at: string
          sender: string | null
          simulated: boolean
          trx_id: string
        }
        Insert: {
          amount: number
          created_at?: string
          device_id?: string | null
          id?: string
          matched_payment_id?: string | null
          merchant_id: string
          provider: string
          received_at?: string
          sender?: string | null
          simulated?: boolean
          trx_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          device_id?: string | null
          id?: string
          matched_payment_id?: string | null
          merchant_id?: string
          provider?: string
          received_at?: string
          sender?: string | null
          simulated?: boolean
          trx_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "device_transactions_device_id_fkey"
            columns: ["device_id"]
            isOneToOne: false
            referencedRelation: "devices"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "device_transactions_matched_payment_id_fkey"
            columns: ["matched_payment_id"]
            isOneToOne: false
            referencedRelation: "payments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "device_transactions_merchant_id_fkey"
            columns: ["merchant_id"]
            isOneToOne: false
            referencedRelation: "merchants"
            referencedColumns: ["id"]
          },
        ]
      }
      devices: {
        Row: {
          active: boolean
          created_at: string
          id: string
          last_seen_at: string | null
          merchant_id: string
          name: string
          secret_hash: string
          secret_prefix: string
        }
        Insert: {
          active?: boolean
          created_at?: string
          id?: string
          last_seen_at?: string | null
          merchant_id: string
          name: string
          secret_hash: string
          secret_prefix: string
        }
        Update: {
          active?: boolean
          created_at?: string
          id?: string
          last_seen_at?: string | null
          merchant_id?: string
          name?: string
          secret_hash?: string
          secret_prefix?: string
        }
        Relationships: [
          {
            foreignKeyName: "devices_merchant_id_fkey"
            columns: ["merchant_id"]
            isOneToOne: false
            referencedRelation: "merchants"
            referencedColumns: ["id"]
          },
        ]
      }
      ledger_entries: {
        Row: {
          amount: number
          created_at: string
          description: string | null
          entry_type: string
          id: string
          merchant_id: string
          mode: string
          payment_id: string | null
        }
        Insert: {
          amount: number
          created_at?: string
          description?: string | null
          entry_type: string
          id?: string
          merchant_id: string
          mode?: string
          payment_id?: string | null
        }
        Update: {
          amount?: number
          created_at?: string
          description?: string | null
          entry_type?: string
          id?: string
          merchant_id?: string
          mode?: string
          payment_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ledger_entries_merchant_id_fkey"
            columns: ["merchant_id"]
            isOneToOne: false
            referencedRelation: "merchants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ledger_entries_payment_id_fkey"
            columns: ["payment_id"]
            isOneToOne: false
            referencedRelation: "payments"
            referencedColumns: ["id"]
          },
        ]
      }
      merchant_controls: {
        Row: {
          merchant_id: string
          suspended: boolean
        }
        Insert: {
          merchant_id: string
          suspended?: boolean
        }
        Update: {
          merchant_id?: string
          suspended?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "merchant_controls_merchant_id_fkey"
            columns: ["merchant_id"]
            isOneToOne: true
            referencedRelation: "merchants"
            referencedColumns: ["id"]
          },
        ]
      }
      merchants: {
        Row: {
          accent_color: string
          business_name: string
          created_at: string
          custom_domain: string | null
          id: string
          logo_url: string | null
          match_window_minutes: number
          owner_id: string
          primary_color: string
          slug: string
          webhook_secret: string
          webhook_url: string | null
        }
        Insert: {
          accent_color?: string
          business_name?: string
          created_at?: string
          custom_domain?: string | null
          id?: string
          logo_url?: string | null
          match_window_minutes?: number
          owner_id: string
          primary_color?: string
          slug: string
          webhook_secret?: string
          webhook_url?: string | null
        }
        Update: {
          accent_color?: string
          business_name?: string
          created_at?: string
          custom_domain?: string | null
          id?: string
          logo_url?: string | null
          match_window_minutes?: number
          owner_id?: string
          primary_color?: string
          slug?: string
          webhook_secret?: string
          webhook_url?: string | null
        }
        Relationships: []
      }
      payment_links: {
        Row: {
          active: boolean
          amount: number
          created_at: string
          description: string | null
          id: string
          merchant_id: string
          mode: string
          slug: string
          title: string
        }
        Insert: {
          active?: boolean
          amount: number
          created_at?: string
          description?: string | null
          id?: string
          merchant_id: string
          mode?: string
          slug?: string
          title: string
        }
        Update: {
          active?: boolean
          amount?: number
          created_at?: string
          description?: string | null
          id?: string
          merchant_id?: string
          mode?: string
          slug?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "payment_links_merchant_id_fkey"
            columns: ["merchant_id"]
            isOneToOne: false
            referencedRelation: "merchants"
            referencedColumns: ["id"]
          },
        ]
      }
      payment_numbers: {
        Row: {
          account_type: string
          active: boolean
          brand_id: string | null
          created_at: string
          daily_limit: number
          id: string
          merchant_id: string
          number: string
          priority: number
          provider: string
          usage_date: string
          used_today: number
        }
        Insert: {
          account_type?: string
          active?: boolean
          brand_id?: string | null
          created_at?: string
          daily_limit?: number
          id?: string
          merchant_id: string
          number: string
          priority?: number
          provider: string
          usage_date?: string
          used_today?: number
        }
        Update: {
          account_type?: string
          active?: boolean
          brand_id?: string | null
          created_at?: string
          daily_limit?: number
          id?: string
          merchant_id?: string
          number?: string
          priority?: number
          provider?: string
          usage_date?: string
          used_today?: number
        }
        Relationships: [
          {
            foreignKeyName: "payment_numbers_brand_id_fkey"
            columns: ["brand_id"]
            isOneToOne: false
            referencedRelation: "brands"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payment_numbers_merchant_id_fkey"
            columns: ["merchant_id"]
            isOneToOne: false
            referencedRelation: "merchants"
            referencedColumns: ["id"]
          },
        ]
      }
      payments: {
        Row: {
          amount: number
          brand_id: string | null
          cancel_url: string | null
          created_at: string
          currency: string
          customer_name: string | null
          customer_phone: string | null
          description: string | null
          expires_at: string
          id: string
          invoice_id: string | null
          link_id: string | null
          merchant_id: string
          metadata: Json
          mode: string
          paid_at: string | null
          payment_number: string | null
          payment_number_id: string | null
          provider: string | null
          status: string
          success_url: string | null
          trx_id: string | null
        }
        Insert: {
          amount: number
          brand_id?: string | null
          cancel_url?: string | null
          created_at?: string
          currency?: string
          customer_name?: string | null
          customer_phone?: string | null
          description?: string | null
          expires_at?: string
          id?: string
          invoice_id?: string | null
          link_id?: string | null
          merchant_id: string
          metadata?: Json
          mode?: string
          paid_at?: string | null
          payment_number?: string | null
          payment_number_id?: string | null
          provider?: string | null
          status?: string
          success_url?: string | null
          trx_id?: string | null
        }
        Update: {
          amount?: number
          brand_id?: string | null
          cancel_url?: string | null
          created_at?: string
          currency?: string
          customer_name?: string | null
          customer_phone?: string | null
          description?: string | null
          expires_at?: string
          id?: string
          invoice_id?: string | null
          link_id?: string | null
          merchant_id?: string
          metadata?: Json
          mode?: string
          paid_at?: string | null
          payment_number?: string | null
          payment_number_id?: string | null
          provider?: string | null
          status?: string
          success_url?: string | null
          trx_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "payments_brand_id_fkey"
            columns: ["brand_id"]
            isOneToOne: false
            referencedRelation: "brands"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payments_merchant_id_fkey"
            columns: ["merchant_id"]
            isOneToOne: false
            referencedRelation: "merchants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payments_payment_number_id_fkey"
            columns: ["payment_number_id"]
            isOneToOne: false
            referencedRelation: "payment_numbers"
            referencedColumns: ["id"]
          },
        ]
      }
      platform_support: {
        Row: {
          id: boolean
          telegram_url: string
          updated_at: string
        }
        Insert: {
          id?: boolean
          telegram_url?: string
          updated_at?: string
        }
        Update: {
          id?: boolean
          telegram_url?: string
          updated_at?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          id: string
          role: string
          user_id: string
        }
        Insert: {
          id?: string
          role: string
          user_id: string
        }
        Update: {
          id?: string
          role?: string
          user_id?: string
        }
        Relationships: []
      }
      webhook_deliveries: {
        Row: {
          created_at: string
          event: string
          id: string
          merchant_id: string
          payload: Json | null
          payment_id: string | null
          response_body: string | null
          signature: string | null
          status_code: number | null
          success: boolean
          url: string
        }
        Insert: {
          created_at?: string
          event: string
          id?: string
          merchant_id: string
          payload?: Json | null
          payment_id?: string | null
          response_body?: string | null
          signature?: string | null
          status_code?: number | null
          success?: boolean
          url: string
        }
        Update: {
          created_at?: string
          event?: string
          id?: string
          merchant_id?: string
          payload?: Json | null
          payment_id?: string | null
          response_body?: string | null
          signature?: string | null
          status_code?: number | null
          success?: boolean
          url?: string
        }
        Relationships: [
          {
            foreignKeyName: "webhook_deliveries_merchant_id_fkey"
            columns: ["merchant_id"]
            isOneToOne: false
            referencedRelation: "merchants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "webhook_deliveries_payment_id_fkey"
            columns: ["payment_id"]
            isOneToOne: false
            referencedRelation: "payments"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      admin_edit: {
        Args: {
          _entity: string
          _id: string
          _patch: Json
          _token_hash: string
        }
        Returns: undefined
      }
      admin_overview: { Args: never; Returns: Json }
      admin_set_support: {
        Args: { _token_hash: string; _url: string }
        Returns: undefined
      }
      assert_gateway_enabled: {
        Args: { _brand_id?: string; _merchant_id: string }
        Returns: boolean
      }
      consume_admin_login: { Args: { _key: string }; Returns: boolean }
      my_merchant_id: { Args: never; Returns: string }
      try_match_payment: { Args: { _payment_id: string }; Returns: string }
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
