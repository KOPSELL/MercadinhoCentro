begin;
-- Contas de clientes: login nativo Supabase Auth por telefone e senha.
-- Exige telefone confirmado pelo provedor SMS do Supabase.
alter table public.customers add column if not exists auth_user_id uuid unique references auth.users(id) on delete set null;
alter table public.orders add column if not exists account_user_id uuid references auth.users(id) on delete set null;
create index if not exists orders_account_user_idx on public.orders(account_user_id,created_at desc);

-- O identificador do cliente é obtido exclusivamente da sessão autenticada.
create or replace function rambo_private.account_customer()
returns uuid language plpgsql security invoker set search_path='' as $$
declare v uuid;
begin
 if auth.uid() is null then raise exception 'Entre na sua conta.'; end if;
 select id into v from public.customers where auth_user_id=auth.uid();
 if v is null then raise exception 'Complete seu cadastro.'; end if;
 return v;
end $$;

create or replace function public.centro_register_profile(p_name text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare u auth.users%rowtype; c public.customers%rowtype; ph text;
begin
 if auth.uid() is null then raise exception 'Entre na sua conta.'; end if;
 select * into u from auth.users where id=auth.uid();
 if u.phone is null or u.phone_confirmed_at is null then raise exception 'Confirme seu celular por SMS.'; end if;
 if length(trim(coalesce(p_name,''))) not between 2 and 90 then raise exception 'Informe seu nome.'; end if;
 ph:=rambo_private.phone(u.phone);
 perform pg_advisory_xact_lock(hashtextextended(ph,1));
 select * into c from public.customers where phone=ph for update;
 if c.id is null then
  insert into public.customers(name,phone,auth_user_id) values(trim(p_name),ph,u.id) returning * into c;
 elsif c.auth_user_id is null then
  update public.customers set auth_user_id=u.id,name=trim(p_name) where id=c.id returning * into c;
 elsif c.auth_user_id<>u.id then raise exception 'Número já associado a outra conta.';
 else update public.customers set name=trim(p_name) where id=c.id returning * into c; end if;
 return jsonb_build_object('name',c.name,'phone',c.phone);
end $$;

-- Não expor dados de outros clientes ou custos, mesmo via REST.
create or replace function public.centro_my_account()
returns jsonb language plpgsql security definer set search_path='' as $$
declare cid uuid; c public.customers%rowtype; bal bigint; life bigint; lvl text; nxt record; cfg public.loyalty_settings%rowtype;
begin
 cid:=rambo_private.account_customer();
 select * into strict c from public.customers where id=cid;
 select coalesce(sum(points),0),coalesce(sum(points) filter(where transaction_type in ('earned','refund')),0) into bal,life from public.loyalty_transactions where customer_id=cid;
 select name into lvl from public.loyalty_levels where active and minimum_points<=greatest(life,0) order by minimum_points desc limit 1;
 select name,minimum_points into nxt from public.loyalty_levels where active and minimum_points>greatest(life,0) order by minimum_points limit 1;
 select * into cfg from public.loyalty_settings where id=1;
 return jsonb_build_object(
 'profile',jsonb_build_object('name',c.name,'phone',c.phone),
 'loyalty',jsonb_build_object('enabled',coalesce(cfg.enabled,false),'name','Clube do Centro','balance',bal,'lifetime',life,'level',coalesce(lvl,'Bronze'),'next_level',nxt.name,'next_points',nxt.minimum_points,'points_per_real',cfg.points_per_real),
 'orders',coalesce((select jsonb_agg(to_jsonb(o) order by o.created_at desc) from (select id,created_at,status,payment_status,delivery_type,total,discount_amount,delivery_fee,delivery_fee_pending,items from public.orders where account_user_id=auth.uid() order by created_at desc limit 100) o),'[]'::jsonb),
 'points',coalesce((select jsonb_agg(to_jsonb(t) order by t.created_at desc) from (select points,transaction_type,description,created_at from public.loyalty_transactions where customer_id=cid order by created_at desc limit 100) t),'[]'::jsonb),
 'coupons',coalesce((select jsonb_agg(to_jsonb(k)) from (select cp.code,cp.description,cp.discount_type,cp.discount_value,cp.minimum_order,cp.max_discount,cp.expires_at,cp.first_purchase_only,cat.name as category from public.coupons cp left join public.categories cat on cat.id=cp.category_id where cp.active and (cp.starts_at is null or cp.starts_at<=now()) and (cp.expires_at is null or cp.expires_at>now()) and (cp.max_uses is null or (select count(*) from public.coupon_redemptions r where r.coupon_id=cp.id and r.status in ('reserved','used'))<cp.max_uses) and (select count(*) from public.coupon_redemptions r where r.coupon_id=cp.id and r.customer_id=cid and r.status in ('reserved','used'))<cp.max_uses_per_customer and (not cp.first_purchase_only or not exists(select 1 from public.orders where customer_id=cid and status<>'cancelled')) order by cp.created_at desc limit 100) k),'[]'::jsonb),
 'used_coupons',coalesce((select jsonb_agg(to_jsonb(k) order by k.created_at desc) from (select cp.code,r.discount_amount,r.status,r.created_at from public.coupon_redemptions r join public.coupons cp on cp.id=r.coupon_id where r.customer_id=cid order by r.created_at desc limit 100) k),'[]'::jsonb),
 'rewards',coalesce((select jsonb_agg(to_jsonb(k)) from (select id,name,description,points_required,reward_type from public.loyalty_rewards where active and (stock is null or stock>0) and coalesce(cfg.enabled,false) order by points_required limit 100) k),'[]'::jsonb),
 'redemptions',coalesce((select jsonb_agg(to_jsonb(k) order by k.created_at desc) from (select r.points_used,r.status,r.created_at,w.name from public.loyalty_redemptions r join public.loyalty_rewards w on w.id=r.reward_id where r.customer_id=cid order by r.created_at desc limit 100) k),'[]'::jsonb)
 );
end $$;

-- Checkout autenticado: substitui nome e telefone informados pelo perfil do usuário.
create or replace function public.centro_account_order(p_request uuid,p_items jsonb,p_address text,p_mode text,p_payment text,p_coupon text,p_notes text,p_adult boolean)
returns jsonb language plpgsql security definer set search_path='' as $$
declare c public.customers%rowtype; receipt jsonb; existing public.orders%rowtype;
begin
 select * into strict c from public.customers where id=rambo_private.account_customer();
 perform pg_advisory_xact_lock(hashtextextended(p_request::text,0));
 select * into existing from public.orders where request_id=p_request;
 if existing.id is not null and existing.account_user_id is distinct from auth.uid() then raise exception 'Solicitação inválida.'; end if;
 receipt:=public.rambo_create_order(p_request,p_items,c.name,c.phone,p_address,p_mode,p_payment,p_coupon,p_notes,p_adult,'online');
 update public.orders set account_user_id=auth.uid() where id=(receipt->>'id')::uuid and customer_id=c.id;
 return receipt;
end $$;

-- Clientes autenticados precisam continuar vendo somente o catálogo público.
-- Não conceder acesso de leitura de custos a clientes comuns.
-- A política anterior de produtos está restrita ao anon; a loja usa anon para ler catálogo.

revoke all on function rambo_private.account_customer() from public,anon,authenticated;
revoke all on function public.centro_register_profile(text),public.centro_my_account(),public.centro_account_order(uuid,jsonb,text,text,text,text,text,boolean) from public,anon,authenticated;
grant execute on function public.centro_register_profile(text),public.centro_my_account(),public.centro_account_order(uuid,jsonb,text,text,text,text,text,boolean) to authenticated;

-- Mantém compras antigas privadas: somente os pedidos autenticados aparecem no perfil.
-- O saldo e uso de cupons vinculados ao telefone passam a pertencer ao titular verificado.
notify pgrst,'reload schema';
commit;
select 'Minha conta instalada' as resultado;