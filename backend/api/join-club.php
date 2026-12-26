<?php

require_once "require-student.php";
require_once "../config/database.php";

function respond($code, $body) {
    http_response_code($code);
    echo json_encode($body);
    exit;
}

if ($_SERVER["REQUEST_METHOD"] !== "POST") {
    respond(405, ["success" => false, "message" => "Method not allowed."]);
}
if (stripos($_SERVER["CONTENT_TYPE"] ?? "", "application/json") !== 0) {
    respond(415, ["success" => false, "message" => "JSON is required."]);
}

$data = json_decode(file_get_contents("php://input"), true);
$clubId = filter_var($data["clubId"] ?? null, FILTER_VALIDATE_INT);

if (!$clubId) {
    respond(400, ["success" => false, "message" => "Valid club ID is required."]);
}

try {
    $check = $pdo->prepare("SELECT id FROM clubs WHERE id = ? AND is_active = 1");
    $check->execute([$clubId]);
    if (!$check->fetch()) {
        respond(404, ["success" => false, "message" => "Club not found."]);
    }

    $pdo->beginTransaction();

    $pdo->prepare(
        "INSERT INTO club_memberships (member_id, club_id, status)
         VALUES (?, ?, 'pending')"
    )->execute([$_SESSION["id"], $clubId]);

    // Tell the club president, if the club has one
    $pdo->prepare(
        "INSERT INTO notifications (member_id, message)
         SELECT cl.member_id, CONCAT('New membership application for ', c.name, '.')
         FROM club_leaders cl
         JOIN clubs c ON c.id = cl.club_id
         WHERE cl.club_id = ?"
    )->execute([$clubId]);

    $pdo->commit();
    respond(201, ["success" => true, "message" => "Application sent. Waiting for approval."]);

} catch (PDOException $e) {
    if ($pdo->inTransaction()) {
        $pdo->rollBack();
    }
    if ($e->getCode() === "23000") {
        respond(409, ["success" => false, "message" => "You have already applied to this club."]);
    }
    error_log($e->getMessage());
    respond(500, ["success" => false, "message" => "Unable to apply to the club."]);
}