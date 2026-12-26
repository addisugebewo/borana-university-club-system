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
    echo json_encode(["success" => false, "message" => $message]);
    exit;
}

if ($_SERVER["REQUEST_METHOD"] !== "GET") {
    fail(405, "Method not allowed.");
}

require_once "../config/database.php";
session_set_cookie_params(["path" => "/", "httponly" => true, "samesite" => "Lax"]);
session_start();

if (!isset($_SESSION["id"])) {
    fail(401, "Please log in first.");
}

try {
    // Only clubs led by the logged-in user
    $stmt = $pdo->prepare(
        "SELECT c.id, c.name, c.category, c.description
         FROM club_leaders cl
         JOIN clubs c ON c.id = cl.club_id
         WHERE cl.member_id = ?
         ORDER BY c.name"
    );
    $stmt->execute([$_SESSION["id"]]);
    $clubs = $stmt->fetchAll(PDO::FETCH_ASSOC);

    if (!$clubs) {
        fail(403, "You are not assigned as a club president.");
    }

    $members = $pdo->prepare(
        "SELECT m.full_name, m.student_id
         FROM club_memberships cm
         JOIN members m ON m.id = cm.member_id
         WHERE cm.club_id = ? AND cm.status = 'approved'
         ORDER BY m.full_name"
    );
    $pending = $pdo->prepare(
        "SELECT COUNT(*) FROM club_memberships WHERE club_id = ? AND status = 'pending'"
    );

    foreach ($clubs as &$club) {
        $members->execute([$club["id"]]);
        $club["members"] = $members->fetchAll(PDO::FETCH_ASSOC);
        $pending->execute([$club["id"]]);
        $club["pending"] = (int) $pending->fetchColumn();
    }
    unset($club);

    echo json_encode(["success" => true, "clubs" => $clubs]);

} catch (PDOException $e) {
    error_log($e->getMessage());
    fail(500, "Unable to load your dashboard.");
}