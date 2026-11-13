-- 仅初始化本教程独立实验库。只执行一次；已存在时先确认用途。
CREATE DATABASE devtrail_concurrency_lab
  CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
USE devtrail_concurrency_lab;

CREATE TABLE accounts (
  id INT NOT NULL PRIMARY KEY,
  owner_name VARCHAR(50) NOT NULL,
  balance DECIMAL(12,2) NOT NULL,
  CONSTRAINT chk_accounts_balance CHECK (balance >= 0)
) ENGINE=InnoDB;
INSERT INTO accounts VALUES (1, 'Alice', 1000.00), (2, 'Bob', 1000.00);

CREATE TABLE transfer_log (
  request_no VARCHAR(64) NOT NULL PRIMARY KEY,
  from_id INT NOT NULL,
  to_id INT NOT NULL,
  amount DECIMAL(12,2) NOT NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  CONSTRAINT chk_transfer_amount CHECK (amount > 0)
) ENGINE=InnoDB;

CREATE TABLE lock_items (
  id INT NOT NULL PRIMARY KEY,
  stock INT NOT NULL
) ENGINE=InnoDB;
INSERT INTO lock_items VALUES (10, 10), (20, 20), (30, 30);

CREATE TABLE mvcc_items (
  id INT NOT NULL PRIMARY KEY,
  amount INT NOT NULL
) ENGINE=InnoDB;
INSERT INTO mvcc_items VALUES (1, 100);
