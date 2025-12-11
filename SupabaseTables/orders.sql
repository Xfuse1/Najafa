-- 1. إنشاء جدول الطلبات
create table public.orders (
  id uuid default gen_random_uuid() primary key,
  payment_intent_id text unique not null, -- ده الرابط بين Stripe والداتابيز
  amount numeric not null, -- المبلغ
  currency text not null, -- العملة
  status text default 'pending', -- (pending, succeeded, failed)
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 2. تفعيل الحماية (RLS)
alter table public.orders enable row level security;

-- 3. السماح بقراءة البيانات (عشان الفرونت إند يقدر يعرض الفاتورة مثلاً)
create policy "Enable read access for all users" on public.orders for select using (true);

-- 4. السماح للـ Service Role (الباك إند) بالتعديل بحرية
-- (Supabase بيعمل ده تلقائي للـ Service Role بس زيادة تأكيد)

-- السماح لأي حد (أو الفرونت إند) إنه ينشئ طلب جديد
create policy "Enable insert for all users" on public.orders for insert with check (true);

-- السماح بإنشاء طلبات جديدة (INSERT)
create policy "Enable insert for everyone" 
on public.orders 
for insert 
with check (true);