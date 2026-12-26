<?php

require_once "require-admin.php";

try {
    $rows = $pdo->query(
        "SELECT a.id, a.created_at, m.full_name, a.page, a.method, a.details
         FROM activity_logs a LEFT JOIN members m ON m.id = a.member_id
         ORDER BY a.id DESC LIMIT 200"
    )->fetchAll(PDO::FETCH_ASSOC);
    echo json_encode(["success" => true, "logs" => $rows]);
} catch (PDOException $e) {
    error_log($e->getMessage());
    http_response_code(500);
    echo json_encode(["success" => false, "message" => "Unable to load the activity log."]);
}