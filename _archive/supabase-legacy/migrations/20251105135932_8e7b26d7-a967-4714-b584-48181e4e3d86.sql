-- เพิ่ม field branch_no ให้ตาราง invoice_requests
ALTER TABLE public.invoice_requests 
ADD COLUMN branch_no text NOT NULL DEFAULT '00000';

-- สร้าง comment อธิบาย field
COMMENT ON COLUMN public.invoice_requests.branch_no IS 'Branch number from short invoice (5 digits, e.g., 00000 for head office)';