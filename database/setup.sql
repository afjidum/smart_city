-- Smart City Complaint Management System
-- Database Setup Script
-- Run this in phpMyAdmin or MySQL CLI

CREATE DATABASE IF NOT EXISTS smart_city_db;
USE smart_city_db;

-- Departments Table
CREATE TABLE IF NOT EXISTS Departments (
    DepartmentID INT PRIMARY KEY AUTO_INCREMENT,
    Name VARCHAR(100) NOT NULL,
    Description VARCHAR(255) DEFAULT NULL,
    Icon VARCHAR(50) DEFAULT 'default',
    CreatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- Users Table
CREATE TABLE IF NOT EXISTS Users (
    UserID INT PRIMARY KEY AUTO_INCREMENT,
    Name VARCHAR(100) NOT NULL,
    Email VARCHAR(100) NOT NULL UNIQUE,
    Password VARCHAR(255) NOT NULL,
    Phone VARCHAR(20) DEFAULT NULL,
    Admin INT DEFAULT 0 COMMENT '0=citizen, 1=moderator, 2=super admin',
    Department INT DEFAULT -1 COMMENT '-1=none, else DepartmentID',
    Verified INT DEFAULT 0 COMMENT '0=pending, 1=verified, -1=rejected',
    CreatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- Complaints Table
CREATE TABLE IF NOT EXISTS Complaints (
    ComplaintID INT PRIMARY KEY AUTO_INCREMENT,
    UserID INT NOT NULL,
    Category VARCHAR(100) NOT NULL,
    Description TEXT NOT NULL,
    Status ENUM('Pending', 'Verified', 'In Progress', 'Resolved', 'Rejected') DEFAULT 'Pending',
    Latitude DECIMAL(10, 8) DEFAULT NULL,
    Longitude DECIMAL(11, 8) DEFAULT NULL,
    Address VARCHAR(255) DEFAULT NULL,
    PhotoPath VARCHAR(255) DEFAULT NULL,
    DepartmentID INT DEFAULT NULL,
    CreatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UpdatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (UserID) REFERENCES Users(UserID) ON DELETE CASCADE,
    FOREIGN KEY (DepartmentID) REFERENCES Departments(DepartmentID) ON DELETE SET NULL
) ENGINE=InnoDB;

-- =====================
-- SEED DATA
-- =====================

-- Insert Departments
INSERT INTO Departments (Name, Description, Icon) VALUES
('Roads & Infrastructure', 'Potholes, road damage, footpath issues', 'road'),
('Street Lighting', 'Broken or malfunctioning street lights', 'light'),
('Sanitation & Waste', 'Garbage collection, littering, waste management', 'trash'),
('Water Supply', 'Water supply issues, pipe leakage, contamination', 'water'),
('Drainage & Sewage', 'Blocked drains, flooding, sewage overflow', 'drain'),
('Parks & Gardens', 'Park maintenance, tree hazards, green spaces', 'park');

-- Insert Default Admin User (password: admin123)
-- Password hash for 'admin123' using PHP password_hash()
INSERT INTO Users (Name, Email, Password, Admin, Department, Verified) VALUES
('System Administrator', 'admin@smartcity.com', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 2, -1, 1);

-- Insert sample department users (password: dept123)
INSERT INTO Users (Name, Email, Password, Admin, Department, Verified) VALUES
('Roads Manager', 'roads@smartcity.com', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 0, 1, 1);
