<?php
// Include after database.php. Records successful staff and president changes.
register_shutdown_function(function () {
    global $pdo;
    $method = $_SERVER["REQUEST_METHOD"];
    if (!in_array($method, ["POST", "PUT", "DELETE"], true)
        || http_response_code() >= 400 || empty($_SESSION["id"])) {
        return;
    }
    // Keep only harmless fields, never passwords
    $data = json_decode(file_get_contents("php://input"), true);
    $data = is_array($data) ? $data : [];
    $keep = array_intersect_key($data + $_GET, array_flip(
        ["id", "action", "decision", "status", "role", "title", "name", "clubId", "memberId", "membershipId", "active"]
    ));
    try {
        $pdo->prepare("INSERT INTO activity_logs (member_id, page, method, details) VALUES (?, ?, ?, ?)")
            ->execute([$_SESSION["id"], basename($_SERVER["SCRIPT_NAME"], ".php"), $method,
                       substr(json_encode($keep), 0, 500)]);
    } catch (PDOException $e) {
        error_log($e->getMessage());
    }
});