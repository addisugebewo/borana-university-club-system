<?php

require_once "require-student.php";
require_once "../config/database.php";
date_default_timezone_set("Africa/Addis_Ababa");

function respond($code, $message, $success = false) {
    global $pdo;
    if ($pdo->inTransaction()) {
        $pdo->rollBack();
    }
    http_response_code($code);
    echo json_encode(["success" => $success, "message" => $message]);
    exit;
}

if ($_SERVER["REQUEST_METHOD"] !== "POST") {
    respond(405, "Method not allowed.");
}
if (stripos($_SERVER["CONTENT_TYPE"] ?? "", "application/json") !== 0) {
    respond(415, "JSON is required.");
}

$data = json_decode(file_get_contents("php://input"), true);
$eventId = filter_var($data["eventId"] ?? null, FILTER_VALIDATE_INT);
$memberId = $_SESSION["id"];

if (!$eventId) {
    respond(400, "Valid event ID is required.");
}

try {
    $pdo->beginTransaction();

    // Lock the event so two students cannot take the last place
    $stmt = $pdo->prepare(
        "SELECT event_date, capacity, registration_deadline, status
         FROM events WHERE id = ? FOR UPDATE"
    );
    $stmt->execute([$eventId]);
    $event = $stmt->fetch(PDO::FETCH_ASSOC);
    $now = date("Y-m-d H:i:s");

    if (!$event) {
        respond(404, "Event not found.");
    }
    if ($event["status"] !== "published") {
        respond(400, "This event is not open for registration.");
    }
    if ($event["event_date"] <= $now) {
        respond(400, "Registration is closed for this past event.");
    }
    if ($event["registration_deadline"] !== null && $event["registration_deadline"] < $now) {
        respond(400, "The registration deadline has passed.");
    }

    $stmt = $pdo->prepare(
        "SELECT COUNT(*) AS total, COALESCE(SUM(member_id = ?), 0) AS mine
         FROM event_registrations WHERE event_id = ?"
    );
    $stmt->execute([$memberId, $eventId]);
    $count = $stmt->fetch(PDO::FETCH_ASSOC);

    if ($count["mine"] > 0) {
        respond(409, "You have already registered for this event.");
    }
    if ($event["capacity"] !== null && $count["total"] >= $event["capacity"]) {
        respond(409, "This event is full.");
    }

    $pdo->prepare(
        "INSERT INTO event_registrations (member_id, event_id) VALUES (?, ?)"
    )->execute([$memberId, $eventId]);

    $pdo->commit();
    respond(201, "You successfully registered for the event.", true);

} catch (PDOException $e) {
    error_log($e->getMessage());
    respond(500, "Unable to register for event.");
}