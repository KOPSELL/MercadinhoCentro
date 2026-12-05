const URL='https://avjulpzajxahqdasyusn.supabase.co',KEY='sb_publishable_EoFhvANP2638GkBXzipFOQ_KKu3D5HU';
const $=id=>document.getElementById(id),money=n=>Number(n||0).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});let session=null;
async function api(path,options={}){const res=await fetch(URL+path,{...options,headers:{apikey:KEY,Authorization:'Bearer '+(session?.access_token||KEY),'Content-Type':'application/json',...(options.headers||{})}});const t=await res.text();let d;try{d=JSON.parse(t)}catch{d=t}if(!res.ok)throw Error(d?.message||d?.msg||d?.error_description||'Erro '+res.status);return d}
const get=(t,q='')=>api('/rest/v1/'+t+'?'+q);const rpc=(name,data)=>api('/rest/v1/rpc/'+name,{method:'POST',body:JSON.stringify(data)});
const save=(t,o,id)=>api('/rest/v1/'+t+(id!=null?'?id=eq.'+encodeURIComponent(id):''),{method:id!=null?'PATCH':'POST',body:JSON.stringify(o),headers:{Prefer:'return=representation'}});
function node(tag,text,parent){const e=document.createElement(tag);if(text!=null)e.textContent=text;if(parent)parent.append(e);return e}
function button(parent,text,fn){const b=node('button',text,parent);b.type='button';b.onclick=()=>Promise.resolve().then(fn).catch(err=>$('msg').textContent=err.message);return b}
async function authorize(){const rows=await get('store_admins','select=user_id&limit=1');if(!rows.length)throw Error('Usuário sem permissão administrativa.');$('login').hidden=true;$('app').hidden=false;$('msg').textContent='Sincronizando coleção de whiskies…';let result,error;try{result=await installWhiskyArt()}catch(err){error=err}let extraError,extra=0;try{extra=await installBeerSnackArt()}catch(e){extraError=e}await show('Visão geral');if(extraError)$('msg').textContent='Cervejas e petiscos: '+extraError.message;else if(extra)$('msg').textContent='Cervejas e petiscos sincronizados.';if(error)$('msg').textContent='Coleção de whiskies: '+error.message+' — tente em Produtos.';else if(result?.changed)$('msg').textContent='Novos sabores sincronizados. Preço inicial: '+money(result.price);}
$('auth').onsubmit=async e=>{e.preventDefault();try{session=await api('/auth/v1/token?grant_type=password',{method:'POST',body:JSON.stringify({email:'admin@mercadinhorambo.com',password:$('password').value})});await authorize();$('password').value='';sessionStorage.setItem('rambo_admin_session',JSON.stringify(session))}catch(err){session=null;$('loginmsg').textContent=err.message}};
$('logout').onclick=async()=>{try{await api('/auth/v1/logout',{method:'POST'})}catch{}sessionStorage.removeItem('rambo_admin_session');location.reload()};
const images={jack:'https://www.pngkey.com/png/detail/78-786207_jack-daniels-old-no-7-tennessee-whiskey.png',redbull:'https://www.nicepng.com/png/detail/90-901410_product-image-red-bull-energy-drink-250ml-can.png',heineken:'https://static.extramercado.com.br/img/uploads/1/496/33346496.png?im=Resize%2Cwidth%3D200',johnnie:'https://imagevault.skulibrary.com/ColesLiquor/NoPrefix/e2520ee2b408c79be0916bdd062e372f1423c031/images/2400/id/CLG-8330596-1.jpg',ballantines:'https://cdn11.bigcommerce.com/s-q90i85/images/stencil/original/products/211/1762/ballantinesfinestbottleonly__80225.1776441793.png?c=2',chivas:'https://toppng.com/uploads/preview/svg-free-library-alcohol-vector-jameson-bottle-chivas-regal-12yo-200ml-11563510162ffyejjnjub.png'};
const cats=[['destaques','Destaques','🔥'],['whisky','Whisky','🥃'],['combos','Combos','🍾'],['cervejas','Cervejas','🍺'],['bebidas','Bebidas','🥤'],['gelo','Gelo','🧊'],['petiscos','Petiscos','🍟'],['mercado','Mercado','🛒']];
const base=[
['jack','Jack Daniel’s','Whisky Tennessee • 1 litro',199.90,'whisky','🥃',images.jack,1,1],
['redbull','Red Bull','Energético • 250 ml',8.90,'bebidas','⚡',images.redbull,1,0],
['heineken','Heineken','Cerveja • 350 ml',5.99,'cervejas','🍺',images.heineken,1,1],
['johnnie','Johnnie Walker Red Label','Whisky • 1 litro',139.90,'whisky','🥃',images.johnnie,1,1],
['ballantines','Ballantine’s Finest','Whisky • 1 litro',159.90,'whisky','🥃',images.ballantines,1,1],
['chivas','Chivas Regal 12 anos','Whisky • 1 litro',219.90,'whisky','🥃',images.chivas,1,1],
['combo-festa','Combo Festa','Whisky, energético e gelo',239.90,'combos','🍹','',1,1],
['combo-amigos','Combo dos Amigos','Cervejas e petiscos',69.90,'combos','🥂','',1,1],
['budweiser','Budweiser','Cerveja lata • 350 ml',5.99,'cervejas','🍺','',0,1],
['brahma','Brahma Duplo Malte','Cerveja lata • 350 ml',4.99,'cervejas','🍺','',0,1],
['vodka','Vodka tradicional','Garrafa • 1 litro',39.90,'bebidas','🍸','',0,1],
['coca','Coca-Cola','Refrigerante • 2 litros',12.90,'bebidas','🥤','',0,0],
['guarana','Guaraná','Refrigerante • 2 litros',9.90,'bebidas','🥤','',0,0],
['agua','Água mineral','Garrafa • 500 ml',3.00,'bebidas','💧','',0,0],
['gelo-5','Gelo em cubos','Pacote • 5 kg',18.90,'gelo','🧊','',1,0],
['gelo-1','Gelo em cubos','Pacote • 1 kg',5.90,'gelo','🧊','',0,0],
['batata','Batata chips','Pacote tradicional',9.99,'petiscos','🥔','',0,0],
['amendoim','Amendoim torrado','Pacote • 150 g',6.90,'petiscos','🥜','',0,0],
['chocolate','Chocolate ao leite','Barra • 80 g',7.90,'petiscos','🍫','',0,0],
['pao','Pão de forma','Pacote tradicional',11.90,'mercado','🍞','',0,0],
['leite','Leite integral','Caixa • 1 litro',5.90,'mercado','🥛','',0,0],
['acucar','Açúcar','Pacote • 1 kg',5.50,'mercado','🛒','',0,0],
['arroz','Arroz branco','Pacote • 1 kg',7.90,'mercado','🍚','',0,0],
['cafe','Café torrado','Pacote • 250 g',18.90,'mercado','☕','',0,0]];
const seed=base.map(a=>({id:a[0],name:a[1],sub:a[2],price:a[3],category:a[4],emoji:a[5],image:a[6],featured:!!a[7],alcohol:!!a[8],stock:true}));

