<?php
require_once __DIR__ . '/../includes/db.php';
session_start();

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['success' => false, 'message' => 'Method not allowed']);
    exit;
}

$data = json_decode(file_get_contents('php://input'), true);

$email = trim($data['email'] ?? '');
$password = $data['password'] ?? '';

// Validation
if (empty($email) || empty($password)) {
    http_response_code(400);
    echo json_encode(['success' => false, 'message' => 'Email and password are required.']);
    exit;
}

// Find user
$stmt = $conn->prepare("SELECT UserID, Name, Email, Password, Admin, Department, Verified FROM Users WHERE Email = ?");
$stmt->bind_param("s", $email);
$stmt->execute();
$result = $stmt->get_result();

if ($result->num_rows === 0) {
    http_response_code(401);
    echo json_encode(['success' => false, 'message' => 'Invalid email or password.']);
    exit;
}

$user = $result->fetch_assoc();

// Verify password
if (!password_verify($password, $user['Password'])) {
    http_response_code(401);
    echo json_encode(['success' => false, 'message' => 'Invalid email or password.']);
    exit;
}

// Check verification status
if ($user['Verified'] == 0) {
    http_response_code(403);
    echo json_encode([
        'success' => false,
        'message' => 'Your account is pending verification. Please contact an administrator.',
        'code' => 'UNVERIFIED'
    ]);
    exit;
}

if ($user['Verified'] == -1) {
    http_response_code(403);
    echo json_encode([
        'success' => false,
        'message' => 'Your account has been rejected. Please contact an administrator for more information.',
        'code' => 'REJECTED'
    ]);
    exit;
}

// Set session
$_SESSION['user_id'] = $user['UserID'];
$_SESSION['user_name'] = $user['Name'];
$_SESSION['user_email'] = $user['Email'];
$_SESSION['admin'] = $user['Admin'];
$_SESSION['department'] = $user['Department'];
$_SESSION['verified'] = $user['Verified'];

echo json_encode([
    'success' => true,
    'message' => 'Login successful!',
    'user' => [
        'id' => $user['UserID'],
        'name' => $user['Name'],
        'email' => $user['Email'],
        'admin' => (int)$user['Admin'],
        'department' => (int)$user['Department'],
        'verified' => (int)$user['Verified']
    ]
]);

$stmt->close();
$conn->close();
?>
