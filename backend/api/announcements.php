<?php

header("Content-Type: application/json");
header("Access-Control-Allow-Origin: http://localhost:5173");
header("Access-Control-Allow-Methods: GET, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type");

if ($_SERVER["REQUEST_METHOD"] === "OPTIONS") {
    exit;
}

require_once "../config/database.php";
date_default_timezone_set("Africa/Addis_Ababa");

try {
    // Public: published, already due and not expired
    $now = date("Y-m-d H:i:s");
    $stmt = $pdo->prepare(
        "SELECT id, title, body, category, publish_at
         FROM announcements
         WHERE status = 'published' AND publish_at <= ?
           AND (expires_at IS NULL OR expires_at > ?)
         ORDER BY publish_at DESC"
    );
    $stmt->execute([$now, $now]);
    echo json_encode(["success" => true, "data" => $stmt->fetchAll(PDO::FETCH_ASSOC)]);

} catch (PDOException $e) {
    error_log($e->getMessage());
    http_response_code(500);
    echo json_encode(["success" => false, "message" => "Unable to load announcements."]);
}