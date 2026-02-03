-- Add line_user_id to profiles for LINE Login (Auth Provider)
-- Allows linking LINE account to existing admin/store_owner profile

-- Add column in first batch (SQL Server compiles whole batch before run)
IF NOT EXISTS (
  SELECT 1 FROM sys.columns
  WHERE object_id = OBJECT_ID('profiles') AND name = 'line_user_id'
)
BEGIN
  ALTER TABLE profiles ADD line_user_id NVARCHAR(255) NULL;
END
GO

-- Create index in second batch so the new column is visible to the compiler.
-- Only create if column exists (e.g. from 001_initial_schema or from block above).
IF EXISTS (SELECT 1 FROM sys.columns WHERE object_id = OBJECT_ID('profiles') AND name = 'line_user_id')
   AND NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_profiles_line_user_id' AND object_id = OBJECT_ID('profiles'))
BEGIN
  CREATE UNIQUE INDEX IX_profiles_line_user_id ON profiles(line_user_id) WHERE line_user_id IS NOT NULL;
END
GO
