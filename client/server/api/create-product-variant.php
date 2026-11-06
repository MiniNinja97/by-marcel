<?php

header("Content-Type: application/json; charset=UTF-8");

// =========================================
// CORS
// =========================================

$allowedOrigins = [
    "https://www.bymarcel.se",
    "https://bymarcel.se",
    "https://test.bymarcel.se",
    "http://localhost:5173"
];

$origin = $_SERVER["HTTP_ORIGIN"] ?? "";

if (in_array($origin, $allowedOrigins, true)) {
    header("Access-Control-Allow-Origin: " . $origin);
    header("Vary: Origin");
}

header("Access-Control-Allow-Methods: POST, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type");
header("Access-Control-Allow-Credentials: true");

if ($_SERVER["REQUEST_METHOD"] === "OPTIONS") {
    http_response_code(200);
    exit;
}

if ($_SERVER["REQUEST_METHOD"] !== "POST") {
    http_response_code(405);

    echo json_encode([
        "success" => false,
        "message" => "Endast POST är tillåtet"
    ]);

    exit;
}

// Kräv inloggad administratör
require_once __DIR__ . "/auth/require-admin.php";

require_once __DIR__ . "/../config/db.php";


// -----------------------------------------
// Läs JSON från React
// -----------------------------------------

$data = json_decode(file_get_contents("php://input"), true);

if (!$data) {
    http_response_code(400);

    echo json_encode([
        "success" => false,
        "message" => "Ingen variantdata skickades"
    ]);

    exit;
}


// -----------------------------------------
// Hämta data
// -----------------------------------------

$id = trim($data["id"] ?? "");
$productId = trim($data["product_id"] ?? "");
$supplierId = trim($data["supplier_id"] ?? "");

$price = (float) ($data["price"] ?? 0);

$weight = isset($data["weight"]) && $data["weight"] !== ""
    ? (float) $data["weight"]
    : null;

$options = $data["options"] ?? [];


// -----------------------------------------
// Validering
// -----------------------------------------

if (
    $id === "" ||
    $productId === "" ||
    $supplierId === ""
) {
    http_response_code(400);

    echo json_encode([
        "success" => false,
        "message" => "Variant-ID, produkt-ID och leverantörs-ID krävs"
    ]);

    exit;
}

if (!is_array($options)) {
    http_response_code(400);

    echo json_encode([
        "success" => false,
        "message" => "Produktvalen har fel format"
    ]);

    exit;
}

if ($price < 0) {
    http_response_code(400);

    echo json_encode([
        "success" => false,
        "message" => "Priset får inte vara negativt"
    ]);

    exit;
}


// -----------------------------------------
// Kontrollera att huvudprodukten finns
// -----------------------------------------

$productStmt = $conn->prepare("
    SELECT id
    FROM products
    WHERE id = ?
");

if (!$productStmt) {
    error_log("create-product-variant.php: " . $conn->error);

    http_response_code(500);

    echo json_encode([
        "success" => false,
        "message" => "Kunde inte förbereda produktkontrollen"
    ]);

    exit;
}

$productStmt->bind_param("s", $productId);
$productStmt->execute();

$productResult = $productStmt->get_result();

if ($productResult->num_rows === 0) {
    http_response_code(404);

    echo json_encode([
        "success" => false,
        "message" => "Huvudprodukten finns inte"
    ]);

    $productStmt->close();
    exit;
}

$productStmt->close();


// -----------------------------------------
// Kontrollera Variant-ID
// -----------------------------------------

$variantStmt = $conn->prepare("
    SELECT id
    FROM product_variants
    WHERE id = ?
");

if (!$variantStmt) {
    error_log("create-product-variant.php: " . $conn->error);

    http_response_code(500);

    echo json_encode([
        "success" => false,
        "message" => "Kunde inte förbereda variantkontrollen"
    ]);

    exit;
}

$variantStmt->bind_param("s", $id);
$variantStmt->execute();

$variantResult = $variantStmt->get_result();

if ($variantResult->num_rows > 0) {
    http_response_code(409);

    echo json_encode([
        "success" => false,
        "message" => "Det finns redan en variant med detta ID"
    ]);

    $variantStmt->close();
    exit;
}

$variantStmt->close();


// -----------------------------------------
// Gör options till JSON
//
// Exempel:
// {
//   "size": "33 x 8 cm",
//   "frame": "true"
// }
// -----------------------------------------

$optionsJson = json_encode(
    $options,
    JSON_UNESCAPED_UNICODE
);

if ($optionsJson === false) {
    http_response_code(400);

    echo json_encode([
        "success" => false,
        "message" => "Kunde inte läsa produktvalen"
    ]);

    exit;
}


// -----------------------------------------
// Skapa varianten
// -----------------------------------------

$stmt = $conn->prepare("
    INSERT INTO product_variants (
        id,
        product_id,
        supplier_id,
        options,
        price,
        weight
    )
    VALUES (?, ?, ?, ?, ?, ?)
");

if (!$stmt) {
    error_log("create-product-variant.php: " . $conn->error);

    http_response_code(500);

    echo json_encode([
        "success" => false,
        "message" => "Kunde inte förbereda varianten"
    ]);

    exit;
}

$stmt->bind_param(
    "ssssdd",
    $id,
    $productId,
    $supplierId,
    $optionsJson,
    $price,
    $weight
);


// -----------------------------------------
// Spara
// -----------------------------------------

if (!$stmt->execute()) {
    error_log("create-product-variant.php: " . $stmt->error);

    http_response_code(500);

    echo json_encode([
        "success" => false,
        "message" => "Kunde inte skapa varianten"
    ]);

    $stmt->close();
    exit;
}

$stmt->close();


// -----------------------------------------
// Klart
// -----------------------------------------

echo json_encode([
    "success" => true,
    "message" => "Varianten skapades",
    "variant_id" => $id
]);