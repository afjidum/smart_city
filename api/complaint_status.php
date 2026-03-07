<?php
require_once __DIR__ . '/../includes/db.php';
require_once __DIR__ . '/../includes/auth_check.php';
requireAuth();

if ($_SERVER['REQUEST_METHOD'] !== 'PUT' && $_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['success' => false, 'message' => 'Method not allowed']);
    exit;
}

$data = json_decode(file_get_contents('php://input'), true);
$complaintId = intval($data['complaint_id'] ?? 0);
$newStatus = trim($data['status'] ?? '');

$validStatuses = ['Pending', 'Verified', 'In Progress', 'Resolved', 'Rejected'];

if ($complaintId <= 0 || !in_array($newStatus, $validStatuses)) {
    http_response_code(400);
    echo json_encode(['success' => false, 'message' => 'Invalid complaint ID or status.']);
    exit;
}

$user = getCurrentUser();

// Check permission: only admin or dept staff for that complaint
$checkStmt = $conn->prepare("SELECT c.DepartmentID, c.Status FROM Complaints c WHERE c.ComplaintID = ?");
$checkStmt->bind_param("i", $complaintId);
$checkStmt->execute();
$complaint = $checkStmt->get_result()->fetch_assoc();
$checkStmt->close();

if (!$complaint) {
    http_response_code(404);
    echo json_encode(['success' => false, 'message' => 'Complaint not found.']);
    exit;
}

// Admin can update any complaint; dept staff can only update their dept complaints
if ($user['admin'] < 1) {
    if ($user['department'] <= 0 || $user['department'] != $complaint['DepartmentID']) {
        http_response_code(403);
        echo json_encode(['success' => false, 'message' => 'You do not have permission to update this complaint.']);
        exit;
    }
}

$stmt = $conn->prepare("UPDATE Complaints SET Status = ? WHERE ComplaintID = ?");
$stmt->bind_param("si", $newStatus, $complaintId);

if ($stmt->execute()) {
    echo json_encode([
        'success' => true,
        'message' => "Complaint #$complaintId status updated to '$newStatus'.",
        'complaint_id' => $complaintId,
        'status' => $newStatus
    ]);
} else {
    http_response_code(500);
    echo json_encode(['success' => false, 'message' => 'Failed to update status.']);
}

$stmt->close();
$conn->close();
?>
