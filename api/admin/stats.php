<?php
require_once __DIR__ . '/../../includes/db.php';
require_once __DIR__ . '/../../includes/auth_check.php';
requireAdmin();

if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    http_response_code(405);
    echo json_encode(['success' => false, 'message' => 'Method not allowed']);
    exit;
}

$stats = [];

// Total complaints
$result = $conn->query("SELECT COUNT(*) as total FROM Complaints");
$stats['total_complaints'] = (int)$result->fetch_assoc()['total'];

// Complaints by status
$statuses = ['Pending', 'Verified', 'In Progress', 'Resolved', 'Rejected'];
$stats['by_status'] = [];
foreach ($statuses as $status) {
    $stmt = $conn->prepare("SELECT COUNT(*) as count FROM Complaints WHERE Status = ?");
    $stmt->bind_param("s", $status);
    $stmt->execute();
    $stats['by_status'][$status] = (int)$stmt->get_result()->fetch_assoc()['count'];
    $stmt->close();
}

// Total users
$result = $conn->query("SELECT COUNT(*) as total FROM Users");
$stats['total_users'] = (int)$result->fetch_assoc()['total'];

// Pending verifications
$result = $conn->query("SELECT COUNT(*) as total FROM Users WHERE Verified = 0");
$stats['pending_users'] = (int)$result->fetch_assoc()['total'];

// Total departments
$result = $conn->query("SELECT COUNT(*) as total FROM Departments");
$stats['total_departments'] = (int)$result->fetch_assoc()['total'];

// Complaints by department
$sql = "SELECT d.Name, COUNT(c.ComplaintID) as count 
        FROM Departments d 
        LEFT JOIN Complaints c ON d.DepartmentID = c.DepartmentID 
        GROUP BY d.DepartmentID, d.Name 
        ORDER BY count DESC";
$result = $conn->query($sql);
$stats['by_department'] = [];
while ($row = $result->fetch_assoc()) {
    $stats['by_department'][] = [
        'name' => $row['Name'],
        'count' => (int)$row['count']
    ];
}

// Resolution rate
if ($stats['total_complaints'] > 0) {
    $stats['resolution_rate'] = round(($stats['by_status']['Resolved'] / $stats['total_complaints']) * 100, 1);
} else {
    $stats['resolution_rate'] = 0;
}

// Recent complaints (last 5)
$sql = "SELECT c.ComplaintID, c.Category, c.Status, c.CreatedAt, u.Name as UserName 
        FROM Complaints c 
        LEFT JOIN Users u ON c.UserID = u.UserID 
        ORDER BY c.CreatedAt DESC LIMIT 5";
$result = $conn->query($sql);
$stats['recent'] = [];
while ($row = $result->fetch_assoc()) {
    $stats['recent'][] = $row;
}

echo json_encode([
    'success' => true,
    'stats' => $stats
]);

$conn->close();
?>
