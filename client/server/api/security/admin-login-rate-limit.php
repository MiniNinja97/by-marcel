<?php

function checkAdminLoginRateLimit(mysqli $conn, string $ip): void
{
    $stmt = $conn->prepare("
        SELECT attempt_count
        FROM admin_login_attempts
        WHERE ip_address = ?
          AND window_started_at > UTC_TIMESTAMP() - INTERVAL 15 MINUTE
        LIMIT 1
    ");

    $stmt->bind_param("s", $ip);
    $stmt->execute();
    $row = $stmt->get_result()->fetch_assoc();
    $stmt->close();

    if ($row && (int)$row["attempt_count"] >= 5) {
        http_response_code(429);
        header("Retry-After: 900");

        echo json_encode([
            "success" => false,
            "message" => "För många inloggningsförsök. Försök igen senare."
        ]);
        exit;
    }
}

function recordFailedAdminLogin(mysqli $conn, string $ip): void
{
    $stmt = $conn->prepare("
        INSERT INTO admin_login_attempts
            (ip_address, attempt_count, window_started_at)
        VALUES (?, 1, UTC_TIMESTAMP())
        ON DUPLICATE KEY UPDATE
            attempt_count = CASE
                WHEN window_started_at <= UTC_TIMESTAMP() - INTERVAL 15 MINUTE
                THEN 1
                ELSE attempt_count + 1
            END,
            window_started_at = CASE
                WHEN window_started_at <= UTC_TIMESTAMP() - INTERVAL 15 MINUTE
                THEN UTC_TIMESTAMP()
                ELSE window_started_at
            END
    ");

    $stmt->bind_param("s", $ip);
    $stmt->execute();
    $stmt->close();
}

function resetAdminLoginAttempts(mysqli $conn, string $ip): void
{
    $stmt = $conn->prepare("
        DELETE FROM admin_login_attempts
        WHERE ip_address = ?
    ");

    $stmt->bind_param("s", $ip);
    $stmt->execute();
    $stmt->close();
}