const statusLabels={pending:'Novo pedido',confirmed:'Confirmado',preparing:'Em preparação',delivery:'Saiu para entrega',completed:'Concluído',cancelled:'Cancelado'};
const specs={
'Produtos':['products',[['name','Nome'],['sub','Descrição'],['price','Preço','number'],['cost_price','Custo','number'],['category','Categoria'],['stock_quantity','Quantidade','number'],['min_stock','Estoque mínimo','number'],['promotional_price','Preço promocional','number'],['promotion_start','Início da promoção','datetime-local'],['promotion_end','Fim da promoção','datetime-local'],['image','URL da foto'],['stock','Disponível','checkbox'],['featured','Destaque','checkbox'],['alcohol','18+','checkbox']]],
'Categorias':['categories',[['id','Código'],['name','Nome'],['emoji','Ícone'],['sort_order','Ordem','number'],['active','Ativa','checkbox']]],
'Cupons':['coupons',[['code','Código'],['description','Descrição'],['discount_type','Tipo: percent ou fixed'],['discount_value','Desconto','number'],['minimum_order','Pedido mínimo','number'],['max_discount','Desconto máximo','number'],['category_id','Categoria (opcional)'],['starts_at','Início','datetime-local'],['max_uses','Limite geral','number'],['max_uses_per_customer','Limite por cliente','number'],['expires_at','Validade','datetime-local'],['first_purchase_only','Primeira compra','checkbox'],['active','Ativo','checkbox']]],
'Despesas':['expenses',[['description','Descrição'],['category','Categoria'],['amount','Valor','number'],['expense_date','Data','date'],['notes','Observações']]],
'Clientes':['customers',[['name','Nome'],['phone','Telefone'],['email','E-mail'],['notes','Observações']]],
'Fidelidade':['loyalty_settings',[['program_name','Nome do clube'],['enabled','Ativado','checkbox'],['points_per_real','Pontos por real','number'],['minimum_purchase','Compra mínima','number']]],
'Níveis':['loyalty_levels',[['name','Nome'],['minimum_points','Pontos mínimos','number'],['multiplier','Multiplicador','number'],['active','Ativo','checkbox']]],
'Recompensas':['loyalty_rewards',[['name','Nome'],['description','Descrição'],['points_required','Pontos necessários','number'],['reward_type','Tipo: discount, product ou benefit'],['discount_value','Desconto','number'],['product_id','Código do produto'],['stock','Quantidade','number'],['active','Ativa','checkbox']]],
'Loja':['store_settings',[['name','Nome'],['phone','WhatsApp'],['address','Endereço'],['hours','Horário'],['is_open','Aberta','checkbox'],['minimum_order','Pedido mínimo','number'],['delivery_fee','Taxa de entrega','number'],['logo_url','Logo URL'],['banner_url','Banner URL'],['pix_enabled','Aceita PIX','checkbox'],['card_enabled','Aceita cartão','checkbox'],['cash_enabled','Aceita dinheiro','checkbox'],['delivery_enabled','Entrega','checkbox'],['pickup_enabled','Retirada','checkbox']]]};

