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

function respond($code, $message, $extra = []) {
    http_response_code($code);
    echo json_encode(["success" => $code < 400, "message" => $message] + $extra);
    exit;
}

require_once "../config/database.php";
session_set_cookie_params(["path" => "/", "httponly" => true, "samesite" => "Lax"]);
session_start();

if (!isset($_SESSION["id"])) {
    respond(401, "Please log in first.");
}
$userId = $_SESSION["id"]; // users can only reach their own record

try {
    $stmt = $pdo->prepare(
        "SELECT full_name, student_id, email, password, role FROM members WHERE id = ?"
    );
    $stmt->execute([$userId]);
    $user = $stmt->fetch(PDO::FETCH_ASSOC);
    if (!$user) {
        respond(401, "Please log in first.");
    }

    if ($method === "GET") {
        unset($user["password"]); // never send the password hash
        respond(200, "OK", ["data" => $user]);
    }

    if ($method !== "POST") {
        respond(405, "Method not allowed.");
    }
    if (stripos($_SERVER["CONTENT_TYPE"] ?? "", "application/json") !== 0) {
        respond(415, "JSON is required.");
    }

    $data = json_decode(file_get_contents("php://input"), true);
    $value = fn($key) => is_string($data[$key] ?? null) ? $data[$key] : "";
    $current = $value("currentPassword");

    if ($value("action") === "password") {
        $new = $value("newPassword");
        if (!password_verify($current, $user["password"])) {
            respond(400, "Your current password is wrong.");
        }
        if (strlen($new) < 8 || strlen($new) > 72
            || !preg_match('/[A-Za-z]/', $new) || !preg_match('/\d/', $new)) {
            respond(400, "Password needs 8 to 72 characters with a letter and a number.");
        }
        $pdo->prepare("UPDATE members SET password = ? WHERE id = ?")
            ->execute([password_hash($new, PASSWORD_DEFAULT), $userId]);
        session_regenerate_id(true);
        respond(200, "Password changed.");
    }

    $fullName = trim($value("fullName"));
    $email = trim($value("email"));

    if (!preg_match("/^[\p{L}\p{M} .'’-]{3,100}$/u", $fullName)) {
        respond(400, "Please enter a valid full name.");
    }
    if (strlen($email) > 150 || !filter_var($email, FILTER_VALIDATE_EMAIL)) {
        respond(400, "Please enter a valid email address.");
    }
    // Changing the login email needs the password
    if (strcasecmp($email, $user["email"]) !== 0
        && !password_verify($current, $user["password"])) {
        respond(400, "Enter your current password to change your email.");
    }

    $pdo->prepare("UPDATE members SET full_name = ?, email = ? WHERE id = ?")
        ->execute([$fullName, $email, $userId]);
    $_SESSION["student_name"] = $fullName;
    $_SESSION["student_email"] = $email;
    respond(200, "Profile updated.");

} catch (PDOException $e) {
    if ($e->getCode() === "23000") {
        respond(409, "That email is already used.");
    }
    error_log($e->getMessage());
    respond(500, "Unable to process your profile.");
}