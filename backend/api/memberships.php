<?php

header("Content-Type: application/json");
header("Access-Control-Allow-Origin: http://localhost:5173");
header("Access-Control-Allow-Credentials: true");
header("Access-Control-Allow-Methods: GET, POST, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type");

$method = $_SERVER["REQUEST_METHOD"];
if ($method === "OPTIONS") {
    exit;
}

function respond($code, $body) {
    http_response_code($code);
    echo json_encode($body);
    exit;
}

if ($method !== "GET" && $method !== "POST") {
    respond(405, ["success" => false, "message" => "Method not allowed."]);
}

require_once "../config/database.php";
require_once __DIR__ . "/log-action.php";
session_set_cookie_params(["path" => "/", "httponly" => true, "samesite" => "Lax"]);
session_start();

if (!isset($_SESSION["id"])) {
    respond(401, ["success" => false, "message" => "Please log in first."]);
}
$userId = $_SESSION["id"];

try {
    $stmt = $pdo->prepare("SELECT role FROM members WHERE id = ?");
    $stmt->execute([$userId]);
    $seesAll = in_array($stmt->fetchColumn(), ["admin", "student_affairs"], true);

    $stmt = $pdo->prepare("SELECT club_id FROM club_leaders WHERE member_id = ?");
    $stmt->execute([$userId]);
    $ledClubs = $stmt->fetchAll(PDO::FETCH_COLUMN);

    if (!$seesAll && !$ledClubs) {
        respond(403, ["success" => false, "message" => "Access denied."]);
    }

    // A president handles their own clubs. Staff handle only clubs
    // that have no president yet, so applications never get stuck.
    $conditions = [];
    $params = [];
    if ($seesAll) {
        $conditions[] = "cm.club_id NOT IN (SELECT club_id FROM club_leaders)";
    }
    if ($ledClubs) {
        $marks = implode(",", array_fill(0, count($ledClubs), "?"));
        $conditions[] = "cm.club_id IN ($marks)";
        $params = $ledClubs;
    }
    $scope = " AND (" . implode(" OR ", $conditions) . ")";

    if ($method === "GET") {
        $stmt = $pdo->prepare(
            "SELECT cm.id, cm.joined_at AS applied_at, m.full_name,
                    m.student_id, c.name AS club_name
             FROM club_memberships cm
             JOIN members m ON m.id = cm.member_id
             JOIN clubs c ON c.id = cm.club_id
             WHERE cm.status = 'pending' $scope
             ORDER BY cm.joined_at"
        );
        $stmt->execute($params);
        respond(200, ["success" => true, "data" => $stmt->fetchAll(PDO::FETCH_ASSOC)]);
    }

    if (stripos($_SERVER["CONTENT_TYPE"] ?? "", "application/json") !== 0) {
        respond(415, ["success" => false, "message" => "JSON is required."]);
    }

    $data = json_decode(file_get_contents("php://input"), true);
    $id = filter_var($data["membershipId"] ?? null, FILTER_VALIDATE_INT);
    $status = $data["status"] ?? "";

    if (!$id || !in_array($status, ["approved", "rejected"], true)) {
        respond(400, ["success" => false, "message" => "Invalid request."]);
    }

    $pdo->beginTransaction();

    $stmt = $pdo->prepare(
        "UPDATE club_memberships cm
         SET cm.status = ?, cm.reviewed_by = ?, cm.reviewed_at = NOW()
         WHERE cm.id = ? AND cm.status = 'pending' $scope"
    );
    $stmt->execute(array_merge([$status, $userId, $id], $params));

    if ($stmt->rowCount() === 0) {
        $pdo->rollBack();
        respond(404, ["success" => false, "message" => "Pending application not found."]);
    }

    // Tell the student about the decision
    $pdo->prepare(
        "INSERT INTO notifications (member_id, message)
         SELECT cm.member_id,
                CONCAT('Your application to ', c.name, ' was ', cm.status, '.')
         FROM club_memberships cm
         JOIN clubs c ON c.id = cm.club_id
         WHERE cm.id = ?"
    )->execute([$id]);

    $pdo->commit();
    respond(200, ["success" => true, "message" => "Application $status."]);

} catch (PDOException $e) {
    if ($pdo->inTransaction()) {
        $pdo->rollBack();
    }
    error_log($e->getMessage());
    respond(500, ["success" => false, "message" => "Unable to process the request."]);
}