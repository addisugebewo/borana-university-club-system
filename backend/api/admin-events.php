<?php

require_once "require-admin.php";
require_once "../config/database.php";

function respond($code, $body) {
    http_response_code($code);
    echo json_encode($body);
    exit;
}

function fail($code, $message) {
    respond($code, ["success" => false, "message" => $message]);
}

function toDateTime($value, $label) {
    $date = DateTime::createFromFormat("Y-m-d\TH:i", $value);
    if (!$date || $date->format("Y-m-d\TH:i") !== $value) {
        fail(400, "Invalid $label.");
    }
    return $date->format("Y-m-d H:i:s");
}

date_default_timezone_set("Africa/Addis_Ababa");

// Add a public announcement for an upcoming published event
function announceEvent($pdo, $event) {
    $now = date("Y-m-d H:i:s");
    if ($event["event_date"] <= $now) {
        return;
    }
    $title = "New event: " . $event["title"];
    preg_match('/^.{0,200}/us', $title, $short);
    $body = $event["description"]
        . "\nDate: " . date("F j, Y, g:i A", strtotime($event["event_date"]))
        . "\nLocation: " . $event["location"];

    $pdo->prepare(
        "INSERT INTO announcements
         (title, body, category, status, publish_at, expires_at, created_by)
         VALUES (?, ?, 'Event Announcements', 'published', ?, ?, ?)"
    )->execute([$short[0], $body, $now, $event["event_date"], $_SESSION["id"]]);
}

$method = $_SERVER["REQUEST_METHOD"];

try {
    if ($method === "GET") {
        $stmt = $pdo->query("SELECT * FROM events ORDER BY event_date DESC");
        respond(200, ["success" => true, "events" => $stmt->fetchAll(PDO::FETCH_ASSOC)]);
    }

    if ($method === "DELETE") {
        $id = filter_var($_GET["id"] ?? null, FILTER_VALIDATE_INT);
        if (!$id) {
            fail(400, "Valid event ID is required.");
        }
        $stmt = $pdo->prepare("DELETE FROM events WHERE id = ?");
        $stmt->execute([$id]);
        if ($stmt->rowCount() === 0) {
            fail(404, "Event not found.");
        }
        respond(200, ["success" => true, "message" => "Event deleted successfully."]);
    }

    if ($method !== "POST" && $method !== "PUT") {
        fail(405, "Method not allowed.");
    }

    $data = json_decode(file_get_contents("php://input"), true);
    $fields = [];
    foreach (["title", "description", "category", "location", "event_date"] as $key) {
        $fields[$key] = trim($data[$key] ?? "");
        if ($fields[$key] === "") {
            fail(400, "All event fields are required.");
        }
    }
    $fields["event_date"] = toDateTime($fields["event_date"], "event date");

    // Optional fields are changed only when they are sent
    if (array_key_exists("capacity", $data)) {
        $fields["capacity"] = null;
        if ($data["capacity"] !== "" && $data["capacity"] !== null) {
            $capacity = filter_var($data["capacity"], FILTER_VALIDATE_INT, ["options" => ["min_range" => 1]]);
            if ($capacity === false) {
                fail(400, "Capacity must be a positive number.");
            }
            $fields["capacity"] = $capacity;
        }
    }
    foreach (["registration_deadline", "end_time"] as $key) {
        if (array_key_exists($key, $data)) {
            $fields[$key] = $data[$key] ? toDateTime($data[$key], $key) : null;
        }
    }
    if (!empty($fields["registration_deadline"]) && $fields["registration_deadline"] > $fields["event_date"]) {
        fail(400, "The deadline must not be after the event starts.");
    }
    if (!empty($fields["end_time"]) && $fields["end_time"] <= $fields["event_date"]) {
        fail(400, "The end time must be after the start time.");
    }
    if (array_key_exists("status", $data)) {
        if (!in_array($data["status"], ["draft", "pending", "published", "cancelled", "completed"], true)) {
            fail(400, "Invalid status.");
        }
        $fields["status"] = $data["status"];
    }

    // Column names below come only from this file, never from user input
    $columns = array_keys($fields);

    if ($method === "POST") {
        $marks = implode(",", array_fill(0, count($columns), "?"));
        $stmt = $pdo->prepare("INSERT INTO events (" . implode(",", $columns) . ") VALUES ($marks)");
        $stmt->execute(array_values($fields));
        $newId = $pdo->lastInsertId();
        if (($fields["status"] ?? "published") === "published") {
            announceEvent($pdo, $fields);
        }
        respond(200, ["success" => true, "message" => "Event added successfully.", "id" => $newId]);
    }

    $id = filter_var($data["id"] ?? null, FILTER_VALIDATE_INT);
    if (!$id) {
        fail(400, "Valid event ID is required.");
    }
    $check = $pdo->prepare("SELECT status FROM events WHERE id = ?");
    $check->execute([$id]);
    $oldStatus = $check->fetchColumn();
    if ($oldStatus === false) {
        fail(404, "Event not found.");
    }

    $set = implode(", ", array_map(fn($c) => "$c = ?", $columns));
    $stmt = $pdo->prepare("UPDATE events SET $set WHERE id = ?");
    $stmt->execute([...array_values($fields), $id]);
    // Announce only when the event becomes published
    if ($oldStatus !== "published" && ($fields["status"] ?? "") === "published") {
        announceEvent($pdo, $fields);
    }
    respond(200, ["success" => true, "message" => "Event updated successfully."]);

} catch (PDOException $e) {
    error_log($e->getMessage());
    fail(500, "A database error occurred.");
}