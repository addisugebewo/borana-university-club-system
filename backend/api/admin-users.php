<?php

require_once "require-admin.php"; // also connects to the database

function respond($code, $message, $extra = []) {
    http_response_code($code);
    echo json_encode(["success" => $code < 400, "message" => $message] + $extra);
    exit;
}

try {
    if ($_SERVER["REQUEST_METHOD"] === "GET") {
        $users = $pdo->query(
            "SELECT id, full_name, student_id, email, role, is_active
             FROM members ORDER BY full_name"
        )->fetchAll(PDO::FETCH_ASSOC);
        respond(200, "OK", ["users" => $users]);
    }
    if ($_SERVER["REQUEST_METHOD"] !== "POST") {
        respond(405, "Method not allowed.");
    }

    $data = json_decode(file_get_contents("php://input"), true);
    $id = filter_var($data["id"] ?? null, FILTER_VALIDATE_INT);
    $action = $data["action"] ?? "";

    if (!$id) {
        respond(400, "Valid user ID is required.");
    }
    if ($id === (int) $_SESSION["id"]) {
        respond(400, "You cannot change your own account here.");
    }
    $check = $pdo->prepare("SELECT id FROM members WHERE id = ?");
    $check->execute([$id]);
    if (!$check->fetch()) {
        respond(404, "User not found.");
    }

    if ($action === "reset") {
        // Random temporary password, shown to the admin once
        $temporary = "Bu" . bin2hex(random_bytes(5)) . "7";
        $pdo->prepare("UPDATE members SET password = ? WHERE id = ?")
            ->execute([password_hash($temporary, PASSWORD_DEFAULT), $id]);
        respond(200, "Temporary password: $temporary");
    }

    if ($action === "deactivate") {
        // Also remove staff and president permissions
        $pdo->beginTransaction();
        $pdo->prepare("UPDATE members SET is_active = 0, role = 'student' WHERE id = ?")->execute([$id]);
        $pdo->prepare("DELETE FROM club_leaders WHERE member_id = ?")->execute([$id]);
        $pdo->commit();
        respond(200, "Account deactivated.");
    }

    if ($action === "activate") {
        $pdo->prepare("UPDATE members SET is_active = 1 WHERE id = ?")->execute([$id]);
        respond(200, "Account activated.");
    }

    $role = $data["role"] ?? "";
    if ($action === "role" && in_array($role, ["student", "student_affairs", "admin"], true)) {
        $pdo->prepare("UPDATE members SET role = ? WHERE id = ?")->execute([$role, $id]);
        respond(200, "Role updated.");
    }
    respond(400, "Invalid request.");

} catch (PDOException $e) {
    if ($pdo->inTransaction()) {
        $pdo->rollBack();
    }
    error_log($e->getMessage());
    respond(500, "A database error occurred.");
}