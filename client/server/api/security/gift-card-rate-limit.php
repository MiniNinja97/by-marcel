

<?php

function checkGiftCardRateLimit(mysqli $conn): void
{
    $ipAddress = $_SERVER["REMOTE_ADDR"] ?? "";

    if (!filter_var($ipAddress, FILTER_VALIDATE_IP)) {
        http_response_code(400);
        exit;
    }

    $limit = 10;

    $conn->begin_transaction();

    try {
        // Skapa en rad för IP-adressen om den saknas.
        $stmt = $conn->prepare("
            INSERT IGNORE INTO gift_card_rate_limits (
                ip_address,
                attempt_count,
                window_started_at
            )
            VALUES (?, 0, NOW())
        ");

        $stmt->bind_param("s", $ipAddress);
        $stmt->execute();
        $stmt->close();

        // Lås raden så samtidiga försök räknas korrekt.
        $stmt = $conn->prepare("
            SELECT attempt_count, window_started_at
            FROM gift_card_rate_limits
            WHERE ip_address = ?
            FOR UPDATE
        ");

        $stmt->bind_param("s", $ipAddress);
        $stmt->execute();

        $row = $stmt->get_result()->fetch_assoc();
        $stmt->close();

        if (!$row) {
            throw new RuntimeException("Rate limit-rad saknas.");
        }

        $stmt = $conn->prepare("
            UPDATE gift_card_rate_limits
            SET
                attempt_count = IF(
                    window_started_at <= NOW() - INTERVAL 10 MINUTE,
                    1,
                    attempt_count + 1
                ),
                window_started_at = IF(
                    window_started_at <= NOW() - INTERVAL 10 MINUTE,
                    NOW(),
                    window_started_at
                )
            WHERE ip_address = ?
        ");

        // Vi undviker beroende mellan kolumnerna
        // genom att i stället beräkna värdena i PHP.
        $stmt->close();

        $windowStart = new DateTimeImmutable(
            $row["window_started_at"],
            new DateTimeZone("UTC")
        );

        $now = new DateTimeImmutable("now", new DateTimeZone("UTC"));

        $expired = $windowStart <= $now->modify("-10 minutes");

        $attemptCount = $expired
            ? 1
            : (int) $row["attempt_count"] + 1;

        $newWindowStart = $expired
            ? $now->format("Y-m-d H:i:s")
            : $row["window_started_at"];

        $stmt = $conn->prepare("
            UPDATE gift_card_rate_limits
            SET attempt_count = ?,
                window_started_at = ?
            WHERE ip_address = ?
        ");

        $stmt->bind_param(
            "iss",
            $attemptCount,
            $newWindowStart,
            $ipAddress
        );

        $stmt->execute();
        $stmt->close();

        $conn->commit();

    } catch (Throwable $e) {
        $conn->rollback();
        error_log("Gift card rate limit error: " . $e->getMessage());
        http_response_code(503);
        echo json_encode([
            "success" => false,
            "error" => "Tjänsten är tillfälligt otillgänglig."
        ]);
        exit;
    }

    if ($attemptCount > $limit) {
        http_response_code(429);
        header("Retry-After: 600");

        echo json_encode([
            "success" => false,
            "error" => "För många försök. Försök igen om en stund."
        ]);
        exit;
    }
}
