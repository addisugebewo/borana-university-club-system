<?php

require_once "require-student.php"; // login, JSON check and database
date_default_timezone_set("Africa/Addis_Ababa");

function respond($code, $message, $extra = []) {
    http_response_code($code);
    echo json_encode(["success" => $code < 400, "message" => $message] + $extra);
    exit;
}

$userId = $_SESSION["id"];

try {
    $stmt = $pdo->prepare(
        "SELECT c.id, c.name FROM club_leaders cl
         JOIN clubs c ON c.id = cl.club_id
         WHERE cl.member_id = ? AND c.is_active = 1"
    );
    $stmt->execute([$userId]);
    $clubs = $stmt->fetchAll(PDO::FETCH_KEY_PAIR); // id => name
    if (!$clubs) {
        respond(403, "Only a club president can propose events.");
    }

    if ($_SERVER["REQUEST_METHOD"] === "GET") {
        $marks = implode(",", array_fill(0, count($clubs), "?"));
        $stmt = $pdo->prepare(
            "SELECT id, title, event_date, status FROM events
             WHERE club_id IN ($marks) ORDER BY id DESC"
        );
        $stmt->execute(array_keys($clubs));
        $list = [];
        foreach ($clubs as $id => $name) {
            $list[] = ["id" => $id, "name" => $name];
        }
        respond(200, "OK", ["clubs" => $list, "events" => $stmt->fetchAll(PDO::FETCH_ASSOC)]);
    }

    $data = json_decode(file_get_contents("php://input"), true);
    $value = fn($key) => is_string($data[$key] ?? null) ? trim($data[$key]) : "";
    $clubId = (int) $value("club_id");
    if (!isset($clubs[$clubId])) {
        respond(403, "Choose your own club.");
    }
    foreach (["title", "description", "location", "event_date"] as $key) {
        if ($value($key) === "") {
            respond(400, "Please fill in all required fields.");
        }
    }
    $date = DateTime::createFromFormat("Y-m-d\TH:i", $value("event_date"));
    if (!$date || $date <= new DateTime()) {
        respond(400, "Choose a future date and time.");
    }
    $capacity = $value("capacity") === "" ? null : filter_var($value("capacity"), FILTER_VALIDATE_INT, ["options" => ["min_range" => 1]]);
    if ($capacity === false) {
        respond(400, "Capacity must be a positive number.");
    }

    $pdo->prepare(
        "INSERT INTO events (title, description, category, location, event_date, capacity, club_id, status)
         VALUES (?, ?, 'Club Event', ?, ?, ?, ?, 'pending')"
    )->execute([$value("title"), $value("description"), $value("location"),
                $date->format("Y-m-d H:i:s"), $capacity, $clubId]);
    respond(201, "Proposal sent for approval.");

} catch (PDOException $e) {
    error_log($e->getMessage());
    respond(500, "Unable to process the proposal.");
}