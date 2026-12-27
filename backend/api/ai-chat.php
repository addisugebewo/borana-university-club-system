<?php

// ==========================================
// 1. CORS CONFIGURATION
// ==========================================

$allowedOrigins = [
    'http://localhost:5173',
    'http://127.0.0.1:5173'
];

$origin = $_SERVER['HTTP_ORIGIN'] ?? '';

if (in_array($origin, $allowedOrigins, true)) {
    header("Access-Control-Allow-Origin: $origin");
    header('Access-Control-Allow-Credentials: true');
    header('Access-Control-Allow-Methods: POST, OPTIONS');
    header('Access-Control-Allow-Headers: Content-Type');
}

header('Vary: Origin');
header('Content-Type: application/json; charset=utf-8');

// Handle browser preflight request
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit;
}


// ==========================================
// 2. CHECK REQUEST METHOD
// ==========================================

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode([
        'error' => 'Method not allowed'
    ]);
    exit;
}


// ==========================================
// 3. PHP SESSION CONFIGURATION
// ==========================================

if (session_status() === PHP_SESSION_NONE) {

    session_set_cookie_params([
        'lifetime' => 0,
        'path' => '/',
        'secure' => false,
        'httponly' => true,
        'samesite' => 'Lax'
    ]);

    session_start();
}


// ==========================================
// 4. CHECK LOGIN SESSION
// ==========================================

// login.php creates $_SESSION["id"]
// Therefore, we must check the same variable.

if (empty($_SESSION['id'])) {
    http_response_code(401);

    echo json_encode([
        'error' => 'Please log in first'
    ]);

    exit;
}


// ==========================================
// 5. READ AND VALIDATE MESSAGE
// ==========================================

$input = json_decode(file_get_contents('php://input'), true);

$message = '';

if (is_array($input) && isset($input['message']) && is_string($input['message'])) {
    $message = trim($input['message']);
}

$messageLength = function_exists('mb_strlen')
    ? mb_strlen($message)
    : strlen($message);

if ($message === '' || $messageLength > 1000) {
    http_response_code(400);

    echo json_encode([
        'error' => 'Enter a message containing between 1 and 1000 characters'
    ]);

    exit;
}


// ==========================================
// 6. GET GEMINI API KEY
// ==========================================

$apiKey = getenv('GEMINI_API_KEY');

if (!$apiKey && isset($_ENV['GEMINI_API_KEY'])) {
    $apiKey = $_ENV['GEMINI_API_KEY'];
}

if (!$apiKey) {
    http_response_code(500);

    echo json_encode([
        'error' => 'GEMINI_API_KEY is not set on Apache'
    ]);

    exit;
}


// ==========================================
// 7. CONNECT TO DATABASE
// ==========================================

require_once __DIR__ . '/../config/database.php';

$contextParts = [];

if (isset($pdo) && $pdo instanceof PDO) {

    try {

        // Get available clubs
        $clubs = $pdo->query(
            'SELECT name, description FROM clubs LIMIT 15'
        )->fetchAll(PDO::FETCH_ASSOC);

        foreach ($clubs as $club) {

            $contextParts[] =
                'Club: ' . $club['name'] .
                ' - ' . ($club['description'] ?? '');
        }


        // Get available events
        $events = $pdo->query(
            'SELECT title, event_date, location
             FROM events
             ORDER BY event_date DESC
             LIMIT 10'
        )->fetchAll(PDO::FETCH_ASSOC);

        foreach ($events as $event) {

            $contextParts[] =
                'Event: ' . $event['title'] .
                ' (' . ($event['event_date'] ?? '') .
                ', ' . ($event['location'] ?? '') . ')';
        }

    } catch (PDOException $e) {

        error_log('AI database context error: ' . $e->getMessage());

        // Continue without database context if these queries fail.
    }

} else {

    error_log('AI assistant: PDO database connection not available.');
}


// ==========================================
// 8. CREATE AI SYSTEM PROMPT
// ==========================================

$systemPrompt =
    "You are the official AI assistant for Borana University Club and Event Management System. "

    . "Help students understand available clubs, university events, "
    . "club activities, and other information provided by the system. "

    . "Answer clearly and concisely using the available public information. "

    . "If the requested information is unavailable, explain that you do not have that information. "

    . "Do not invent club names, events, dates, or other university information.\n\n"

    . implode("\n", $contextParts);


// ==========================================
// 9. PREPARE GEMINI REQUEST
// ==========================================

$payload = [

    'systemInstruction' => [
        'parts' => [
            [
                'text' => $systemPrompt
            ]
        ]
    ],

    'contents' => [
        [
            'role' => 'user',

            'parts' => [
                [
                    'text' => $message
                ]
            ]
        ]
    ]

];

$jsonPayload = json_encode($payload, JSON_UNESCAPED_UNICODE);

if ($jsonPayload === false) {

    http_response_code(500);

    echo json_encode([
        'error' => 'Could not prepare AI request'
    ]);

    exit;
}


// ==========================================
// 10. SEND REQUEST TO GEMINI API
// ==========================================
$url = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key='
    . urlencode($apiKey);

$ch = curl_init($url);

if ($ch === false) {

    http_response_code(500);

    echo json_encode([
        'error' => 'Could not initialize AI connection'
    ]);

    exit;
}

curl_setopt_array($ch, [

    CURLOPT_RETURNTRANSFER => true,

    CURLOPT_POST => true,

    CURLOPT_HTTPHEADER => [
        'Content-Type: application/json'
    ],

    CURLOPT_POSTFIELDS => $jsonPayload,

    CURLOPT_TIMEOUT => 25

]);

$raw = curl_exec($ch);

$curlError = curl_error($ch);

$httpCode = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);

curl_close($ch);


// ==========================================
// 11. HANDLE GEMINI API ERRORS
// ==========================================

if ($raw === false) {

    error_log('Gemini connection error: ' . $curlError);

    http_response_code(502);

    echo json_encode([
        'error' => 'Could not connect to the AI service'
    ]);

    exit;
}

$data = json_decode($raw, true);

if ($httpCode < 200 || $httpCode >= 300) {

    $providerMessage = $data['error']['message'] ?? 'Unknown Gemini API error';

    error_log(
        'Gemini API error. HTTP ' . $httpCode .
        ': ' . $providerMessage
    );

    http_response_code(502);

    echo json_encode([
        'error' => 'AI service request failed. Check the Apache error log.'
    ]);

    exit;
}


// ==========================================
// 12. GET AI RESPONSE
// ==========================================

$reply = $data['candidates'][0]['content']['parts'][0]['text']
    ?? 'Sorry, no response was returned by the AI service.';


// ==========================================
// 13. SEND RESPONSE TO REACT
// ==========================================

echo json_encode([
    'success' => true,
    'reply' => $reply
], JSON_UNESCAPED_UNICODE);

exit;

?>