<?php

header("Content-Type: application/json");
header("Access-Control-Allow-Origin: http://localhost:5173");
header("Access-Control-Allow-Credentials: true");
header("Access-Control-Allow-Methods: GET, POST, DELETE, OPTIONS");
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
function fail($code, $message) {
    respond($code, ["success" => false, "message" => $message]);
}
function toDateTime($value) {
    $date = DateTime::createFromFormat("Y-m-d\TH:i", $value);
    if (!$date || $date->format("Y-m-d\TH:i") !== $value) {
        fail(400, "Invalid date.");
    }
    return $date->format("Y-m-d H:i:s");
}

require_once "../config/database.php";
require_once __DIR__ . "/log-action.php";
session_set_cookie_params(["path" => "/", "httponly" => true, "samesite" => "Lax"]);
session_start();

if (!isset($_SESSION["id"])) {
    fail(401, "Please log in first.");
}

try {
    $stmt = $pdo->prepare("SELECT role FROM members WHERE id = ?");
    $stmt->execute([$_SESSION["id"]]);
    if (!in_array($stmt->fetchColumn(), ["admin", "student_affairs"], true)) {
        fail(403, "Only university staff can manage announcements.");
    }

    if ($method === "GET") {
        $rows = $pdo->query("SELECT * FROM announcements ORDER BY publish_at DESC");
        respond(200, ["success" => true, "data" => $rows->fetchAll(PDO::FETCH_ASSOC)]);
    }

    if ($method === "DELETE") {
        $id = filter_var($_GET["id"] ?? null, FILTER_VALIDATE_INT);
        if (!$id) {
            fail(400, "Valid ID is required.");
        }
        $pdo->prepare("DELETE FROM announcements WHERE id = ?")->execute([$id]);
        respond(200, ["success" => true, "message" => "Announcement deleted."]);
    }

    if ($method !== "POST") {
        fail(405, "Method not allowed.");
    }
    if (stripos($_SERVER["CONTENT_TYPE"] ?? "", "application/json") !== 0) {
        fail(415, "JSON is required.");
    }

    $data = json_decode(file_get_contents("php://input"), true);
    $title = trim($data["title"] ?? "");
    $body = trim($data["body"] ?? "");
    $category = trim($data["category"] ?? "");
    $status = $data["status"] ?? "draft";

    if ($title === "" || $body === "" || $category === "" || empty($data["publish_at"])) {
        fail(400, "Title, text, category and publish date are required.");
    }
    if (!in_array($status, ["draft", "published"], true)) {
        fail(400, "Invalid status.");
    }
    $publishAt = toDateTime($data["publish_at"]);
    $expiresAt = empty($data["expires_at"]) ? null : toDateTime($data["expires_at"]);
    if ($expiresAt !== null && $expiresAt <= $publishAt) {
        fail(400, "Expiry must be after the publish date.");
    }

    $values = [$title, $body, $category, $status, $publishAt, $expiresAt];
    $id = filter_var($data["id"] ?? null, FILTER_VALIDATE_INT);

    if ($id) {
        $stmt = $pdo->prepare(
            "UPDATE announcements SET title = ?, body = ?, category = ?,
             status = ?, publish_at = ?, expires_at = ? WHERE id = ?"
        );
        $values[] = $id;
    } else {
        $stmt = $pdo->prepare(
            "INSERT INTO announcements
             (title, body, category, status, publish_at, expires_at, created_by)
             VALUES (?, ?, ?, ?, ?, ?, ?)"
        );
        $values[] = $_SESSION["id"];
    }
    $stmt->execute($values);
    respond(200, ["success" => true, "message" => "Announcement saved."]);

} catch (PDOException $e) {
    error_log($e->getMessage());
    fail(500, "A database error occurred.");
}