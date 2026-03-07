<?php
require_once __DIR__ . '/../includes/db.php';
require_once __DIR__ . '/../includes/auth_check.php';
requireAuth();

if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    http_response_code(405);
    echo json_encode(['success' => false, 'message' => 'Method not allowed']);
    exit;
}

$user = getCurrentUser();
$status = $_GET['status'] ?? '';
$page = max(1, intval($_GET['page'] ?? 1));
$limit = min(50, max(10, intval($_GET['limit'] ?? 20)));
$offset = ($page - 1) * $limit;

$where = [];
$params = [];
$types = '';

// Role-based filtering
if ($user['admin'] >= 1) {
    // Admin sees all
} elseif ($user['department'] > 0) {
    // Department user sees their department's complaints
    $where[] = "c.DepartmentID = ?";
    $params[] = $user['department'];
    $types .= 'i';
} else {
    // Regular citizen sees only their own
    $where[] = "c.UserID = ?";
    $params[] = $user['id'];
    $types .= 'i';
}

// Status filter
if (!empty($status)) {
    $where[] = "c.Status = ?";
    $params[] = $status;
    $types .= 's';
}

$whereClause = '';
if (!empty($where)) {
    $whereClause = 'WHERE ' . implode(' AND ', $where);
}

// Get total count
$countSql = "SELECT COUNT(*) as total FROM Complaints c $whereClause";
$countStmt = $conn->prepare($countSql);
if (!empty($params)) {
    $countStmt->bind_param($types, ...$params);
}
$countStmt->execute();
$total = $countStmt->get_result()->fetch_assoc()['total'];
$countStmt->close();

// Get complaints with user and department info
$sql = "SELECT c.*, u.Name as UserName, u.Email as UserEmail, d.Name as DepartmentName 
        FROM Complaints c 
        LEFT JOIN Users u ON c.UserID = u.UserID 
        LEFT JOIN Departments d ON c.DepartmentID = d.DepartmentID 
        $whereClause 
        ORDER BY c.CreatedAt DESC 
        LIMIT ? OFFSET ?";

$params[] = $limit;
$params[] = $offset;
$types .= 'ii';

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
        'department_id' => $row['DepartmentID'] ? (int)$row['DepartmentID'] : null,
        'department_name' => $row['DepartmentName'],
        'created_at' => $row['CreatedAt'],
        'updated_at' => $row['UpdatedAt']
    ];
}

echo json_encode([
    'success' => true,
    'complaints' => $complaints,
    'pagination' => [
        'total' => (int)$total,
        'page' => $page,
        'limit' => $limit,
        'pages' => ceil($total / $limit)
    ]
]);

$stmt->close();
$conn->close();
?>
