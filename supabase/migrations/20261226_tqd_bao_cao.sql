-- TỨ QUÝ ĐƯỜNG · BÁO CÁO (CM-BAOCAO-1). CHỈ THÊM bảng và hàm mới tqd_*, không đổi bảng đang có.
-- Quyền: chỉ hai tài khoản role = 'full' (is_full()). Choo, Moon không đọc được gì.
-- Số lấy từ POS chỉ hàm máy chủ pos-lay-so (service_role) ghi được; app chỉ đọc.

create table public.tqd_dong (               -- mỗi dòng của một cửa hợp đồng /api/chimai, giữ nguyên văn
  cua text not null, ma text not null, ngay date, du_lieu jsonb not null,
  primary key (cua, ma)
);
create index tqd_dong_ngay on public.tqd_dong (cua, ngay);
create table public.tqd_cai_dat (khoa text primary key, gia_tri jsonb not null, sua_luc timestamptz not null default now());   -- tu_ngay, co_dinh:<tháng>, lan_lay
create table public.tqd_gia (ma text primary key, gia numeric not null check (gia >= 0), sua_luc timestamptz not null default now());   -- giá thật theo ma của /phieu-nhap; nl:<mã> = giá chung khi chưa có lần nhập nào có giá
-- ho ở hai bảng dưới = nơi giữ tiền: 0 = tiền mặt của quán, 1 / 2 = tài khoản ngân hàng của hộ đó
create table public.tqd_moc (                -- các lần đối soát
  id uuid primary key default gen_random_uuid(), ho int not null check (ho >= 0), ngay date not null, luc timestamptz not null,
  so_du numeric not null, da_vao numeric not null default 0, chenh numeric
);
create table public.tqd_ghi (                -- tiền chủ quán tự ghi, chỉ để khớp tiền; sang = nơi nhận khi nộp tiền mặt vào tài khoản
  id uuid primary key default gen_random_uuid(), ho int not null check (ho >= 0), sang int check (sang <> ho and chieu = 'di'), ngay date not null, luc timestamptz not null,
  chieu text not null check (chieu in ('di', 'vao')), so numeric not null check (so > 0), viec text not null, ghi_chu text not null default ''
);
create table public.tqd_noi (ma_nl bigint primary key, ingredient_id uuid not null references public.ingredients(id) on delete cascade);   -- nguyên liệu POS ↔ Lab
create table public.tqd_nhan (               -- hàng quán xuất sang đã nhập vào Lab
  id uuid primary key default gen_random_uuid(), ma text not null, ma_nl bigint not null, luong numeric not null,
  ingredient_id uuid references public.ingredients(id) on delete set null, luc timestamptz not null default now()
);
create index tqd_nhan_ma on public.tqd_nhan (ma);
create index tqd_nhan_ing on public.tqd_nhan (ingredient_id);
create index tqd_noi_ing on public.tqd_noi (ingredient_id);

