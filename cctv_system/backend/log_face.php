<?php
header('Content-Type: application/json');
include('db.php');

// --- Read and validate raw JSON input ---
$rawInput = file_get_contents("php://input");

if (!$rawInput) {
    echo json_encode([
        "status" => "error",
        "message" => "No input received (empty body)"
    ]);
    exit;
}

// Decode JSON safely
$data = json_decode($rawInput, true);

if (json_last_error() !== JSON_ERROR_NONE) {
    echo json_encode([
        "status" => "error",
        "message" => "Invalid JSON format",
        "error" => json_last_error_msg(),
        "raw" => $rawInput
    ]);
    exit;
}

// --- Validate required fields ---
$required = ['account_id', 'name', 'confidence'];
foreach ($required as $field) {
    if (!isset($data[$field])) {
        echo json_encode([
            "status" => "error",
            "message" => "Missing required field: $field",
            "received" => $data
        ]);
        exit;
    }
}

// --- Sanitize and prepare input ---
$account_id = intval($data['account_id']);
$name = trim($data['name']);
$confidence = floatval($data['confidence']);

// --- Insert log entry ---
$sql = "INSERT INTO face_logs (account_id, name, confidence) VALUES (?, ?, ?)";
$stmt = $conn->prepare($sql);

if (!$stmt) {
    echo json_encode([
        "status" => "error",
        "message" => "SQL prepare failed",
        "error" => $conn->error
    ]);
    exit;
}

$stmt->bind_param("isd", $account_id, $name, $confidence);

if ($stmt->execute()) {
    echo json_encode([
        "status" => "success",
        "message" => "Face log recorded successfully",
        "logged" => [
            "account_id" => $account_id,
            "name" => $name,
            "confidence" => $confidence
        ]
    ]);
} else {
    echo json_encode([
        "status" => "error",
        "message" => "Database insert failed",
        "error" => $stmt->error
    ]);
}

$stmt->close();
$conn->close();
?>
