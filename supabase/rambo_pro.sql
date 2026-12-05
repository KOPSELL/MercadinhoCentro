begin;
-- Instalação Rambo PRO. Execute somente no projeto avjulpzajxahqdasyusn.
create schema if not exists rambo_private;
revoke all on schema rambo_private from public, anon, authenticated;

alter table public.orders add column if not exists request_id uuid;
create unique index if not exists orders_request_id_unique on public.orders(request_id);
alter table public.orders add column if not exists delivery_fee_pending boolean not null default false;

-- Custos internos não podem aparecer no catálogo.
revoke select on public.products from anon;
grant select (id,name,sub,price,promotional_price,promotion_start,promotion_end,category,emoji,image,featured,alcohol,stock,stock_quantity) on public.products to anon;
drop policy if exists public_products on public.products;
create policy public_products on public.products for select to anon using (
 stock=true and (stock_quantity is null or stock_quantity>0)
 and exists(select 1 from public.categories c where c.id=products.category and c.active)
);
-- As funções administrativas validam o usuário em cada chamada.
create or replace function rambo_private.is_admin() returns boolean
language sql stable security invoker set search_path='' as $$
 select exists(select 1 from public.store_admins where user_id=auth.uid())
$$;

-- Normaliza DDD e telefone para não duplicar clientes por formatação.
create or replace function rambo_private.phone(p text) returns text
language plpgsql immutable set search_path='' as $$
declare v text:=regexp_replace(coalesce(p,''),'[^0-9]','','g');
begin
 if length(v) in (10,11) then v:='55'||v; end if;
 if v !~ '^55[1-9][0-9]{9,10}$' then raise exception 'Informe um telefone válido com DDD.'; end if;
 return v;
end $$;

-- Calcula preço, custos e desconto exclusivamente a partir do banco.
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
  select id into cid from public.customers where phone=rambo_private.phone(p_phone);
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

