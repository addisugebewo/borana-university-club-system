<?php

header("Content-Type: application/json; charset=UTF-8");
header("Access-Control-Allow-Origin: http://localhost:5173");
header("Access-Control-Allow-Credentials: true");
header("Access-Control-Allow-Methods: GET, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type");

if ($_SERVER["REQUEST_METHOD"] === "OPTIONS") {
    http_response_code(200);
    exit;
}

require_once "../config/database.php";

try {
    $totalClubs = (int) $pdo->query("SELECT COUNT(*) FROM clubs")->fetchColumn();

    $upcomingEvents = (int) $pdo->query(
        "SELECT COUNT(*) FROM events WHERE event_date >= NOW()"
    )->fetchColumn();

    // Only approved memberships count
    $totalMembers = (int) $pdo->query(
        "SELECT COUNT(*) FROM club_memberships WHERE status = 'approved'"
    )->fetchColumn();

    $studentActivities = (int) $pdo->query(
        "SELECT COUNT(*) FROM event_registrations"
    )->fetchColumn();

    echo json_encode([
        "success" => true,
        "data" => [
            "totalClubs" => $totalClubs,
            "upcomingEvents" => $upcomingEvents,
            "totalMembers" => $totalMembers,
            "studentActivities" => $studentActivities
        ]
    ]);

} catch (PDOException $e) {
    error_log($e->getMessage());
    http_response_code(500);
    echo json_encode([
        "success" => false,
        "message" => "Unable to retrieve university statistics."
    ]);
}