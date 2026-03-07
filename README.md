# Smart City Complaint Management System

A **Smart City Complaint Management System** is a web-based civic issue reporting platform that allows citizens to report problems such as potholes, broken streetlights, garbage overflow, and sewage issues.

Citizens can submit complaints with **title, description, photo, and location**, while municipal departments track and resolve them through a **role-based dashboard**.

This system helps improve **communication between citizens and city authorities** and ensures faster resolution of civic problems.

---

# Features

- Modern and responsive user interface
- Real-time camera capture for complaint reporting
- Image upload support
- Complaint status tracking system
- Department-based issue management
- Role-based authentication system
- MySQL database integration
- Geolocation-based complaint reporting
- Timestamp-based issue logging
- Lightweight and easy to run locally

---

# Technology Stack

## Frontend
- HTML5
- CSS3
- JavaScript (ES6+)
- Web Camera API
- Browser Geolocation API

## Backend
- PHP 8.x (RESTful API)

## Database
- MySQL

## Authentication
- PHP Sessions  
- `password_hash()` with BCrypt

## Server Environment
- XAMPP (Apache + MySQL)

## File Storage
- Server filesystem (`/uploads/`)

---

# Project Structure

Smart-City-Complaint-Management-System

│

├── api/

│   ├── login.php

│   ├── register.php

│   ├── complaint.php

│   ├── complaints.php

│   ├── complaint_status.php

│   └── admin/

│       ├── users.php

│       ├── departments.php

│       ├── assign_department.php

│       └── stats.php

│

├── uploads/
    └── complaint_images
│
├── css/

│   └── styles.css

│

├── js/

│   └── app.js

│

├── dashboard.html

├── index.html

└── README.md


---
# Database Design

## Project Description

The **Smart City Complaint Management System** enables citizens to report civic problems directly to municipal authorities.

Examples of issues reported:

- Road potholes
- Broken streetlights
- Garbage overflow
- Sewage leakage
- Water supply issues

The system allows **complaint submission, tracking, department assignment, and resolution monitoring**.

---

# User Roles

| Role | Admin Value | Department Value | Capabilities |
|-----|-----|-----|-----|
| Citizen | `0` | `-1` | Submit and track complaints |
| Department Staff | `0` | `>0` | Manage department complaints |
| Moderator | `1` | Any | Verify complaints |
| Super Admin | `2` | Any | Full system control |


## Departments

| Column | Type | Description |
|------|------|------|
| DepartmentID | INT | Primary Key |
| Name | VARCHAR(100) | Department name |
| Description | VARCHAR(255) | Department details |
| Icon | VARCHAR(50) | UI icon |
| CreatedAt | TIMESTAMP | Creation timestamp |

---

## Complaints

| Column | Type | Description |
|------|------|------|
| ComplaintID | INT | Primary Key |
| UserID | INT | Complaint owner |
| Category | VARCHAR(100) | Issue category |
| Description | TEXT | Complaint details |
| Status | ENUM | Complaint status |
| Latitude | DECIMAL | Location latitude |
| Longitude | DECIMAL | Location longitude |
| Address | VARCHAR(255) | Complaint address |
| PhotoPath | VARCHAR(255) | Image path |
| DepartmentID | INT | Assigned department |
| CreatedAt | TIMESTAMP | Submission time |
| UpdatedAt | TIMESTAMP | Last update |

---

## Entity Relationship Diagram

The following diagram shows the relationships between the main entities in the system: **Departments, Users, and Complaints**.

```mermaid
erDiagram
    DEPARTMENTS ||--o{ USERS : employs
    DEPARTMENTS ||--o{ COMPLAINTS : handles
    USERS ||--o{ COMPLAINTS : submits
```

## Complaint Status Lifecycle

The complaint in the system follows a structured lifecycle from submission to resolution or rejection.


```mermaid
stateDiagram-v2
    [*] --> Pending : Complaint Submitted
    Pending --> Verified : Admin Verification
    Pending --> Rejected : Invalid Complaint
    Verified --> InProgress : Department Starts Work
    InProgress --> Resolved : Issue Fixed
    InProgress --> Rejected : Cannot Resolve
    Resolved --> [*]
    Rejected --> [*]
```

## System Rules & Security Policies

The following rules define how data access, security, and system behavior are managed within the **Smart City Complaint Management System**.

| Rule | Implementation |
|-----|-----|
| Citizens can view only their own complaints | Complaints are filtered using `UserID` matching the logged-in user session |
| Department staff can view only complaints assigned to their department | Data filtered using `DepartmentID` linked to the staff member |
| Administrators can access all complaints | No department or user filtering applied |
| Only verified users are allowed to log in | Login allowed only when `Verified = 1` |
| Deleting a user automatically removes their complaints | Implemented using `ON DELETE CASCADE` in the database |
| Removing a department unassigns its complaints | Implemented using `ON DELETE SET NULL` for `DepartmentID` |
| User passwords are stored securely | Passwords hashed using PHP `password_hash()` (BCrypt) |
| Maximum file upload size for complaint images | Limited to **5 MB** |
| Allowed image formats for uploads | `JPG`, `PNG`, `GIF`, `WEBP` |

----

## Installation Guide

Follow these steps to run the **Smart City Complaint Management System** locally using **XAMPP**.

### 1. Clone the Repository

Open your terminal and run:

\`\`\`bash
git clone https://github.com/yourusername/Smart-City-Complaint-Management-System.git
\`\`\`

---

### 2. Move the Project to XAMPP

Copy or move the cloned project folder into the **XAMPP htdocs directory**.

Example path:

\`\`\`text
xampp/htdocs/Smart-City-Complaint-Management-System
\`\`\`

---

### 3. Start XAMPP Services

Open the **XAMPP Control Panel** and start the following services:

- Apache
- MySQL

---

### 4. Create the Database

1. Open **phpMyAdmin** in your browser:

\`\`\`
http://localhost/phpmyadmin
\`\`\`

2. Create a new database:

\`\`\`
smart_city_db
\`\`\`

3. Import the **SQL schema file** included in the project.

---

### 5. Run the Application

Open your browser and visit:

\`\`\`
http://localhost/Smart-City-Complaint-Management-System
\`\`\`

The Smart City Complaint Management System should now be running locally.

---

## Project Status

This project was developed for **academic and educational purposes**.
