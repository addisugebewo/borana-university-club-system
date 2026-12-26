<?php

require_once "require-student.php";
require_once "../config/database.php";

$memberId = $_SESSION["id"];

try {
    // Approved clubs
    $clubsQuery = $pdo->prepare("
        SELECT c.id, c.name, c.category, c.description, cm.joined_at
        FROM club_memberships cm
        JOIN clubs c ON cm.club_id = c.id
        WHERE cm.member_id = ? AND cm.status = 'approved'
        ORDER BY cm.joined_at DESC
    ");
    $clubsQuery->execute([$memberId]);

    // Pending and rejected applications
    $appsQuery = $pdo->prepare("
        SELECT c.name, cm.status, cm.joined_at AS applied_at
        FROM club_memberships cm
        JOIN clubs c ON c.id = cm.club_id
        WHERE cm.member_id = ? AND cm.status <> 'approved'
        ORDER BY cm.joined_at DESC
    ");
    $appsQuery->execute([$memberId]);

    $eventsQuery = $pdo->prepare("
        SELECT e.id, e.title, e.category, e.location,
               e.event_date, er.registered_at
        FROM event_registrations er
        JOIN events e ON er.event_id = e.id
        WHERE er.member_id = ?
        ORDER BY er.registered_at DESC
    ");
    $eventsQuery->execute([$memberId]);

    echo json_encode([
        "success" => true,
        "clubs" => $clubsQuery->fetchAll(PDO::FETCH_ASSOC),
        "applications" => $appsQuery->fetchAll(PDO::FETCH_ASSOC),
        "events" => $eventsQuery->fetchAll(PDO::FETCH_ASSOC)
    ]);

} catch (PDOException $e) {
    error_log($e->getMessage());
    http_response_code(500);
    echo json_encode([
        "success" => false,
        "message" => "Unable to retrieve student activities."
    ]);
}