begin;
-- Separate unverified accounts from guest/legacy customer records.
alter table public.customers drop constraint if exists customers_phone_key;
create unique index if not exists centro_guest_phone_unique on public.customers(phone) where auth_user_id is null;
create unique index if not exists centro_account_phone_unique on public.customers(phone) where auth_user_id is not null;

create or replace function public.centro_register_profile(p_name text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare u auth.users%rowtype; c public.customers%rowtype; ph text;
begin
 if auth.uid() is null then raise exception 'Entre na sua conta.'; end if;
 select * into strict u from auth.users where id=auth.uid();
 if coalesce(u.email,'') !~ '^55[1-9][0-9]9[0-9]{8}@conta\.mercadinhorambo\.invalid$' then raise exception 'Conta de cliente inválida.'; end if;
 ph:=split_part(u.email,'@',1);
 if length(trim(coalesce(p_name,''))) not between 2 and 90 then raise exception 'Informe seu nome.'; end if;
 perform pg_advisory_xact_lock(hashtextextended(ph,1));
 select * into c from public.customers where auth_user_id=u.id for update;
 if c.id is null then
  insert into public.customers(name,phone,auth_user_id) values(trim(p_name),ph,u.id) returning * into c;
 else update public.customers set name=trim(p_name) where id=c.id returning * into c; end if;
 return jsonb_build_object('name',c.name,'phone',c.phone);
end $$;
create or replace function rambo_private.quote(p_items jsonb,p_coupon text,p_phone text,p_mode text,p_lock boolean,p_source text)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare
 x record; pr public.products%rowtype; cp public.coupons%rowtype; st public.store_settings%rowtype;
 v_items jsonb:='[]'; v_sub numeric:=0; v_cost numeric:=0; eligible numeric:=0; disc numeric:=0;
 fee numeric:=0; unit numeric; n int; cid uuid; uses bigint; own_uses bigint; pending_fee boolean:=false;
begin
 if p_items is null or jsonb_typeof(p_items)<>'array' then raise exception 'Sacola inválida.'; end if;
 if jsonb_array_length(p_items) not between 1 and 100 then raise exception 'Sacola vazia ou muito grande.'; end if;
 if p_mode is null or p_mode not in ('entrega','retirada') then raise exception 'Forma de recebimento inválida.'; end if;
 select * into strict st from public.store_settings where id=1;
 if p_source='online' and not coalesce(st.is_open,false) then raise exception 'A loja está fechada.'; end if;
 if p_source='online' and ((p_mode='entrega' and not coalesce(st.delivery_enabled,true)) or (p_mode='retirada' and not coalesce(st.pickup_enabled,true))) then raise exception 'Recebimento indisponível.'; end if;
 if exists(select 1 from jsonb_array_elements(p_items) j where jsonb_typeof(j)<>'object' or coalesce(j->>'id','')='' or coalesce(j->>'quantity','') !~ '^[1-9][0-9]?$') then raise exception 'Quantidade inválida.'; end if;
 if nullif(trim(coalesce(p_coupon,'')),'') is not null then
  if p_lock then select * into cp from public.coupons where code=upper(trim(p_coupon)) for update;
  else select * into cp from public.coupons where code=upper(trim(p_coupon)); end if;
  if cp.id is null or not cp.active or (cp.starts_at is not null and cp.starts_at>now()) or (cp.expires_at is not null and cp.expires_at<=now()) then raise exception 'Cupom inválido ou indisponível.'; end if;
  if p_phone is null then raise exception 'Informe o telefone para validar o cupom.'; end if;
  select id into cid from public.customers where phone=rambo_private.phone(p_phone) and ((auth.uid() is not null and auth_user_id=auth.uid()) or (auth_user_id is null and not exists(select 1 from public.customers where auth_user_id=auth.uid()))) order by (auth_user_id is not null) desc limit 1;
  select count(*),count(*) filter(where customer_id=cid) into uses,own_uses from public.coupon_redemptions where coupon_id=cp.id and status in ('reserved','used');
  if (cp.max_uses is not null and uses>=cp.max_uses) or own_uses>=cp.max_uses_per_customer or (cp.first_purchase_only and exists(select 1 from public.orders where customer_id=cid and status<>'cancelled')) then raise exception 'Cupom inválido ou indisponível.'; end if;
 end if;
 for x in select j->>'id' as id,sum((j->>'quantity')::int)::int as qty from jsonb_array_elements(p_items) j group by 1 order by 1 loop
  if x.qty>99 then raise exception 'Limite de 99 unidades por produto.'; end if;
  if p_lock then select * into pr from public.products where id=x.id for update;
  else select * into pr from public.products where id=x.id; end if;
  if pr.id is null or not coalesce(pr.stock,false) or (pr.stock_quantity is not null and pr.stock_quantity<x.qty) or not exists(select 1 from public.categories where id=pr.category and active) then raise exception 'Um produto está indisponível ou sem estoque.'; end if;
  unit:=case when pr.promotional_price is not null and (pr.promotion_start is null or pr.promotion_start<=now()) and (pr.promotion_end is null or pr.promotion_end>now()) then pr.promotional_price else pr.price end;
  v_sub:=v_sub+unit*x.qty; v_cost:=v_cost+pr.cost_price*x.qty;
  if cp.id is not null and (cp.category_id is null or cp.category_id=pr.category) then eligible:=eligible+unit*x.qty; end if;
  v_items:=v_items||jsonb_build_array(jsonb_build_object('id',pr.id,'name',pr.name,'quantity',x.qty,'unit_price',unit,'unit_cost',pr.cost_price,'alcohol',coalesce(pr.alcohol,false)));
 end loop;
 if p_source='online' and v_sub<coalesce(st.minimum_order,0) then raise exception 'Pedido mínimo: R$ %.',st.minimum_order; end if;
 if cp.id is not null then
  if v_sub<cp.minimum_order or eligible<=0 then raise exception 'Cupom inválido ou indisponível.'; end if;
  disc:=least(eligible,coalesce(cp.max_discount,eligible),case when cp.discount_type='percent' then round(eligible*cp.discount_value/100,2) else cp.discount_value end);
 end if;
 if p_mode='entrega' then fee:=coalesce(st.delivery_fee,0); pending_fee:=st.delivery_fee is null; end if;
 return jsonb_build_object('items',v_items,'subtotal',v_sub,'discount',disc,'delivery_fee',fee,'delivery_fee_pending',pending_fee,'total',v_sub-disc+fee,'cost_total',v_cost,'coupon_id',cp.id);
end $$;
create or replace function public.rambo_create_order(p_request uuid,p_items jsonb,p_name text,p_phone text,p_address text,p_mode text,p_payment text,p_coupon text,p_notes text,p_adult boolean,p_source text default 'online')
returns jsonb language plpgsql security definer set search_path='' as $$
declare q jsonb; v_phone text; cid uuid; account_id uuid; oid uuid; prior public.orders%rowtype; j jsonb; st public.store_settings%rowtype;
begin
 if p_source is null or p_source not in ('online','balcao','whatsapp') or (p_source<>'online' and not rambo_private.is_admin()) then raise exception 'Origem não autorizada.'; end if;
 if p_request is null or length(trim(coalesce(p_name,''))) not between 2 and 90 or length(coalesce(p_address,''))>400 or length(coalesce(p_notes,''))>500 then raise exception 'Dados do pedido inválidos.'; end if;
 v_phone:=rambo_private.phone(p_phone);
 if p_source='online' and auth.uid() is not null then select id into account_id from public.customers where auth_user_id=auth.uid() and phone=v_phone; end if;
 if p_mode='entrega' and length(trim(coalesce(p_address,'')))<5 then raise exception 'Informe o endereço.'; end if;
 if p_payment is null or p_payment not in ('pix','dinheiro','cartao') then raise exception 'Pagamento inválido.'; end if;
 perform pg_advisory_xact_lock(hashtextextended(p_request::text,0));
 select * into prior from public.orders where request_id=p_request;
 if prior.id is not null then
  if prior.customer_phone<>v_phone or prior.account_user_id is distinct from (case when account_id is not null then auth.uid() else null end) then raise exception 'Solicitação inválida.'; end if;
  return jsonb_build_object('id',prior.id,'subtotal',prior.subtotal,'discount',prior.discount_amount,'delivery_fee',prior.delivery_fee,'delivery_fee_pending',prior.delivery_fee_pending,'total',prior.total);
 end if;
 perform pg_advisory_xact_lock(hashtextextended(v_phone,1));
 if p_source='online' and (select count(*) from public.orders where customer_phone=v_phone and status='pending' and created_at>now()-interval '10 minutes')>=5 then raise exception 'Muitas solicitações. Fale com a loja.'; end if;
 select * into strict st from public.store_settings where id=1;
 if p_source='online' and ((p_payment='pix' and not coalesce(st.pix_enabled,true)) or (p_payment='cartao' and not coalesce(st.card_enabled,true)) or (p_payment='dinheiro' and not coalesce(st.cash_enabled,true))) then raise exception 'Pagamento indisponível.'; end if;
 q:=rambo_private.quote(p_items,p_coupon,v_phone,p_mode,true,p_source);
 if p_adult is distinct from true and exists(select 1 from jsonb_array_elements(q->'items') a where (a->>'alcohol')::boolean) then raise exception 'Confirme a maioridade.'; end if;
 if account_id is not null then cid:=account_id; else
 insert into public.customers(name,phone) values(trim(p_name),v_phone) on conflict do nothing;
 select id into strict cid from public.customers where phone=v_phone and auth_user_id is null;
 end if;
 insert into public.orders(request_id,customer_id,account_user_id,customer_name,customer_phone,address,delivery_type,payment_method,items,subtotal,discount_amount,delivery_fee,delivery_fee_pending,total,cost_total,coupon_id,notes,source)
 values(p_request,cid,case when account_id is not null then auth.uid() else null end,trim(p_name),v_phone,p_address,p_mode,p_payment,(select jsonb_agg(a-'unit_cost') from jsonb_array_elements(q->'items') a),(q->>'subtotal')::numeric,(q->>'discount')::numeric,(q->>'delivery_fee')::numeric,(q->>'delivery_fee_pending')::boolean,(q->>'total')::numeric,(q->>'cost_total')::numeric,(q->>'coupon_id')::uuid,coalesce(p_notes,''),p_source) returning id into oid;
 for j in select value from jsonb_array_elements(q->'items') loop
  insert into public.order_items(order_id,product_id,product_name,quantity,unit_price,unit_cost) values(oid,j->>'id',j->>'name',(j->>'quantity')::int,(j->>'unit_price')::numeric,(j->>'unit_cost')::numeric);
 end loop;
 if q->>'coupon_id' is not null then insert into public.coupon_redemptions(coupon_id,customer_id,order_id,discount_amount) values((q->>'coupon_id')::uuid,cid,oid,(q->>'discount')::numeric); end if;
 return (q-'items'-'cost_total'-'coupon_id')||jsonb_build_object('id',oid);
end $$;
-- Preserve existing RPC permissions and ensure customer data stays private.
revoke all on function public.centro_register_profile(text) from public,anon;
grant execute on function public.centro_register_profile(text) to authenticated;
notify pgrst,'reload schema';
commit;
select 'Cadastro sem SMS instalado' as resultado;