-- Add columns for forgot password / reset password flow
-- reset_password_token: token sent by email; reset_password_expires_at: expiry (e.g. 1 hour)

IF NOT EXISTS (
  SELECT 1 FROM sys.columns
  WHERE object_id = OBJECT_ID('profiles') AND name = 'reset_password_token'
)
BEGIN
  ALTER TABLE profiles ADD reset_password_token NVARCHAR(255) NULL;
END
GO

IF NOT EXISTS (
  SELECT 1 FROM sys.columns
  WHERE object_id = OBJECT_ID('profiles') AND name = 'reset_password_expires_at'
)
BEGIN
  ALTER TABLE profiles ADD reset_password_expires_at DATETIME2 NULL;
END
GO
