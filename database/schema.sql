-- =============================================================================
-- ULTIMATE ENTERPRISE LIBRARY MANAGEMENT SYSTEM
-- Normalized MySQL Database Schema
-- =============================================================================
SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0;
SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0;
SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='ONLY_FULL_GROUP_BY,STRICT_TRANS_TABLES,NO_ZERO_IN_DATE,NO_ZERO_DATE,ERROR_FOR_DIVISION_BY_ZERO,NO_ENGINE_SUBSTITUTION';
CREATE DATABASE IF NOT EXISTS `ultimate_library` DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE `ultimate_library`;
-- -----------------------------------------------------
-- 1. AUTHENTICATION AND USERS
-- -----------------------------------------------------
CREATE TABLE IF NOT EXISTS `roles` (
  `role_id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `name` VARCHAR(50) NOT NULL,
  `display_name` VARCHAR(100) NOT NULL,
  `description` TEXT,
  `is_system` TINYINT(1) NOT NULL DEFAULT 0,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`role_id`),
  UNIQUE KEY `uk_roles_name` (`name`)
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS `permissions` (
  `permission_id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `name` VARCHAR(100) NOT NULL,
  `resource` VARCHAR(50) NOT NULL,
  `action` VARCHAR(50) NOT NULL,
  `description` TEXT,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`permission_id`),
  UNIQUE KEY `uk_permissions_name` (`name`),
  KEY `idx_permissions_resource_action` (`resource`, `action`)
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS `role_permissions` (
  `role_permission_id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `role_id` INT UNSIGNED NOT NULL,
  `permission_id` INT UNSIGNED NOT NULL,
  `granted_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`role_permission_id`),
  UNIQUE KEY `uk_role_permissions` (`role_id`, `permission_id`),
  KEY `fk_rp_permission` (`permission_id`),
  CONSTRAINT `fk_rp_role` FOREIGN KEY (`role_id`) REFERENCES `roles` (`role_id`) ON DELETE CASCADE,
  CONSTRAINT `fk_rp_permission` FOREIGN KEY (`permission_id`) REFERENCES `permissions` (`permission_id`) ON DELETE CASCADE
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS `users` (
  `user_id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `username` VARCHAR(50) NOT NULL,
  `email` VARCHAR(150) NOT NULL,
  `password_hash` VARCHAR(255) NOT NULL,
  `first_name` VARCHAR(50) NOT NULL,
  `last_name` VARCHAR(50) NOT NULL,
  `phone` VARCHAR(20),
  `profile_picture` VARCHAR(255),
  `status` ENUM('pending','active','suspended','deactivated','archived') NOT NULL DEFAULT 'pending',
  `is_verified` TINYINT(1) NOT NULL DEFAULT 0,
  `email_verification_token` VARCHAR(100),
  `password_reset_token` VARCHAR(100),
  `password_reset_expires` DATETIME,
  `failed_login_attempts` INT UNSIGNED NOT NULL DEFAULT 0,
  `locked_until` DATETIME,
  `last_login_at` DATETIME,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`user_id`),
  UNIQUE KEY `uk_users_username` (`username`),
  UNIQUE KEY `uk_users_email` (`email`),
  KEY `idx_users_status` (`status`),
  KEY `idx_users_email_verification_token` (`email_verification_token`)
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS `user_roles` (
  `user_role_id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `user_id` INT UNSIGNED NOT NULL,
  `role_id` INT UNSIGNED NOT NULL,
  `assigned_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `assigned_by` INT UNSIGNED,
  PRIMARY KEY (`user_role_id`),
  UNIQUE KEY `uk_user_roles` (`user_id`, `role_id`),
  KEY `fk_ur_role` (`role_id`),
  KEY `fk_ur_assigned_by` (`assigned_by`),
  CONSTRAINT `fk_ur_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`) ON DELETE CASCADE,
  CONSTRAINT `fk_ur_role` FOREIGN KEY (`role_id`) REFERENCES `roles` (`role_id`) ON DELETE CASCADE,
  CONSTRAINT `fk_ur_assigned_by` FOREIGN KEY (`assigned_by`) REFERENCES `users` (`user_id`) ON DELETE SET NULL
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS `user_sessions` (
  `session_id` VARCHAR(128) NOT NULL,
  `user_id` INT UNSIGNED NOT NULL,
  `ip_address` VARCHAR(45),
  `user_agent` TEXT,
  `expires` DATETIME NOT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`session_id`),
  KEY `idx_sessions_user` (`user_id`),
  KEY `idx_sessions_expires` (`expires`),
  CONSTRAINT `fk_sessions_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`) ON DELETE CASCADE
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS `login_history` (
  `login_id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `user_id` INT UNSIGNED NOT NULL,
  `ip_address` VARCHAR(45),
  `user_agent` TEXT,
  `status` ENUM('success','failed') NOT NULL,
  `failure_reason` VARCHAR(100),
  `logged_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`login_id`),
  KEY `idx_login_user` (`user_id`),
  KEY `idx_login_logged_at` (`logged_at`),
  CONSTRAINT `fk_login_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`) ON DELETE CASCADE
) ENGINE=InnoDB;
-- -----------------------------------------------------
-- 2. INSTITUTIONAL INFORMATION
-- -----------------------------------------------------
CREATE TABLE IF NOT EXISTS `departments` (
  `department_id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `name` VARCHAR(100) NOT NULL,
  `code` VARCHAR(20) NOT NULL,
  `description` TEXT,
  `head_of_department` VARCHAR(100),
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`department_id`),
  UNIQUE KEY `uk_departments_name` (`name`),
  UNIQUE KEY `uk_departments_code` (`code`)
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS `academic_years` (
  `academic_year_id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `name` VARCHAR(20) NOT NULL,
  `start_date` DATE NOT NULL,
  `end_date` DATE NOT NULL,
  `is_current` TINYINT(1) NOT NULL DEFAULT 0,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`academic_year_id`),
  UNIQUE KEY `uk_academic_years_name` (`name`)
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS `courses` (
  `course_id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `department_id` INT UNSIGNED NOT NULL,
  `code` VARCHAR(20) NOT NULL,
  `name` VARCHAR(100) NOT NULL,
  `description` TEXT,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`course_id`),
  UNIQUE KEY `uk_courses_code` (`code`),
  KEY `fk_courses_department` (`department_id`),
  CONSTRAINT `fk_courses_department` FOREIGN KEY (`department_id`) REFERENCES `departments` (`department_id`) ON DELETE RESTRICT
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS `students` (
  `student_id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `user_id` INT UNSIGNED NOT NULL,
  `student_number` VARCHAR(30) NOT NULL,
  `department_id` INT UNSIGNED,
  `course_id` INT UNSIGNED,
  `academic_year_id` INT UNSIGNED,
  `enrollment_date` DATE,
  `expected_graduation` DATE,
  `level` VARCHAR(20),
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`student_id`),
  UNIQUE KEY `uk_students_student_number` (`student_number`),
  UNIQUE KEY `uk_students_user_id` (`user_id`),
  KEY `fk_students_department` (`department_id`),
  KEY `fk_students_course` (`course_id`),
  KEY `fk_students_academic_year` (`academic_year_id`),
  CONSTRAINT `fk_students_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`) ON DELETE CASCADE,
  CONSTRAINT `fk_students_department` FOREIGN KEY (`department_id`) REFERENCES `departments` (`department_id`) ON DELETE SET NULL,
  CONSTRAINT `fk_students_course` FOREIGN KEY (`course_id`) REFERENCES `courses` (`course_id`) ON DELETE SET NULL,
  CONSTRAINT `fk_students_academic_year` FOREIGN KEY (`academic_year_id`) REFERENCES `academic_years` (`academic_year_id`) ON DELETE SET NULL
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS `staff` (
  `staff_id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `user_id` INT UNSIGNED NOT NULL,
  `employee_number` VARCHAR(30) NOT NULL,
  `department_id` INT UNSIGNED,
  `position` VARCHAR(100),
  `employment_type` ENUM('lecturer','other_staff') NOT NULL,
  `hire_date` DATE,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`staff_id`),
  UNIQUE KEY `uk_staff_employee_number` (`employee_number`),
  UNIQUE KEY `uk_staff_user_id` (`user_id`),
  KEY `fk_staff_department` (`department_id`),
  CONSTRAINT `fk_staff_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`) ON DELETE CASCADE,
  CONSTRAINT `fk_staff_department` FOREIGN KEY (`department_id`) REFERENCES `departments` (`department_id`) ON DELETE SET NULL
) ENGINE=InnoDB;

