<?php

header("Content-Type: application/json");
header("Access-Control-Allow-Origin: *");

require_once __DIR__ . "/../config/db.php";

$sessionId = $_GET["session_id"] ?? "";

if (!is_string($sessionId) || $sessionId === "") {
    http_response_code(400);

    echo json_encode([
        "success" => false,
        "error" => "Session-ID saknas eller är ogiltigt"
    ]);

    exit;
}

// -----------------------------------------
// Välj Stripe-miljö utifrån session-ID
// -----------------------------------------

if (strpos($sessionId, "cs_test_") === 0) {

    define("STRIPE_MODE", "test");

} elseif (strpos($sessionId, "cs_live_") === 0) {

    define("STRIPE_MODE", "live");

} else {

    http_response_code(400);

    echo json_encode([
        "success" => false,
        "error" => "Ogiltigt Stripe-session-ID"
    ]);

    exit;
}

require_once __DIR__ . "/../config/stripe.php";

try {

    // -----------------------------------------
    // Hämta Checkout-sessionen från Stripe
    // -----------------------------------------

    $session = \Stripe\Checkout\Session::retrieve($sessionId);

    $orderId = $session->metadata->order_id ?? null;
    $stripePaid = $session->payment_status === "paid";

    if (!$orderId) {
        throw new RuntimeException(
            "Order-ID saknas i Stripe-sessionen."
        );
    }

    // -----------------------------------------
    // Hämta ordern från databasen
    // -----------------------------------------

    $stmt = $conn->prepare("
        SELECT
            id,
            status,
            stripe_payment_id,
            total_price,
            stripe_mode
        FROM orders
        WHERE id = ?
        LIMIT 1
    ");

    $stmt->bind_param("s", $orderId);
    $stmt->execute();

    $result = $stmt->get_result();
    $order = $result->fetch_assoc();

    $stmt->close();

    // -----------------------------------------
    // Kontrollera att ordern finns
    // -----------------------------------------

    if (!$order) {
        http_response_code(404);

        echo json_encode([
            "success" => false,
            "error" => "Ordern hittades inte"
        ]);

        exit;
    }

    // -----------------------------------------
    // Kontrollera Stripe Test / Live
    // -----------------------------------------

    if (
        $order["stripe_mode"] !== STRIPE_MODE ||
        (bool) $session->livemode !== (STRIPE_MODE === "live")
    ) {
        throw new RuntimeException(
            "Stripe-sessionens miljö matchar inte ordern."
        );
    }

    // -----------------------------------------
    // Kontrollera Stripe PaymentIntent-ID
    // -----------------------------------------

    $paymentIntent = $session->payment_intent;

    $paymentIntentId = is_string($paymentIntent)
        ? $paymentIntent
        : ($paymentIntent->id ?? null);

    if (
        !empty($order["stripe_payment_id"]) &&
        $order["stripe_payment_id"] !== $paymentIntentId
    ) {
        throw new RuntimeException(
            "Stripe-betalnings-ID matchar inte ordern."
        );
    }

    // -----------------------------------------
    // Kontrollera orderstatus
    // -----------------------------------------

    $orderConfirmed = in_array(
        $order["status"],
        ["processing", "shipped", "delivered"],
        true
    );

    // -----------------------------------------
    // Kontrollera belopp och valuta
    // -----------------------------------------

    $expectedAmount = (int) round(
        (float) $order["total_price"] * 100
    );

    $amountMatches =
        $session->amount_total !== null &&
        (int) $session->amount_total === $expectedAmount;

    $currencyMatches =
        strtolower((string) $session->currency) === "sek";

    // -----------------------------------------
    // Slutlig betalningsverifiering
    // -----------------------------------------

    $verified =
        $stripePaid &&
        $orderConfirmed &&
        $amountMatches &&
        $currencyMatches;

    // -----------------------------------------
    // Skicka resultatet till frontend
    // -----------------------------------------

    echo json_encode([
        "success" => true,
        "verified" => $verified,
        "stripe_paid" => $stripePaid,
        "order_id" => $order["id"],
        "order_status" => $order["status"],
        "total_price" => (float) $order["total_price"]
    ]);

} catch (\Stripe\Exception\ApiErrorException $e) {

    error_log(
        "VERIFY PAYMENT STRIPE ERROR: " .
        $e->getMessage()
    );

    http_response_code(400);

    echo json_encode([
        "success" => false,
        "error" => "Stripe-sessionen kunde inte verifieras"
    ]);

} catch (Throwable $e) {

    error_log(
        "VERIFY PAYMENT ERROR: " .
        $e->getMessage()
    );

    http_response_code(500);

    echo json_encode([
        "success" => false,
        "error" => "Ett serverfel uppstod"
    ]);
}
