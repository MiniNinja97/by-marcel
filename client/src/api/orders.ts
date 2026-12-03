import type { Order, CartItem, Customer, OrderStatus } from "../types";

const ORDERS_API = "https://www.bymarcel.se/Server/api/orders.php";

export async function getOrders(): Promise<Order[]> {
  const response = await fetch(ORDERS_API, {
    credentials: "include",
  });

  if (!response.ok) {
    throw new Error("Kunde inte hämta ordrar");
  }

  const data = await response.json();

  return data;
}

interface CreateOrderResponse {
  success: boolean;
  message: string;
  order_id: string;
  customer_id: string;
  checkout_url: string;
}

export async function uploadOrderImage(file: File): Promise<string> {
  const formData = new FormData();
  formData.append("image", file);

  const response = await fetch(
    "https://www.bymarcel.se/Server/api/upload-order-image.php",
    {
      method: "POST",
      body: formData,
    },
  );

  const data = await response.json();

  if (!response.ok || !data.success || !data.image_url) {
    throw new Error(data.message ?? "Kunde inte ladda upp bilden.");
  }

  return data.image_url;
}

export async function createOrder(
  customer: Omit<Customer, "id">,
  items: CartItem[],
  discountCode: string | null,
  giftCardCode: string | null,
  language: "sv" | "en",
  // customerNotes: string,
): Promise<CreateOrderResponse> {
  const orderItems = await Promise.all(
    items.map(async (item) => {
      const customPhoto = item.custom_sketch ?? item.custom_photo;

      const customPhotoUrl = customPhoto
        ? await uploadOrderImage(customPhoto)
        : null;

      const customPhotoUrls = item.custom_photos?.length
        ? await Promise.all(
            item.custom_photos.map((file) => uploadOrderImage(file)),
          )
        : [];

      return {
        product_id: item.product.id,
        product_name: item.product.name,

        variant_id: item.variant_id,

        supplier_id: item.supplier_id,

        quantity: item.quantity,
        unit_price: item.unit_price,

        weight: item.product.weight,

        selected_size: item.selected_size,
        selected_shape: item.selected_shape,
        selected_color: item.selected_color?.name,
        selected_font: item.selected_font,

        selected_background_color: item.selected_background_color
          ? {
              id: item.selected_background_color.id,
              name: item.selected_background_color.name,
              ral_code: item.selected_background_color.ral_code,
              supplier_code: item.selected_background_color.background_code,
              price: item.selected_background_color.background_price,
            }
          : null,

        selected_print_color: item.selected_print_color
          ? {
              id: item.selected_print_color.id,
              name: item.selected_print_color.name,
              ral_code: item.selected_print_color.ral_code,
              supplier_code: item.selected_print_color.print_code,
              price: item.selected_print_color.print_price,
            }
          : null,

        selected_options: item.selected_options,

        custom_text: item.custom_text,
        custom_texts: item.custom_texts,
        additional_requests: item.additional_requests?.trim() || null,
        custom_photo_url: customPhotoUrl,
        custom_photo_urls: customPhotoUrls,
      };
    }),
  );

  console.log("ORDER ITEMS:", JSON.stringify(orderItems, null, 2));

  const isTestEnvironment =
    window.location.hostname === "test.bymarcel.se" ||
    window.location.hostname === "localhost" ||
    window.location.hostname === "127.0.0.1";

  const createOrderUrl = isTestEnvironment
    ? "https://www.bymarcel.se/Server/api/create-order-test.php"
    : "https://www.bymarcel.se/Server/api/create-order-live.php";

  const response = await fetch(createOrderUrl, {
    method: "POST",

    headers: {
      "Content-Type": "application/json",
    },

    body: JSON.stringify({
      customer,
      items: orderItems,
      discount_code: discountCode,
      gift_card_code: giftCardCode,
      language,
      // customer_notes: customerNotes,
      site_origin: window.location.origin,
    }),
  });

  const data = await response.json();

  if (!response.ok) {
    console.error("CREATE ORDER ERROR:", data);

    throw new Error(data.error ?? data.message ?? "Kunde inte skapa order");
  }

  return data;
}

export async function updateOrderStatus(
  id: string,
  status: OrderStatus,
): Promise<void> {
  const response = await fetch(
    "https://www.bymarcel.se/Server/api/update-order.php",
    {
      method: "POST",

      credentials: "include",

      headers: {
        "Content-Type": "application/json",
      },

      body: JSON.stringify({
        id,
        status,
      }),
    },
  );

  if (!response.ok) {
    const errorText = await response.text();

    console.error("HTTP-status:", response.status);
    console.error("Svar från PHP:", errorText);

    throw new Error("Kunde inte uppdatera orderstatus");
  }
}
export async function getCustomerImage(imageUrl: string): Promise<string> {
  const filename = imageUrl.split("/").pop();

  if (!filename) {
    throw new Error("Ogiltig bildsökväg");
  }

  const response = await fetch(
    `https://www.bymarcel.se/Server/api/customer-image.php?file=${encodeURIComponent(filename)}`,
    {
      credentials: "include",
    },
  );

  if (!response.ok) {
    throw new Error("Kunde inte hämta kundbilden");
  }

  const blob = await response.blob();

  return URL.createObjectURL(blob);
}

export async function resendOrderEmail(orderId: string): Promise<void> {
  const response = await fetch(
    "https://www.bymarcel.se/Server/api/resend-order-email.php",
    {
      method: "POST",
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        order_id: orderId,
      }),
    },
  );

  const data = await response.json();

  if (!response.ok || !data.success) {
    throw new Error(data.message ?? "Kunde inte skicka ordermejlet");
  }
}
