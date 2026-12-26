<?php

require_once "require-student.php"; // also connects to the database

function respond($code, $message) {
    http_response_code($code);
    echo json_encode(["success" => $code < 400, "message" => $message]);
    exit;
}

if ($_SERVER["REQUEST_METHOD"] !== "POST") {
    respond(405, "Method not allowed.");
}

$data = json_decode(file_get_contents("php://input"), true);
$clubId = filter_var($data["clubId"] ?? null, FILTER_VALIDATE_INT);
if (!$clubId) {
    respond(400, "Valid club ID is required.");
}

try {
    $stmt = $pdo->prepare("SELECT 1 FROM club_leaders WHERE club_id = ? AND member_id = ?");
    $stmt->execute([$clubId, $_SESSION["id"]]);
    if ($stmt->fetchColumn()) {
        respond(409, "You are the president. Ask the admin to choose another president first.");
    }

    // Rejected records stay, so leaving cannot be used to apply again
    $stmt = $pdo->prepare(
        "DELETE FROM club_memberships
         WHERE club_id = ? AND member_id = ? AND status IN ('approved', 'pending')"
    );
    $stmt->execute([$clubId, $_SESSION["id"]]);
    if ($stmt->rowCount() === 0) {
        respond(404, "Membership not found.");
    }
    respond(200, "Done. You are no longer on this club's list.");

} catch (PDOException $e) {
    error_log($e->getMessage());
    respond(500, "Unable to leave the club.");
}