<?php

header("Content-Type: application/json");
header("Access-Control-Allow-Origin: http://localhost:5173");
header("Access-Control-Allow-Methods: GET, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type");

if ($_SERVER["REQUEST_METHOD"] === "OPTIONS") {
    exit;
}

require_once "../config/database.php";

try {
    // Member count includes approved memberships only
    $stmt = $pdo->query(
        "SELECT c.id, c.name, c.category, c.description, c.president,
                (SELECT COUNT(*) FROM club_memberships cm
                 WHERE cm.club_id = c.id AND cm.status = 'approved') AS members
         FROM clubs c
         WHERE c.is_active = 1
         ORDER BY c.id DESC"
    );

    echo json_encode([
        "success" => true,
        "data" => $stmt->fetchAll(PDO::FETCH_ASSOC)
    ]);

} catch (PDOException $e) {
    error_log($e->getMessage());
    http_response_code(500);
    echo json_encode(["success" => false, "message" => "Unable to retrieve clubs"]);
}