-- SQL Schema for MySQL Database

-- Create database if not exists (for manual setups)
CREATE DATABASE IF NOT EXISTS notice_board_db;
USE notice_board_db;

-- 1. Admins Table
CREATE TABLE IF NOT EXISTS admins (
    id INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(50) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    email VARCHAR(100) NOT NULL UNIQUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 2. Categories Table
CREATE TABLE IF NOT EXISTS categories (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(50) NOT NULL UNIQUE,
    description VARCHAR(255)
);

-- 3. Notices Table
CREATE TABLE IF NOT EXISTS notices (
    id INT AUTO_INCREMENT PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    content TEXT NOT NULL,
    summary TEXT,
    category_id INT,
    priority ENUM('Low', 'Medium', 'High') DEFAULT 'Medium',
    is_pinned BOOLEAN DEFAULT FALSE,
    views_count INT DEFAULT 0,
    status ENUM('Draft', 'Published') DEFAULT 'Published',
    tags VARCHAR(255),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    expires_at DATETIME,
    FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE SET NULL
);

-- 4. Attachments Table
CREATE TABLE IF NOT EXISTS attachments (
    id INT AUTO_INCREMENT PRIMARY KEY,
    notice_id INT,
    file_path VARCHAR(255) NOT NULL,
    file_name VARCHAR(100) NOT NULL,
    file_type VARCHAR(50),
    file_size INT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (notice_id) REFERENCES notices(id) ON DELETE CASCADE
);

-- 5. Notice Views Table (Analytics)
CREATE TABLE IF NOT EXISTS notice_views (
    id INT AUTO_INCREMENT PRIMARY KEY,
    notice_id INT,
    ip_address VARCHAR(45),
    viewed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (notice_id) REFERENCES notices(id) ON DELETE CASCADE
);

-- Seed Categories
INSERT IGNORE INTO categories (id, name, description) VALUES
(1, 'Academics', 'Academic circulars, timetables, and college syllabus updates'),
(2, 'Placement', 'Placement drives, internship opportunities, and interview calls'),
(3, 'Events', 'College fests, technical events, workshops, and sports meets'),
(4, 'Circulars', 'General official circulars from administrative offices'),
(5, 'Exams', 'Exam schedules, hall tickets, and results notices'),
(6, 'Scholarships', 'Scholarship details and application guidelines');

-- Seed Default Admin (username: admin, password: admin123 (hashed using bcrypt in code during migration if needed))
-- This seed is just a placeholder, we will handle insertion programmatically in db.js with a secure hashed password.
