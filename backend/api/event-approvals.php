<?php

header("Content-Type: application/json");
header("Access-Control-Allow-Origin: http://localhost:5173");
header("Access-Control-Allow-Credentials: true");
header("Access-Control-Allow-Methods: GET, POST, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type");

if ($_SERVER["REQUEST_METHOD"] === "OPTIONS") {
    exit;
}

function respond($code, $message, $extra = []) {
    http_response_code($code);
    echo json_encode(["success" => $code < 400, "message" => $message] + $extra);
    exit;
}

require_once "../config/database.php";
require_once __DIR__ . "/log-action.php";
date_default_timezone_set("Africa/Addis_Ababa");
session_set_cookie_params(["path" => "/", "httponly" => true, "samesite" => "Lax"]);
session_start();

try {
    $stmt = $pdo->prepare("SELECT role FROM members WHERE id = ? AND is_active = 1");
    $stmt->execute([$_SESSION["id"] ?? 0]);
    if (!in_array($stmt->fetchColumn(), ["admin", "student_affairs"], true)) {
        respond(403, "Only university staff can approve events.");
    }

    if ($_SERVER["REQUEST_METHOD"] === "GET") {
        $rows = $pdo->query(
            "SELECT e.id, e.title, e.description, e.location, e.event_date, c.name AS club
             FROM events e JOIN clubs c ON c.id = e.club_id
             WHERE e.status = 'pending' ORDER BY e.event_date"
        )->fetchAll(PDO::FETCH_ASSOC);
        respond(200, "OK", ["events" => $rows]);
    }

    if (stripos($_SERVER["CONTENT_TYPE"] ?? "", "application/json") !== 0) {
        respond(415, "JSON is required.");
    }
    $data = json_decode(file_get_contents("php://input"), true);
    $id = filter_var($data["id"] ?? null, FILTER_VALIDATE_INT);
    $approve = ($data["decision"] ?? "") === "approve";
    if (!$id || !in_array($data["decision"] ?? "", ["approve", "reject"], true)) {
        respond(400, "Invalid request.");
    }

    $pdo->beginTransaction();
    $stmt = $pdo->prepare("SELECT * FROM events WHERE id = ? AND status = 'pending' FOR UPDATE");
    $stmt->execute([$id]);
    $event = $stmt->fetch(PDO::FETCH_ASSOC);
    if (!$event || ($approve && $event["event_date"] <= date("Y-m-d H:i:s"))) {
        $pdo->rollBack();
        respond(409, "This proposal cannot be decided, or its date has passed.");
    }

    $pdo->prepare("UPDATE events SET status = ? WHERE id = ?")
        ->execute([$approve ? "published" : "cancelled", $id]);

    preg_match('/^.{0,200}/us', $event["title"], $short);
    $notify = $pdo->prepare(
        "INSERT INTO notifications (member_id, message)
         SELECT member_id, ? FROM club_leaders WHERE club_id = ?"
    );
    $notify->execute(["Your event '{$short[0]}' was " . ($approve ? "approved." : "rejected."), $event["club_id"]]);

    if ($approve) {
        // Tell club members and add a public announcement
        $pdo->prepare(
            "INSERT INTO notifications (member_id, message)
             SELECT member_id, ? FROM club_memberships
             WHERE club_id = ? AND status = 'approved'"
        )->execute(["New club event: " . $short[0], $event["club_id"]]);

        $body = $event["description"] . "\nDate: "
            . date("F j, Y, g:i A", strtotime($event["event_date"]))
            . "\nLocation: " . $event["location"];
        $pdo->prepare(
            "INSERT INTO announcements (title, body, category, status, publish_at, expires_at, created_by)
             VALUES (?, ?, 'Event Announcements', 'published', ?, ?, ?)"
        )->execute([$short[0], $body, date("Y-m-d H:i:s"), $event["event_date"], $_SESSION["id"]]);
    }

    $pdo->commit();
    respond(200, $approve ? "Event approved." : "Event rejected.");

} catch (PDOException $e) {
    if ($pdo->inTransaction()) {
        $pdo->rollBack();
    }
    error_log($e->getMessage());
    respond(500, "Unable to process approvals.");
}