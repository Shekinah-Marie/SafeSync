<?php
header("Access-Control-Allow-Origin: http://localhost:3000");
header("Access-Control-Allow-Methods: GET, POST, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type, Authorization, X-Requested-With");
header("Access-Control-Allow-Credentials: true");
header('Content-Type: application/json');

// === Handle preflight (OPTIONS) requests ===
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

include('db.php');

// === Optional filters ===
$device_id = isset($_GET['device_id']) ? intval($_GET['device_id']) : null;
$limit = isset($_GET['limit']) ? intval($_GET['limit']) : 10; // last 10 logs by default

$sql = "SELECT account_id, name, confidence, timestamp FROM face_logs ";
$params = [];

if ($device_id) {
    $sql .= "WHERE account_id = ? ";
    $params[] = $device_id;
}

$sql .= "ORDER BY id DESC LIMIT ? ";
$params[] = $limit;

$stmt = $conn->prepare($sql);

if (!$stmt) {
    echo json_encode([
        "status" => "error",
        "message" => "SQL prepare failed",
        "error" => $conn->error
    ]);
    exit;
}

// === Bind params dynamically ===
if (count($params) == 2) {
    $stmt->bind_param("ii", $params[0], $params[1]);
} elseif (count($params) == 1) {
    $stmt->bind_param("i", $params[0]);
}

$stmt->execute();
$result = $stmt->get_result();

$logs = [];
while ($row = $result->fetch_assoc()) {
    $logs[] = [
        "account_id" => $row['account_id'],
        "name" => $row['name'],
        "confidence" => $row['confidence'],
        "time" => $row['timestamp']
    ];
}

echo json_encode($logs);

$stmt->close();
$conn->close();
?>
