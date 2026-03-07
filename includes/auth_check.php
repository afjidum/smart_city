<?php
session_start();

function requireAuth() {
    if (!isset($_SESSION['user_id'])) {
        http_response_code(401);
        echo json_encode([
            'success' => false,
            'message' => 'Authentication required. Please log in.'
        ]);
        exit;
    }
}

function requireAdmin() {
    requireAuth();
    if ($_SESSION['admin'] < 1) {
        http_response_code(403);
        echo json_encode([
            'success' => false,
            'message' => 'Administrator access required.'
        ]);
        exit;
    }
}

function requireDepartment() {
    requireAuth();
    if ($_SESSION['department'] == -1 && $_SESSION['admin'] < 1) {
        http_response_code(403);
        echo json_encode([
            'success' => false,
            'message' => 'Department access required.'
        ]);
        exit;
    }
}

function getCurrentUser() {
    return [
        'id' => $_SESSION['user_id'] ?? null,
        'name' => $_SESSION['user_name'] ?? null,
        'email' => $_SESSION['user_email'] ?? null,
        'admin' => $_SESSION['admin'] ?? 0,
        'department' => $_SESSION['department'] ?? -1,
        'verified' => $_SESSION['verified'] ?? 0
    ];
}
?>
