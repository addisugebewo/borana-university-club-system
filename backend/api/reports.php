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
date_default_timezone_set("Africa/Addis_Ababa");
session_set_cookie_params(["path" => "/", "httponly" => true, "samesite" => "Lax"]);
session_start();

if (!isset($_SESSION["id"])) {
    fail(401, "Please log in first.");
}

try {
    $stmt = $pdo->prepare("SELECT role FROM members WHERE id = ?");
    $stmt->execute([$_SESSION["id"]]);
    if (!in_array($stmt->fetchColumn(), ["admin", "student_affairs"], true)) {
        fail(403, "Only university staff can view reports.");
    }

    $count = fn($sql) => (int) $pdo->query($sql)->fetchColumn();

    $summary = [
        "Students" => $count("SELECT COUNT(*) FROM members WHERE role = 'student'"),
        "Students in clubs" => $count("SELECT COUNT(DISTINCT member_id) FROM club_memberships WHERE status = 'approved'"),
        "Clubs" => $count("SELECT COUNT(*) FROM clubs"),
        "Pending applications" => $count("SELECT COUNT(*) FROM club_memberships WHERE status = 'pending'"),
        "Events" => $count("SELECT COUNT(*) FROM events"),
        "Event registrations" => $count("SELECT COUNT(*) FROM event_registrations"),
    ];

    $clubs = $pdo->query(
        "SELECT c.name AS Club, c.category AS Category,
                COALESCE(SUM(cm.status = 'approved'), 0) AS Members,
                COALESCE(SUM(cm.status = 'pending'), 0) AS Pending
         FROM clubs c
         LEFT JOIN club_memberships cm ON cm.club_id = c.id
         GROUP BY c.id, c.name, c.category
         ORDER BY Members DESC, c.name"
    )->fetchAll(PDO::FETCH_ASSOC);

    $stmt = $pdo->prepare(
        "SELECT e.title AS Event, e.event_date AS Date,
                CASE WHEN e.status = 'published' AND e.event_date > ? THEN 'upcoming'
                     WHEN e.status = 'published' THEN 'completed'
                     ELSE e.status END AS Status,
                COUNT(er.id) AS Registrations
         FROM events e
         LEFT JOIN event_registrations er ON er.event_id = e.id
         GROUP BY e.id, e.title, e.event_date, e.status
         ORDER BY e.event_date DESC"
    );
    $stmt->execute([date("Y-m-d H:i:s")]);

    echo json_encode([
        "success" => true,
        "summary" => $summary,
        "clubs" => $clubs,
        "events" => $stmt->fetchAll(PDO::FETCH_ASSOC)
    ]);

} catch (PDOException $e) {
    error_log($e->getMessage());
    fail(500, "Unable to build the reports.");
}