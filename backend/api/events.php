<?php

header("Content-Type: application/json");
header("Access-Control-Allow-Origin: http://localhost:5173");
header("Access-Control-Allow-Methods: GET, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type");

if ($_SERVER["REQUEST_METHOD"] === "OPTIONS") {
    exit;
}

require_once "../config/database.php";
date_default_timezone_set("Africa/Addis_Ababa");

try {
    // Only published events that have not started
    $stmt = $pdo->prepare(
        "SELECT e.id, e.title, e.description, e.category, e.location,
                e.event_date, e.capacity, e.registration_deadline,
                (SELECT COUNT(*) FROM event_registrations er
                 WHERE er.event_id = e.id) AS registered_count
         FROM events e
         WHERE e.status = 'published' AND e.event_date > ?
         ORDER BY e.event_date ASC"
    );
    $now = date("Y-m-d H:i:s");
    $stmt->execute([$now]);
    $events = $stmt->fetchAll(PDO::FETCH_ASSOC);

    foreach ($events as &$event) {
        $event["is_full"] = $event["capacity"] !== null
            && $event["registered_count"] >= $event["capacity"];
        $event["is_closed"] = $event["registration_deadline"] !== null
            && $event["registration_deadline"] < $now;
    }
    unset($event);

    echo json_encode(["success" => true, "data" => $events]);

} catch (PDOException $e) {
    error_log($e->getMessage());
    http_response_code(500);
    echo json_encode(["success" => false, "message" => "Unable to retrieve events"]);
}