(()=>{'use strict';
const el=id=>document.getElementById(id),cash=new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'});
const keys={p:'centro-products-v4',cart:'centro-cart-v4',fav:'centro-fav-v4',store:'centro-shop-v4',profile:'centro-customer-v4'};
const get=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}};
const save=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));return true}catch{toast('O armazenamento deste navegador está cheio.');return false}};
const clean=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const digits=x=>String(x??'').replace(/\D/g,'');
const safeImg=x=>/^(https:\/\/|assets\/|data:image\/(?:jpeg|png|webp);base64,)/i.test(String(x||''))?String(x):'';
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
let products=get(keys.p,seed),cart=get(keys.cart,{}),fav=get(keys.fav,[]),store=get(keys.store,{phone:'',address:'',hours:''}),profile=get(keys.profile,{});
if(!Array.isArray(products))products=seed;if(!cart||typeof cart!=='object'||Array.isArray(cart))cart={};if(!Array.isArray(fav))fav=[];
let currentCat='destaques',query='',detail='',detailQty=1,mode='entrega',pay='pix',age=sessionStorage.getItem('centro-adult'),pending=null,editing='',toastTimer;
const find=id=>products.find(p=>p.id===id);
const lines=()=>Object.entries(cart).map(([id,q])=>({p:find(id),q:Number(q)||0})).filter(x=>x.p&&x.p.stock&&x.q>0);
const count=()=>lines().reduce((a,x)=>a+x.q,0);
const subtotal=()=>lines().reduce((a,x)=>a+x.q*x.p.price,0);
function toast(t){const n=el('toast');n.textContent=t;n.hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>n.hidden=true,2800)}
function photo(p){return safeImg(p.image)?'<img src="'+clean(safeImg(p.image))+'" alt="'+clean(p.name)+'" loading="lazy">':'<span class="product-emoji">'+clean(p.emoji||'🛍️')+'</span>'}
function qty(id,n){return n>0?'<div class="qty"><button data-do="minus" data-id="'+clean(id)+'" aria-label="Diminuir">−</button><span>'+n+'</span><button data-do="plus" data-id="'+clean(id)+'" aria-label="Aumentar">＋</button></div>':'<button class="add-alone" data-do="plus" data-id="'+clean(id)+'">＋ Adicionar</button>'}
function card(p){return '<article class="product-card"><div class="product-art" data-do="product" data-id="'+clean(p.id)+'">'+photo(p)+'</div><button class="fav '+(fav.includes(p.id)?'saved':'')+'" data-do="fav" data-id="'+clean(p.id)+'" aria-label="Favorito">'+(fav.includes(p.id)?'♥':'♡')+'</button><div class="product-info"><div class="product-title" data-do="product" data-id="'+clean(p.id)+'">'+clean(p.name)+'</div><div class="product-sub">'+clean(p.sub)+'</div><div class="product-price">'+cash.format(p.price)+'</div>'+qty(p.id,Number(cart[p.id])||0)+'</div></article>'}
function render(){el('categories').innerHTML=cats.map(c=>'<button class="category '+(currentCat===c[0]?'active':'')+'" data-do="category" data-id="'+c[0]+'"><span class="category-symbol">'+c[2]+'</span>'+c[1]+'</button>').join('');
el('menuNav').innerHTML=cats.map(c=>'<button class="'+(currentCat===c[0]?'active':'')+'" data-do="category" data-id="'+c[0]+'">'+c[2]+' '+c[1]+'</button>').join('');
const available=products.filter(p=>p.stock&&(age!=='no'||!p.alcohol));
el('bestRow').innerHTML=available.filter(p=>p.featured).slice(0,9).map(card).join('')||'<div class="empty">Nenhum destaque cadastrado.</div>';
const list=available.filter(p=>(currentCat==='destaques'||p.category===currentCat)&&(!query||(p.name+' '+p.sub).toLowerCase().includes(query.toLowerCase())));
el('catalogGrid').innerHTML=list.map(card).join('')||'<div class="empty">Nenhum produto encontrado.</div>';
el('catalogTitle').textContent=currentCat==='destaques'?'Todos os produtos':cats.find(c=>c[0]===currentCat)?.[1]||'Produtos';
el('catalogMeta').textContent=list.length+' produtos ilustrativos';
const n=count();el('headerCount').hidden=n===0;el('headerCount').textContent=n;el('stickyCount').textContent=n;el('stickyTotal').textContent=cash.format(subtotal());el('stickyBag').classList.toggle('show',n>0);el('stickyBag').hidden=n===0||el('homeScreen').hidden;}
function setQty(id,n){const p=find(id);if(!p||!p.stock)return;if(p.alcohol&&age!=='yes'){pending={id,n};el('ageDialog').hidden=false;return}if(n>0)cart[id]=Math.min(99,n);else delete cart[id];save(keys.cart,cart);render();if(!el('bagScreen').hidden)renderBag();}
function changeQty(id,d){setQty(id,(Number(cart[id])||0)+d)}
function favorite(id){fav=fav.includes(id)?fav.filter(x=>x!==id):[...fav,id];save(keys.fav,fav);render();if(!el('detailScreen').hidden)renderRelated();}
function screen(v){el('homeScreen').hidden=v!=='home';el('detailScreen').hidden=v!=='detail';el('bagScreen').hidden=v!=='bag';el('stickyBag').hidden=v!=='home'||count()===0;document.body.style.overflow=v==='home'?'':'hidden';window.scrollTo(0,0);if(v==='bag')renderBag();}
function renderRelated(){const p=find(detail);if(!p)return;const suggestions=products.filter(q=>q.id!==p.id&&q.stock&&(age!=='no'||!q.alcohol)&&(q.category===p.category||q.featured)).slice(0,6);el('relatedProducts').innerHTML=suggestions.map(card).join('');}
function openProduct(id){const p=find(id);if(!p)return;if(p.alcohol&&age==='no'){toast('Produtos alcoólicos são para maiores de 18 anos.');return}detail=id;detailQty=1;el('detailTitle').textContent=p.name;el('detailSubtitle').textContent=p.sub;el('detailPrice').textContent=cash.format(p.price);el('detailDescription').textContent=p.sub+'. Produto demonstrativo: confirme preço e disponibilidade com a loja.';el('detailCategory').textContent=cats.find(c=>c[0]===p.category)?.[1]||'Destaque';el('detailArt').innerHTML=photo(p)+'<div class="mist one"></div><div class="mist two"></div><div class="ice one"></div><div class="ice two"></div>';el('detailQty').textContent='1';el('detailFav').textContent=fav.includes(id)?'♥':'♡';renderRelated();screen('detail')}
function deliveryUI(){document.querySelectorAll('[data-mode]').forEach(b=>{b.classList.toggle('selected',b.dataset.mode===mode);b.querySelector('.check').textContent=b.dataset.mode===mode?'●':'○'});el('addressFields').hidden=mode!=='entrega';el('deliveryChipText').textContent=mode==='entrega'?'Entrega':'Retirada';el('addressShort').textContent=mode==='entrega'?(profile.street?profile.street+' • '+(profile.district||''): 'Informe o endereço no pedido'):'Retirada na loja • horário a combinar';}
function paymentUI(){document.querySelectorAll('[data-pay]').forEach(b=>{b.classList.toggle('selected',b.dataset.pay===pay);b.querySelector('.check').textContent=b.dataset.pay===pay?'●':'○'});el('changeField').hidden=pay!=='dinheiro'}
function renderBag(){const items=lines();el('bagItems').innerHTML=items.length?items.map(x=>'<div class="bag-item"><div class="bag-photo">'+photo(x.p)+'</div><div class="bag-item-copy"><h3>'+clean(x.p.name)+'</h3><p>'+clean(x.p.sub)+'</p><strong>'+cash.format(x.p.price*x.q)+'</strong></div>'+qty(x.p.id,x.q)+'</div>').join(''):'<div class="empty">Sua sacola está vazia. Adicione um produto para começar.</div>';el('bagSubtotal').textContent=cash.format(subtotal());el('bagTotal').textContent=cash.format(subtotal());el('bagSubmit').disabled=!items.length;deliveryUI();paymentUI();}
function selectCat(id){currentCat=cats.some(c=>c[0]===id)?id:'destaques';query='';el('searchInput').value='';render();screen('home');setTimeout(()=>el('catalogSection').scrollIntoView({behavior:'smooth',block:'start'}),50)}
function profileValues(){const obj={name:el('customerName').value.trim(),phone:digits(el('customerPhone').value),street:el('street').value.trim(),number:el('number').value.trim(),district:el('district').value.trim(),complement:el('complement').value.trim(),notes:el('notes').value.trim(),change:el('changeFor').value.trim()};return obj}
function orderText(){if(!el('checkoutForm').reportValidity())return null;const d=profileValues();if(!([10,11].includes(d.phone.length)||(d.phone.startsWith('55')&&[12,13].includes(d.phone.length)))){el('phoneError').textContent='Digite o WhatsApp com DDD válido.';el('customerPhone').focus();return null}el('phoneError').textContent='';if(mode==='entrega'&&(!d.street||!d.number||!d.district)){toast('Preencha rua, número e bairro.');return null}
if(lines().some(x=>x.p.alcohol)&&age!=='yes'){el('ageDialog').hidden=false;pending=null;return null}
if(!lines().length){toast('Sua sacola está vazia.');return null}
const t=['🛒 *MERCADINHO DO CENTRO — PEDIDO*','','*Cliente:* '+d.name,'*Telefone:* '+d.phone,'',mode==='entrega'?'🛵 *Solicito entrega*':'🏪 *Solicito retirada na loja*'];
if(mode==='entrega'){t.push('*Endereço:* '+d.street+', '+d.number+', '+d.district);if(d.complement)t.push('*Complemento:* '+d.complement);t.push('Taxa e prazo: a confirmar pela loja');}else t.push('Horário de retirada: a combinar');
t.push('','*Produtos:*');lines().forEach(x=>t.push('• '+x.q+'x '+x.p.name+' — '+cash.format(x.p.price*x.q)));
t.push('','*Subtotal estimado:* '+cash.format(subtotal()),'*Pagamento preferido:* '+({pix:'PIX',dinheiro:'Dinheiro',cartao:'Cartão'}[pay]));
if(pay==='dinheiro'&&d.change)t.push('Troco para: '+d.change);if(d.notes)t.push('*Observações:* '+d.notes);
t.push('','Por favor, confirmem itens disponíveis, valor final, entrega/retirada e pagamento.');
if(el('rememberMe').checked){profile=d;save(keys.profile,d)}else{profile={};localStorage.removeItem(keys.profile)}
return t.join('\n')}
function submit(e){e.preventDefault();if(el('checkoutDetails').hidden){el('checkoutDetails').hidden=false;el('bagSubmit').textContent='Enviar pedido pelo WhatsApp';setTimeout(()=>el('checkoutDetails').scrollIntoView({behavior:'smooth',block:'start'}),30);return;}const t=orderText();if(!t)return;const ph=digits(store.phone);const target=(ph.startsWith('55')&&[12,13].includes(ph.length))?ph:([10,11].includes(ph.length)?'55'+ph:'');
if(!target){window.lastOrder=t;el('orderError').textContent='O WhatsApp da loja não foi configurado. Copie o pedido abaixo e envie à loja.';el('copyOrder').hidden=false;toast('Configure o WhatsApp no editor da loja.');return}
el('orderError').textContent='';window.open('https://wa.me/'+target+'?text='+encodeURIComponent(t),'_blank','noopener,noreferrer');toast('Abra o WhatsApp e envie a mensagem para pedir a confirmação.')}
function adult(choice){age=choice;sessionStorage.setItem('centro-adult',choice);el('ageDialog').hidden=true;if(pending){const q=pending;pending=null;if(choice==='yes')setQty(q.id,q.n)}render()}
function editorList(){el('shopPhone').value=store.phone||'';el('shopAddress').value=store.address||'';el('shopHours').value=store.hours||'';el('editorItems').innerHTML=products.map(p=>'<div class="editor-row"><span>'+clean(p.name)+' • '+cash.format(p.price)+(p.stock?'':' • indisponível')+'</span><button data-do="edit" data-id="'+clean(p.id)+'">Editar</button></div>').join('')}
function resetEditor(){editing='';el('productEditor').reset();el('editStock').checked=true}
function editProduct(id){const p=find(id);if(!p)return;editing=id;el('editName').value=p.name;el('editSub').value=p.sub;el('editPrice').value=p.price;el('editCategory').value=p.category;el('editFeatured').checked=p.featured;el('editAlcohol').checked=p.alcohol;el('editStock').checked=p.stock;el('editPhotoUrl').value=p.image?.startsWith('https://')?p.image:''}
async function resizePhoto(file){if(!file)return'';if(!/^image\/(webp|png|jpeg)$/.test(file.type)||file.size>5000000)throw Error('Envie JPG, PNG ou WEBP de até 5 MB.');const u=URL.createObjectURL(file);try{const im=new Image();await new Promise((ok,fail)=>{im.onload=ok;im.onerror=fail;im.src=u});const ratio=Math.min(1,500/Math.max(im.width,im.height));const c=document.createElement('canvas');c.width=Math.max(1,Math.round(im.width*ratio));c.height=Math.max(1,Math.round(im.height*ratio));c.getContext('2d').drawImage(im,0,0,c.width,c.height);return c.toDataURL('image/webp',.72)}finally{URL.revokeObjectURL(u)}}
async function saveProduct(e){e.preventDefault();const p=find(editing)||{};const price=Number(el('editPrice').value);if(!Number.isFinite(price)||price<0){toast('Preço inválido.');return}let image=el('editPhotoUrl').value.trim()||p.image||'';try{if(el('editPhoto').files[0])image=await resizePhoto(el('editPhoto').files[0])}catch(err){toast(err.message);return}
const id=editing||('p-'+Date.now()),item={id,name:el('editName').value.trim().slice(0,100),sub:el('editSub').value.trim().slice(0,130),price,category:el('editCategory').value,emoji:p.emoji||'🛍️',image:safeImg(image),featured:el('editFeatured').checked,stock:el('editStock').checked,alcohol:el('editAlcohol').checked};
if(!item.name){toast('Nome obrigatório.');return}products=products.filter(x=>x.id!==id);products.push(item);if(save(keys.p,products)){resetEditor();editorList();render();toast('Produto salvo neste navegador.');}}
function initialize(){el('editCategory').innerHTML=cats.filter(c=>c[0]!=='destaques').map(c=>'<option value="'+c[0]+'">'+c[1]+'</option>').join('');
el('searchInput').addEventListener('input',e=>{query=e.target.value;render();if(query.trim())el('catalogSection').scrollIntoView({behavior:'smooth',block:'start'})});
el('checkoutForm').addEventListener('submit',submit);el('productEditor').addEventListener('submit',saveProduct);
el('couponApply').addEventListener('click',()=>{el('couponInfo').textContent='Este protótipo ainda não possui cupons configurados. Nenhum desconto foi aplicado.'});
el('editorSaveStore').addEventListener('click',()=>{store={phone:el('shopPhone').value.trim(),address:el('shopAddress').value.trim(),hours:el('shopHours').value.trim()};save(keys.store,store);toast('Dados salvos localmente no seu navegador.')});
el('copyOrder').addEventListener('click',async()=>{const t=window.lastOrder||orderText();if(!t)return;try{await navigator.clipboard.writeText(t);toast('Pedido copiado, envie pelo WhatsApp.')}catch{toast('Seu navegador não permitiu copiar.')}});
const map={name:'customerName',phone:'customerPhone',street:'street',number:'number',district:'district',complement:'complement',notes:'notes',change:'changeFor'};Object.entries(map).forEach(([k,id])=>{if(profile[k])el(id).value=profile[k]});el('rememberMe').checked=!!Object.keys(profile).length;
document.addEventListener('click',e=>{const btn=e.target.closest('[data-do]');if(!btn)return;const a=btn.dataset.do,id=btn.dataset.id;
if(a==='plus')changeQty(id,1);else if(a==='minus')changeQty(id,-1);else if(a==='product')openProduct(id);else if(a==='fav')favorite(id);
else if(a==='fav-detail'){favorite(detail);el('detailFav').textContent=fav.includes(detail)?'♥':'♡'}
else if(a==='share-detail'){const p=find(detail);if(p){const url=location.origin+location.pathname+'#produto-'+encodeURIComponent(detail);if(navigator.share){navigator.share({title:p.name,url}).catch(()=>{});}else if(navigator.clipboard){navigator.clipboard.writeText(url).then(()=>toast('Link copiado.')).catch(()=>toast('Não foi possível copiar.'));}}}
else if(a==='category')selectCat(id);else if(a==='view-all')selectCat('destaques');else if(a==='openbag')screen('bag');else if(a==='home')screen('home');
else if(a==='detail-plus'){detailQty=Math.min(99,detailQty+1);el('detailQty').textContent=detailQty}
else if(a==='detail-minus'){detailQty=Math.max(1,detailQty-1);el('detailQty').textContent=detailQty}
else if(a==='add-detail'){const p=find(detail);if(!p)return;setQty(detail,(Number(cart[detail])||0)+detailQty);if(p.alcohol&&age!=='yes')return;toast('Adicionado à sacola!');screen('home')}
else if(a==='mode'){mode=btn.dataset.mode;deliveryUI();renderBag()}else if(a==='pay'){pay=btn.dataset.pay;paymentUI()}
else if(a==='coupon'){el('couponForm').hidden=!el('couponForm').hidden}
else if(a==='address'){screen('bag');el('checkoutDetails').hidden=false;el('bagSubmit').textContent='Enviar pedido pelo WhatsApp';setTimeout(()=>el('customerName').scrollIntoView({behavior:'smooth',block:'center'}),30)}
else if(a==='open-menu')el('menuDialog').hidden=false;
else if(a==='menu-products'){el('menuDialog').hidden=true;selectCat('destaques')}
else if(a==='menu-editor'||a==='editor'){el('menuDialog').hidden=true;el('adminDialog').hidden=false;editorList()}
else if(a==='close-menu')el('menuDialog').hidden=true;else if(a==='close-admin')el('adminDialog').hidden=true;
else if(a==='age-yes')adult('yes');else if(a==='age-no')adult('no');else if(a==='close-age'){pending=null;el('ageDialog').hidden=true}
else if(a==='edit')editProduct(id);else if(a==='new-product')resetEditor();
else if(a==='delete-product'&&editing&&confirm('Excluir este item do catálogo demonstrativo?')){products=products.filter(p=>p.id!==editing);delete cart[editing];save(keys.p,products);save(keys.cart,cart);resetEditor();editorList();render()}
else if(a==='reset-demo'&&confirm('Restaurar os produtos de exemplo? As edições locais serão perdidas.')){products=seed.map(p=>({...p}));cart={};fav=[];save(keys.p,products);save(keys.cart,cart);save(keys.fav,fav);resetEditor();editorList();render();toast('Exemplos restaurados')}
});
document.addEventListener('keydown',e=>{if(e.key==='Escape'){if(!el('ageDialog').hidden)el('ageDialog').hidden=true;else if(!el('menuDialog').hidden)el('menuDialog').hidden=true;else if(!el('adminDialog').hidden)el('adminDialog').hidden=true;else screen('home')}});
el('backupOut').addEventListener('click',()=>{const u=URL.createObjectURL(new Blob([JSON.stringify({products,store},null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=u;a.download='mercadinho-backup.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000)});
el('backupIn').addEventListener('change',async e=>{const f=e.target.files?.[0];if(!f)return;try{if(f.size>4000000)throw Error('Backup grande demais.');const d=JSON.parse(await f.text());if(!Array.isArray(d.products)||d.products.length>500)throw Error('Backup inválido.');products=d.products.map((p,i)=>({id:String(p.id||'p-'+i).slice(0,80),name:String(p.name||'Produto').slice(0,100),sub:String(p.sub||'').slice(0,130),price:Math.max(0,Number(p.price)||0),category:cats.some(c=>c[0]===p.category)?p.category:'mercado',emoji:String(p.emoji||'🛍️').slice(0,10),image:safeImg(p.image),featured:!!p.featured,stock:!!p.stock,alcohol:!!p.alcohol}));if(d.store&&typeof d.store==='object')store={phone:String(d.store.phone||''),address:String(d.store.address||''),hours:String(d.store.hours||'')};save(keys.p,products);save(keys.store,store);cart={};save(keys.cart,cart);render();editorList();toast('Backup importado somente neste navegador.')}catch(err){toast(err.message)}e.target.value='';});
render();deliveryUI();paymentUI();if(typeof location!=='undefined'&&location.hash.startsWith('#produto-')){try{const id=decodeURIComponent(location.hash.slice(9));if(find(id))openProduct(id)}catch{}}}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',initialize);else initialize();
})();