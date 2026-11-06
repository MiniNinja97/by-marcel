<?php

function checkContactRateLimit(mysqli $conn): void
{
    $ipAddress = $_SERVER["REMOTE_ADDR"] ?? "";

    if (!filter_var($ipAddress, FILTER_VALIDATE_IP)) {
        http_response_code(400);
        echo json_encode([
            "success" => false,
            "message" => "Ogiltig förfrågan."
        ]);
        exit;
    }

    try {
        $conn->begin_transaction();

        // Skapa en rad om IP-adressen inte finns.
        $stmt = $conn->prepare("
            INSERT IGNORE INTO contact_rate_limits
                (ip_address, attempt_count, window_started_at)
            VALUES (?, 0, UTC_TIMESTAMP())
        ");

        $stmt->bind_param("s", $ipAddress);
        $stmt->execute();
        $stmt->close();

        // Lås raden för att undvika samtidiga uppdateringar.
        $stmt = $conn->prepare("
            SELECT attempt_count,
                   TIMESTAMPDIFF(SECOND, window_started_at, UTC_TIMESTAMP()) AS elapsed_seconds
            FROM contact_rate_limits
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

        $expired = (int) $row["elapsed_seconds"] >= 600;

        $attemptCount = $expired
            ? 1
            : (int) $row["attempt_count"] + 1;

        $stmt = $conn->prepare("
            UPDATE contact_rate_limits
            SET attempt_count = ?,
                window_started_at = IF(?, UTC_TIMESTAMP(), window_started_at)
            WHERE ip_address = ?
        ");

        $resetWindow = $expired ? 1 : 0;

        $stmt->bind_param(
            "iis",
            $attemptCount,
            $resetWindow,
            $ipAddress
        );

        $stmt->execute();
        $stmt->close();

        $conn->commit();

    } catch (Throwable $e) {
        $conn->rollback();

        error_log("Contact rate limit error: " . $e->getMessage());

        http_response_code(503);
        echo json_encode([
            "success" => false,
            "message" => "Tjänsten är tillfälligt otillgänglig."
        ]);
        exit;
    }

    if ($attemptCount > 5) {
        http_response_code(429);
        header("Retry-After: 600");

        echo json_encode([
            "success" => false,
            "message" => "För många meddelanden. Försök igen senare."
        ]);
        exit;
    }
}