export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  graphql_public: {
    Tables: {
      [_ in never]: never;
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      graphql: {
        Args: {
          extensions?: Json;
          operationName?: string;
          query?: string;
          variables?: Json;
        };
        Returns: Json;
      };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
  public: {
    Tables: {
      addon_costs: {
        Row: {
          addon_id: string;
          hpp: number;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          addon_id: string;
          hpp: number;
          updated_at?: string;
        };
        Update: {
          addon_id?: string;
          hpp?: number;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "addon_costs_addon_id_fkey";
            columns: ["addon_id"];
            isOneToOne: true;
            referencedRelation: "addons";
            referencedColumns: ["id"];
          },
        ];
      };
      addons: {
        Row: {
          created_at: string;
          id: string;
          is_active: boolean;
          name: string;
          price: number;
          sort: number;
          store_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          is_active?: boolean;
          name: string;
          price?: number;
          sort?: number;
          store_id: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          is_active?: boolean;
          name?: string;
          price?: number;
          sort?: number;
          store_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "addons_store_id_fkey";
            columns: ["store_id"];
            isOneToOne: false;
            referencedRelation: "stores";
            referencedColumns: ["id"];
          },
        ];
      };
      categories: {
        Row: {
          created_at: string;
          description: string | null;
          id: string;
          name: string;
          sort: number;
          store_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          description?: string | null;
          id?: string;
          name: string;
          sort?: number;
          store_id: string;
        };
        Update: {
          created_at?: string;
          description?: string | null;
          id?: string;
          name?: string;
          sort?: number;
          store_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "categories_store_id_fkey";
            columns: ["store_id"];
            isOneToOne: false;
            referencedRelation: "stores";
            referencedColumns: ["id"];
          },
        ];
      };
      customers: {
        Row: {
          address: string | null;
          address_lat: number | null;
          address_lng: number | null;
          address_note: string | null;
          created_at: string;
          fulfillment: Database["public"]["Enums"]["fulfillment"] | null;
          id: string;
          name: string;
          notes: string | null;
          store_id: string;
          updated_at: string;
          wa: string;
        };
        ComputedFields: never;
        Insert: {
          address?: string | null;
          address_lat?: number | null;
          address_lng?: number | null;
          address_note?: string | null;
          created_at?: string;
          fulfillment?: Database["public"]["Enums"]["fulfillment"] | null;
          id?: string;
          name: string;
          notes?: string | null;
          store_id: string;
          updated_at?: string;
          wa: string;
        };
        Update: {
          address?: string | null;
          address_lat?: number | null;
          address_lng?: number | null;
          address_note?: string | null;
          created_at?: string;
          fulfillment?: Database["public"]["Enums"]["fulfillment"] | null;
          id?: string;
          name?: string;
          notes?: string | null;
          store_id?: string;
          updated_at?: string;
          wa?: string;
        };
        Relationships: [
          {
            foreignKeyName: "customers_store_id_fkey";
            columns: ["store_id"];
            isOneToOne: false;
            referencedRelation: "stores";
            referencedColumns: ["id"];
          },
        ];
      };
      order_items: {
        Row: {
          addons: NonNullable<Json>;
          hpp: number | null;
          id: string;
          order_id: string;
          po_item_id: string;
          price: number;
          product_name: string;
          qty: number;
        };
        ComputedFields: never;
        Insert: {
          addons?: NonNullable<Json>;
          hpp?: number | null;
          id?: string;
          order_id: string;
          po_item_id: string;
          price: number;
          product_name: string;
          qty: number;
        };
        Update: {
          addons?: NonNullable<Json>;
          hpp?: number | null;
          id?: string;
          order_id?: string;
          po_item_id?: string;
          price?: number;
          product_name?: string;
          qty?: number;
        };
        Relationships: [
          {
            foreignKeyName: "order_items_order_id_fkey";
            columns: ["order_id"];
            isOneToOne: false;
            referencedRelation: "orders";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "order_items_po_item_id_fkey";
            columns: ["po_item_id"];
            isOneToOne: false;
            referencedRelation: "po_items";
            referencedColumns: ["id"];
          },
        ];
      };
      orders: {
        Row: {
          access_token: string;
          address: string | null;
          address_lat: number | null;
          address_lng: number | null;
          address_note: string | null;
          code: string;
          created_at: string;
          customer_name: string;
          customer_wa: string;
          delivery_date: string;
          discount: number;
          fulfillment: Database["public"]["Enums"]["fulfillment"];
          id: string;
          idempotency_key: string | null;
          internal_note: string | null;
          notes: string | null;
          paid_amount: number;
          payment_method: Database["public"]["Enums"]["payment_method"] | null;
          payment_status: Database["public"]["Enums"]["payment_status"];
          pre_order_id: string;
          shipping_fee: number | null;
          source: Database["public"]["Enums"]["order_source"];
          status: Database["public"]["Enums"]["order_status"];
          store_id: string;
          subtotal: number;
          time_note: string | null;
          total: number | null;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          access_token?: string;
          address?: string | null;
          address_lat?: number | null;
          address_lng?: number | null;
          address_note?: string | null;
          code?: string;
          created_at?: string;
          customer_name: string;
          customer_wa: string;
          delivery_date: string;
          discount?: number;
          fulfillment: Database["public"]["Enums"]["fulfillment"];
          id?: string;
          idempotency_key?: string | null;
          internal_note?: string | null;
          notes?: string | null;
          paid_amount?: number;
          payment_method?: Database["public"]["Enums"]["payment_method"] | null;
          payment_status?: Database["public"]["Enums"]["payment_status"];
          pre_order_id: string;
          shipping_fee?: number | null;
          source?: Database["public"]["Enums"]["order_source"];
          status?: Database["public"]["Enums"]["order_status"];
          store_id: string;
          subtotal?: number;
          time_note?: string | null;
          total?: never;
          updated_at?: string;
        };
        Update: {
          access_token?: string;
          address?: string | null;
          address_lat?: number | null;
          address_lng?: number | null;
          address_note?: string | null;
          code?: string;
          created_at?: string;
          customer_name?: string;
          customer_wa?: string;
          delivery_date?: string;
          discount?: number;
          fulfillment?: Database["public"]["Enums"]["fulfillment"];
          id?: string;
          idempotency_key?: string | null;
          internal_note?: string | null;
          notes?: string | null;
          paid_amount?: number;
          payment_method?: Database["public"]["Enums"]["payment_method"] | null;
          payment_status?: Database["public"]["Enums"]["payment_status"];
          pre_order_id?: string;
          shipping_fee?: number | null;
          source?: Database["public"]["Enums"]["order_source"];
          status?: Database["public"]["Enums"]["order_status"];
          store_id?: string;
          subtotal?: number;
          time_note?: string | null;
          total?: never;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "orders_pre_order_id_store_id_fkey";
            columns: ["pre_order_id", "store_id"];
            isOneToOne: false;
            referencedRelation: "pre_orders";
            referencedColumns: ["id", "store_id"];
          },
          {
            foreignKeyName: "orders_store_id_fkey";
            columns: ["store_id"];
            isOneToOne: false;
            referencedRelation: "stores";
            referencedColumns: ["id"];
          },
        ];
      };
      po_item_costs: {
        Row: {
          hpp: number;
          po_item_id: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          hpp: number;
          po_item_id: string;
          updated_at?: string;
        };
        Update: {
          hpp?: number;
          po_item_id?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "po_item_costs_po_item_id_fkey";
            columns: ["po_item_id"];
            isOneToOne: true;
            referencedRelation: "po_items";
            referencedColumns: ["id"];
          },
        ];
      };
      po_items: {
        Row: {
          id: string;
          pre_order_id: string;
          price: number;
          product_id: string;
          quota: number | null;
          sort: number;
        };
        ComputedFields: never;
        Insert: {
          id?: string;
          pre_order_id: string;
          price: number;
          product_id: string;
          quota?: number | null;
          sort?: number;
        };
        Update: {
          id?: string;
          pre_order_id?: string;
          price?: number;
          product_id?: string;
          quota?: number | null;
          sort?: number;
        };
        Relationships: [
          {
            foreignKeyName: "po_items_pre_order_id_fkey";
            columns: ["pre_order_id"];
            isOneToOne: false;
            referencedRelation: "pre_orders";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "po_items_product_id_fkey";
            columns: ["product_id"];
            isOneToOne: false;
            referencedRelation: "products";
            referencedColumns: ["id"];
          },
        ];
      };
      pre_orders: {
        Row: {
          allow_delivery: boolean;
          allow_pickup: boolean;
          banner_path: string | null;
          closes_at: string;
          created_at: string;
          delivery_date: string;
          delivery_dates: string[];
          description: string | null;
          id: string;
          pickup_address: string | null;
          pickup_lat: number | null;
          pickup_lng: number | null;
          pickup_maps_url: string | null;
          pickup_time_note: string | null;
          shipping_flat_fee: number;
          shipping_mode: Database["public"]["Enums"]["shipping_mode"];
          status: Database["public"]["Enums"]["po_status"];
          store_id: string;
          title: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          allow_delivery?: boolean;
          allow_pickup?: boolean;
          banner_path?: string | null;
          closes_at: string;
          created_at?: string;
          delivery_date: string;
          delivery_dates?: string[];
          description?: string | null;
          id?: string;
          pickup_address?: string | null;
          pickup_lat?: number | null;
          pickup_lng?: number | null;
          pickup_maps_url?: string | null;
          pickup_time_note?: string | null;
          shipping_flat_fee?: number;
          shipping_mode?: Database["public"]["Enums"]["shipping_mode"];
          status?: Database["public"]["Enums"]["po_status"];
          store_id: string;
          title: string;
          updated_at?: string;
        };
        Update: {
          allow_delivery?: boolean;
          allow_pickup?: boolean;
          banner_path?: string | null;
          closes_at?: string;
          created_at?: string;
          delivery_date?: string;
          delivery_dates?: string[];
          description?: string | null;
          id?: string;
          pickup_address?: string | null;
          pickup_lat?: number | null;
          pickup_lng?: number | null;
          pickup_maps_url?: string | null;
          pickup_time_note?: string | null;
          shipping_flat_fee?: number;
          shipping_mode?: Database["public"]["Enums"]["shipping_mode"];
          status?: Database["public"]["Enums"]["po_status"];
          store_id?: string;
          title?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "pre_orders_store_id_fkey";
            columns: ["store_id"];
            isOneToOne: false;
            referencedRelation: "stores";
            referencedColumns: ["id"];
          },
        ];
      };
      product_addons: {
        Row: {
          addon_id: string;
          product_id: string;
        };
        ComputedFields: never;
        Insert: {
          addon_id: string;
          product_id: string;
        };
        Update: {
          addon_id?: string;
          product_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "product_addons_addon_id_fkey";
            columns: ["addon_id"];
            isOneToOne: false;
            referencedRelation: "addons";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "product_addons_product_id_fkey";
            columns: ["product_id"];
            isOneToOne: false;
            referencedRelation: "products";
            referencedColumns: ["id"];
          },
        ];
      };
      product_costs: {
        Row: {
          hpp: number;
          product_id: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          hpp: number;
          product_id: string;
          updated_at?: string;
        };
        Update: {
          hpp?: number;
          product_id?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "product_costs_product_id_fkey";
            columns: ["product_id"];
            isOneToOne: true;
            referencedRelation: "products";
            referencedColumns: ["id"];
          },
        ];
      };
      products: {
        Row: {
          base_price: number;
          category_id: string | null;
          created_at: string;
          description: string | null;
          id: string;
          is_active: boolean;
          name: string;
          parent_id: string | null;
          photo_path: string | null;
          sort: number;
          store_id: string;
          updated_at: string;
          variant_label: string | null;
          variant_name: string | null;
        };
        ComputedFields: never;
        Insert: {
          base_price: number;
          category_id?: string | null;
          created_at?: string;
          description?: string | null;
          id?: string;
          is_active?: boolean;
          name: string;
          parent_id?: string | null;
          photo_path?: string | null;
          sort?: number;
          store_id: string;
          updated_at?: string;
          variant_label?: string | null;
          variant_name?: string | null;
        };
        Update: {
          base_price?: number;
          category_id?: string | null;
          created_at?: string;
          description?: string | null;
          id?: string;
          is_active?: boolean;
          name?: string;
          parent_id?: string | null;
          photo_path?: string | null;
          sort?: number;
          store_id?: string;
          updated_at?: string;
          variant_label?: string | null;
          variant_name?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "products_category_id_fkey";
            columns: ["category_id"];
            isOneToOne: false;
            referencedRelation: "categories";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "products_parent_id_fkey";
            columns: ["parent_id"];
            isOneToOne: false;
            referencedRelation: "products";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "products_store_id_fkey";
            columns: ["store_id"];
            isOneToOne: false;
            referencedRelation: "stores";
            referencedColumns: ["id"];
          },
        ];
      };
      push_subscriptions: {
        Row: {
          auth: string;
          created_at: string;
          device_label: string;
          endpoint: string;
          id: string;
          p256dh: string;
          store_id: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          auth: string;
          created_at?: string;
          device_label?: string;
          endpoint: string;
          id?: string;
          p256dh: string;
          store_id: string;
          user_id: string;
        };
        Update: {
          auth?: string;
          created_at?: string;
          device_label?: string;
          endpoint?: string;
          id?: string;
          p256dh?: string;
          store_id?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "push_subscriptions_store_id_fkey";
            columns: ["store_id"];
            isOneToOne: false;
            referencedRelation: "stores";
            referencedColumns: ["id"];
          },
        ];
      };
      stores: {
        Row: {
          created_at: string;
          description: string | null;
          id: string;
          logo_path: string | null;
          name: string;
          onboarded_at: string | null;
          owner_id: string;
          payment_info: string | null;
          payment_qris_path: string | null;
          payment_qris_payload: string | null;
          pickup_address: string | null;
          pickup_lat: number | null;
          pickup_lng: number | null;
          pickup_maps_url: string | null;
          plan: Database["public"]["Enums"]["store_plan"];
          slug: string;
          theme_key: string;
          timezone: string;
          updated_at: string;
          wa_number: string | null;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          description?: string | null;
          id?: string;
          logo_path?: string | null;
          name: string;
          onboarded_at?: string | null;
          owner_id: string;
          payment_info?: string | null;
          payment_qris_path?: string | null;
          payment_qris_payload?: string | null;
          pickup_address?: string | null;
          pickup_lat?: number | null;
          pickup_lng?: number | null;
          pickup_maps_url?: string | null;
          plan?: Database["public"]["Enums"]["store_plan"];
          slug: string;
          theme_key?: string;
          timezone?: string;
          updated_at?: string;
          wa_number?: string | null;
        };
        Update: {
          created_at?: string;
          description?: string | null;
          id?: string;
          logo_path?: string | null;
          name?: string;
          onboarded_at?: string | null;
          owner_id?: string;
          payment_info?: string | null;
          payment_qris_path?: string | null;
          payment_qris_payload?: string | null;
          pickup_address?: string | null;
          pickup_lat?: number | null;
          pickup_lng?: number | null;
          pickup_maps_url?: string | null;
          plan?: Database["public"]["Enums"]["store_plan"];
          slug?: string;
          theme_key?: string;
          timezone?: string;
          updated_at?: string;
          wa_number?: string | null;
        };
        Relationships: [];
      };
    };
    Views: {
      customer_summaries: {
        Row: {
          address: string | null;
          address_lat: number | null;
          address_lng: number | null;
          address_note: string | null;
          created_at: string | null;
          fulfillment: Database["public"]["Enums"]["fulfillment"] | null;
          id: string | null;
          last_order_at: string | null;
          name: string | null;
          notes: string | null;
          order_count: number | null;
          store_id: string | null;
          updated_at: string | null;
          wa: string | null;
        };
        ComputedFields: never;
        Relationships: [
          {
            foreignKeyName: "customers_store_id_fkey";
            columns: ["store_id"];
            isOneToOne: false;
            referencedRelation: "stores";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Functions: {
      addons_price: { Args: { p_addons: Json }; Returns: number };
      create_manual_order: {
        Args: { p_items: Json; p_order: Json };
        Returns: Json;
      };
      create_order: {
        Args: {
          p_address: string;
          p_address_lat?: number;
          p_address_lng?: number;
          p_address_note: string;
          p_customer_name: string;
          p_customer_wa: string;
          p_delivery_date?: string;
          p_fulfillment: Database["public"]["Enums"]["fulfillment"];
          p_idempotency_key: string;
          p_items: Json;
          p_notes: string;
          p_pre_order_id: string;
          p_time_note: string;
        };
        Returns: Json;
      };
      ensure_store: { Args: { p_name: string }; Returns: string };
      order_lines: {
        Args: { p_items: Json };
        Returns: {
          addon_ids: string[];
          po_item_id: string;
          qty: number;
        }[];
      };
      owns_store: { Args: { p_store_id: string }; Returns: boolean };
      owns_store_folder: { Args: { p_name: string }; Returns: boolean };
      po_item_usage: {
        Args: { p_pre_order_id: string };
        Returns: {
          po_item_id: string;
          used: number;
        }[];
      };
      replace_order_items: {
        Args: { p_items: Json; p_order_id: string };
        Returns: undefined;
      };
      save_po_items: {
        Args: { p_items: Json; p_pre_order_id: string };
        Returns: undefined;
      };
      save_product_group: {
        Args: { p_group: Json; p_product_id: string; p_variants: Json };
        Returns: string;
      };
      valid_point: { Args: { lat: number; lng: number }; Returns: boolean };
    };
    Enums: {
      fulfillment: "pickup" | "delivery";
      order_source: "link" | "manual";
      order_status:
        | "baru"
        | "dikonfirmasi"
        | "diproses"
        | "siap"
        | "dikirim"
        | "selesai"
        | "batal";
      payment_method: "transfer" | "qris" | "cod" | "tunai";
      payment_status: "belum_bayar" | "dp" | "lunas";
      po_status: "draft" | "open" | "closed";
      shipping_mode: "flat" | "dinamis";
      store_plan: "gratis" | "pro";
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">;

type DefaultSchema = DatabaseWithoutInternals[Extract<
  keyof Database,
  "public"
>];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    keyof DefaultSchema["Enums"] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {
      fulfillment: ["pickup", "delivery"],
      order_source: ["link", "manual"],
      order_status: [
        "baru",
        "dikonfirmasi",
        "diproses",
        "siap",
        "dikirim",
        "selesai",
        "batal",
      ],
      payment_method: ["transfer", "qris", "cod", "tunai"],
      payment_status: ["belum_bayar", "dp", "lunas"],
      po_status: ["draft", "open", "closed"],
      shipping_mode: ["flat", "dinamis"],
      store_plan: ["gratis", "pro"],
    },
  },
} as const;
