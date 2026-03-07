<?php
require_once __DIR__ . '/../../includes/db.php';
require_once __DIR__ . '/../../includes/auth_check.php';
requireAdmin();

$method = $_SERVER['REQUEST_METHOD'];

if ($method === 'GET') {
    $verified = $_GET['verified'] ?? '';
    $search = $_GET['search'] ?? '';
    
    $where = [];
    $params = [];
    $types = '';
    
    if ($verified !== '') {
        $where[] = "u.Verified = ?";
        $params[] = intval($verified);
        $types .= 'i';
    }
    
    if (!empty($search)) {
        $where[] = "(u.Name LIKE ? OR u.Email LIKE ?)";
        $searchTerm = '%' . $search . '%';
        $params[] = $searchTerm;
        $params[] = $searchTerm;
        $types .= 'ss';
    }
    
    $whereClause = '';
    if (!empty($where)) {
        $whereClause = 'WHERE ' . implode(' AND ', $where);
    }
    
    $sql = "SELECT u.UserID, u.Name, u.Email, u.Phone, u.Admin, u.Department, u.Verified, u.CreatedAt,
                   d.Name as DepartmentName
            FROM Users u 
            LEFT JOIN Departments d ON u.Department = d.DepartmentID 
            $whereClause 
            ORDER BY u.CreatedAt DESC";
    
    if (!empty($params)) {
        $stmt = $conn->prepare($sql);
        $stmt->bind_param($types, ...$params);
        $stmt->execute();
        $result = $stmt->get_result();
    } else {
        $result = $conn->query($sql);
    }
    
    $users = [];
    while ($row = $result->fetch_assoc()) {
        $users[] = [
            'id' => (int)$row['UserID'],
            'name' => $row['Name'],
            'email' => $row['Email'],
            'phone' => $row['Phone'],
            'admin' => (int)$row['Admin'],
            'department' => (int)$row['Department'],
            'department_name' => $row['DepartmentName'],
            'verified' => (int)$row['Verified'],
            'created_at' => $row['CreatedAt']
        ];
    }
    
    echo json_encode([
        'success' => true,
        'users' => $users,
        'total' => count($users)
    ]);
    
} elseif ($method === 'PUT' || $method === 'POST') {
    $data = json_decode(file_get_contents('php://input'), true);
    
    $userId = intval($data['user_id'] ?? 0);
    if ($userId <= 0) {
        http_response_code(400);
        echo json_encode(['success' => false, 'message' => 'Invalid user ID.']);
        exit;
    }
    
    // Don't allow modifying yourself
    if ($userId == $_SESSION['user_id']) {
        http_response_code(400);
        echo json_encode(['success' => false, 'message' => 'You cannot modify your own account here.']);
        exit;
    }
    
    $updates = [];
    $params = [];
    $types = '';
    
    if (isset($data['verified'])) {
        $updates[] = "Verified = ?";
        $params[] = intval($data['verified']);
        $types .= 'i';
    }
    
    if (isset($data['admin'])) {
        $updates[] = "Admin = ?";
        $params[] = intval($data['admin']);
        $types .= 'i';
    }
    
    if (isset($data['department'])) {
        $updates[] = "Department = ?";
        $params[] = intval($data['department']);
        $types .= 'i';
    }
    
    if (empty($updates)) {
        http_response_code(400);
        echo json_encode(['success' => false, 'message' => 'No updates provided.']);
        exit;
    }
    
    $sql = "UPDATE Users SET " . implode(', ', $updates) . " WHERE UserID = ?";
    $params[] = $userId;
    $types .= 'i';
    
    $stmt = $conn->prepare($sql);
    $stmt->bind_param($types, ...$params);
    
    if ($stmt->execute()) {
        echo json_encode([
            'success' => true,
            'message' => 'User updated successfully.'
        ]);
    } else {
        http_response_code(500);
        echo json_encode(['success' => false, 'message' => 'Failed to update user.']);
    }
    
    $stmt->close();
} else {
    http_response_code(405);
    echo json_encode(['success' => false, 'message' => 'Method not allowed']);
}

$conn->close();
?>
