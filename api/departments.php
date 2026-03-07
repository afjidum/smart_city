<?php
require_once __DIR__ . '/../includes/db.php';
header('Content-Type: application/json');

if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    http_response_code(405);
    echo json_encode(['success' => false, 'message' => 'Method not allowed']);
    exit;
}

$sql = "SELECT DepartmentID, Name, Description, Icon FROM Departments ORDER BY Name";
$result = $conn->query($sql);

$departments = [];
while ($row = $result->fetch_assoc()) {
    $departments[] = [
        'id' => (int)$row['DepartmentID'],
        'name' => $row['Name'],
        'description' => $row['Description'],
        'icon' => $row['Icon']
    ];
}

echo json_encode([
    'success' => true,
    'departments' => $departments
]);

$conn->close();
?>
