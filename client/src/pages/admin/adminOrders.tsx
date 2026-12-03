import { useEffect, useState } from "react";
import {
  getOrders,
  updateOrderStatus,
  resendOrderEmail,
} from "../../api/orders";
import AdminCustomerImage from "./adminCustomerImage";
import type { Order, OrderStatus } from "../../types";

type SortOption = "az" | "datum";

const statusLabels: Partial<Record<OrderStatus, string>> = {
  processing: "Pågående",
  delivered: "Klar",
  cancelled: "Avbruten",
};

export default function AdminOrders() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [sendingEmailOrderId, setSendingEmailOrderId] = useState<string | null>(
    null,
  );

  const [emailError, setEmailError] = useState("");

  const [activeFilter, setActiveFilter] = useState<OrderStatus | "alla">(
    "alla",
  );

  const [activeSort, setActiveSort] = useState<SortOption>("datum");

  const [search, setSearch] = useState("");

  // Hämta riktiga ordrar från databasen
  useEffect(() => {
    async function loadOrders() {
      try {
        const data = await getOrders();

        console.log(
          "KUNDBILDER:",
          data.map((order) => ({
            orderId: order.id,
            images: order.items.map((item) => ({
              custom_photo_url: item.custom_photo_url,
              custom_photo_urls: item.custom_photo_urls,
            })),
          })),
        );

        setOrders(data);
      } catch (error) {
        console.error(error);
        setError("Kunde inte hämta ordrar");
      } finally {
        setLoading(false);
      }
    }

    loadOrders();
  }, []);

  // Filtrering + sökning + sortering
  const filtered = [...orders]
    .filter((order) =>
      activeFilter === "alla" ? true : order.status === activeFilter,
    )
    .filter((order) => {
      const searchTerm = search.trim().toLowerCase();

      return (
        order.id.toLowerCase().includes(searchTerm) ||
        (order.order_number ?? "").toLowerCase().includes(searchTerm)
      );
    })
    .sort((a, b) => {
      if (activeSort === "az") {
        return a.customer.last_name.localeCompare(b.customer.last_name);
      }

      if (activeSort === "datum") {
        return (
          new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
        );
      }

      return 0;
    });

  if (loading) {
    return <p>Laddar ordrar...</p>;
  }

  if (error) {
    return <p>{error}</p>;
  }

  const handleStatusChange = async (
    orderId: string,
    newStatus: OrderStatus,
  ) => {
    try {
      await updateOrderStatus(orderId, newStatus);

      setOrders((currentOrders) =>
        currentOrders.map((order) =>
          order.id === orderId
            ? {
                ...order,
                status: newStatus,
              }
            : order,
        ),
      );
    } catch (error) {
      console.error(error);
      alert("Kunde inte ändra orderstatus");
    }
  };

  const handleResendOrderEmail = async (orderId: string) => {
    if (sendingEmailOrderId !== null) return;

    setSendingEmailOrderId(orderId);
    setEmailError("");

    try {
      await resendOrderEmail(orderId);

      const updatedOrders = await getOrders();
      setOrders(updatedOrders);
    } catch (error) {
      console.error(error);

      setEmailError(
        error instanceof Error
          ? error.message
          : "Kunde inte skicka ordermejlet",
      );

      // Hämta aktuell status även om anropet misslyckades.
      try {
        const updatedOrders = await getOrders();
        setOrders(updatedOrders);
      } catch (refreshError) {
        console.error(refreshError);
      }
    } finally {
      setSendingEmailOrderId(null);
    }
  };

  return (
    <div className="admin-orders">
      {/* Statusfilter */}
      <div className="admin-filter-row">
        {(["alla", "processing", "delivered", "cancelled"] as const).map(
          (filter) => (
            <button
              key={filter}
              className={`admin-filter-btn ${
                activeFilter === filter ? "active" : ""
              }`}
              onClick={() => setActiveFilter(filter)}
            >
              {filter === "alla" ? "Alla" : statusLabels[filter]}
            </button>
          ),
        )}
      </div>

      {/* Rubrik + sortering + sökning */}
      <div className="admin-table-header">
        <span style={{ flex: 1 }}>
          Ordrar —{" "}
          {activeFilter === "alla" ? "Alla" : statusLabels[activeFilter]}
        </span>

        <div className="admin-sort-row">
          {(["az", "datum"] as SortOption[]).map((sort) => (
            <button
              key={sort}
              className={`admin-sort-btn ${
                activeSort === sort ? "active" : ""
              }`}
              onClick={() => setActiveSort(sort)}
            >
              {sort === "az"
                ? "A - Ö"
                : sort.charAt(0).toUpperCase() + sort.slice(1)}
            </button>
          ))}
        </div>

        <input
          className="admin-search"
          placeholder="Sök ordernummer..."
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
      </div>

      {emailError && (
        <p role="alert" className="admin-order-email-error">
          {emailError}
        </p>
      )}

      {/* Orderlista */}
      <div className="admin-orders-list">
        {filtered.map((order) => (
          <div key={order.id} className="admin-order-row">
            {/* Kund */}
            <div className="order-col-customer">
              <p>
                {order.customer.first_name} {order.customer.last_name}
              </p>

              <p>{order.customer.email}</p>

              {order.customer.address && <p>{order.customer.address}</p>}

              {(order.customer.zip_code || order.customer.city) && (
                <p>
                  {order.customer.zip_code} {order.customer.city}
                </p>
              )}

              {order.customer.phone_number && (
                <p>{order.customer.phone_number}</p>
              )}
            </div>

            {/* Orderinfo */}
            <div className="order-col-order">
              <p>
                <strong>{order.order_number ?? order.id}</strong>
              </p>

              {order.order_number && (
                <p style={{ fontSize: "0.7rem", opacity: 0.6 }}>
                  Internt ID: {order.id}
                </p>
              )}

              <p>{order.created_at}</p>
              <div className="admin-order-email-status">
                {order.order_email_status === "sent" && (
                  <p>✉️ Ordermejl skickat</p>
                )}

                {order.order_email_status === "pending" && (
                  <p>⚠️ Ordermejl ej skickat</p>
                )}

                {order.order_email_status === "sending" && (
                  <p>⏳ Ordermejl – utskick behöver kontrolleras</p>
                )}

                {order.order_email_sent_at && (
                  <p>Skickat: {order.order_email_sent_at}</p>
                )}

                {order.order_email_status === "pending" &&
                  order.status === "processing" && (
                    <button
                      type="button"
                      disabled={sendingEmailOrderId !== null}
                      onClick={() => handleResendOrderEmail(order.id)}
                    >
                      {sendingEmailOrderId === order.id
                        ? "Skickar ordermejl..."
                        : "Skicka ordermejl igen"}
                    </button>
                  )}
              </div>

              <select
                className="admin-status-select"
                value={order.status}
                onChange={(e) =>
                  handleStatusChange(order.id, e.target.value as OrderStatus)
                }
              >
                <option value="processing">Pågående</option>
                <option value="delivered">Klar</option>
                <option value="cancelled">Avbruten</option>
              </select>
            </div>

            {/* Produkter */}
            <div className="order-col-products">
              {order.items.map((item) => (
                <div key={item.id}>
                  <p>
                    <strong>{item.product_name}</strong>
                  </p>

                  <p>Antal: {item.quantity}</p>

                  {item.supplier_id && <p>Leverantör: {item.supplier_id}</p>}

                  {/* Presentkort */}
                  {item.gift_cards &&
                    item.gift_cards.map((giftCard) => (
                      <div key={giftCard.code} className="admin-gift-card">
                        <p>
                          <strong>Presentkortskod: {giftCard.code}</strong>
                        </p>

                        <p>Presentkortsvärde: {giftCard.initial_amount} kr</p>

                        <p>
                          Återstående saldo: {giftCard.remaining_balance} kr
                        </p>

                        <p>Status: {giftCard.status}</p>
                      </div>
                    ))}

                  {/* Bakgrundsfärg */}
                  {item.selected_background_color && (
                    <>
                      <p>
                        Bakgrundsfärg: {item.selected_background_color.name} (
                        {item.selected_background_color.ral_code})
                      </p>

                      <p>
                        Bakgrundskod:{" "}
                        {item.selected_background_color.supplier_code}
                      </p>

                      {item.selected_background_color.price > 0 && (
                        <p>
                          Färgtillägg bakgrund: +
                          {item.selected_background_color.price} kr
                        </p>
                      )}
                    </>
                  )}

                  {/* Tryckfärg */}
                  {item.selected_print_color && (
                    <>
                      <p>
                        Tryckfärg: {item.selected_print_color.name} (
                        {item.selected_print_color.ral_code})
                      </p>

                      <p>Tryckkod: {item.selected_print_color.supplier_code}</p>

                      {item.selected_print_color.price > 0 && (
                        <p>
                          Färgtillägg tryck: +{item.selected_print_color.price}{" "}
                          kr
                        </p>
                      )}
                    </>
                  )}

                  {/* Dynamiska produktval */}
                  {item.selected_options &&
                    Object.entries(item.selected_options).map(
                      ([name, value]) => (
                        <p key={name}>
                          {name}: {String(value)}
                        </p>
                      ),
                    )}

                  {/* Kundens uppladdade bild eller skiss */}
                  {item.custom_photo_url &&
                    (item.product_id.startsWith("KT.UT.") ? (
                      <div>
                        <p>
                          <strong>Skiss:</strong>
                        </p>

                        <AdminCustomerImage
                          imageUrl={item.custom_photo_url}
                          showLabel={false}
                        />
                      </div>
                    ) : (
                      <AdminCustomerImage imageUrl={item.custom_photo_url} />
                    ))}

                  {/* Kundens uppladdade bilder för bildgravyr */}
                  {item.custom_photo_urls &&
                    item.custom_photo_urls.length > 0 && (
                      <div className="admin-engraving-images">
                        {item.custom_photo_urls.map((imageUrl, index) => (
                          <div key={`${imageUrl}-${index}`}>
                            <p>
                              <strong>Bild {index + 1}:</strong>
                            </p>

                            <AdminCustomerImage
                              imageUrl={imageUrl}
                              showLabel={false}
                            />
                          </div>
                        ))}
                      </div>
                    )}

                  {/* Dynamiska textrader */}
                  {item.custom_texts &&
                    Object.entries(item.custom_texts).map(
                      ([name, value]) =>
                        value && (
                          <p key={name}>
                            {name}: {value}
                          </p>
                        ),
                    )}

                  {/* Övriga önskemål för produkten */}
                  {item.additional_requests?.trim() && (
                    <div className="admin-order-notes">
                      <p>
                        <strong>Övriga önskemål:</strong>
                      </p>
                      <p style={{ whiteSpace: "pre-wrap" }}>
                        {item.additional_requests}
                      </p>
                    </div>
                  )}
                </div>
              ))}

              {/* Kundens övriga önskemål */}
              {order.customer_notes?.trim() && (
                <div className="admin-order-notes">
                  <p>
                    <strong>Övriga önskemål från kunden:</strong>
                  </p>
                  <p>{order.customer_notes}</p>
                </div>
              )}
            </div>

            {/* Ordersammanfattning */}
            <div className="order-col-summary">
              <p>Totalt: {order.total_price} kr</p>

              <p>Moms: {Math.round(order.subtotal * 0.25)} kr</p>

              <p>Vikt: {order.total_weight} g</p>

              <p>Frakt: {order.shipping} kr</p>

              <div className="order-tracking">
                <input
                  className="admin-input"
                  placeholder="Spårningsnummer..."
                  style={{
                    fontSize: "0.65rem",
                    padding: "0.4rem 0.75rem",
                  }}
                />
              </div>

              {order.stripe_payment_id && (
                <p className="order-stripe">#{order.stripe_payment_id}</p>
              )}
            </div>
          </div>
        ))}

        {/* Databasen är tom just nu */}
        {filtered.length === 0 && <p>Inga ordrar hittades.</p>}
      </div>
    </div>
  );
}
