<?php
require_once __DIR__ . '/../includes/db.php';
require_once __DIR__ . '/../includes/auth_check.php';
requireAuth();

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['success' => false, 'message' => 'Method not allowed']);
    exit;
}

$userId = $_SESSION['user_id'];

// Handle multipart form data (for file upload)
$category = trim($_POST['category'] ?? '');
$description = trim($_POST['description'] ?? '');
$latitude = $_POST['latitude'] ?? null;
$longitude = $_POST['longitude'] ?? null;
$address = trim($_POST['address'] ?? '');

// Validation
if (empty($category) || empty($description)) {
    http_response_code(400);
    echo json_encode(['success' => false, 'message' => 'Category and description are required.']);
    exit;
}

// Find matching department
$deptId = null;
$deptStmt = $conn->prepare("SELECT DepartmentID FROM Departments WHERE Name LIKE ?");
$categorySearch = '%' . $category . '%';
$deptStmt->bind_param("s", $categorySearch);
$deptStmt->execute();
$deptResult = $deptStmt->get_result();
if ($deptResult->num_rows > 0) {
    $deptId = $deptResult->fetch_assoc()['DepartmentID'];
}
$deptStmt->close();

// Handle photo upload
$photoPath = null;
if (isset($_FILES['photo']) && $_FILES['photo']['error'] === UPLOAD_ERR_OK) {
    $uploadDir = __DIR__ . '/../uploads/';
    if (!is_dir($uploadDir)) {
        mkdir($uploadDir, 0777, true);
    }
    
    $fileExt = strtolower(pathinfo($_FILES['photo']['name'], PATHINFO_EXTENSION));
    $allowedExts = ['jpg', 'jpeg', 'png', 'gif', 'webp'];
    
    if (!in_array($fileExt, $allowedExts)) {
        http_response_code(400);
        echo json_encode(['success' => false, 'message' => 'Invalid file type. Allowed: jpg, jpeg, png, gif, webp']);
        exit;
    }
    
    if ($_FILES['photo']['size'] > 5 * 1024 * 1024) {
        http_response_code(400);
        echo json_encode(['success' => false, 'message' => 'File size must be less than 5MB.']);
        exit;
    }
    
    $fileName = 'complaint_' . time() . '_' . uniqid() . '.' . $fileExt;
    $filePath = $uploadDir . $fileName;
    
    if (move_uploaded_file($_FILES['photo']['tmp_name'], $filePath)) {
        $photoPath = 'uploads/' . $fileName;
    }
}

// Insert complaint
$stmt = $conn->prepare("INSERT INTO Complaints (UserID, Category, Description, Latitude, Longitude, Address, PhotoPath, DepartmentID, Status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'Pending')");
$stmt->bind_param("issddssi", $userId, $category, $description, $latitude, $longitude, $address, $photoPath, $deptId);

if ($stmt->execute()) {
    echo json_encode([
        'success' => true,
        'message' => 'Complaint submitted successfully! Track your complaint ID: #' . $stmt->insert_id,
        'complaint_id' => $stmt->insert_id
    ]);
} else {
    http_response_code(500);
    echo json_encode(['success' => false, 'message' => 'Failed to submit complaint. Please try again.']);
}

$stmt->close();
$conn->close();
?>
