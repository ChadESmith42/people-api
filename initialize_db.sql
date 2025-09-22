-- Initialize database schema for People API
-- This script creates the users and roles tables with appropriate constraints and indexes

-- Create users table
CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    username VARCHAR(50) UNIQUE NOT NULL,
    hashedPassword VARCHAR(255) NOT NULL,
    firstName VARCHAR(100) NOT NULL,
    lastName VARCHAR(100) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    birthday DATE,
    phone VARCHAR(20),
    dateCreated TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    lastUpdate TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Create roles table for role-based access control
CREATE TABLE IF NOT EXISTS roles (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL,
    role VARCHAR(50) NOT NULL DEFAULT 'user',
    assigned_date TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_users_username ON users(username);
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_roles_user_id ON roles(user_id);
CREATE INDEX IF NOT EXISTS idx_roles_role ON roles(role);
CREATE INDEX IF NOT EXISTS idx_roles_user_role ON roles(user_id, role);

-- Create trigger to automatically update lastUpdate timestamp
CREATE OR REPLACE FUNCTION update_lastupdate_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.lastUpdate = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_users_lastupdate
    BEFORE UPDATE ON users
    FOR EACH ROW
    EXECUTE PROCEDURE update_lastupdate_column();

-- Insert sample admin user (password: 'admin123' - change in production!)
-- Note: This is a bcrypt hash for 'admin123' with salt rounds 12
INSERT INTO users (username, hashedPassword, firstName, lastName, email, birthday, phone)
VALUES (
    'admin',
    '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/TwXVn91jECPZNh3ue',
    'Admin',
    'User',
    'admin@example.com',
    '1990-01-01T00:00:00.000Z',
    '5550000000'
) ON CONFLICT (username) DO NOTHING;

-- Assign admin role to the admin user
INSERT INTO roles (user_id, role)
SELECT id, 'admin'
FROM users
WHERE username = 'admin'
ON CONFLICT DO NOTHING;

-- Insert sample regular user (password: 'user123' - change in production!)
INSERT INTO users (username, hashedPassword, firstName, lastName, email, birthday, phone)
VALUES (
    'testuser',
    '$2b$12$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi',
    'Test',
    'User',
    'test@example.com',
    '1995-05-15T00:00:00.000Z',
    '5551234567'
) ON CONFLICT (username) DO NOTHING;

-- Assign user role to the test user
INSERT INTO roles (user_id, role)
SELECT id, 'user'
FROM users
WHERE username = 'testuser'
ON CONFLICT DO NOTHING;

-- Add constraints for data integrity
ALTER TABLE users
ADD CONSTRAINT chk_email_format
CHECK (email ~ '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$');

ALTER TABLE roles
ADD CONSTRAINT chk_valid_roles
CHECK (role IN ('user', 'admin', 'superuser'));

-- Create unique constraint to prevent duplicate role assignments
ALTER TABLE roles
ADD CONSTRAINT unique_user_role
UNIQUE (user_id, role);

COMMENT ON TABLE users IS 'Main users table storing user account information';
COMMENT ON TABLE roles IS 'Role-based access control table linking users to their roles';
COMMENT ON COLUMN users.hashedPassword IS 'BCrypt hashed password - never store plain text passwords';
COMMENT ON COLUMN users.lastUpdate IS 'Automatically updated timestamp when user record is modified';
