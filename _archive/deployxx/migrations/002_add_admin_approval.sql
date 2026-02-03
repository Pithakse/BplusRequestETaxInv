-- ============================================
-- Migration: Add Admin Approval System
-- Version: 2.1.0
-- Description: Add admin approval fields to profiles table
-- ============================================

ALTER TABLE profiles
ADD is_approved BIT NOT NULL DEFAULT 0,
    approved_by UNIQUEIDENTIFIER NULL,
    approved_at DATETIME2 NULL,
    rejection_reason NVARCHAR(1000) NULL;
GO

-- Add foreign key for approved_by
ALTER TABLE profiles
ADD CONSTRAINT FK_profiles_approved_by 
    FOREIGN KEY (approved_by) 
    REFERENCES profiles(id);
GO

-- Create index for faster queries
CREATE INDEX IX_profiles_is_approved ON profiles(is_approved);
CREATE INDEX IX_profiles_email_verified ON profiles(email_verified);
GO

-- Update existing admin users to be auto-approved
UPDATE profiles
SET is_approved = 1, approved_at = GETDATE()
WHERE id IN (
    SELECT user_id FROM user_roles WHERE role = 'admin'
);
GO