-- API pública: não retorna custos nem histórico do cliente.
create or replace function public.rambo_quote(p_items jsonb,p_coupon text,p_phone text,p_mode text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare q jsonb;
begin
 q:=rambo_private.quote(p_items,p_coupon,p_phone,p_mode,false,'online');
 return q-'items'-'cost_total'-'coupon_id';
end $$;

create or replace function public.rambo_create_order(p_request uuid,p_items jsonb,p_name text,p_phone text,p_address text,p_mode text,p_payment text,p_coupon text,p_notes text,p_adult boolean,p_source text default 'online')
returns jsonb language plpgsql security definer set search_path='' as $$
declare q jsonb; v_phone text; cid uuid; oid uuid; prior public.orders%rowtype; j jsonb; st public.store_settings%rowtype;
begin
 if p_source is null or p_source not in ('online','balcao','whatsapp') or (p_source<>'online' and not rambo_private.is_admin()) then raise exception 'Origem não autorizada.'; end if;
 if p_request is null or length(trim(coalesce(p_name,''))) not between 2 and 90 or length(coalesce(p_address,''))>400 or length(coalesce(p_notes,''))>500 then raise exception 'Dados do pedido inválidos.'; end if;
 v_phone:=rambo_private.phone(p_phone);
 if p_mode='entrega' and length(trim(coalesce(p_address,'')))<5 then raise exception 'Informe o endereço.'; end if;
 if p_payment is null or p_payment not in ('pix','dinheiro','cartao') then raise exception 'Pagamento inválido.'; end if;
 perform pg_advisory_xact_lock(hashtextextended(p_request::text,0));
 select * into prior from public.orders where request_id=p_request;
 if prior.id is not null then
  if prior.customer_phone<>v_phone then raise exception 'Solicitação inválida.'; end if;
  return jsonb_build_object('id',prior.id,'subtotal',prior.subtotal,'discount',prior.discount_amount,'delivery_fee',prior.delivery_fee,'delivery_fee_pending',prior.delivery_fee_pending,'total',prior.total);
 end if;
 perform pg_advisory_xact_lock(hashtextextended(v_phone,1));
 if p_source='online' and (select count(*) from public.orders where customer_phone=v_phone and status='pending' and created_at>now()-interval '10 minutes')>=5 then raise exception 'Muitas solicitações. Fale com a loja.'; end if;
 select * into strict st from public.store_settings where id=1;
 if p_source='online' and ((p_payment='pix' and not coalesce(st.pix_enabled,true)) or (p_payment='cartao' and not coalesce(st.card_enabled,true)) or (p_payment='dinheiro' and not coalesce(st.cash_enabled,true))) then raise exception 'Pagamento indisponível.'; end if;
 q:=rambo_private.quote(p_items,p_coupon,v_phone,p_mode,true,p_source);
 if p_adult is distinct from true and exists(select 1 from jsonb_array_elements(q->'items') a where (a->>'alcohol')::boolean) then raise exception 'Confirme a maioridade.'; end if;
 insert into public.customers(name,phone) values(trim(p_name),v_phone) on conflict(phone) do nothing;
 select id into strict cid from public.customers where phone=v_phone;
 insert into public.orders(request_id,customer_id,customer_name,customer_phone,address,delivery_type,payment_method,items,subtotal,discount_amount,delivery_fee,delivery_fee_pending,total,cost_total,coupon_id,notes,source)
 values(p_request,cid,trim(p_name),v_phone,p_address,p_mode,p_payment,(select jsonb_agg(a-'unit_cost') from jsonb_array_elements(q->'items') a),(q->>'subtotal')::numeric,(q->>'discount')::numeric,(q->>'delivery_fee')::numeric,(q->>'delivery_fee_pending')::boolean,(q->>'total')::numeric,(q->>'cost_total')::numeric,(q->>'coupon_id')::uuid,coalesce(p_notes,''),p_source) returning id into oid;
 for j in select value from jsonb_array_elements(q->'items') loop
  insert into public.order_items(order_id,product_id,product_name,quantity,unit_price,unit_cost) values(oid,j->>'id',j->>'name',(j->>'quantity')::int,(j->>'unit_price')::numeric,(j->>'unit_cost')::numeric);
 end loop;
 if q->>'coupon_id' is not null then insert into public.coupon_redemptions(coupon_id,customer_id,order_id,discount_amount) values((q->>'coupon_id')::uuid,cid,oid,(q->>'discount')::numeric); end if;
 return (q-'items'-'cost_total'-'coupon_id')||jsonb_build_object('id',oid);
end $$;

-- Admin: confirmação reserva estoque, conclusão registra recebimento.
create or replace function public.rambo_order_action(p_id uuid,p_action text,p_fee numeric default null)
returns void language plpgsql security definer set search_path='' as $$
declare o public.orders%rowtype; x record; pr public.products%rowtype; ls public.loyalty_settings%rowtype; mult numeric:=1; earned int:=0; lifetime bigint:=0;
begin
 if not rambo_private.is_admin() then raise exception 'Acesso negado.'; end if;
 select * into strict o from public.orders where id=p_id for update;
 if o.status=p_action then return; end if;
 if p_action='confirmed' and o.status='pending' then
  if o.delivery_fee_pending and (p_fee is null or p_fee<0 or p_fee>100000) then raise exception 'Informe a taxa de entrega.'; end if;
  if p_fee is not null and (p_fee<0 or p_fee>100000 or o.delivery_type<>'entrega') then raise exception 'Taxa inválida.'; end if;
  for x in select product_id,sum(quantity)::int qty from public.order_items where order_id=o.id group by product_id order by product_id loop
   select * into pr from public.products where id=x.product_id for update;
   if pr.id is null or not coalesce(pr.stock,false) or (pr.stock_quantity is not null and pr.stock_quantity<x.qty) then raise exception 'Produto indisponível ou estoque insuficiente.'; end if;
   if pr.stock_quantity is not null then
    update public.products set stock_quantity=stock_quantity-x.qty where id=pr.id;
    insert into public.stock_movements(product_id,order_id,movement_type,quantity,reason) values(pr.id,o.id,'saida',-x.qty,'Pedido confirmado');
   end if;
  end loop;
  update public.orders set status='confirmed',delivery_fee=coalesce(p_fee,delivery_fee),delivery_fee_pending=false,total=coalesce(subtotal,total-delivery_fee+discount_amount)-discount_amount+coalesce(p_fee,delivery_fee) where id=o.id;
 elsif p_action='preparing' and o.status='confirmed' then update public.orders set status=p_action where id=o.id;
 elsif p_action='delivery' and o.status in ('confirmed','preparing') and o.delivery_type='entrega' then update public.orders set status=p_action where id=o.id;
 elsif p_action='completed' and o.status in ('confirmed','preparing','delivery') then
  if o.delivery_fee_pending then raise exception 'Confirme a taxa de entrega.'; end if;
  update public.orders set status='completed',payment_status='paid',completed_at=now() where id=o.id;
  update public.coupon_redemptions set status='used' where order_id=o.id and status='reserved';
  if o.customer_id is not null then
   perform 1 from public.customers where id=o.customer_id for update;
   select * into ls from public.loyalty_settings where id=1;
   if ls.enabled and o.total-o.delivery_fee>=ls.minimum_purchase then
    select coalesce(sum(points),0) into lifetime from public.loyalty_transactions where customer_id=o.customer_id and transaction_type in ('earned','refund');
    select multiplier into mult from public.loyalty_levels where active and minimum_points<=greatest(lifetime,0) order by minimum_points desc limit 1;
    earned:=floor((o.total-o.delivery_fee)*ls.points_per_real*coalesce(mult,1));
    if earned>0 then insert into public.loyalty_transactions(customer_id,order_id,points,transaction_type,description) values(o.customer_id,o.id,earned,'earned','Compra concluída') on conflict do nothing; end if;
   end if;
  end if;
 elsif p_action='cancelled' and o.status<>'cancelled' then
  for x in select product_id,quantity from public.stock_movements where order_id=o.id and movement_type='saida' order by product_id loop
   update public.products set stock_quantity=stock_quantity-x.quantity where id=x.product_id and stock_quantity is not null;
   if found then insert into public.stock_movements(product_id,order_id,movement_type,quantity,reason) values(x.product_id,o.id,'estorno',-x.quantity,'Pedido cancelado') on conflict do nothing; end if;
  end loop;
  update public.coupon_redemptions set status='cancelled' where order_id=o.id;
  if o.customer_id is not null then
   perform 1 from public.customers where id=o.customer_id for update;
   insert into public.loyalty_transactions(customer_id,order_id,points,transaction_type,description) select customer_id,order_id,-points,'refund','Cancelamento da compra' from public.loyalty_transactions where order_id=o.id and transaction_type='earned' on conflict do nothing;
  end if;
  update public.orders set status='cancelled',payment_status=case when payment_status='paid' then 'refunded' else payment_status end where id=o.id;
 else raise exception 'Transição de pedido inválida.'; end if;
end $$;

-- Resgate assistido pelo administrador. A recompensa é entregue pela loja.
create or replace function public.rambo_redeem(p_customer uuid,p_reward uuid)
returns uuid language plpgsql security definer set search_path='' as $$
declare r public.loyalty_rewards%rowtype; bal bigint; rid uuid; pr public.products%rowtype;
begin
 if not rambo_private.is_admin() then raise exception 'Acesso negado.'; end if;
 if not exists(select 1 from public.loyalty_settings where id=1 and enabled) then raise exception 'Clube desativado.'; end if;
 select * into strict r from public.loyalty_rewards where id=p_reward for update;
 if not r.active or (r.stock is not null and r.stock<=0) then raise exception 'Recompensa indisponível.'; end if;
 if r.reward_type='product' then
  select * into pr from public.products where id=r.product_id for update;
  if pr.id is null or not coalesce(pr.stock,false) or (pr.stock_quantity is not null and pr.stock_quantity<1) then raise exception 'Produto da recompensa indisponível.'; end if;
 end if;
 perform 1 from public.customers where id=p_customer for update;
 if not found then raise exception 'Cliente não encontrado.'; end if;
 select coalesce(sum(points),0) into bal from public.loyalty_transactions where customer_id=p_customer;
 if bal<r.points_required then raise exception 'Saldo de pontos insuficiente.'; end if;
 insert into public.loyalty_redemptions(customer_id,reward_id,points_used,status,redeemed_at) values(p_customer,r.id,r.points_required,'used',now()) returning id into rid;
 insert into public.loyalty_transactions(customer_id,redemption_id,points,transaction_type,description) values(p_customer,rid,-r.points_required,'redeemed',r.name);
 if r.stock is not null then update public.loyalty_rewards set stock=stock-1 where id=r.id; end if;
 if r.reward_type='product' and pr.stock_quantity is not null then
  update public.products set stock_quantity=stock_quantity-1 where id=pr.id;
  insert into public.stock_movements(product_id,movement_type,quantity,reason) values(pr.id,'saida',-1,'Resgate '||rid::text);
 end if;
 return rid;
end $$;

-- Apenas RPCs específicos acessíveis aos clientes. Tabelas transacionais são somente leitura no painel.
revoke execute on all functions in schema rambo_private from public, anon, authenticated;
revoke all on function public.rambo_quote(jsonb,text,text,text) from public,anon,authenticated;
revoke all on function public.rambo_create_order(uuid,jsonb,text,text,text,text,text,text,text,boolean,text) from public,anon,authenticated;
revoke all on function public.rambo_order_action(uuid,text,numeric) from public,anon,authenticated;
revoke all on function public.rambo_redeem(uuid,uuid) from public,anon,authenticated;
grant execute on function public.rambo_quote(jsonb,text,text,text),public.rambo_create_order(uuid,jsonb,text,text,text,text,text,text,text,boolean,text) to anon,authenticated;
grant execute on function public.rambo_order_action(uuid,text,numeric),public.rambo_redeem(uuid,uuid) to authenticated;
revoke insert,update,delete on public.orders,public.order_items,public.coupon_redemptions,public.stock_movements,public.loyalty_transactions,public.loyalty_redemptions from anon,authenticated;
notify pgrst, 'reload schema';
commit;
select 'Rambo PRO: funções instaladas' as resultado;