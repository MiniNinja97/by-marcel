export type FontOption = "" | "" | "";

export const FONT_OPTIONS: FontOption[] = ["", "", ""];

export interface Product {
  id: string;
  supplier_id?: string;
  name: string;
  name_en?: string;

  slug: string;

  description: string;
  description_en?: string;

  material: string;
  material_en?: string;
  type: ProductType;
  base_price: number;
  
images: string[];

// Fast storlek och form från databasen
size?: string | null;
shape?: "square" | "rectangle" | "oval" | null;

// Äldre fält som vi behåller tills vidare
sizes?: string[];
shapes?: string[];
colors?: ProductColor[];
  // Alternativ som hämtas från databasen
  options?: ProductOption[];

  // Leverantörsvarianter
  variants?: ProductVariant[];

  text_fields?: ProductTextField[];
  upload_fields?: ProductUploadField[];

  allows_custom_photo: boolean;
  allows_custom_text: boolean;
  allows_font_selection: boolean;
  is_seasonal: boolean;
  weight: number;
  created_at: string;

  is_hidden: boolean;
  is_out_of_stock: boolean;
  is_featured: boolean;

  quantity_prices?: {
  min_quantity: number;
  max_quantity: number | null;
  unit_price: number;
}[];
}

export interface ProductColor {
  id: number;
  ral_code: string;
  name: string;
  rgb: string;
  hex: string;
  category: "Basis" | "Plus" | "Exklusiv";

  background_code: string;
  background_price: number;

  print_code: string;
  print_price: number;

  name_en?: string;
}

/*
    Ett alternativ på produktsidan.

    Exempel:
    option_name: "size"
    display_name: "Storlek"
*/
export interface ProductOption {
  id: number;
  option_name: string;
  display_name: string;
  display_name_en?: string;
  sort_order: number;
  values: ProductOptionChoice[];
}

/*
    Ett möjligt värde för ett alternativ.

    Exempel:
    value: "33 x 8 cm"
    display_value: "33 x 8 cm"
*/
export interface ProductOptionChoice {
  value: string;
  display_value: string;
  display_value_en?: string;
  sort_order: number;
}

export interface CartItem {
  cart_item_id?: string;
  product: Product;
  quantity: number;
  selected_size?: string;
  selected_shape?: string;
  selected_color?: ProductColor;
  selected_font?: FontOption;
  custom_photo?: File;
custom_photos?: File[];
custom_sketch?: File;
  custom_text?: string;
  custom_texts?: Record<string, string>;
  unit_price: number;
  total_price: number;
  selected_options?: Record<string, ProductOptionValue>;
  variant_id?: string;
  supplier_id?: string;

  additional_requests?: string;

  selected_background_color?: ProductColor;
  selected_print_color?: ProductColor;
}

export interface Cart {
  items: CartItem[];
  total_price: number;
}

export interface Customer {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  phone_number?: string;
  address?: string;
  city?: string;
  state?: string;
  zip_code?: string;
  country?: string;
}

export interface Order {
  id: string;
  order_number: string | null;
  customer: Customer;
  items: OrderItem[];
  subtotal: number;
  shipping: number;
  total_weight: number;
  total_price: number;
  status: OrderStatus;
  stripe_payment_id?: string;
  customer_notes: string | null;
  created_at: string;
  order_email_status: "pending" | "sending" | "sent";
order_email_sent_at: string | null;
order_email_started_at: string | null;
}

export interface OrderItem {
  id: string;

  order_id: string;

  product_id: string;

  product_name: string;

  supplier_id?: string;

  quantity: number;

  unit_price: number;

  weight: number;

  selected_size?: string;

  selected_shape?: string;

  selected_color?: ProductColor;

  selected_background_color?: OrderColor;
  selected_print_color?: OrderColor;

  selected_font?: FontOption;

 custom_photo_url?: string | null;
custom_photo_urls?: string[];


custom_text?: string;

  selected_options?: Record<string, ProductOptionValue>;

  custom_texts?: Record<string, string>;
  additional_requests?: string | null;

  gift_cards?: GiftCard[];
}

export interface GiftCard {
  code: string;
  initial_amount: number;
  remaining_balance: number;
  status: "pending" | "active" | "used" | "cancelled";
} 

export interface OrderColor {
  name: string;
  ral_code: string;
  supplier_code: string;
  price: number;
}

export type OrderStatus =
  | "pending"
  | "processing"
  | "shipped"
  | "delivered"
  | "cancelled";

export type ProductType = "EC" | "ES" | "OWN" | "gift_card" | "KT";

/*
    Typen för ett värde inne i variantens options.

    Exempel:
    {
        size: "33 x 8 cm",
        frame: true
    }
*/
export type ProductOptionValue = string | number | boolean;

export interface ProductVariant {
  id: string;
  supplier_id?: string | null;
  options: Record<string, ProductOptionValue>;
  price: number;
  weight?: number;
  images?: string[];

  option_prices?: Record<string, Record<string, number>>;
}

export interface ProductTextField {
  id: number;
  field_name: string;

  display_name: string;
  display_name_en?: string;

  placeholder?: string;
  placeholder_en?: string;

  max_length: number;
  sort_order: number;
}

export interface ProductUploadField {
  id: number;
  field_name: string;

  display_name: string;
  display_name_en?: string;

  max_files: number;
  allowed_extensions: string;
  sort_order: number;
}
