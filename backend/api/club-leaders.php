<?php

require_once "require-admin.php";
require_once "../config/database.php";

function respond($code, $body) {
    http_response_code($code);
    echo json_encode($body);
    exit;
}

$method = $_SERVER["REQUEST_METHOD"];

try {
    if ($method === "GET") {
        $clubs = $pdo->query(
            "SELECT c.id, c.name, c.is_active, cl.member_id AS president_id
             FROM clubs c
             LEFT JOIN club_leaders cl ON cl.club_id = c.id
             ORDER BY c.name"
        )->fetchAll(PDO::FETCH_ASSOC);

        // Only approved student members can be president
        $members = $pdo->query(
            "SELECT cm.club_id, m.id, m.full_name, m.student_id
             FROM club_memberships cm
             JOIN members m ON m.id = cm.member_id
             WHERE cm.status = 'approved' AND m.role = 'student'
             ORDER BY m.full_name"
        )->fetchAll(PDO::FETCH_ASSOC);

        respond(200, ["success" => true, "clubs" => $clubs, "members" => $members]);
    }

    if ($method !== "POST") {
        respond(405, ["success" => false, "message" => "Method not allowed."]);
    }
    if (stripos($_SERVER["CONTENT_TYPE"] ?? "", "application/json") !== 0) {
        respond(415, ["success" => false, "message" => "JSON is required."]);
    }

    $data = json_decode(file_get_contents("php://input"), true);
    $clubId = filter_var($data["clubId"] ?? null, FILTER_VALIDATE_INT);

    // Activate or deactivate a club without deleting its records
    if ($clubId && isset($data["active"])) {
        $active = $data["active"] ? 1 : 0;
        $pdo->prepare("UPDATE clubs SET is_active = ? WHERE id = ?")->execute([$active, $clubId]);
        respond(200, ["success" => true, "message" => $active ? "Club activated." : "Club deactivated."]);
    }
    $memberId = filter_var($data["memberId"] ?? 0, FILTER_VALIDATE_INT);

    if (!$clubId || $memberId === false) {
        respond(400, ["success" => false, "message" => "Invalid request."]);
    }

    $check = $pdo->prepare("SELECT id FROM clubs WHERE id = ?");
    $check->execute([$clubId]);
    if (!$check->fetch()) {
        respond(404, ["success" => false, "message" => "Club not found."]);
    }

    $name = null;
    if ($memberId) {
        $stmt = $pdo->prepare(
            "SELECT m.full_name
             FROM club_memberships cm
             JOIN members m ON m.id = cm.member_id
             WHERE cm.club_id = ? AND m.id = ?
               AND cm.status = 'approved' AND m.role = 'student'"
        );
        $stmt->execute([$clubId, $memberId]);
        $name = $stmt->fetchColumn();
        if ($name === false) {
            respond(400, ["success" => false, "message" => "Choose an approved student member."]);
        }
    }

    $pdo->beginTransaction();

    if ($memberId) {
        $pdo->prepare(
            "INSERT INTO club_leaders (club_id, member_id) VALUES (?, ?)
             ON DUPLICATE KEY UPDATE member_id = VALUES(member_id),
                                     assigned_at = current_timestamp()"
        )->execute([$clubId, $memberId]);
    } else {
        $pdo->prepare("DELETE FROM club_leaders WHERE club_id = ?")->execute([$clubId]);
    }

    // Keep the old president name column in step
    $pdo->prepare("UPDATE clubs SET president = ? WHERE id = ?")->execute([$name, $clubId]);

    $pdo->commit();
    respond(200, ["success" => true, "message" => $memberId ? "President assigned." : "President removed."]);

} catch (PDOException $e) {
    if ($pdo->inTransaction()) {
        $pdo->rollBack();
    }
    error_log($e->getMessage());
    respond(500, ["success" => false, "message" => "A database error occurred."]);
}