let artworkInstalling=null;
let artworkChecked=false;
async function installWhiskyArt(force=false){
 if(artworkInstalling)return artworkInstalling;
 if(artworkChecked&&!force)return {changed:0};
 artworkInstalling=(async()=>{
  const res=await fetch('/assets/whisky-artworks.json?v=3',{cache:'no-store'});
  if(!res.ok)throw Error('Não foi possível carregar as artes.');
  const pack=await res.json();
  if(pack.format!=='centro-whisky-art-v1'||!Array.isArray(pack.arts)||pack.arts.length!==8)throw Error('Pacote inválido.');
  const existing=await get('products','select=id,name,image,price,stock,stock_quantity,category&limit=1000');
  const traditional=existing.find(x=>x.id==='jack')||existing.find(x=>/jack daniel/i.test(x.name)&&!/honey|apple|fire|blackberry|mel|maçã|canela|amora/i.test(x.name));
  if(!traditional||!Number.isFinite(Number(traditional.price))||Number(traditional.price)<=0)throw Error('O Jack Daniel’s tradicional precisa ter um preço válido.');
  const price=Number(traditional.price);
  const flavors=new Set(['jack-honey','jack-apple','jack-fire','jack-blackberry']);
  const defaults=new Map(seed.map(x=>[x.id,x.image]));let changed=0;const errors=[];
  // Prioriza os quatro novos sabores; não depende do Storage nem de uma marca antiga no navegador.
  for(const a of [...pack.arts].sort((a,b)=>Number(flavors.has(b.id))-Number(flavors.has(a.id)))){
   try{
    const isFlavor=flavors.has(a.id);
    const old=existing.find(x=>x.id===a.id)||existing.find(x=>x.name.trim().toLowerCase()===a.name.trim().toLowerCase());
    if(!isFlavor&&!old)continue;
    if(!/^data:image\/webp;base64,[A-Za-z0-9+/]+=*$/.test(a.image))throw Error('Arte inválida.');
    if(old){
     const patch={};
     if(!old.image||old.image===defaults.get(a.id))patch.image=a.image;
     if(isFlavor&&Number(old.price)<=0){patch.price=price;patch.stock=true;patch.featured=true;patch.category=traditional.category||'whisky';}
     if(Object.keys(patch).length){const saved=await save('products',patch,old.id);if(!saved?.length)throw Error('Alteração não autorizada.');changed++}
    }else{
     const row={id:a.id,name:a.name,sub:a.sub,price,category:traditional.category||'whisky',emoji:'🥃',image:a.image,stock:true,featured:true,alcohol:true,stock_quantity:null};
     await api('/rest/v1/products?on_conflict=id',{method:'POST',body:JSON.stringify(row),headers:{Prefer:'resolution=ignore-duplicates,return=minimal'}});
     changed++;
    }
   }catch(err){errors.push(a.name+': '+err.message)}
  }
  if(errors.length)throw Error(errors.join(' | '));
  artworkChecked=true;return {changed,price};
 })();
 try{return await artworkInstalling}finally{artworkInstalling=null}
}
let beerSnackSync=null;
async function installBeerSnackArt(){
 if(beerSnackSync)return beerSnackSync;
 beerSnackSync=(async()=>{
 const res=await fetch('/assets/beer-snack-artworks.json',{cache:'no-cache'});if(!res.ok)throw Error('Fotos indisponíveis.');
 const pack=await res.json();if(pack.format!=='centro-product-art-v1'||pack.arts.length!==5)throw Error('Pacote inválido.');
 const rows=await get('products','select=id,name,sub,image,price,category&limit=1000');
 const norm=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
 let changed=0;const errors=[];
 for(const p of pack.arts){try{
 if(!/^data:image\/webp;base64,[A-Za-z0-9+/]+=*$/.test(p.image))throw Error('Foto inválida.');
 const old=rows.find(x=>x.id===p.id)||rows.find(x=>norm(x.name)===norm(p.name)&&norm(x.sub)===norm(p.sub));
 if(old){
 if(!old.image){const saved=await save('products',{image:p.image},old.id);if(!saved?.length)throw Error('Foto não atualizada.');changed++}
 }else{
 await api('/rest/v1/products?on_conflict=id',{method:'POST',headers:{Prefer:'resolution=ignore-duplicates,return=minimal'},body:JSON.stringify({id:p.id,name:p.name,sub:p.sub,price:p.price,category:p.category,alcohol:p.alcohol,emoji:'',image:p.image,featured:false,stock:true,stock_quantity:null})});changed++;
 }
 }catch(e){errors.push(p.name+': '+e.message)}}
 if(errors.length)throw Error(errors.join(' | '));return changed;
 })();try{return await beerSnackSync}finally{beerSnackSync=null}
}

