-- Add LINE Notify and notification event settings to profiles
-- สำหรับผู้จัดการร้าน/Admin รับการแจ้งเตือนทาง LINE

IF NOT EXISTS (
  SELECT 1 FROM sys.columns 
  WHERE object_id = OBJECT_ID('profiles') AND name = 'line_notify_token'
)
BEGIN
  ALTER TABLE profiles ADD line_notify_token NVARCHAR(500) NULL;
END
GO

IF NOT EXISTS (
  SELECT 1 FROM sys.columns 
  WHERE object_id = OBJECT_ID('profiles') AND name = 'notify_events'
)
BEGIN
  -- JSON array of event type strings, e.g. ["invoice_request_created","invoice_ready"]
  ALTER TABLE profiles ADD notify_events NVARCHAR(MAX) NULL;
END
GO
