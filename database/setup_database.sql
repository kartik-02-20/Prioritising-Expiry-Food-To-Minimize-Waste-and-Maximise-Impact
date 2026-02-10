-- Quick setup script for food_distribution database
-- Run this in MySQL command line or phpMyAdmin

-- Create database if it doesn't exist
CREATE DATABASE IF NOT EXISTS food_distribution;
USE food_distribution;

-- Users table
CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(100) UNIQUE NOT NULL,
  phone VARCHAR(15) UNIQUE NOT NULL,
  password VARCHAR(255) NOT NULL,
  role ENUM('donor','receiver','volunteer','admin') NOT NULL,
  vulnerability_score DECIMAL(3,2) DEFAULT 0.00,
  lat DOUBLE,
  lng DOUBLE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Food items table
CREATE TABLE IF NOT EXISTS food_items (
  id INT AUTO_INCREMENT PRIMARY KEY,
  donor_id INT,
  title VARCHAR(100),
  description TEXT,
  qty INT,
  category VARCHAR(50),
  expiry_date DATETIME,
  review_deadline DATETIME,
  priority_score DECIMAL(6,4),
  status ENUM('available','claimed','picked','expired') DEFAULT 'available',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (donor_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Claims table
CREATE TABLE IF NOT EXISTS claims (
  id INT AUTO_INCREMENT PRIMARY KEY,
  item_id INT,
  receiver_id INT,
  volunteer_id INT,
  status ENUM('requested','assigned','picked','cancelled','completed') DEFAULT 'requested',
  ai_score DECIMAL(5,4),
  people_needed INT,
  reason TEXT,
  delivery_mode ENUM('pickup','delivery'),
  claimed_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (item_id) REFERENCES food_items(id) ON DELETE CASCADE,
  FOREIGN KEY (receiver_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (volunteer_id) REFERENCES users(id) ON DELETE SET NULL
);

-- Audit log table
CREATE TABLE IF NOT EXISTS audit_log (
  id INT AUTO_INCREMENT PRIMARY KEY,
  item_id INT,
  action VARCHAR(50),
  details JSON,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (item_id) REFERENCES food_items(id) ON DELETE SET NULL
);

-- Indexes for better performance
CREATE INDEX IF NOT EXISTS idx_food_status ON food_items(status);
CREATE INDEX IF NOT EXISTS idx_food_expiry ON food_items(expiry_date);
CREATE INDEX IF NOT EXISTS idx_claims_status ON claims(status);
CREATE INDEX IF NOT EXISTS idx_claims_item ON claims(item_id);

-- Success message
SELECT 'Database setup completed successfully!' AS message;