-- -----------------------------------------------------
-- 3. LIBRARY CATALOG
-- -----------------------------------------------------
CREATE TABLE IF NOT EXISTS `categories` (
  `category_id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `name` VARCHAR(100) NOT NULL,
  `code` VARCHAR(20) NOT NULL,
  `description` TEXT,
  `parent_category_id` INT UNSIGNED,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`category_id`),
  UNIQUE KEY `uk_categories_name` (`name`),
  UNIQUE KEY `uk_categories_code` (`code`),
  KEY `fk_categories_parent` (`parent_category_id`),
  CONSTRAINT `fk_categories_parent` FOREIGN KEY (`parent_category_id`) REFERENCES `categories` (`category_id`) ON DELETE SET NULL
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS `subcategories` (
  `subcategory_id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `category_id` INT UNSIGNED NOT NULL,
  `name` VARCHAR(100) NOT NULL,
  `code` VARCHAR(20) NOT NULL,
  `description` TEXT,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`subcategory_id`),
  UNIQUE KEY `uk_subcategories_name_code` (`category_id`, `name`, `code`),
  KEY `fk_subcategories_category` (`category_id`),
  CONSTRAINT `fk_subcategories_category` FOREIGN KEY (`category_id`) REFERENCES `categories` (`category_id`) ON DELETE CASCADE
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS `subjects` (
  `subject_id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `name` VARCHAR(100) NOT NULL,
  `code` VARCHAR(20),
  `description` TEXT,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`subject_id`),
  UNIQUE KEY `uk_subjects_name` (`name`)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS `authors` (
  `author_id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `first_name` VARCHAR(50) NOT NULL,
  `last_name` VARCHAR(50) NOT NULL,
  `biography` TEXT,
  `nationality` VARCHAR(50),
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`author_id`),
  KEY `idx_authors_name` (`last_name`, `first_name`)
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS `publishers` (
  `publisher_id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `name` VARCHAR(100) NOT NULL,
  `address` TEXT,
  `contact_person` VARCHAR(100),
  `phone` VARCHAR(20),
  `email` VARCHAR(150),
  `website` VARCHAR(200),
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`publisher_id`),
  UNIQUE KEY `uk_publishers_name` (`name`)
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS `books` (
  `book_id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `book_uid` VARCHAR(30) NOT NULL,
  `isbn` VARCHAR(30),
  `title` VARCHAR(255) NOT NULL,
  `subtitle` VARCHAR(255),
  `publisher_id` INT UNSIGNED,
  `category_id` INT UNSIGNED,
  `subcategory_id` INT UNSIGNED,
  `subject_id` INT UNSIGNED,
  `edition` VARCHAR(30),
  `publication_year` YEAR,
  `language` VARCHAR(30),
  `number_of_pages` INT UNSIGNED,
  `description` TEXT,
  `acquisition_source` VARCHAR(100),
  `acquisition_cost` DECIMAL(12,2),
  `purchase_date` DATE,
  `classification_number` VARCHAR(50),
  `total_copies` INT UNSIGNED NOT NULL DEFAULT 0,
  `available_copies` INT UNSIGNED NOT NULL DEFAULT 0,
  `status` ENUM('active','archived','withdrawn') NOT NULL DEFAULT 'active',
  `registered_by` INT UNSIGNED,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`book_id`),
  UNIQUE KEY `uk_books_book_uid` (`book_uid`),
  UNIQUE KEY `uk_books_isbn` (`isbn`),
  KEY `fk_books_publisher` (`publisher_id`),
  KEY `fk_books_category` (`category_id`),
  KEY `fk_books_subcategory` (`subcategory_id`),
  KEY `fk_books_subject` (`subject_id`),
  KEY `fk_books_registered_by` (`registered_by`),
  KEY `idx_books_title` (`title`),
  KEY `idx_books_isbn` (`isbn`),
  KEY `idx_books_classification` (`classification_number`),
  FULLTEXT KEY `ft_books_search` (`title`, `subtitle`, `isbn`, `classification_number`),
  CONSTRAINT `fk_books_publisher` FOREIGN KEY (`publisher_id`) REFERENCES `publishers` (`publisher_id`) ON DELETE SET NULL,
  CONSTRAINT `fk_books_category` FOREIGN KEY (`category_id`) REFERENCES `categories` (`category_id`) ON DELETE SET NULL,
  CONSTRAINT `fk_books_subcategory` FOREIGN KEY (`subcategory_id`) REFERENCES `subcategories` (`subcategory_id`) ON DELETE SET NULL,
  CONSTRAINT `fk_books_subject` FOREIGN KEY (`subject_id`) REFERENCES `subjects` (`subject_id`) ON DELETE SET NULL,
  CONSTRAINT `fk_books_registered_by` FOREIGN KEY (`registered_by`) REFERENCES `users` (`user_id`) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS `book_authors` (
  `book_author_id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `book_id` INT UNSIGNED NOT NULL,
  `author_id` INT UNSIGNED NOT NULL,
  `author_order` INT UNSIGNED NOT NULL DEFAULT 1,
  `is_primary` TINYINT(1) NOT NULL DEFAULT 0,
  PRIMARY KEY (`book_author_id`),
  UNIQUE KEY `uk_book_authors` (`book_id`, `author_id`),
  KEY `fk_ba_author` (`author_id`),
  CONSTRAINT `fk_ba_book` FOREIGN KEY (`book_id`) REFERENCES `books` (`book_id`) ON DELETE CASCADE,
  CONSTRAINT `fk_ba_author` FOREIGN KEY (`author_id`) REFERENCES `authors` (`author_id`) ON DELETE CASCADE
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS `book_tags` (
  `book_tag_id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `book_id` INT UNSIGNED NOT NULL,
  `tag` VARCHAR(50) NOT NULL,
  PRIMARY KEY (`book_tag_id`),
  KEY `fk_bt_book` (`book_id`),
  KEY `idx_book_tags_tag` (`tag`),
  CONSTRAINT `fk_bt_book` FOREIGN KEY (`book_id`) REFERENCES `books` (`book_id`) ON DELETE CASCADE
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS `book_copies` (
  `copy_id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `book_id` INT UNSIGNED NOT NULL,
  `copy_code` VARCHAR(30) NOT NULL,
  `barcode` VARCHAR(50),
  `qr_code_data` VARCHAR(255),
  `condition` ENUM('new','good','fair','damaged','withdrawn','lost') NOT NULL DEFAULT 'good',
  `location` VARCHAR(100),
  `shelf_number` VARCHAR(50),
  `status` ENUM('available','borrowed','reserved','damaged','lost','withdrawn','repair') NOT NULL DEFAULT 'available',
  `acquisition_date` DATE,
  `notes` TEXT,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`copy_id`),
  UNIQUE KEY `uk_book_copies_copy_code` (`copy_code`),
  UNIQUE KEY `uk_book_copies_barcode` (`barcode`),
  KEY `fk_copies_book` (`book_id`),
  KEY `idx_copies_status` (`status`),
  KEY `idx_copies_condition` (`condition`),
  KEY `idx_book_copies_book_status` (`book_id`, `status`),
  CONSTRAINT `fk_copies_book` FOREIGN KEY (`book_id`) REFERENCES `books` (`book_id`) ON DELETE CASCADE
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS `book_condition_history` (
  `history_id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `copy_id` INT UNSIGNED NOT NULL,
  `changed_by` INT UNSIGNED,
  `old_condition` VARCHAR(30),
  `new_condition` VARCHAR(30) NOT NULL,
  `notes` TEXT,
  `changed_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`history_id`),
  KEY `idx_condition_history_copy_date` (`copy_id`,`changed_at`),
  CONSTRAINT `fk_condition_history_copy` FOREIGN KEY (`copy_id`) REFERENCES `book_copies` (`copy_id`) ON DELETE CASCADE,
  CONSTRAINT `fk_condition_history_user` FOREIGN KEY (`changed_by`) REFERENCES `users` (`user_id`) ON DELETE SET NULL
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS `inventory_sessions` (
  `inventory_session_id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `session_number` VARCHAR(32) NOT NULL,
  `status` ENUM('open','completed') NOT NULL DEFAULT 'open',
  `started_by` INT UNSIGNED,
  `started_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `completed_by` INT UNSIGNED,
  `completed_at` DATETIME,
  `notes` TEXT,
  PRIMARY KEY (`inventory_session_id`),
  UNIQUE KEY `uk_inventory_session_number` (`session_number`),
  KEY `idx_inventory_session_status` (`status`,`started_at`),
  CONSTRAINT `fk_inventory_session_started` FOREIGN KEY (`started_by`) REFERENCES `users` (`user_id`) ON DELETE SET NULL,
  CONSTRAINT `fk_inventory_session_completed` FOREIGN KEY (`completed_by`) REFERENCES `users` (`user_id`) ON DELETE SET NULL
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS `inventory_session_counts` (
  `inventory_count_id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `inventory_session_id` INT UNSIGNED NOT NULL,
  `copy_id` INT UNSIGNED NOT NULL,
  `scanned_code` VARCHAR(50) NOT NULL,
  `observed_condition` VARCHAR(30),
  `counted_by` INT UNSIGNED,
  `counted_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `scan_count` INT UNSIGNED NOT NULL DEFAULT 1,
  PRIMARY KEY (`inventory_count_id`),
  UNIQUE KEY `uk_inventory_session_copy` (`inventory_session_id`,`copy_id`),
  KEY `idx_inventory_counts_copy` (`copy_id`),
  CONSTRAINT `fk_inventory_counts_session` FOREIGN KEY (`inventory_session_id`) REFERENCES `inventory_sessions` (`inventory_session_id`) ON DELETE CASCADE,
  CONSTRAINT `fk_inventory_counts_copy` FOREIGN KEY (`copy_id`) REFERENCES `book_copies` (`copy_id`) ON DELETE CASCADE,
  CONSTRAINT `fk_inventory_counts_user` FOREIGN KEY (`counted_by`) REFERENCES `users` (`user_id`) ON DELETE SET NULL
) ENGINE=InnoDB;

-- -----------------------------------------------------
-- 4. CIRCULATION
-- -----------------------------------------------------
CREATE TABLE IF NOT EXISTS `borrowings` (
  `borrowing_id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `transaction_number` VARCHAR(30) NOT NULL,
  `user_id` INT UNSIGNED NOT NULL,
  `librarian_id` INT UNSIGNED,
  `borrow_date` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `due_date` DATETIME NOT NULL,
  `return_date` DATETIME,
  `status` ENUM('active','returned','overdue','lost','cancelled') NOT NULL DEFAULT 'active',
  `notes` TEXT,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`borrowing_id`),
  UNIQUE KEY `uk_borrowings_transaction_number` (`transaction_number`),
  KEY `fk_borrowings_user` (`user_id`),
  KEY `fk_borrowings_librarian` (`librarian_id`),
  KEY `idx_borrowings_status` (`status`),
  KEY `idx_borrowings_due_date` (`due_date`),
  KEY `idx_borrowings_user_status` (`user_id`, `status`),
  CONSTRAINT `fk_borrowings_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`) ON DELETE RESTRICT,
  CONSTRAINT `fk_borrowings_librarian` FOREIGN KEY (`librarian_id`) REFERENCES `users` (`user_id`) ON DELETE SET NULL
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS `borrowing_items` (
  `borrowing_item_id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `borrowing_id` INT UNSIGNED NOT NULL,
  `copy_id` INT UNSIGNED NOT NULL,
  `issue_date` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `due_date` DATETIME NOT NULL,
  `return_date` DATETIME,
  `status` ENUM('issued','returned','overdue','lost','damaged') NOT NULL DEFAULT 'issued',
  `condition_at_issue` ENUM('new','good','fair','damaged') NOT NULL DEFAULT 'good',
  `condition_at_return` ENUM('new','good','fair','damaged'),
  PRIMARY KEY (`borrowing_item_id`),
  KEY `fk_bi_borrowing` (`borrowing_id`),
  KEY `fk_bi_copy` (`copy_id`),
  KEY `idx_bi_status` (`status`),
  CONSTRAINT `fk_bi_borrowing` FOREIGN KEY (`borrowing_id`) REFERENCES `borrowings` (`borrowing_id`) ON DELETE CASCADE,
  CONSTRAINT `fk_bi_copy` FOREIGN KEY (`copy_id`) REFERENCES `book_copies` (`copy_id`) ON DELETE RESTRICT
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS `returns` (
  `return_id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `borrowing_id` INT UNSIGNED NOT NULL,
  `return_item_id` INT UNSIGNED,
  `librarian_id` INT UNSIGNED,
  `return_date` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `condition` ENUM('new','good','fair','damaged') NOT NULL,
  `missing_components` TINYINT(1) NOT NULL DEFAULT 0,
  `damage_notes` TEXT,
  `fine_applied` DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  `fine_id` INT UNSIGNED,
  `receipt_number` VARCHAR(30),
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`return_id`),
  KEY `fk_returns_borrowing` (`borrowing_id`),
  KEY `fk_returns_return_item` (`return_item_id`),
  KEY `fk_returns_librarian` (`librarian_id`),
  KEY `fk_returns_fine` (`fine_id`),
  KEY `idx_returns_borrowing` (`borrowing_id`),
  CONSTRAINT `fk_returns_borrowing` FOREIGN KEY (`borrowing_id`) REFERENCES `borrowings` (`borrowing_id`) ON DELETE RESTRICT,
  CONSTRAINT `fk_returns_return_item` FOREIGN KEY (`return_item_id`) REFERENCES `borrowing_items` (`borrowing_item_id`) ON DELETE SET NULL,
  CONSTRAINT `fk_returns_librarian` FOREIGN KEY (`librarian_id`) REFERENCES `users` (`user_id`) ON DELETE SET NULL,
  CONSTRAINT `fk_returns_fine` FOREIGN KEY (`fine_id`) REFERENCES `fines` (`fine_id`) ON DELETE SET NULL
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS `renewals` (
  `renewal_id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `borrowing_item_id` INT UNSIGNED NOT NULL,
  `renewal_number` INT UNSIGNED NOT NULL DEFAULT 1,
  `previous_due_date` DATETIME NOT NULL,
  `new_due_date` DATETIME NOT NULL,
  `renewal_date` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `processed_by` INT UNSIGNED,
  `notes` TEXT,
  PRIMARY KEY (`renewal_id`),
  KEY `fk_renewals_item` (`borrowing_item_id`),
  KEY `fk_renewals_processed_by` (`processed_by`),
  CONSTRAINT `fk_renewals_item` FOREIGN KEY (`borrowing_item_id`) REFERENCES `borrowing_items` (`borrowing_item_id`) ON DELETE CASCADE,
  CONSTRAINT `fk_renewals_processed_by` FOREIGN KEY (`processed_by`) REFERENCES `users` (`user_id`) ON DELETE SET NULL
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS `reservations` (
  `reservation_id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `reservation_number` VARCHAR(30) NOT NULL,
  `book_id` INT UNSIGNED NOT NULL,
  `user_id` INT UNSIGNED NOT NULL,
  `copy_id` INT UNSIGNED,
  `queue_position` INT UNSIGNED NOT NULL DEFAULT 1,
  `reservation_date` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `expiration_date` DATETIME NOT NULL,
  `status` ENUM('pending','approved','fulfilled','cancelled','rejected','expired') NOT NULL DEFAULT 'pending',
  `notification_sent` TINYINT(1) NOT NULL DEFAULT 0,
  `approved_by` INT UNSIGNED,
  `approved_at` DATETIME,
  `cancelled_at` DATETIME,
  `cancellation_reason` TEXT,
  `notes` TEXT,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`reservation_id`),
  UNIQUE KEY `uk_reservations_reservation_number` (`reservation_number`),
  KEY `fk_reservations_book` (`book_id`),
  KEY `fk_reservations_user` (`user_id`),
  KEY `fk_reservations_copy` (`copy_id`),
  KEY `fk_reservations_approved_by` (`approved_by`),
  KEY `idx_reservations_status` (`status`),
  KEY `idx_reservations_book_status` (`book_id`, `status`),
  CONSTRAINT `fk_reservations_book` FOREIGN KEY (`book_id`) REFERENCES `books` (`book_id`) ON DELETE RESTRICT,
  CONSTRAINT `fk_reservations_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`) ON DELETE CASCADE,
  CONSTRAINT `fk_reservations_copy` FOREIGN KEY (`copy_id`) REFERENCES `book_copies` (`copy_id`) ON DELETE SET NULL,
  CONSTRAINT `fk_reservations_approved_by` FOREIGN KEY (`approved_by`) REFERENCES `users` (`user_id`) ON DELETE SET NULL
) ENGINE=InnoDB;

