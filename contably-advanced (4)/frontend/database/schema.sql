-- ==================================================
-- ESQUEMA DE BASE DE DATOS: CONTABLY
-- Motor Recomendado: MySQL 8.0+ / PostgreSQL
-- ==================================================

CREATE DATABASE IF NOT EXISTS contably_db;
USE contably_db;

-- 1. Tabla de Usuarios
CREATE TABLE users (
    id CHAR(36) PRIMARY KEY, -- UUID para mayor seguridad
    email VARCHAR(255) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    avatar_url TEXT,
    theme_preference ENUM('light', 'dark', 'auto') DEFAULT 'auto',
    is_premium BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- 1.1 Tabla de Perfiles de Usuario (Onboarding)
CREATE TABLE user_profiles (
    user_id CHAR(36) PRIMARY KEY,
    risk_profile ENUM('Conservador', 'Moderado', 'Agresivo') DEFAULT NULL,
    onboarding_step INT DEFAULT 1,
    completed_onboarding BOOLEAN DEFAULT FALSE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- 2. Tabla de Categorías
CREATE TABLE categories (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id CHAR(36) NOT NULL,
    name VARCHAR(100) NOT NULL,
    type ENUM('income', 'expense') NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    UNIQUE KEY unique_user_category (user_id, name, type)
);

-- 3. Tabla de Entidades (Socios / Deudas)
CREATE TABLE entities (
    id VARCHAR(50) PRIMARY KEY,
    user_id CHAR(36) NOT NULL,
    name VARCHAR(150) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- 4. Tabla de Metas y Fondo de Emergencia
CREATE TABLE goals (
    id VARCHAR(50) PRIMARY KEY,
    user_id CHAR(36) NOT NULL,
    name VARCHAR(150) NOT NULL,
    target_amount DECIMAL(12,2) NOT NULL,
    type ENUM('General', 'Viaje', 'Vehículo', 'Vivienda', 'emergency') NOT NULL DEFAULT 'General',
    calc_mode ENUM('amount', 'date') NOT NULL DEFAULT 'amount',
    contrib_type ENUM('fixed', 'pct') NOT NULL DEFAULT 'fixed',
    auto_contrib DECIMAL(12,2) DEFAULT NULL,
    auto_contrib_pct INT DEFAULT NULL,
    auto_contrib_date DATE DEFAULT NULL,
    deadline DATE DEFAULT NULL,
    color VARCHAR(50) DEFAULT 'bg-brand-500',
    is_emergency_fund BOOLEAN DEFAULT FALSE,
    ef_base_expense DECIMAL(12,2) DEFAULT NULL,
    ef_target_months INT DEFAULT 3,
    ef_use_real_base_expense BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- 5. Tabla de Transacciones (Movimientos)
CREATE TABLE transactions (
    id VARCHAR(50) PRIMARY KEY,
    user_id CHAR(36) NOT NULL,
    type ENUM('income', 'expense', 'debt_given', 'debt_taken', 'transfer_in', 'transfer_out') NOT NULL,
    amount DECIMAL(12,2) NOT NULL,
    description VARCHAR(255) NOT NULL,
    category VARCHAR(100) DEFAULT NULL,
    entity_id VARCHAR(50) DEFAULT NULL,
    goal_id VARCHAR(50) DEFAULT NULL,
    date DATE NOT NULL,
    is_recurring BOOLEAN DEFAULT FALSE,
    recurrence_frequency ENUM('monthly', 'weekly', 'daily') DEFAULT NULL,
    recurrence_end_date DATE DEFAULT NULL,
    is_auto_ef BOOLEAN DEFAULT FALSE,
    is_auto_goal BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    -- Relaciones
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- 6. Tabla de Tips (Catálogo Global)
CREATE TABLE tips (
    id VARCHAR(50) PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    description TEXT NOT NULL,
    category VARCHAR(100) NOT NULL,
    difficulty ENUM('Fácil', 'Media', 'Avanzada') NOT NULL,
    target_app_category VARCHAR(100) DEFAULT NULL,
    estimated_savings_formula DECIMAL(5,4) DEFAULT 0 -- Porcentaje de ahorro estimado (ej. 0.15)
);

-- 7. Tabla de Progreso de Tips por Usuario
CREATE TABLE user_tips_progress (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id CHAR(36) NOT NULL,
    tip_id VARCHAR(50) NOT NULL,
    status ENUM('in_practice', 'completed') DEFAULT 'in_practice',
    activated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (tip_id) REFERENCES tips(id) ON DELETE CASCADE,
    UNIQUE KEY unique_user_tip (user_id, tip_id)
);

-- 8. Tabla de Historial de Chat (Asistente IA)
CREATE TABLE chat_messages (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id CHAR(36) NOT NULL,
    sender ENUM('user', 'assistant') NOT NULL,
    message TEXT NOT NULL,
    actions_taken_json JSON DEFAULT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- ==================================================
-- ÍNDICES DE OPTIMIZACIÓN (Performance)
-- ==================================================
CREATE INDEX idx_user_date ON transactions(user_id, date);
CREATE INDEX idx_user_type ON transactions(user_id, type);
CREATE INDEX idx_entity_transactions ON transactions(entity_id);
CREATE INDEX idx_goal_transactions ON transactions(goal_id);
CREATE INDEX idx_chat_user ON chat_messages(user_id, created_at);
