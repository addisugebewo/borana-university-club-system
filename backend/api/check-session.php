<?php

header("Content-Type: application/json");
header("Access-Control-Allow-Origin: http://localhost:5173");
header("Access-Control-Allow-Credentials: true");
header("Access-Control-Allow-Methods: GET, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type");

if ($_SERVER["REQUEST_METHOD"] === "OPTIONS") {
    exit;
}

function fail($code, $message) {
    http_response_code($code);
    echo json_encode(["success" => false, "loggedIn" => false, "message" => $message]);
    exit;
}

if ($_SERVER["REQUEST_METHOD"] !== "GET") {
    fail(405, "Method not allowed.");
}

require_once __DIR__ . "/../config/database.php";

session_set_cookie_params([
    "lifetime" => 0,
    "path" => "/",
    "secure" => false,
    "httponly" => true,
    "samesite" => "Lax"
]);
session_start();

if (!isset($_SESSION["id"])) {
    fail(401, "Please log in to continue.");
}

try {
    $stmt = $pdo->prepare(
        "SELECT id, student_id, full_name, email, role FROM members WHERE id = ? AND is_active = 1"
    );
    $stmt->execute([$_SESSION["id"]]);
    $user = $stmt->fetch(PDO::FETCH_ASSOC);
} catch (PDOException $e) {
    error_log($e->getMessage());
    fail(500, "Unable to check your session.");
}

if (!$user) {
    session_destroy();
    fail(401, "Please log in to continue.");
}
$_SESSION["role"] = $user["role"];

echo json_encode([
    "success" => true,
    "loggedIn" => true,
    "student" => [
        "id" => $user["id"],
        "studentId" => $user["student_id"],
        "fullName" => $user["full_name"],
        "email" => $user["email"],
        "role" => $user["role"]
    ]
]);