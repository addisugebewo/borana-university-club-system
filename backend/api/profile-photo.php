<?php

header("Access-Control-Allow-Origin: http://localhost:5173");
header("Access-Control-Allow-Credentials: true");
header("Access-Control-Allow-Methods: GET, POST, OPTIONS");

$method = $_SERVER["REQUEST_METHOD"];
if ($method === "OPTIONS") {
    exit;
}

function respond($code, $message) {
    http_response_code($code);
    header("Content-Type: application/json");
    echo json_encode(["success" => $code < 400, "message" => $message]);
    exit;
}

require_once "../config/database.php";
session_set_cookie_params(["path" => "/", "httponly" => true, "samesite" => "Lax"]);
session_start();

if (!isset($_SESSION["id"])) {
    respond(401, "Please log in first.");
}
$userId = $_SESSION["id"];
$folder = __DIR__ . "/../uploads/profiles";
$types = ["image/jpeg" => "jpg", "image/png" => "png", "image/webp" => "webp"];

try {
    $stmt = $pdo->prepare("SELECT photo FROM members WHERE id = ?");
    $stmt->execute([$userId]);
    $old = $stmt->fetchColumn();

    // Show the logged-in user's own photo
    if ($method === "GET") {
        $path = $old ? "$folder/" . basename($old) : "";
        if (!$path || !is_file($path)) {
            respond(404, "No photo.");
        }
        header("Content-Type: " . (new finfo(FILEINFO_MIME_TYPE))->file($path));
        header("X-Content-Type-Options: nosniff");
        header("Cache-Control: private, no-store");
        readfile($path);
        exit;
    }

    if ($method !== "POST") {
        respond(405, "Method not allowed.");
    }
    // Only our own website may upload
    if (($_SERVER["HTTP_ORIGIN"] ?? "") !== "http://localhost:5173") {
        respond(403, "Upload not allowed.");
    }

    $file = $_FILES["photo"] ?? null;
    if (!$file || $file["error"] !== UPLOAD_ERR_OK || $file["size"] > 2 * 1024 * 1024) {
        respond(400, "Choose an image of 2 MB or less.");
    }

    // Check the real file content, not the file name
    $mime = (new finfo(FILEINFO_MIME_TYPE))->file($file["tmp_name"]);
    if (!isset($types[$mime]) || !getimagesize($file["tmp_name"])) {
        respond(400, "Only JPG, PNG or WEBP images are allowed.");
    }

    if (!is_dir($folder) && !mkdir($folder, 0755, true)) {
        respond(500, "Unable to save the photo.");
    }
    // Block direct web access to the uploads folder
    $guard = __DIR__ . "/../uploads/.htaccess";
    if (!is_file($guard)) {
        file_put_contents($guard, "Require all denied\n");
    }

    $name = bin2hex(random_bytes(16)) . "." . $types[$mime];
    if (!move_uploaded_file($file["tmp_name"], "$folder/$name")) {
        respond(500, "Unable to save the photo.");
    }

    $pdo->prepare("UPDATE members SET photo = ? WHERE id = ?")->execute([$name, $userId]);
    if ($old && is_file("$folder/" . basename($old))) {
        unlink("$folder/" . basename($old));
    }
    respond(200, "Photo updated.");

} catch (PDOException $e) {
    error_log($e->getMessage());
    respond(500, "Unable to process the photo.");
}