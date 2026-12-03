import { useCartStore } from "../../store/useCartStore";
import { NavLink } from "react-router-dom";
import { useLanguage } from "../../context/languageContext";
import { getShipping } from "../../api/shipping";
// import {
//   validateDiscountCode,
//   type ValidatedDiscount,
// } from "../../api/discounts";
import "./cart.css";
import { useEffect, useState } from "react";

import CartCustomerImages from "./CartCustomerImages";

export default function Cart() {
  const {
    items,
    removeItem,
    updateQuantity,
    getTotalPrice,
    getTotalItems,
    // setDiscountCode: saveDiscountCode,
  } = useCartStore();

  const { language } = useLanguage();

  // const [discountCode, setDiscountCode] = useState("");

  // const [appliedDiscount, setAppliedDiscount] =
  //   useState<ValidatedDiscount | null>(null);

  // const [discountError, setDiscountError] = useState("");

  // const [isCheckingDiscount, setIsCheckingDiscount] = useState(false);

  const [shipping, setShipping] = useState<number | null>(null);

  const [shippingLoading, setShippingLoading] = useState(false);

  const subtotal = getTotalPrice();

  // Priserna i butiken är inklusive 25 % moms.
  // Momsdelen av ett pris inklusive 25 % moms är 20 % av priset.
  const moms = Math.round(subtotal * 0.2);

  // const discountAmount = appliedDiscount?.amount ?? 0;

  const total = subtotal + (shipping ?? 0);

  const formatPrice = (price: number) => {
    const locale = language === "sv" ? "sv-SE" : "en-GB";

    return `${new Intl.NumberFormat(locale).format(price)} SEK`;
  };

  // -----------------------------------------
  // Hämta frakt från backend
  // -----------------------------------------

  useEffect(() => {
    if (items.length === 0) {
      setShipping(null);
      return;
    }

    const shippingItems = items;

    if (shippingItems.length === 0) {
      setShipping(0);
      setShippingLoading(false);
      return;
    }

    const loadShipping = async () => {
      try {
        setShippingLoading(true);

        const result = await getShipping(
          "SE",
          shippingItems.map((item) => ({
            product_id: item.product.id,
            variant_id: item.variant_id,
            quantity: item.quantity,
          })),
        );

        setShipping(result.shipping);
      } catch (error) {
        console.error(error);
        setShipping(null);
      } finally {
        setShippingLoading(false);
      }
    };

    loadShipping();
  }, [items]);

  // -----------------------------------------
  // Lägg till rabattkod
  // -----------------------------------------

  // const applyDiscount = async () => {
  //   if (!discountCode.trim()) {
  //     setDiscountError(
  //       language === "sv" ? "Ange en rabattkod." : "Enter a discount code.",
  //     );

  //     return;
  //   }

  //   try {
  //     setIsCheckingDiscount(true);
  //     setDiscountError("");

  //     const discount = await validateDiscountCode(discountCode, subtotal);

  //     setDiscountCode(discount.code);
  //     saveDiscountCode(discount.code);

  //     setAppliedDiscount(discount);
  //   } catch (error) {
  //     setAppliedDiscount(null);

  //     setDiscountError(
  //       error instanceof Error
  //         ? error.message
  //         : language === "sv"
  //           ? "Rabattkoden är inte giltig."
  //           : "The discount code is not valid.",
  //     );
  //   } finally {
  //     setIsCheckingDiscount(false);
  //   }
  // };

  // -----------------------------------------
  // Ta bort rabattkod
  // -----------------------------------------

  // const removeDiscount = () => {
  //   setAppliedDiscount(null);
  //   setDiscountCode("");
  //   setDiscountError("");
  //   saveDiscountCode(null);
  // };

  // -----------------------------------------
  // Kontrollera rabatt igen om summan ändras
  // -----------------------------------------

  // useEffect(() => {
  //   if (!appliedDiscount) return;

  //   const revalidateDiscount = async () => {
  //     try {
  //       const discount = await validateDiscountCode(
  //         appliedDiscount.code,
  //         subtotal,
  //       );

  //       setAppliedDiscount(discount);
  //       setDiscountError("");
  //     } catch (error) {
  //       setAppliedDiscount(null);

  //       setDiscountError(
  //         error instanceof Error
  //           ? error.message
  //           : language === "sv"
  //             ? "Rabattkoden är inte längre giltig."
  //             : "The discount code is no longer valid.",
  //       );
  //     }
  //   };

  //   revalidateDiscount();
  // }, [subtotal]);

  // -----------------------------------------
  // Tom kundkorg
  // -----------------------------------------

  if (items.length === 0) {
    return (
      <div className="cart">
        <div className="cart-empty">
          <h1>{language === "sv" ? "Din korg" : "Your cart"}</h1>

          <p>{language === "sv" ? "Din korg är tom" : "Your cart is empty"}</p>

          <NavLink to="/produkter" className="cart-empty-btn">
            {language === "sv"
              ? "Utforska sortimentet"
              : "Explore our products"}
          </NavLink>
        </div>
      </div>
    );
  }

  return (
    <div className="cart">
      <div className="cart-header">
        <h1>{language === "sv" ? "Din Korg" : "Your Cart"}</h1>

        <p>
          {getTotalItems()}{" "}
          {language === "sv"
            ? getTotalItems() === 1
              ? "produkt"
              : "produkter"
            : getTotalItems() === 1
              ? "product"
              : "products"}
        </p>
      </div>

      <div className="cart-layout">
        <div className="cart-items">
          {items.map((item) => {
            const isWoodPortrait = item.product.id.startsWith("KT.UT.");

            const selectedVariant = item.product.variants?.find(
              (variant) => variant.id === item.variant_id,
            );

            const cartImage =
              selectedVariant?.images?.[0] ?? item.product.images[0];

            return (
              <div
                key={item.cart_item_id}
                className="cart-item"
              >
                <div className="cart-item-img">
                  {cartImage ? (
                    <img
                      src={`https://www.bymarcel.se${cartImage}`}
                      alt={item.product.name}
                    />
                  ) : (
                    <div className="cart-item-img-placeholder" />
                  )}
                </div>

                <div className="cart-item-info">
                  <h3>{item.product.name}</h3>

                  {!isWoodPortrait && (
                    <p className="cart-item-specs">
                      {[item.selected_size, item.selected_shape]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                  )}

                  {item.selected_background_color && (
                    <p className="cart-item-text">
                      {language === "sv"
                        ? "Bakgrundsfärg"
                        : "Background colour"}
                      : {item.selected_background_color.name} (
                      {item.selected_background_color.ral_code})
                    </p>
                  )}

                  {/* Visa produktval för KT och bildgravyr */}
                  {(item.product.type === "KT" ||
                    item.product.id === "LFG.TRA" ||
                    item.product.id === "LFG.DEK") &&
                    Object.entries(item.selected_options ?? {}).map(
                      ([optionName, optionValue]) => {
                        const option = item.product.options?.find(
                          (option) => option.option_name === optionName,
                        );

                        const selectedValue = option?.values.find(
                          (value) =>
                            String(value.value) === String(optionValue),
                        );

                        return (
                          <p className="cart-item-text" key={optionName}>
                            {language === "sv"
                              ? (option?.display_name ?? optionName)
                              : option?.display_name_en ||
                                option?.display_name ||
                                optionName}
                            :{" "}
                            {language === "sv"
                              ? (selectedValue?.display_value ??
                                String(optionValue))
                              : selectedValue?.display_value_en ||
                                selectedValue?.display_value ||
                                String(optionValue)}
                          </p>
                        );
                      },
                    )}

                  {item.selected_print_color && (
                    <p className="cart-item-text">
                      {language === "sv" ? "Tryckfärg" : "Print colour"}:{" "}
                      {item.selected_print_color.name} (
                      {item.selected_print_color.ral_code})
                    </p>
                  )}

                  {item.custom_texts &&
                    Object.entries(item.custom_texts).map(
                      ([fieldName, text]) => {
                        if (!text) return null;

                        const textField = item.product.text_fields?.find(
                          (field) => field.field_name === fieldName,
                        );

                        return (
                          <p className="cart-item-text" key={fieldName}>
                            {textField?.display_name ?? fieldName}: {text}
                          </p>
                        );
                      },
                    )}
                  {/* Övriga önskemål */}
                  {item.additional_requests?.trim() && (
                    <p className="cart-item-text cart-item-additional-requests">
                      <strong>
                        {language === "sv"
                          ? "Övriga önskemål:"
                          : "Additional requests:"}
                      </strong>{" "}
                      {item.additional_requests}
                    </p>
                  )}

                  {/* KT: Visa uppladdad fil för Egen design */}
                  {item.product.type === "KT" &&
                    item.selected_options?.motiv === "22" &&
                    item.custom_photo && (
                      <p className="cart-item-text">
                        {language === "sv" ? "Bifogad fil" : "Attached file"}:{" "}
                        {item.custom_photo.name}
                      </p>
                    )}
                  {/* Visa uppladdade bilder för bildgravyr och träporträtt */}
                  {(isWoodPortrait ||
                    item.product.id === "LFG.TRA" ||
                    item.product.id === "LFG.DEK") &&
                    item.custom_photos &&
                    item.custom_photos.length > 0 && (
                      <div className="cart-item-customer-photos">
                        <p className="cart-item-text">
                          {language === "sv"
                            ? "Uppladdade bilder:"
                            : "Uploaded images:"}
                        </p>

                        <CartCustomerImages files={item.custom_photos} />
                      </div>
                    )}

                  {/* Visa uppladdad skiss för träporträtt */}
                  {isWoodPortrait && item.custom_sketch && (
                    <div className="cart-item-customer-photos">
                      <p className="cart-item-text">
                        {language === "sv"
                          ? "Uppladdad skiss:"
                          : "Uploaded sketch:"}
                      </p>

                      <CartCustomerImages files={[item.custom_sketch]} />
                    </div>
                  )}

                  <div className="cart-item-quantity">
                    {item.product.type === "gift_card" ? (
                      <span>1</span>
                    ) : (
                      <>
                        <button
                          className="quantity-btn"
                          onClick={() =>
                            updateQuantity(item, Math.max(1, item.quantity - 1))
                          }
                        >
                          -
                        </button>

                        <span>{item.quantity}</span>

                        <button
                          className="quantity-btn"
                          onClick={() =>
                            updateQuantity(item, item.quantity + 1)
                          }
                        >
                          +
                        </button>
                      </>
                    )}
                  </div>
                </div>

                <div className="cart-item-right">
                  <p className="cart-item-price">
                    {formatPrice(item.unit_price * item.quantity)}
                  </p>

                  <button
                    className="cart-item-remove"
                    onClick={() => removeItem(item)}
                  >
                    {language === "sv" ? "Ta bort" : "Remove"}
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        <div className="cart-summary">
          <h2>{language === "sv" ? "Orderöversikt" : "Order summary"}</h2>

          <div className="cart-summary-rows">
            <div className="cart-summary-row">
              <span>{language === "sv" ? "Delsumma" : "Subtotal"}</span>

              <span>{formatPrice(subtotal)}</span>
            </div>

            {/* <div className="cart-discount">
              <label htmlFor="discount-code">
                {language === "sv" ? "Rabattkod" : "Discount code"}
              </label>

              <div className="cart-discount-input">
                <input
                  id="discount-code"
                  type="text"
                  value={discountCode}
                  onChange={(event) =>
                    setDiscountCode(event.target.value.toUpperCase())
                  }
                  placeholder={
                    language === "sv" ? "Ange rabattkod" : "Enter discount code"
                  }
                  disabled={appliedDiscount !== null}
                />

                {appliedDiscount ? (
                  <button type="button" onClick={removeDiscount}>
                    {language === "sv" ? "Ta bort" : "Remove"}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={applyDiscount}
                    disabled={isCheckingDiscount}
                  >
                    {isCheckingDiscount
                      ? language === "sv"
                        ? "Kontrollerar..."
                        : "Checking..."
                      : language === "sv"
                        ? "Använd"
                        : "Apply"}
                  </button>
                )}
              </div>

              {discountError && (
                <p className="cart-discount-error">{discountError}</p>
              )}

              {appliedDiscount && (
                <p className="cart-discount-success">
                  {language === "sv"
                    ? `Rabattkoden ${appliedDiscount.code} har lagts till.`
                    : `Discount code ${appliedDiscount.code} has been applied.`}
                </p>
              )}
            </div> */}

            {/* {appliedDiscount && (
              <div className="cart-summary-row">
                <span>
                  {language === "sv"
                    ? `Rabatt (${appliedDiscount.code})`
                    : `Discount (${appliedDiscount.code})`}
                </span>

                <span>-{formatPrice(discountAmount)}</span>
              </div>
            )} */}

            <div className="cart-summary-row">
              <span>{language === "sv" ? "Frakt" : "Shipping"}</span>

              <span>
                {shippingLoading
                  ? language === "sv"
                    ? "Beräknar..."
                    : "Calculating..."
                  : shipping !== null
                    ? formatPrice(shipping)
                    : "-"}
              </span>
            </div>

            <div className="cart-summary-row">
              <span>{language === "sv" ? "Moms (25 %)" : "VAT (25%)"}</span>

              <span>{formatPrice(moms)}</span>
            </div>

            <div className="cart-summary-row total">
              <span>{language === "sv" ? "Totalt" : "Total"}</span>

              <span>{formatPrice(total)}</span>
            </div>
          </div>

          <NavLink to="/payment" className="cart-checkout-btn">
            {language === "sv" ? "Gå till betalning" : "Proceed to checkout"}
          </NavLink>

          <p className="cart-delivery-time">
            {language === "sv"
              ? "Beräknad leveranstid: 3–4 veckor"
              : "Estimated delivery time: 3–4 weeks"}
          </p>
        </div>
      </div>
    </div>
  );
}
