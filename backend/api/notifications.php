<?php

header("Content-Type: application/json");
header("Access-Control-Allow-Origin: http://localhost:5173");
header("Access-Control-Allow-Credentials: true");
header("Access-Control-Allow-Methods: GET, POST, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type");

$method = $_SERVER["REQUEST_METHOD"];
if ($method === "OPTIONS") {
    exit;
}

function respond($code, $body) {
    http_response_code($code);
    echo json_encode($body);
    exit;
}

require_once "../config/database.php";
session_set_cookie_params(["path" => "/", "httponly" => true, "samesite" => "Lax"]);
session_start();

if (!isset($_SESSION["id"])) {
    respond(401, ["success" => false, "message" => "Please log in first."]);
}
$userId = $_SESSION["id"];

try {
    if ($method === "GET") {
        $stmt = $pdo->prepare(
            "SELECT id, message, is_read, created_at FROM notifications
             WHERE member_id = ? ORDER BY id DESC LIMIT 50"
        );
        $stmt->execute([$userId]);
        respond(200, ["success" => true, "data" => $stmt->fetchAll(PDO::FETCH_ASSOC)]);
    }

    if ($method !== "POST") {
        respond(405, ["success" => false, "message" => "Method not allowed."]);
    }
    if (stripos($_SERVER["CONTENT_TYPE"] ?? "", "application/json") !== 0) {
        respond(415, ["success" => false, "message" => "JSON is required."]);
    }

    $data = json_decode(file_get_contents("php://input"), true);
    $id = filter_var($data["id"] ?? null, FILTER_VALIDATE_INT);
    if (!$id) {
        respond(400, ["success" => false, "message" => "Valid ID is required."]);
    }

    // member_id stops anyone changing another person's notification
    $pdo->prepare("UPDATE notifications SET is_read = 1 WHERE id = ? AND member_id = ?")
        ->execute([$id, $userId]);
    respond(200, ["success" => true]);

} catch (PDOException $e) {
    error_log($e->getMessage());
    respond(500, ["success" => false, "message" => "Unable to process notifications."]);
}