-- -----------------------------------------------------
-- 5. FINANCIAL MANAGEMENT
-- -----------------------------------------------------
CREATE TABLE IF NOT EXISTS `payment_methods` (
  `payment_method_id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `name` VARCHAR(50) NOT NULL,
  `description` TEXT,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`payment_method_id`),
  UNIQUE KEY `uk_payment_methods_name` (`name`)
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS `fines` (
  `fine_id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `user_id` INT UNSIGNED NOT NULL,
  `borrowing_id` INT UNSIGNED,
  `return_id` INT UNSIGNED,
  `fine_type` ENUM('overdue','damaged','lost','other') NOT NULL,
  `amount` DECIMAL(12,2) NOT NULL,
  `currency` CHAR(3) NOT NULL DEFAULT 'USD',
  `status` ENUM('outstanding','paid','waived','partially_paid') NOT NULL DEFAULT 'outstanding',
  `paid_amount` DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  `waived_amount` DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  `generated_date` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `due_date` DATETIME,
  `paid_date` DATETIME,
  `waived_date` DATETIME,
  `waived_by` INT UNSIGNED,
  `waiver_reason` TEXT,
  `notes` TEXT,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`fine_id`),
  KEY `fk_fines_user` (`user_id`),
  KEY `fk_fines_borrowing` (`borrowing_id`),
  KEY `fk_fines_return` (`return_id`),
  KEY `fk_fines_waived_by` (`waived_by`),
  KEY `idx_fines_status` (`status`),
  KEY `idx_fines_user_status` (`user_id`, `status`),
  CONSTRAINT `fk_fines_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`) ON DELETE CASCADE,
  CONSTRAINT `fk_fines_borrowing` FOREIGN KEY (`borrowing_id`) REFERENCES `borrowings` (`borrowing_id`) ON DELETE SET NULL,
  CONSTRAINT `fk_fines_return` FOREIGN KEY (`return_id`) REFERENCES `returns` (`return_id`) ON DELETE SET NULL,
  CONSTRAINT `fk_fines_waived_by` FOREIGN KEY (`waived_by`) REFERENCES `users` (`user_id`) ON DELETE SET NULL
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS `payments` (
  `payment_id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `payment_number` VARCHAR(30) NOT NULL,
  `user_id` INT UNSIGNED NOT NULL,
  `fine_id` INT UNSIGNED,
  `payment_method_id` INT UNSIGNED,
  `amount` DECIMAL(12,2) NOT NULL,
  `currency` CHAR(3) NOT NULL DEFAULT 'USD',
  `status` ENUM('pending','verified','rejected','refunded') NOT NULL DEFAULT 'pending',
  `payment_date` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `verified_by` INT UNSIGNED,
  `verified_at` DATETIME,
  `receipt_number` VARCHAR(50),
  `transaction_reference` VARCHAR(100),
  `notes` TEXT,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`payment_id`),
  UNIQUE KEY `uk_payments_payment_number` (`payment_number`),
  KEY `fk_payments_user` (`user_id`),
  KEY `fk_payments_fine` (`fine_id`),
  KEY `fk_payments_payment_method` (`payment_method_id`),
  KEY `fk_payments_verified_by` (`verified_by`),
  KEY `idx_payments_status` (`status`),
  CONSTRAINT `fk_payments_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`) ON DELETE CASCADE,
  CONSTRAINT `fk_payments_fine` FOREIGN KEY (`fine_id`) REFERENCES `fines` (`fine_id`) ON DELETE SET NULL,
  CONSTRAINT `fk_payments_payment_method` FOREIGN KEY (`payment_method_id`) REFERENCES `payment_methods` (`payment_method_id`) ON DELETE SET NULL,
  CONSTRAINT `fk_payments_verified_by` FOREIGN KEY (`verified_by`) REFERENCES `users` (`user_id`) ON DELETE SET NULL
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS `fine_waivers` (
  `waiver_id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `fine_id` INT UNSIGNED NOT NULL,
  `waived_by` INT UNSIGNED NOT NULL,
  `waived_amount` DECIMAL(12,2) NOT NULL,
  `reason` TEXT NOT NULL,
  `waived_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `approved_by` INT UNSIGNED,
  `approved_at` DATETIME,
  PRIMARY KEY (`waiver_id`),
  KEY `fk_waivers_fine` (`fine_id`),
  KEY `fk_waivers_waived_by` (`waived_by`),
  KEY `fk_waivers_approved_by` (`approved_by`),
  CONSTRAINT `fk_waivers_fine` FOREIGN KEY (`fine_id`) REFERENCES `fines` (`fine_id`) ON DELETE CASCADE,
  CONSTRAINT `fk_waivers_waived_by` FOREIGN KEY (`waived_by`) REFERENCES `users` (`user_id`) ON DELETE CASCADE,
  CONSTRAINT `fk_waivers_approved_by` FOREIGN KEY (`approved_by`) REFERENCES `users` (`user_id`) ON DELETE SET NULL
) ENGINE=InnoDB;

-- -----------------------------------------------------
-- 6. PROCUREMENT AND ACQUISITION
-- -----------------------------------------------------
CREATE TABLE IF NOT EXISTS `suppliers` (
  `supplier_id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `company_name` VARCHAR(150) NOT NULL,
  `contact_person` VARCHAR(100),
  `email` VARCHAR(150),
  `phone` VARCHAR(20),
  `address` TEXT,
  `city` VARCHAR(50),
  `country` VARCHAR(50),
  `tax_id` VARCHAR(50),
  `status` ENUM('active','inactive','blacklisted') NOT NULL DEFAULT 'active',
  `rating` DECIMAL(3,2),
  `notes` TEXT,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`supplier_id`),
  UNIQUE KEY `uk_suppliers_company_name` (`company_name`)
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS `acquisition_requests` (
  `request_id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `request_number` VARCHAR(30) NOT NULL,
  `user_id` INT UNSIGNED NOT NULL,
  `title` VARCHAR(255) NOT NULL,
  `author` VARCHAR(255),
  `isbn` VARCHAR(30),
  `publisher` VARCHAR(150),
  `publication_year` YEAR,
  `category` VARCHAR(100),
  `description` TEXT,
  `justification` TEXT,
  `status` ENUM('pending','review','approved','rejected','purchased','cancelled') NOT NULL DEFAULT 'pending',
  `reviewed_by` INT UNSIGNED,
  `reviewed_at` DATETIME,
  `review_notes` TEXT,
  `purchase_decision` ENUM('approve','reject','pending') NOT NULL DEFAULT 'pending',
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`request_id`),
  UNIQUE KEY `uk_acquisition_requests_request_number` (`request_number`),
  KEY `fk_acq_user` (`user_id`),
  KEY `fk_acq_reviewed_by` (`reviewed_by`),
  KEY `idx_acq_status` (`status`),
  CONSTRAINT `fk_acq_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`) ON DELETE CASCADE,
  CONSTRAINT `fk_acq_reviewed_by` FOREIGN KEY (`reviewed_by`) REFERENCES `users` (`user_id`) ON DELETE SET NULL
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS `purchase_orders` (
  `purchase_order_id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `po_number` VARCHAR(30) NOT NULL,
  `supplier_id` INT UNSIGNED NOT NULL,
  `order_date` DATE NOT NULL,
  `expected_delivery_date` DATE,
  `status` ENUM('draft','pending_approval','approved','sent','delivered','partially_delivered','cancelled') NOT NULL DEFAULT 'draft',
  `total_amount` DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  `currency` CHAR(3) NOT NULL DEFAULT 'USD',
  `approved_by` INT UNSIGNED,
  `approved_at` DATETIME,
  `notes` TEXT,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`purchase_order_id`),
  UNIQUE KEY `uk_purchase_orders_po_number` (`po_number`),
  KEY `fk_po_supplier` (`supplier_id`),
  KEY `fk_po_approved_by` (`approved_by`),
  KEY `idx_po_status` (`status`),
  CONSTRAINT `fk_po_supplier` FOREIGN KEY (`supplier_id`) REFERENCES `suppliers` (`supplier_id`) ON DELETE RESTRICT,
  CONSTRAINT `fk_po_approved_by` FOREIGN KEY (`approved_by`) REFERENCES `users` (`user_id`) ON DELETE SET NULL
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS `purchase_order_items` (
  `po_item_id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `purchase_order_id` INT UNSIGNED NOT NULL,
  `title` VARCHAR(255) NOT NULL,
  `author` VARCHAR(255),
  `isbn` VARCHAR(30),
  `publisher` VARCHAR(150),
  `quantity` INT UNSIGNED NOT NULL DEFAULT 1,
  `unit_price` DECIMAL(12,2) NOT NULL,
  `total_price` DECIMAL(12,2) NOT NULL,
  `received_quantity` INT UNSIGNED NOT NULL DEFAULT 0,
  `status` ENUM('ordered','received','partially_received','cancelled') NOT NULL DEFAULT 'ordered',
  PRIMARY KEY (`po_item_id`),
  KEY `fk_poi_po` (`purchase_order_id`),
  CONSTRAINT `fk_poi_po` FOREIGN KEY (`purchase_order_id`) REFERENCES `purchase_orders` (`purchase_order_id`) ON DELETE CASCADE
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS `deliveries` (
  `delivery_id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `purchase_order_id` INT UNSIGNED NOT NULL,
  `delivery_number` VARCHAR(30) NOT NULL,
  `delivery_date` DATE NOT NULL,
  `received_by` INT UNSIGNED,
  `status` ENUM('pending','received','rejected','partial') NOT NULL DEFAULT 'pending',
  `notes` TEXT,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`delivery_id`),
  UNIQUE KEY `uk_deliveries_delivery_number` (`delivery_number`),
  KEY `fk_deliveries_po` (`purchase_order_id`),
  KEY `fk_deliveries_received_by` (`received_by`),
  CONSTRAINT `fk_deliveries_po` FOREIGN KEY (`purchase_order_id`) REFERENCES `purchase_orders` (`purchase_order_id`) ON DELETE CASCADE,
  CONSTRAINT `fk_deliveries_received_by` FOREIGN KEY (`received_by`) REFERENCES `users` (`user_id`) ON DELETE SET NULL
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS `invoices` (
  `invoice_id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `purchase_order_id` INT UNSIGNED NOT NULL,
  `supplier_id` INT UNSIGNED NOT NULL,
  `invoice_number` VARCHAR(50) NOT NULL,
  `invoice_date` DATE NOT NULL,
  `amount` DECIMAL(12,2) NOT NULL,
  `currency` CHAR(3) NOT NULL DEFAULT 'USD',
  `status` ENUM('pending','paid','disputed','cancelled') NOT NULL DEFAULT 'pending',
  `paid_date` DATETIME,
  `notes` TEXT,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`invoice_id`),
  UNIQUE KEY `uk_invoices_invoice_number` (`invoice_number`),
  KEY `fk_invoices_po` (`purchase_order_id`),
  KEY `fk_invoices_supplier` (`supplier_id`),
  CONSTRAINT `fk_invoices_po` FOREIGN KEY (`purchase_order_id`) REFERENCES `purchase_orders` (`purchase_order_id`) ON DELETE CASCADE,
  CONSTRAINT `fk_invoices_supplier` FOREIGN KEY (`supplier_id`) REFERENCES `suppliers` (`supplier_id`) ON DELETE RESTRICT
) ENGINE=InnoDB;

-- -----------------------------------------------------
-- 7. DIGITAL LIBRARY
-- -----------------------------------------------------
CREATE TABLE IF NOT EXISTS `resource_categories` (
  `resource_category_id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `name` VARCHAR(100) NOT NULL,
  `description` TEXT,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`resource_category_id`),
  UNIQUE KEY `uk_resource_categories_name` (`name`)
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS `digital_resources` (
  `resource_id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `title` VARCHAR(255) NOT NULL,
  `description` TEXT,
  `resource_category_id` INT UNSIGNED,
  `author` VARCHAR(255),
  `publisher` VARCHAR(150),
  `publication_year` YEAR,
  `isbn` VARCHAR(30),
  `doi` VARCHAR(100),
  `file_path` VARCHAR(500) NOT NULL,
  `file_type` VARCHAR(20) NOT NULL,
  `file_size` BIGINT UNSIGNED,
  `cover_path` VARCHAR(500),
  `access_level` ENUM('public','registered','staff_only','restricted') NOT NULL DEFAULT 'registered',
  `download_count` INT UNSIGNED NOT NULL DEFAULT 0,
  `view_count` INT UNSIGNED NOT NULL DEFAULT 0,
  `status` ENUM('active','archived','replaced') NOT NULL DEFAULT 'active',
  `uploaded_by` INT UNSIGNED,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`resource_id`),
  KEY `fk_dr_category` (`resource_category_id`),
  KEY `fk_dr_uploaded_by` (`uploaded_by`),
  KEY `idx_dr_status` (`status`),
  FULLTEXT KEY `ft_dr_search` (`title`, `description`, `author`, `isbn`, `doi`),
  CONSTRAINT `fk_dr_category` FOREIGN KEY (`resource_category_id`) REFERENCES `resource_categories` (`resource_category_id`) ON DELETE SET NULL,
  CONSTRAINT `fk_dr_uploaded_by` FOREIGN KEY (`uploaded_by`) REFERENCES `users` (`user_id`) ON DELETE SET NULL
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS `resource_access_logs` (
  `log_id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `resource_id` INT UNSIGNED NOT NULL,
  `user_id` INT UNSIGNED NOT NULL,
  `access_type` ENUM('view','download') NOT NULL,
  `accessed_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `ip_address` VARCHAR(45),
  PRIMARY KEY (`log_id`),
  KEY `fk_ral_resource` (`resource_id`),
  KEY `fk_ral_user` (`user_id`),
  KEY `idx_ral_accessed_at` (`accessed_at`),
  CONSTRAINT `fk_ral_resource` FOREIGN KEY (`resource_id`) REFERENCES `digital_resources` (`resource_id`) ON DELETE CASCADE,
  CONSTRAINT `fk_ral_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`) ON DELETE CASCADE
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS `downloads` (
  `download_id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `resource_id` INT UNSIGNED NOT NULL,
  `user_id` INT UNSIGNED NOT NULL,
  `downloaded_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `ip_address` VARCHAR(45),
  PRIMARY KEY (`download_id`),
  KEY `fk_downloads_resource` (`resource_id`),
  KEY `fk_downloads_user` (`user_id`),
  CONSTRAINT `fk_downloads_resource` FOREIGN KEY (`resource_id`) REFERENCES `digital_resources` (`resource_id`) ON DELETE CASCADE,
  CONSTRAINT `fk_downloads_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`) ON DELETE CASCADE
) ENGINE=InnoDB;

-- -----------------------------------------------------
-- 8. COMMUNICATION
-- -----------------------------------------------------
CREATE TABLE IF NOT EXISTS `notification_templates` (
  `template_id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `name` VARCHAR(100) NOT NULL,
  `type` ENUM('in_app','email','sms') NOT NULL,
  `subject` VARCHAR(255),
  `body` TEXT NOT NULL,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`template_id`),
  UNIQUE KEY `uk_notification_templates_name` (`name`)
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS `notifications` (
  `notification_id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `user_id` INT UNSIGNED NOT NULL,
  `template_id` INT UNSIGNED,
  `title` VARCHAR(255) NOT NULL,
  `message` TEXT NOT NULL,
  `type` ENUM('info','success','warning','error') NOT NULL DEFAULT 'info',
  `channel` ENUM('in_app','email','sms') NOT NULL DEFAULT 'in_app',
  `is_read` TINYINT(1) NOT NULL DEFAULT 0,
  `read_at` DATETIME,
  `related_record_type` VARCHAR(50),
  `related_record_id` INT UNSIGNED,
  `sent_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `expires_at` DATETIME,
  PRIMARY KEY (`notification_id`),
  KEY `fk_notifications_user` (`user_id`),
  KEY `fk_notifications_template` (`template_id`),
  KEY `idx_notifications_user_read` (`user_id`, `is_read`),
  KEY `idx_notifications_sent_at` (`sent_at`),
  KEY `idx_notifications_user` (`user_id`, `sent_at`),
  CONSTRAINT `fk_notifications_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`) ON DELETE CASCADE,
  CONSTRAINT `fk_notifications_template` FOREIGN KEY (`template_id`) REFERENCES `notification_templates` (`template_id`) ON DELETE SET NULL
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS `faqs` (
  `faq_id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `category` VARCHAR(80) NOT NULL DEFAULT 'General',
  `question` VARCHAR(255) NOT NULL,
  `answer` TEXT NOT NULL,
  `sort_order` INT NOT NULL DEFAULT 0,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `created_by` INT UNSIGNED,
  `updated_by` INT UNSIGNED,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`faq_id`),
  KEY `idx_faq_active_order` (`is_active`,`sort_order`),
  CONSTRAINT `fk_faq_created_by` FOREIGN KEY (`created_by`) REFERENCES `users` (`user_id`) ON DELETE SET NULL,
  CONSTRAINT `fk_faq_updated_by` FOREIGN KEY (`updated_by`) REFERENCES `users` (`user_id`) ON DELETE SET NULL
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS `announcements` (
  `announcement_id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `title` VARCHAR(255) NOT NULL,
  `content` TEXT NOT NULL,
  `target_roles` JSON,
  `priority` ENUM('low','normal','high','urgent') NOT NULL DEFAULT 'normal',
  `starts_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `expires_at` DATETIME,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `created_by` INT UNSIGNED,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`announcement_id`),
  KEY `fk_announcements_created_by` (`created_by`),
  KEY `idx_announcements_active` (`is_active`),
  CONSTRAINT `fk_announcements_created_by` FOREIGN KEY (`created_by`) REFERENCES `users` (`user_id`) ON DELETE SET NULL
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS `feedback` (
  `feedback_id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `user_id` INT UNSIGNED,
  `subject` VARCHAR(255) NOT NULL,
  `message` TEXT NOT NULL,
  `rating` TINYINT UNSIGNED,
  `category` VARCHAR(50),
  `status` ENUM('open','in_progress','resolved','closed') NOT NULL DEFAULT 'open',
  `admin_response` TEXT,
  `responded_by` INT UNSIGNED,
  `responded_at` DATETIME,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`feedback_id`),
  KEY `fk_feedback_user` (`user_id`),
  KEY `fk_feedback_responded_by` (`responded_by`),
  CONSTRAINT `fk_feedback_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`) ON DELETE SET NULL,
  CONSTRAINT `fk_feedback_responded_by` FOREIGN KEY (`responded_by`) REFERENCES `users` (`user_id`) ON DELETE SET NULL
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS `complaints` (
  `complaint_id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `user_id` INT UNSIGNED,
  `title` VARCHAR(255) NOT NULL,
  `description` TEXT NOT NULL,
  `category` VARCHAR(50),
  `priority` ENUM('low','medium','high','urgent') NOT NULL DEFAULT 'medium',
  `status` ENUM('open','in_progress','resolved','rejected','closed') NOT NULL DEFAULT 'open',
  `admin_response` TEXT,
  `resolved_by` INT UNSIGNED,
  `resolved_at` DATETIME,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`complaint_id`),
  KEY `fk_complaints_user` (`user_id`),
  KEY `fk_complaints_resolved_by` (`resolved_by`),
  KEY `idx_complaints_status` (`status`),
  CONSTRAINT `fk_complaints_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`) ON DELETE SET NULL,
  CONSTRAINT `fk_complaints_resolved_by` FOREIGN KEY (`resolved_by`) REFERENCES `users` (`user_id`) ON DELETE SET NULL
) ENGINE=InnoDB;

-- -----------------------------------------------------
-- 9. OPERATIONS (ASSETS, FACILITIES, VISITORS)
-- -----------------------------------------------------
CREATE TABLE IF NOT EXISTS `library_assets` (
  `asset_id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `asset_code` VARCHAR(30) NOT NULL,
  `name` VARCHAR(150) NOT NULL,
  `category` ENUM('computer','desk','chair','printer','scanner','projector','other') NOT NULL,
  `description` TEXT,
  `location` VARCHAR(100),
  `room` VARCHAR(50),
  `condition` ENUM('new','good','fair','damaged','retired') NOT NULL DEFAULT 'good',
  `status` ENUM('available','in_use','maintenance','damaged','retired') NOT NULL DEFAULT 'available',
  `purchase_date` DATE,
  `cost` DECIMAL(12,2),
  `serial_number` VARCHAR(100),
  `warranty_expiry` DATE,
  `assigned_to` INT UNSIGNED,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`asset_id`),
  UNIQUE KEY `uk_library_assets_asset_code` (`asset_code`),
  UNIQUE KEY `uk_library_assets_serial_number` (`serial_number`),
  KEY `fk_assets_assigned_to` (`assigned_to`),
  KEY `idx_assets_status` (`status`),
  CONSTRAINT `fk_assets_assigned_to` FOREIGN KEY (`assigned_to`) REFERENCES `users` (`user_id`) ON DELETE SET NULL
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS `asset_maintenance` (
  `maintenance_id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `asset_id` INT UNSIGNED NOT NULL,
  `maintenance_type` ENUM('routine','repair','inspection') NOT NULL,
  `maintenance_date` DATE NOT NULL,
  `description` TEXT NOT NULL,
  `cost` DECIMAL(12,2),
  `performed_by` VARCHAR(100),
  `next_maintenance_date` DATE,
  `status` ENUM('scheduled','completed','overdue') NOT NULL DEFAULT 'scheduled',
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`maintenance_id`),
  KEY `fk_am_asset` (`asset_id`),
  KEY `idx_am_status` (`status`),
  CONSTRAINT `fk_am_asset` FOREIGN KEY (`asset_id`) REFERENCES `library_assets` (`asset_id`) ON DELETE CASCADE
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS `reading_rooms` (
  `room_id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `name` VARCHAR(100) NOT NULL,
  `code` VARCHAR(20) NOT NULL,
  `capacity` INT UNSIGNED NOT NULL,
  `description` TEXT,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`room_id`),
  UNIQUE KEY `uk_reading_rooms_code` (`code`)
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS `study_seats` (
  `seat_id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `room_id` INT UNSIGNED NOT NULL,
  `seat_code` VARCHAR(20) NOT NULL,
  `status` ENUM('available','occupied','reserved','maintenance') NOT NULL DEFAULT 'available',
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`seat_id`),
  UNIQUE KEY `uk_study_seats_room_code` (`room_id`, `seat_code`),
  KEY `fk_seats_room` (`room_id`),
  CONSTRAINT `fk_seats_room` FOREIGN KEY (`room_id`) REFERENCES `reading_rooms` (`room_id`) ON DELETE CASCADE
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS `room_reservations` (
  `room_reservation_id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `reservation_number` VARCHAR(30) NOT NULL,
  `room_id` INT UNSIGNED NOT NULL,
  `seat_id` INT UNSIGNED,
  `user_id` INT UNSIGNED NOT NULL,
  `start_time` DATETIME NOT NULL,
  `end_time` DATETIME NOT NULL,
  `status` ENUM('pending','approved','active','completed','cancelled') NOT NULL DEFAULT 'pending',
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`room_reservation_id`),
  UNIQUE KEY `uk_room_reservations_reservation_number` (`reservation_number`),
  KEY `fk_rr_room` (`room_id`),
  KEY `fk_rr_seat` (`seat_id`),
  KEY `fk_rr_user` (`user_id`),
  CONSTRAINT `fk_rr_room` FOREIGN KEY (`room_id`) REFERENCES `reading_rooms` (`room_id`) ON DELETE RESTRICT,
  CONSTRAINT `fk_rr_seat` FOREIGN KEY (`seat_id`) REFERENCES `study_seats` (`seat_id`) ON DELETE SET NULL,
  CONSTRAINT `fk_rr_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`) ON DELETE CASCADE
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS `visitor_logs` (
  `visitor_id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `user_id` INT UNSIGNED,
  `visitor_name` VARCHAR(100),
  `visitor_type` ENUM('student','staff','visitor','alumni') NOT NULL,
  `check_in` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `check_out` DATETIME,
  `purpose` VARCHAR(100),
  `qr_code_used` TINYINT(1) NOT NULL DEFAULT 0,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`visitor_id`),
  KEY `fk_visitor_user` (`user_id`),
  KEY `idx_visitor_check_in` (`check_in`),
  CONSTRAINT `fk_visitor_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`) ON DELETE SET NULL
) ENGINE=InnoDB;

-- -----------------------------------------------------
-- 10. ADMINISTRATION
-- -----------------------------------------------------
CREATE TABLE IF NOT EXISTS `audit_logs` (
  `audit_id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `user_id` INT UNSIGNED,
  `action` VARCHAR(100) NOT NULL,
  `entity_type` VARCHAR(50) NOT NULL,
  `entity_id` INT UNSIGNED,
  `old_values` JSON,
  `new_values` JSON,
  `ip_address` VARCHAR(45),
  `user_agent` TEXT,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`audit_id`),
  KEY `fk_audit_user` (`user_id`),
  KEY `idx_audit_entity` (`entity_type`, `entity_id`),
  KEY `idx_audit_created_at` (`created_at`),
  KEY `idx_audit_action` (`action`),
  KEY `idx_audit_created` (`created_at`),
  CONSTRAINT `fk_audit_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`) ON DELETE SET NULL
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS `system_settings` (
  `setting_id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `setting_key` VARCHAR(100) NOT NULL,
  `setting_value` TEXT,
  `setting_type` ENUM('string','integer','decimal','boolean','json') NOT NULL DEFAULT 'string',
  `category` VARCHAR(50) NOT NULL,
  `description` TEXT,
  `is_public` TINYINT(1) NOT NULL DEFAULT 0,
  `updated_by` INT UNSIGNED,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`setting_id`),
  UNIQUE KEY `uk_system_settings_key` (`setting_key`),
  KEY `fk_settings_updated_by` (`updated_by`),
  CONSTRAINT `fk_settings_updated_by` FOREIGN KEY (`updated_by`) REFERENCES `users` (`user_id`) ON DELETE SET NULL
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS `backup_logs` (
  `backup_id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `backup_type` ENUM('manual','scheduled') NOT NULL,
  `file_path` VARCHAR(500) NOT NULL,
  `file_size` BIGINT UNSIGNED,
  `status` ENUM('success','failed','verifying') NOT NULL DEFAULT 'success',
  `started_at` DATETIME NOT NULL,
  `completed_at` DATETIME,
  `created_by` INT UNSIGNED,
  PRIMARY KEY (`backup_id`),
  KEY `fk_backup_created_by` (`created_by`),
  CONSTRAINT `fk_backup_created_by` FOREIGN KEY (`created_by`) REFERENCES `users` (`user_id`) ON DELETE SET NULL
) ENGINE=InnoDB;
SET SQL_MODE=@OLD_SQL_MODE;
SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS;
SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS;

