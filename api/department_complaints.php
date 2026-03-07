<?php
require_once __DIR__ . '/../includes/db.php';
require_once __DIR__ . '/../includes/auth_check.php';
requireDepartment();

if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    http_response_code(405);
    echo json_encode(['success' => false, 'message' => 'Method not allowed']);
    exit;
}

$user = getCurrentUser();
$departmentId = intval($_GET['department_id'] ?? $user['department']);
$status = $_GET['status'] ?? '';

// Non-admins can only view their own department
if ($user['admin'] < 1 && $departmentId != $user['department']) {
    http_response_code(403);
    echo json_encode(['success' => false, 'message' => 'Access denied.']);
    exit;
}

$where = ["c.DepartmentID = ?"];
$params = [$departmentId];
$types = 'i';

if (!empty($status)) {
    $where[] = "c.Status = ?";
    $params[] = $status;
    $types .= 's';
}

$whereClause = 'WHERE ' . implode(' AND ', $where);

$sql = "SELECT c.*, u.Name as UserName, u.Email as UserEmail, d.Name as DepartmentName 
        FROM Complaints c 
        LEFT JOIN Users u ON c.UserID = u.UserID 
        LEFT JOIN Departments d ON c.DepartmentID = d.DepartmentID 
        $whereClause 
        ORDER BY 
            CASE c.Status 
                WHEN 'Pending' THEN 1 
                WHEN 'Verified' THEN 2 
                WHEN 'In Progress' THEN 3 
                WHEN 'Resolved' THEN 4 
                WHEN 'Rejected' THEN 5 
            END, 
            c.CreatedAt DESC";

$stmt = $conn->prepare($sql);
$stmt->bind_param($types, ...$params);
$stmt->execute();
$result = $stmt->get_result();

$complaints = [];
while ($row = $result->fetch_assoc()) {
    $complaints[] = [
        'id' => (int)$row['ComplaintID'],
        'user_id' => (int)$row['UserID'],
        'user_name' => $row['UserName'],
        'user_email' => $row['UserEmail'],
        'category' => $row['Category'],
        'description' => $row['Description'],
        'status' => $row['Status'],
        'latitude' => $row['Latitude'] ? (float)$row['Latitude'] : null,
        'longitude' => $row['Longitude'] ? (float)$row['Longitude'] : null,
        'address' => $row['Address'],
        'photo' => $row['PhotoPath'],
        'department_name' => $row['DepartmentName'],
        'created_at' => $row['CreatedAt'],
        'updated_at' => $row['UpdatedAt']
    ];
}

echo json_encode([
    'success' => true,
    'department_id' => $departmentId,
    'complaints' => $complaints,
    'total' => count($complaints)
]);

$stmt->close();
$conn->close();
?>
