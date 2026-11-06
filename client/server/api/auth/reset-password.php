<?php

header("Content-Type: application/json; charset=UTF-8");


// =========================================
// CORS
// =========================================

$allowedOrigins = [
    "https://www.bymarcel.se",
    "https://bymarcel.se",
    "http://localhost:5173"
];

$origin = $_SERVER["HTTP_ORIGIN"] ?? "";

if (in_array($origin, $allowedOrigins, true)) {
    header("Access-Control-Allow-Origin: " . $origin);
}

header("Access-Control-Allow-Methods: POST, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type");


// =========================================
// PREFLIGHT
// =========================================

if ($_SERVER["REQUEST_METHOD"] === "OPTIONS") {
    http_response_code(200);
    exit;
}


// =========================================
// ENDAST POST
// =========================================

if ($_SERVER["REQUEST_METHOD"] !== "POST") {
    http_response_code(405);

    echo json_encode([
        "success" => false,
        "message" => "Endast POST är tillåtet"
    ]);

    exit;
}


// =========================================
// DATABAS
// =========================================

require_once __DIR__ . "/../../config/db.php";


// =========================================
// LÄS DATA
// =========================================

$data = json_decode(
    file_get_contents("php://input"),
    true
);

if (!is_array($data)) {
    http_response_code(400);

    echo json_encode([
        "success" => false,
        "message" => "Ogiltig data"
    ]);

    exit;
}

$token = trim($data["token"] ?? "");
$password = $data["password"] ?? "";


// =========================================
// VALIDERA
// =========================================

if ($token === "") {
    http_response_code(400);

    echo json_encode([
        "success" => false,
        "message" => "Återställningslänken är ogiltig"
    ]);

    exit;
}

if (strlen($password) < 8) {
    http_response_code(400);

    echo json_encode([
        "success" => false,
        "message" => "Lösenordet måste innehålla minst 8 tecken"
    ]);

    exit;
}


// =========================================
// HASH AV TOKEN
// =========================================

$tokenHash = hash(
    "sha256",
    $token
);


// =========================================
// ÅTERSTÄLL LÖSENORD SÄKERT
// =========================================

try {
    $conn->begin_transaction();

    // Lås tokenraden medan återställningen pågår.
    $stmt = $conn->prepare("
        SELECT id, admin_user_id, expires_at, used_at
        FROM admin_password_resets
        WHERE token_hash = ?
        LIMIT 1
        FOR UPDATE
    ");

    $stmt->bind_param("s", $tokenHash);
    $stmt->execute();

    $reset = $stmt->get_result()->fetch_assoc();
    $stmt->close();

    // Kontrollera token innan lösenordet ändras.
    if (!$reset || $reset["used_at"] !== null) {
        $conn->rollback();

        http_response_code(400);
        echo json_encode([
            "success" => false,
            "message" => "Återställningslänken är ogiltig eller redan använd"
        ]);
        exit;
    }

    if (strtotime($reset["expires_at"]) <= time()) {
        $conn->rollback();

        http_response_code(400);
        echo json_encode([
            "success" => false,
            "message" => "Återställningslänken har gått ut"
        ]);
        exit;
    }

    // Skapa ett säkert hashat lösenord.
    $passwordHash = password_hash(
        $password,
        PASSWORD_DEFAULT
    );

    if ($passwordHash === false) {
        throw new RuntimeException("Kunde inte hasha lösenordet.");
    }

    $adminId = (int) $reset["admin_user_id"];
    $resetId = (int) $reset["id"];

    // Uppdatera administratörens lösenord.
    $updateStmt = $conn->prepare("
        UPDATE admin_users
        SET password_hash = ?
        WHERE id = ?
    ");

    $updateStmt->bind_param("si", $passwordHash, $adminId);
    $updateStmt->execute();

    if ($updateStmt->affected_rows !== 1) {
        throw new RuntimeException("Administratörskontot kunde inte uppdateras.");
    }

    $updateStmt->close();

    // Markera samtliga återställningstokens
    // för kontot som förbrukade.
    $usedStmt = $conn->prepare("
        UPDATE admin_password_resets
        SET used_at = NOW()
        WHERE admin_user_id = ?
          AND used_at IS NULL
    ");

    $usedStmt->bind_param("i", $adminId);
    $usedStmt->execute();
    $usedStmt->close();

    // Spara alla ändringar tillsammans.
    $conn->commit();

    echo json_encode([
        "success" => true,
        "message" => "Ditt lösenord har ändrats"
    ]);

} catch (Throwable $error) {
    $conn->rollback();

    error_log("Password reset error: " . $error->getMessage());

    http_response_code(500);
    echo json_encode([
        "success" => false,
        "message" => "Kunde inte återställa lösenordet"
    ]);
}