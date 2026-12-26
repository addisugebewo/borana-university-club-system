<?php

header("Content-Type: application/json");
header("Access-Control-Allow-Origin: http://localhost:5173");
header("Access-Control-Allow-Credentials: true");
header("Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type");

if ($_SERVER["REQUEST_METHOD"] === "OPTIONS") {
    exit;
}

require_once __DIR__ . "/../config/database.php";
require_once __DIR__ . "/log-action.php";

if (session_status() === PHP_SESSION_NONE) {
    session_set_cookie_params([
        "lifetime" => 0,
        "path" => "/",
        "secure" => false, // change to true when the site uses HTTPS
        "httponly" => true,
        "samesite" => "Lax"
    ]);
    session_start();
}

function deny($code, $message) {
    http_response_code($code);
    echo json_encode(["success" => false, "message" => $message]);
    exit;
}

// Changes must be sent as JSON, which other websites' plain forms cannot do
if (in_array($_SERVER["REQUEST_METHOD"], ["POST", "PUT"], true)
    && stripos($_SERVER["CONTENT_TYPE"] ?? "", "application/json") !== 0) {
    deny(415, "JSON is required.");
}

if (!isset($_SESSION["id"])) {
    deny(401, "Please log in first.");
}

// Read the current role from the database
try {
    $roleQuery = $pdo->prepare("SELECT role FROM members WHERE id = ? AND is_active = 1");
    $roleQuery->execute([$_SESSION["id"]]);
    $currentRole = $roleQuery->fetchColumn();
} catch (PDOException $e) {
    error_log($e->getMessage());
    deny(500, "Unable to check your permission.");
}

if ($currentRole === false) {
    session_destroy();
    deny(401, "Please log in first.");
}
$_SESSION["role"] = $currentRole;

if ($currentRole !== "admin") {
    deny(403, "Access denied. Administrator permission required.");
}