let revision=0;
async function show(name){const rev=++revision,p=$('panel');p.replaceChildren();$('msg').textContent='';node('h2',name,p);if(name==='Visão geral'){
 const filters=node('div',null,p);filters.className='product-toolbar';const period=node('select',null,filters);for(const [id,label] of [['today','Hoje'],['week','Últimos 7 dias'],['month','Este mês'],['year','Este ano'],['all','Todo o período']]){const opt=node('option',label,period);opt.value=id}period.value='month';const content=node('div',null,p);
 async function all(table,query){const rows=[];for(let offset=0;;offset+=500){const batch=await get(table,query+'&limit=500&offset='+offset);rows.push(...batch);if(batch.length<500)return rows}}
 const [days,expenses,products,customers]=await Promise.all([all('daily_revenue','select=*&order=day.asc'),all('expenses','select=amount,expense_date&order=id.asc'),all('products','select=id,stock_quantity,min_stock&order=id.asc'),all('customers','select=id&order=id.asc')]);if(rev!==revision)return;
 const today=new Date().toLocaleDateString('sv-SE',{timeZone:'America/Sao_Paulo'});let filtered=[];
 const draw=()=>{content.replaceChildren();const d=new Date(today+'T12:00:00Z');d.setUTCDate(d.getUTCDate()-6);const since={today,week:d.toISOString().slice(0,10),month:today.slice(0,7)+'-01',year:today.slice(0,4)+'-01-01',all:'0001-01-01'}[period.value];filtered=days.filter(x=>x.day>=since&&x.day<=today);const sum=k=>filtered.reduce((a,o)=>a+Number(o[k]||0),0);const total=sum('revenue'),cost=sum('product_cost'),orders=sum('total_orders'),expense=expenses.filter(e=>e.expense_date>=since&&e.expense_date<=today).reduce((a,e)=>a+Number(e.amount),0);const g=node('div',null,content);g.className='metrics';for(const [label,value] of [['Faturamento recebido',money(total)],['Vendas concluídas',orders],['Ticket médio',money(orders?total/orders:0)],['Custo dos produtos',money(cost)],['Descontos concedidos',money(sum('discounts'))],['Despesas',money(expense)],['Resultado estimado',money(total-cost-expense)],['Clientes cadastrados',customers.length],['Estoque baixo',products.filter(x=>x.stock_quantity!=null&&x.stock_quantity<=x.min_stock).length]]){const c=node('div',null,g);c.className='metric';node('small',label,c);node('strong',value,c)}node('h2','Faturamento por dia',content);const max=Math.max(1,...filtered.map(x=>Number(x.revenue)));for(const o of filtered.slice(-31)){const row=node('div',null,content);row.className='entry';node('span',o.day.split('-').reverse().join('/'),row);const track=node('div',null,row);track.style.cssText='flex:1;background:#303137;border-radius:7px;min-width:40px;height:12px;overflow:hidden';const bar=node('div',null,track);bar.style.cssText='height:100%;background:#d5ad59;width:'+Math.max(0,Number(o.revenue)/max*100)+'%';node('strong',money(o.revenue),row)}if(!filtered.length)node('p','Nenhuma venda paga e concluída nesse período.',content)};
 period.onchange=draw;button(filters,'Exportar CSV',()=>{const header='Data;Pedidos;Faturamento;Custo;Descontos;Margem;Ticket médio';const csv=[header,...filtered.map(x=>[x.day,x.total_orders,x.revenue,x.product_cost,x.discounts,x.gross_margin,x.average_ticket].join(';'))].join('\\n');const u=window.URL.createObjectURL(new Blob(['\\ufeff',csv],{type:'text/csv;charset=utf-8'}));const a=node('a',null,document.body);a.href=u;a.download='faturamento-centro.csv';a.click();a.remove();setTimeout(()=>window.URL.revokeObjectURL(u),1000)});draw();return
}
if(name==='Pedidos'){
 const toolbar=node('div',null,p);toolbar.className='product-toolbar';const refresh=button(toolbar,'Atualizar pedidos',()=>show(name));refresh.className='primary';const filter=node('select',null,toolbar);for(const [v,l] of [['all','Todos os pedidos'],...Object.entries(statusLabels)]){const opt=node('option',l,filter);opt.value=v}const search=node('input',null,toolbar);search.type='search';search.placeholder='Buscar nome, telefone ou pedido';
 const rows=await get('orders','select=*&order=created_at.desc&limit=200');if(rev!==revision)return;
 const list=node('div',null,p);const draw=()=>{list.replaceChildren();const q=search.value.toLowerCase().trim();for(const o of rows.filter(x=>(filter.value==='all'||x.status===filter.value)&&[x.customer_name,x.customer_phone,x.id].join(' ').toLowerCase().includes(q))){const card=node('article',null,list);node('strong',statusLabels[o.status]+' • '+money(o.total),card);node('p',o.customer_name+' · '+o.customer_phone+' · '+(o.delivery_type==='entrega'?'Entrega':'Retirada')+' · '+o.payment_method,card);node('small',new Date(o.created_at).toLocaleString('pt-BR')+' · '+o.id,card);if(o.address)node('p',o.address,card);for(const item of Array.isArray(o.items)?o.items:[])node('div',item.quantity+'× '+item.name+' — '+money(Number(item.quantity)*Number(item.unit_price)),card);node('p','Subtotal '+money(o.subtotal)+' · Desconto '+money(o.discount_amount)+' · Entrega '+(o.delivery_fee_pending?'a confirmar':money(o.delivery_fee)),card);if(o.notes)node('p','Observações: '+o.notes,card);
 const actions=node('div',null,card);actions.className='quick-actions';const act=(label,action,confirmText)=>{const bt=button(actions,label,async()=>{let fee=null;if(action==='confirmed'&&o.delivery_fee_pending){const input=prompt('Qual a taxa de entrega? Digite 0 para grátis.');if(input===null)return;fee=Number(input.replace(',','.'));if(!Number.isFinite(fee)||fee<0||input.trim()==='')throw Error('Taxa inválida.')}if(confirmText&&!confirm(confirmText))return;bt.disabled=true;try{await rpc('rambo_order_action',{p_id:o.id,p_action:action,p_fee:fee});await show(name);$('msg').textContent='Pedido atualizado.'}finally{bt.disabled=false}});bt.className=action==='cancelled'?'stock-off':'primary'};
 if(o.status==='pending')act('Confirmar e baixar estoque','confirmed','Confirmar os produtos e valores deste pedido?');
 if(o.status==='confirmed')act('Preparar','preparing');
 if(['confirmed','preparing'].includes(o.status)&&o.delivery_type==='entrega')act('Saiu para entrega','delivery');
 if(['confirmed','preparing','delivery'].includes(o.status))act('Concluir e registrar pagamento','completed','Confirma que recebeu o pagamento integral?');
 if(o.status!=='cancelled')act('Cancelar','cancelled',o.payment_status==='paid'?'Confirma que o reembolso foi realizado fora do sistema? Isso estornará estoque, faturamento e pontos.':'Cancelar pedido e liberar estoque reservado?');
 }if(!list.children.length)node('p','Nenhum pedido encontrado.',list)};search.oninput=draw;filter.onchange=draw;draw();return
}
if(name==='Histórico de clientes'){
 const clients=await get('customers','select=id,name,phone&order=name&limit=1000');if(rev!==revision)return;const search=node('input',null,p);search.type='search';search.placeholder='Buscar nome ou telefone';const list=node('div',null,p);const draw=()=>{list.replaceChildren();const q=search.value.toLowerCase().trim();for(const c of clients.filter(x=>(x.name+' '+x.phone).toLowerCase().includes(q))){const card=node('article',null,list);node('strong',c.name+' · '+c.phone,card);button(card,'Ver compras e pontos',async()=>{const [orders,points]=await Promise.all([get('orders','customer_id=eq.'+c.id+'&select=*&order=created_at.desc'),get('loyalty_transactions','customer_id=eq.'+c.id+'&select=points')]);const d=node('div',null,card);const completed=orders.filter(o=>o.status==='completed'&&o.payment_status==='paid');node('p','Compras pagas: '+completed.length+' · Total: '+money(completed.reduce((a,o)=>a+Number(o.total),0))+' · Saldo de pontos: '+points.reduce((a,o)=>a+Number(o.points),0),d);for(const o of orders)node('div',new Date(o.created_at).toLocaleDateString('pt-BR')+' · '+money(o.total)+' · '+statusLabels[o.status],d)})}};search.oninput=draw;draw();return
}
if(name==='Pontos'||name==='Resgates'){
 const [customers,rewards,tx,red]=await Promise.all([get('customers','select=id,name,phone&order=name&limit=1000'),get('loyalty_rewards','select=*&active=eq.true&order=name'),get('loyalty_transactions','select=*&order=created_at.desc&limit=1000'),get('loyalty_redemptions','select=*&order=created_at.desc&limit=100')]);if(rev!==revision)return;
 const form=node('form',null,p);const label=node('label','Cliente (confira identidade antes do resgate)',form),customer=node('select',null,label);for(const c of customers){const opt=node('option',c.name+' · '+c.phone,customer);opt.value=c.id}
 const balance=node('p','',p);const hist=node('div',null,p);const draw=async()=>{const id=customer.value;if(!id){balance.textContent='Nenhum cliente cadastrado.';hist.replaceChildren();return}const rows=await get('loyalty_transactions','customer_id=eq.'+encodeURIComponent(id)+'&select=*&order=created_at.desc');if(customer.value!==id||rev!==revision)return;balance.textContent='Saldo (registros carregados): '+rows.reduce((a,x)=>a+Number(x.points),0)+' pontos';hist.replaceChildren();for(const x of rows){const d=node('div',null,hist);d.className='entry';node('span',x.description+' · '+new Date(x.created_at).toLocaleDateString('pt-BR'),d);node('strong',(x.points>0?'+':'')+x.points,d)}};
 if(name==='Resgates'){const l=node('label','Recompensa',form),reward=node('select',null,l);for(const x of rewards){const opt=node('option',x.name+' — '+x.points_required+' pontos',reward);opt.value=x.id}const bt=node('button','Registrar resgate entregue',form);bt.className='primary';bt.disabled=!customers.length||!rewards.length;form.onsubmit=async e=>{e.preventDefault();if(!confirm('Identidade conferida e recompensa entregue ao cliente?'))return;bt.disabled=true;try{await rpc('rambo_redeem',{p_customer:customer.value,p_reward:reward.value});await show(name);$('msg').textContent='Resgate registrado.'}catch(err){$('msg').textContent=err.message}finally{bt.disabled=false}};node('small','Descontos e benefícios são entregues pela loja; não são abatidos automaticamente no checkout.',p)}
 customer.onchange=()=>draw().catch(e=>$('msg').textContent=e.message);await draw();return
}
if(name==='Venda balcão'){
 const [products]=await Promise.all([get('products','select=id,name,price,stock,stock_quantity,alcohol&stock=eq.true&order=name&limit=1000')]);if(rev!==revision)return;
 const f=node('form',null,p);const field=(label,type='text')=>{const l=node('label',label,f),i=node('input',null,l);i.type=type;return i};const n=field('Nome do cliente'),phone=field('Telefone com DDD','tel');n.required=phone.required=true;const l=node('label','Pagamento recebido',f),pay=node('select',null,l);for(const [id,txt] of [['pix','PIX'],['dinheiro','Dinheiro'],['cartao','Cartão']]){const op=node('option',txt,pay);op.value=id}const adult=field('Maioridade verificada (se necessário)','checkbox');const rows=node('div',null,p);let items=[];const draw=()=>{rows.replaceChildren();for(const item of items){const d=node('div',null,rows);d.className='entry';const sel=node('select',null,d);for(const x of products){const opt=node('option',x.name+' · '+money(x.price),sel);opt.value=x.id}sel.value=item.id;sel.onchange=()=>item.id=sel.value;const qty=node('input',null,d);qty.type='number';qty.min=1;qty.max=99;qty.value=item.quantity;qty.style.width='72px';qty.oninput=()=>item.quantity=Number(qty.value);button(d,'Remover',()=>{items=items.filter(x=>x!==item);draw()})}};button(p,'＋ Adicionar item',()=>{if(!products.length)throw Error('Nenhum produto disponível.');items.push({id:products[0].id,quantity:1});draw()});const btn=button(p,'Registrar pedido de balcão',async()=>{if(!f.reportValidity()||!items.length)return;btn.disabled=true;try{await rpc('rambo_create_order',{p_request:crypto.randomUUID(),p_items:items,p_name:n.value,p_phone:phone.value,p_address:null,p_mode:'retirada',p_payment:pay.value,p_coupon:null,p_notes:'Venda de balcão',p_adult:adult.checked,p_source:'balcao'});await show('Pedidos');$('msg').textContent='Pedido criado. Confirme e conclua após conferir o pagamento.'}finally{btn.disabled=false}});btn.className='primary';return
}
const [table,fields]=specs[name];const rows=await get(table,'select=*&limit=500');if(rev!==revision)return;if(name==='Produtos'&&!rows.length){node('p','Nenhum produto cadastrado no banco. Importe os exemplos do catálogo para editar.',p);button(p,'Importar produtos do catálogo',async()=>{if(!confirm('Importar os produtos ilustrativos? Confira preços e disponibilidade antes de vender.'))return;await api('/rest/v1/products?on_conflict=id',{method:'POST',body:JSON.stringify(seed),headers:{Prefer:'resolution=ignore-duplicates,return=minimal'}});await show(name)});}if(name==='Produtos'){
 const imp=node('div',null,p);imp.className='product-toolbar';
 const sync=button(imp,'Sincronizar novos Jack Daniel’s',async()=>{sync.disabled=true;try{const result=await installWhiskyArt(true);await show(name);$('msg').textContent=result.changed?'Coleção atualizada. Preço inicial: '+money(result.price):'Coleção já sincronizada.'}finally{sync.disabled=false}});sync.className='primary';
 const beerSync=button(imp,'Sincronizar cervejas e petiscos',async()=>{beerSync.disabled=true;try{const n=await installBeerSnackArt();await show(name);$('msg').textContent=n?'Produtos e fotos atualizados.':'Produtos já sincronizados.'}finally{beerSync.disabled=false}});beerSync.className='primary';
}
const form=node('form',null,p),inputs={};form.className='edit-form';let selected=null;for(const [k,l,t='text'] of fields){const label=node('label',l,form),i=node((k==='category'&&name==='Produtos')||k==='category_id'||k==='discount_type'||k==='reward_type'?'select':'input',null,label);if(i.tagName==='SELECT'){const options=(k==='category'||k==='category_id')?[...(k==='category_id'?[{id:'',name:'Todas as categorias'}]:[]),...await get('categories','select=id,name&order=sort_order')]:k==='discount_type'?[{id:'percent',name:'Porcentagem'},{id:'fixed',name:'Valor em reais'}]:[{id:'discount',name:'Desconto'},{id:'product',name:'Produto'},{id:'benefit',name:'Benefício'}];for(const o of options){const opt=node('option',o.name,i);opt.value=o.id}}else i.type=t;if(t==='number'){i.step='any';i.min='0'}inputs[k]=i}const singleton=['Loja','Fidelidade'].includes(name);const load=o=>{selected=o||null;for(const [k,,t] of fields){const v=o?.[k];if(t==='checkbox')inputs[k].checked=v??(['active','stock'].includes(k));else inputs[k].value=t==='datetime-local'&&v?new Date(new Date(v).getTime()-new Date(v).getTimezoneOffset()*60000).toISOString().slice(0,16):v??''}if(inputs.id)inputs.id.disabled=!!o;if(name==='Produtos'){form.hidden=false;if(file)file.value='';if(!o&&inputs.category.options.length)inputs.category.selectedIndex=0}};
let file;if(name==='Produtos'){const label=node('label','Foto do celular',form);file=node('input',null,label);file.type='file';file.accept='image/jpeg,image/png,image/webp'}
const submit=node('button','Salvar',form);submit.className='primary';if(!singleton)button(form,'Novo',()=>load(null));form.onsubmit=async e=>{e.preventDefault();submit.disabled=true;try{const data={};for(const [k,,t] of fields){const i=inputs[k];if(i.disabled)continue;if(t==='checkbox')data[k]=i.checked;else if(t==='number'){if(i.value===''){if(['stock_quantity','promotional_price','max_uses','max_discount','delivery_fee'].includes(k))data[k]=null;else if(selected&&['cost_price','minimum_order','minimum_purchase'].includes(k))data[k]=0;else if(selected&&k==='min_stock')data[k]=5;}else data[k]=Number(i.value);}else if(t==='datetime-local')data[k]=i.value?new Date(i.value).toISOString():null;else if(i.value!=='')data[k]=i.value;else if(selected)data[k]=k==='category_id'||k==='product_id'?null:''}if(data.code)data.code=data.code.trim().toUpperCase();if(name==='Produtos'&&file.files[0]){const f=file.files[0];if(!['image/jpeg','image/png','image/webp'].includes(f.type)||f.size>5242880)throw Error('Foto inválida ou maior que 5 MB.');const key=crypto.randomUUID()+'.'+({'image/jpeg':'jpg','image/png':'png','image/webp':'webp'}[f.type]);await api('/storage/v1/object/product-images/'+key,{method:'POST',body:f,headers:{'Content-Type':f.type}});data.image=URL+'/storage/v1/object/public/product-images/'+key}if(name==='Produtos'&&data.stock&&Number(data.price)<=0)throw Error('Defina um preço de venda antes de disponibilizar.');if(name==='Produtos'&&(!data.name?.trim()||data.price==null||!data.category))throw Error('Preencha nome, preço e categoria.');const saved=await save(table,data,selected?.id??(singleton?1:null));if(!saved?.length)throw Error('Nenhum registro salvo. Confira suas permissões.');await show(name);$('msg').textContent='Salvo com sucesso.'}catch(err){$('msg').textContent=err.message}finally{submit.disabled=false}};load(singleton?rows[0]:null);
if(name==='Produtos'){
 form.hidden=true;
 const cancel=button(form,'Fechar formulário',()=>{form.hidden=true});
 const toolbar=node('div',null,p);toolbar.className='product-toolbar';
 const search=node('input',null,toolbar);search.type='search';search.placeholder='Buscar produto pelo nome…';search.setAttribute('aria-label','Buscar produto');
 const filter=node('select',null,toolbar);for(const [v,l] of [['all','Todos'],['yes','Disponíveis'],['no','Indisponíveis'],['promo','Com preço promocional']]){const opt=node('option',l,filter);opt.value=v}
 const categoryFilter=node('select',null,toolbar);let opt=node('option','Todas as categorias',categoryFilter);opt.value='';for(const c of Array.from(inputs.category.options)){const op=node('option',c.textContent,categoryFilter);op.value=c.value}
 const add=button(toolbar,'＋ Novo produto',()=>{load(null);form.scrollIntoView({behavior:'smooth'})});add.className='primary';
 p.insertBefore(toolbar,form);
 const count=node('p','',p),list=node('div',null,p);list.className='product-list';
 const draw=()=>{list.replaceChildren();const q=search.value.toLocaleLowerCase('pt-BR').trim();const filtered=rows.filter(o=>String(o.name).toLocaleLowerCase('pt-BR').includes(q)&&(!categoryFilter.value||o.category===categoryFilter.value)&&(filter.value==='all'||(filter.value==='yes'&&o.stock)||(filter.value==='no'&&!o.stock)||(filter.value==='promo'&&o.promotional_price!=null))).sort((a,b)=>a.name.localeCompare(b.name,'pt-BR'));count.textContent=filtered.length+' produtos encontrados';for(const o of filtered){const card=node('article',null,list);card.className='quick-card';const head=node('div',null,card);head.className='quick-head';if(/^(https:\/\/|data:image\/webp;base64,)/i.test(o.image||'')){const img=node('img',null,head);img.src=o.image;img.alt='';img.loading='lazy'}else{const emoji=node('span',o.emoji||'🛍️',head);emoji.className='quick-emoji'}const title=node('div',null,head);node('strong',o.name,title);node('small',o.sub||o.category||'',title);const status=button(card,o.stock?'● Disponível':'● Indisponível',async()=>{if(!o.stock&&Number(o.price)<=0)throw Error('Defina um preço de venda antes de disponibilizar.');status.disabled=true;try{const result=await save('products',{stock:!o.stock},o.id);if(!result?.length)throw Error('Alteração não autorizada.');o.stock=result[0].stock;draw();$('msg').textContent='Disponibilidade atualizada.'}finally{status.disabled=false}});status.className=o.stock?'stock-on':'stock-off';const fields=node('div',null,card);fields.className='quick-fields';const field=(label,value)=>{const l=node('label',label,fields),i=node('input',null,l);i.type='number';i.min='0';i.step='.01';i.value=value??'';return i};const price=field('Preço (R$)',o.price),promo=field('Promoção (R$)',o.promotional_price),qty=field('Estoque',o.stock_quantity);qty.step='1';const actions=node('div',null,card);actions.className='quick-actions';const saveBtn=button(actions,'Salvar valores',async()=>{if(!price.value||!price.checkValidity()||!promo.checkValidity()||!qty.checkValidity()||(promo.value!==''&&Number(promo.value)>Number(price.value)))throw Error('Confira preço, promoção e estoque.');saveBtn.disabled=true;try{const result=await save('products',{price:Number(price.value),promotional_price:promo.value===''?null:Number(promo.value),stock_quantity:qty.value===''?null:Number(qty.value)},o.id);if(!result?.length)throw Error('Alteração não autorizada.');Object.assign(o,result[0]);draw();$('msg').textContent='Valores salvos.'}finally{saveBtn.disabled=false}});saveBtn.className='primary';button(actions,'Editar detalhes',()=>{load(o);form.scrollIntoView({behavior:'smooth'})})}if(!filtered.length)node('p','Nenhum produto encontrado.',list)};
 search.oninput=draw;filter.onchange=draw;categoryFilter.onchange=draw;draw();
}else if(!singleton)for(const o of rows){const d=node('div',null,p);d.className='entry';node('span',(o.name||o.code||o.description||o.id)+(o.price!=null?' • '+money(o.price):''),d);button(d,'Editar',()=>{load(o);form.scrollIntoView({behavior:'smooth'})})}
if(name==='Fidelidade')node('small','Pontos são calculados nas compras pagas e concluídas. Resgates assistidos pelo administrador. Expiração automática ainda não disponível.',p)}
for(const n of ['Visão geral','Produtos','Categorias','Pedidos','Venda balcão','Cupons','Despesas','Clientes','Histórico de clientes','Fidelidade','Níveis','Recompensas','Pontos','Resgates','Loja'])button($('nav'),n,()=>show(n));
(async()=>{try{session=JSON.parse(sessionStorage.getItem('rambo_admin_session'));if(!session)return;session=await api('/auth/v1/token?grant_type=refresh_token',{method:'POST',body:JSON.stringify({refresh_token:session.refresh_token})});sessionStorage.setItem('rambo_admin_session',JSON.stringify(session));await authorize()}catch{session=null;sessionStorage.removeItem('rambo_admin_session');$('app').hidden=true;$('login').hidden=false}})();