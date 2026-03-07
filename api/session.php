<?php
require_once __DIR__ . '/../includes/db.php';
require_once __DIR__ . '/../includes/auth_check.php';

if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    http_response_code(405);
    echo json_encode(['success' => false, 'message' => 'Method not allowed']);
    exit;
}

if (!isset($_SESSION['user_id'])) {
    echo json_encode([
        'success' => false,
        'logged_in' => false,
        'message' => 'Not logged in.'
    ]);
    exit;
}

// Get fresh user data from DB
$stmt = $conn->prepare("SELECT UserID, Name, Email, Admin, Department, Verified, Phone, CreatedAt FROM Users WHERE UserID = ?");
$stmt->bind_param("i", $_SESSION['user_id']);
$stmt->execute();
$result = $stmt->get_result();

if ($result->num_rows === 0) {
    session_destroy();
    echo json_encode([
        'success' => false,
        'logged_in' => false,
        'message' => 'User not found.'
    ]);
    exit;
}

$user = $result->fetch_assoc();

// Get department name if assigned
$deptName = null;
if ($user['Department'] > 0) {
    $deptStmt = $conn->prepare("SELECT Name FROM Departments WHERE DepartmentID = ?");
    $deptStmt->bind_param("i", $user['Department']);
    $deptStmt->execute();
    $deptResult = $deptStmt->get_result();
    if ($deptResult->num_rows > 0) {
        $deptName = $deptResult->fetch_assoc()['Name'];
    }
    $deptStmt->close();
}

// Update session with fresh data
$_SESSION['admin'] = $user['Admin'];
$_SESSION['department'] = $user['Department'];
$_SESSION['verified'] = $user['Verified'];

echo json_encode([
    'success' => true,
    'logged_in' => true,
    'user' => [
        'id' => (int)$user['UserID'],
        'name' => $user['Name'],
        'email' => $user['Email'],
        'phone' => $user['Phone'],
        'admin' => (int)$user['Admin'],
        'department' => (int)$user['Department'],
        'department_name' => $deptName,
        'verified' => (int)$user['Verified'],
        'created_at' => $user['CreatedAt']
    ]
]);

$stmt->close();
$conn->close();
?>
