<?php

require_once "require-admin.php";
require_once "../config/database.php";

$method = $_SERVER["REQUEST_METHOD"];

function respond($code, $body) {
    http_response_code($code);
    echo json_encode($body);
    exit;
}

try {
    // View all clubs with real approved member counts
    if ($method === "GET") {
        $stmt = $pdo->query(
            "SELECT c.id, c.name, c.category, c.description,
                    c.president, c.created_at,
                    (SELECT COUNT(*) FROM club_memberships cm
                     WHERE cm.club_id = c.id
                       AND cm.status = 'approved') AS members
             FROM clubs c
             ORDER BY c.id DESC"
        );
        respond(200, ["success" => true, "clubs" => $stmt->fetchAll(PDO::FETCH_ASSOC)]);
    }

    // Delete a club
    if ($method === "DELETE") {
        $id = filter_var($_GET["id"] ?? null, FILTER_VALIDATE_INT);
        if (!$id || $id <= 0) {
            respond(400, ["success" => false, "message" => "Valid club ID is required."]);
        }
        $stmt = $pdo->prepare("DELETE FROM clubs WHERE id = ?");
        $stmt->execute([$id]);
        if ($stmt->rowCount() === 0) {
            respond(404, ["success" => false, "message" => "Club not found."]);
        }
        respond(200, ["success" => true, "message" => "Club deleted successfully."]);
    }

    if ($method !== "POST" && $method !== "PUT") {
        respond(405, ["success" => false, "message" => "Method not allowed."]);
    }

    // Add or update a club
    $data = json_decode(file_get_contents("php://input"), true);
    $name = trim($data["name"] ?? "");
    $category = trim($data["category"] ?? "");
    $description = trim($data["description"] ?? "");
    $president = trim($data["president"] ?? "");
    $members = $data["members"] ?? 0;

    if ($name === "" || $category === "" || $description === "") {
        respond(400, ["success" => false, "message" => "Name, category, and description are required."]);
    }
    if (!is_numeric($members) || (int)$members < 0) {
        respond(400, ["success" => false, "message" => "Members must be a non-negative number."]);
    }

    $values = [$name, $category, $description, (int)$members, $president];

    if ($method === "POST") {
        $stmt = $pdo->prepare(
            "INSERT INTO clubs (name, category, description, members, president)
             VALUES (?, ?, ?, ?, ?)"
        );
        $stmt->execute($values);
        respond(200, ["success" => true, "message" => "Club added successfully.", "id" => $pdo->lastInsertId()]);
    }

    $id = filter_var($data["id"] ?? null, FILTER_VALIDATE_INT);
    if (!$id || $id <= 0) {
        respond(400, ["success" => false, "message" => "Valid club ID is required."]);
    }

    $check = $pdo->prepare("SELECT id FROM clubs WHERE id = ?");
    $check->execute([$id]);
    if (!$check->fetch()) {
        respond(404, ["success" => false, "message" => "Club not found."]);
    }

    $stmt = $pdo->prepare(
        "UPDATE clubs
         SET name = ?, category = ?, description = ?, members = ?, president = ?
         WHERE id = ?"
    );
    $values[] = $id;
    $stmt->execute($values);
    respond(200, ["success" => true, "message" => "Club updated successfully."]);

} catch (PDOException $e) {
    error_log($e->getMessage());
    respond(500, ["success" => false, "message" => "A database error occurred."]);
}