do $$ declare t text; begin
  foreach t in array array['tqd_dong','tqd_cai_dat','tqd_gia','tqd_moc','tqd_ghi','tqd_noi','tqd_nhan'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    if t = 'tqd_dong' then
      execute format('grant select on public.%I to authenticated', t);
      execute format('create policy chi_bo_me on public.%I for select to authenticated using ((select public.is_full()))', t);
    else
      execute format('grant select, insert, update, delete on public.%I to authenticated', t);
      execute format('create policy chi_bo_me on public.%I for all to authenticated using ((select public.is_full())) with check ((select public.is_full()))', t);
    end if;
  end loop;
end $$;

-- Thay số của một lần lấy trong MỘT giao dịch: hỏng giữa chừng thì số cũ còn nguyên.
-- p_goi = [{ cua, tu, den, giu, dong: [...] }]; tu / den = null (danh mục) → thay cả cửa; giu = true → chỉ thêm và cập nhật, không xoá
-- (/cong-thuc: POS chỉ gửi món đang bán, món tạm ngưng phải giữ công thức cũ).
create function public.tqd_thay(p_goi jsonb, p_lan_lay jsonb) returns void language plpgsql set search_path to '' as $$
declare g jsonb;
begin
  perform pg_advisory_xact_lock(hashtext('tqd_thay'));
  for g in select * from jsonb_array_elements(p_goi) loop
    if (g->>'giu')::boolean then
      insert into public.tqd_dong (cua, ma, du_lieu) select g->>'cua', d->>'ma', d from jsonb_array_elements(g->'dong') d
        on conflict (cua, ma) do update set du_lieu = excluded.du_lieu;
      continue;
    end if;
    if g->>'tu' is null then delete from public.tqd_dong where cua = g->>'cua';
    else delete from public.tqd_dong where cua = g->>'cua' and ngay between (g->>'tu')::date and (g->>'den')::date; end if;
    insert into public.tqd_dong (cua, ma, ngay, du_lieu)
      select g->>'cua', d->>'ma', (d->>'ngay')::date, d from jsonb_array_elements(g->'dong') d;
  end loop;
  insert into public.tqd_cai_dat (khoa, gia_tri) values ('lan_lay', p_lan_lay)
    on conflict (khoa) do update set gia_tri = excluded.gia_tri, sua_luc = now();
end $$;
revoke all on function public.tqd_thay(jsonb, jsonb) from public, anon, authenticated;
grant execute on function public.tqd_thay(jsonb, jsonb) to service_role;

-- Đọc hết cho màn báo cáo trong một lần gọi (người không phải bố mẹ thì RLS trả rỗng)
create function public.tqd_doc() returns jsonb language sql stable set search_path to '' as $$
  select jsonb_build_object(
    'dong', coalesce((select jsonb_object_agg(cua, ds) from (select cua, jsonb_agg(du_lieu order by ma) ds from public.tqd_dong group by cua) x), '{}'),
    'cai_dat', coalesce((select jsonb_object_agg(khoa, gia_tri) from public.tqd_cai_dat), '{}'),
    'gia', coalesce((select jsonb_object_agg(ma, gia) from public.tqd_gia), '{}'),
    'moc', coalesce((select jsonb_agg(m) from public.tqd_moc m), '[]'),
    'ghi', coalesce((select jsonb_agg(g) from public.tqd_ghi g), '[]'),
    'noi', coalesce((select jsonb_object_agg(ma_nl, ingredient_id) from public.tqd_noi), '{}'),
    'nhan', coalesce((select jsonb_object_agg(ma, l) from (select ma, sum(luong) l from public.tqd_nhan group by ma) x), '{}'))
$$;
revoke all on function public.tqd_doc() from public, anon;
grant execute on function public.tqd_doc() to authenticated;

-- Một lần đối soát: mốc + khoản tự ghi trong một giao dịch. id do app sinh: gửi lại (mất mạng, sửa số rồi lưu lại) thì THAY lần trước, không thành lần thứ hai.
create function public.tqd_doi_soat(p_moc jsonb, p_ghi jsonb, p_id_ghi uuid) returns void language plpgsql set search_path to '' as $$
begin
  insert into public.tqd_moc (id, ho, ngay, luc, so_du, da_vao, chenh)
    values ((p_moc->>'id')::uuid, (p_moc->>'ho')::int, (p_moc->>'ngay')::date, (p_moc->>'luc')::timestamptz, (p_moc->>'so_du')::numeric, (p_moc->>'da_vao')::numeric, (p_moc->>'chenh')::numeric)
    on conflict (id) do update set ho = excluded.ho, ngay = excluded.ngay, luc = excluded.luc, so_du = excluded.so_du, da_vao = excluded.da_vao, chenh = excluded.chenh;
  delete from public.tqd_ghi where id = p_id_ghi;
  if p_ghi is null or jsonb_typeof(p_ghi) = 'null' then return; end if;
  insert into public.tqd_ghi (id, ho, sang, ngay, luc, chieu, so, viec, ghi_chu)
    values (p_id_ghi, (p_ghi->>'ho')::int, (p_ghi->>'sang')::int, (p_ghi->>'ngay')::date, (p_ghi->>'luc')::timestamptz, p_ghi->>'chieu', (p_ghi->>'so')::numeric, p_ghi->>'viec', coalesce(p_ghi->>'ghi_chu', ''));
end $$;
revoke all on function public.tqd_doi_soat(jsonb, jsonb, uuid) from public, anon;
grant execute on function public.tqd_doi_soat(jsonb, jsonb, uuid) to authenticated;

-- Đổi từ đơn vị quán sang đơn vị Lab: nhân với số này. Không đổi được → báo lỗi.
create function public.tqd_he_so(dv text, dv_lab text) returns numeric language plpgsql immutable set search_path to '' as $$
declare he numeric := case when dv = dv_lab then 1 when (dv, dv_lab) in (('g', 'kg'), ('ml', 'lít')) then 0.001 when (dv, dv_lab) in (('kg', 'g'), ('lít', 'ml')) then 1000 end;
begin
  if he is null then raise exception 'Đơn vị không khớp: quán ghi %, Lab ghi %', dv, dv_lab; end if;
  return he;
end $$;
revoke all on function public.tqd_he_so(text, text) from public, anon;
grant execute on function public.tqd_he_so(text, text) to authenticated;

-- Nhập hàng quán xuất sang vào kho Lab: phiếu + tồn kho + dấu đã nhận, cùng thành công hoặc cùng không.
-- Lượng do máy chủ tự tính (đã xuất − đã nhận) nên bấm hai lần không nhập đôi. p_ing null = tạo nguyên liệu mới.
-- Quán giảm hoặc huỷ phiếu sau khi Lab đã nhập (còn lại âm) → trừ lại đúng từng nguyên liệu Lab đã nhận, lần nhận mới trước.
create function public.tqd_nhan_hang(p_ma text, p_ing uuid) returns void language plpgsql set search_path to '' as $$
declare d jsonb; n jsonb; r record; con numeric; tru numeric; v_nl bigint; dv text; dv_lab text; he numeric; ing uuid := p_ing; nay date := (now() at time zone 'Asia/Ho_Chi_Minh')::date;
begin
  if not public.is_full() then raise exception 'Tài khoản này không có quyền'; end if;
  perform pg_advisory_xact_lock(hashtext('tqd_nhan'));
  select du_lieu into d from public.tqd_dong where cua = '/tieu-hao' and ma = p_ma and du_lieu->>'loai' = 'xuat_chi_mai';
  con := coalesce((d->>'luong')::numeric, 0) - coalesce((select sum(luong) from public.tqd_nhan where ma = p_ma), 0);
  if con = 0 then raise exception 'Hàng này đã khớp với Lab rồi'; end if;
  v_nl := coalesce((d->>'ma_nl')::bigint, (select ma_nl from public.tqd_nhan where ma = p_ma limit 1));
  select du_lieu into n from public.tqd_dong where cua = '/nguyen-lieu' and ma = 'nl:' || v_nl;
  if n is null then raise exception 'Chưa có tên nguyên liệu, lấy số lại rồi thử'; end if;
  dv := n->>'don_vi_luu';

  if con > 0 then
    if ing is null then insert into public.ingredients (name, unit, stock_qty) values (n->>'ten', dv, 0) returning id into ing; end if;
    select unit into dv_lab from public.ingredients where id = ing for update;
    if not found then raise exception 'Không thấy nguyên liệu trong Lab'; end if;
    he := public.tqd_he_so(dv, dv_lab);
    insert into public.ingredient_imports (ingredient_id, qty, unit, order_date, arrived_date, note) values (ing, con * he, dv_lab, (d->>'ngay')::date, nay, 'Quán Tứ Quý Đường xuất sang');
    update public.ingredients set stock_qty = round(coalesce(stock_qty, 0) + con * he, 4), updated_at = now() where id = ing;
    insert into public.tqd_nhan (ma, ma_nl, luong, ingredient_id) values (p_ma, v_nl, con, ing);
    insert into public.tqd_noi (ma_nl, ingredient_id) values (v_nl, ing) on conflict (ma_nl) do update set ingredient_id = excluded.ingredient_id;
    return;
  end if;

  for r in select ingredient_id i, sum(luong) l from public.tqd_nhan where ma = p_ma group by ingredient_id having sum(luong) > 0 order by max(luc) desc loop
    tru := least(r.l, -con);
    if r.i is not null then                                              -- null: nguyên liệu Lab đã bị xoá, không còn gì để trừ, chỉ đóng lại
      select unit into dv_lab from public.ingredients where id = r.i for update;
      he := public.tqd_he_so(dv, dv_lab);
      insert into public.ingredient_exports (ingredient_id, qty, unit, reason, note, exported_at) values (r.i, tru * he, dv_lab, 'other', 'Quán Tứ Quý Đường giảm phiếu xuất sang', nay);
      update public.ingredients set stock_qty = round(coalesce(stock_qty, 0) - tru * he, 4), updated_at = now() where id = r.i;
    end if;
    insert into public.tqd_nhan (ma, ma_nl, luong, ingredient_id) values (p_ma, v_nl, -tru, r.i);
    con := con + tru;
    exit when con >= 0;
  end loop;
end $$;
revoke all on function public.tqd_nhan_hang(text, uuid) from public, anon;
grant execute on function public.tqd_nhan_hang(text, uuid) to authenticated;
