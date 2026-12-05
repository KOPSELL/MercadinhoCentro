begin;
create or replace function public.centro_register_profile(p_name text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare u auth.users%rowtype; c public.customers%rowtype; ph text;
begin
 if auth.uid() is null then raise exception 'Entre na sua conta.'; end if;
 select * into strict u from auth.users where id=auth.uid();
 if coalesce(u.email,'') !~ '^55[1-9][0-9]9[0-9]{8}@clientes\.kopcode\.com\.br$' then raise exception 'Conta de cliente inválida.'; end if;
 ph:=split_part(u.email,'@',1);
 if length(trim(coalesce(p_name,''))) not between 2 and 90 then raise exception 'Informe seu nome.'; end if;
 perform pg_advisory_xact_lock(hashtextextended(ph,1));
 select * into c from public.customers where auth_user_id=u.id for update;
 if c.id is null then
  insert into public.customers(name,phone,auth_user_id) values(trim(p_name),ph,u.id) returning * into c;
 else update public.customers set name=trim(p_name) where id=c.id returning * into c; end if;
 return jsonb_build_object('name',c.name,'phone',c.phone);
end $$;
notify pgrst,'reload schema';
commit;
select 'Login corrigido' as resultado;