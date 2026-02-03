-- Add phone to profiles for SMS notifications (store managers / optional)
-- SMS is sent via Web Hook to SMS Provider; recipient number from profiles.phone

IF NOT EXISTS (
  SELECT 1 FROM sys.columns
  WHERE object_id = OBJECT_ID('profiles') AND name = 'phone'
)
BEGIN
  ALTER TABLE profiles ADD phone NVARCHAR(50) NULL;
END
GO
