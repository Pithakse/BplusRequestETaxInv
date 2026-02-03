-- Create buyer_profiles table
create table public.buyer_profiles (
  id uuid primary key default gen_random_uuid(),
  entity_type text not null check (entity_type in ('individual', 'company')),
  
  -- For individual buyers
  full_name text,
  citizen_id text unique,
  
  -- For company buyers
  company_type text,
  company_name text,
  company_tax_id text unique,
  
  -- Address fields
  address_line text not null,
  village_no text,
  road text,
  sub_district text not null,
  district text not null,
  province text not null,
  zip_code text not null,
  phone text not null,
  email text,
  line_user_id text,
  
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Enable RLS
alter table public.buyer_profiles enable row level security;

-- Allow anyone to read buyer profiles (for search)
create policy "Allow read access to buyer profiles"
  on public.buyer_profiles for select
  using (true);

-- Allow anyone to insert buyer profiles
create policy "Allow insert buyer profiles"
  on public.buyer_profiles for insert
  with check (true);

-- Indexes for search performance
create index idx_buyer_citizen_id on public.buyer_profiles(citizen_id);
create index idx_buyer_company_tax_id on public.buyer_profiles(company_tax_id);
create index idx_buyer_phone on public.buyer_profiles(phone);

-- Create invoice_requests table
create table public.invoice_requests (
  id uuid primary key default gen_random_uuid(),
  buyer_id uuid references public.buyer_profiles(id) on delete cascade,
  
  short_invoice_no text not null,
  invoice_date date not null,
  pos_tax_id text not null,
  
  channel text not null default 'WEB' check (channel in ('WEB', 'LINE')),
  oa_id text,
  liff_id text,
  
  status text not null default 'pending' check (status in ('pending', 'processing', 'completed', 'failed')),
  pdf_url text,
  
  created_at timestamptz default now(),
  updated_at timestamptz default now(),
  
  unique(short_invoice_no, pos_tax_id)
);

-- Enable RLS
alter table public.invoice_requests enable row level security;

create policy "Allow read access to invoice requests"
  on public.invoice_requests for select
  using (true);

create policy "Allow insert invoice requests"
  on public.invoice_requests for insert
  with check (true);

-- Indexes
create index idx_invoice_short_invoice_no on public.invoice_requests(short_invoice_no);
create index idx_invoice_pos_tax_id on public.invoice_requests(pos_tax_id);
create index idx_invoice_status on public.invoice_requests(status);
create index idx_invoice_created_at on public.invoice_requests(created_at desc);

-- Create function to update timestamps
create or replace function public.update_updated_at_column()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

-- Create triggers for automatic timestamp updates
create trigger update_buyer_profiles_updated_at
  before update on public.buyer_profiles
  for each row
  execute function public.update_updated_at_column();

create trigger update_invoice_requests_updated_at
  before update on public.invoice_requests
  for each row
  execute function public.update_updated_at_column();