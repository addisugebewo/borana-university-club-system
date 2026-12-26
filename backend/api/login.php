<?php

header("Content-Type: application/json");
header("Access-Control-Allow-Origin: http://localhost:5173");
header("Access-Control-Allow-Methods: POST, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type");
header("Access-Control-Allow-Credentials: true");

if ($_SERVER["REQUEST_METHOD"] === "OPTIONS") {
    exit;
}

function fail($code, $message) {
    http_response_code($code);
    echo json_encode(["success" => false, "message" => $message]);
    exit;
}

if ($_SERVER["REQUEST_METHOD"] !== "POST") {
    fail(405, "Method not allowed.");
}
if (stripos($_SERVER["CONTENT_TYPE"] ?? "", "application/json") !== 0) {
    fail(415, "JSON is required.");
}

require_once "../config/database.php";

session_set_cookie_params([
    "lifetime" => 0,
    "path" => "/",
    "secure" => false, // change to true when the site uses HTTPS
    "httponly" => true,
    "samesite" => "Lax"
]);
session_start();

$data = json_decode(file_get_contents("php://input"), true);
$email = is_string($data["email"] ?? null) ? trim($data["email"]) : "";
$password = is_string($data["password"] ?? null) ? $data["password"] : "";

if (!filter_var($email, FILTER_VALIDATE_EMAIL) || $password === "") {
    fail(400, "Enter a valid email and password.");
}

try {
    $ip = $_SERVER["REMOTE_ADDR"] ?? "";

    // Forget attempts older than 15 minutes
    $pdo->exec("DELETE FROM login_attempts WHERE attempted_at < NOW() - INTERVAL 15 MINUTE");

    // Record this attempt first, so parallel requests are counted too
    $pdo->prepare("INSERT INTO login_attempts (email, ip_address) VALUES (?, ?)")
        ->execute([substr($email, 0, 150), $ip]);
    $attemptId = $pdo->lastInsertId();

    $stmt = $pdo->prepare(
        "SELECT COALESCE(SUM(email = ?), 0) AS by_email, COUNT(*) AS by_ip
         FROM login_attempts WHERE ip_address = ?"
    );
    $stmt->execute([substr($email, 0, 150), $ip]);
    $count = $stmt->fetch(PDO::FETCH_ASSOC);

    // 5 tries per account, 30 per computer or shared network
    if ($count["by_email"] > 5 || $count["by_ip"] > 30) {
        $pdo->prepare("DELETE FROM login_attempts WHERE id = ?")->execute([$attemptId]);
        fail(429, "Too many login attempts. Please wait 15 minutes and try again.");
    }

    $stmt = $pdo->prepare(
        "SELECT id, full_name, student_id, email, password, role, is_active
         FROM members WHERE email = ? LIMIT 1"
    );
    $stmt->execute([$email]);
    $user = $stmt->fetch(PDO::FETCH_ASSOC);

    if (!$user || !password_verify($password, $user["password"])) {
        fail(401, "Invalid email or password.");
    }

    // Correct password: clear this account's attempts
    $pdo->prepare("DELETE FROM login_attempts WHERE email = ? AND ip_address = ?")
        ->execute([substr($email, 0, 150), $ip]);

    if (!$user["is_active"]) {
        fail(403, "This account is deactivated. Contact the administrator.");
    }

    session_regenerate_id(true);
    $_SESSION["id"] = $user["id"];
    $_SESSION["student_id"] = $user["student_id"];
    $_SESSION["student_name"] = $user["full_name"];
    $_SESSION["student_email"] = $user["email"];
    $_SESSION["role"] = $user["role"];

    echo json_encode([
        "success" => true,
        "message" => "Login successful.",
        "data" => [
            "id" => $user["id"],
            "fullName" => $user["full_name"],
            "studentId" => $user["student_id"],
            "email" => $user["email"],
            "role" => $user["role"]
        ]
    ]);

} catch (PDOException $e) {
    error_log($e->getMessage());
    fail(500, "Unable to process login.");
}