<?php

header("Content-Type: application/json");

echo json_encode([
    "success" => true,
    "message" => "Welcome to Borana University Club and Event Management API",
    "version" => "1.0",
    "availableEndpoints" => [
        "clubs" => "/api/clubs.php",
        "events" => "/api/events.php",
        "statistics" => "/api/stats.php",
        "register" => "/api/register.php",
        "login" => "/api/login.php"
    ]
]);

?>