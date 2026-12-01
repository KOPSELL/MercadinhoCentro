(function iFoodExperience() {
  'use strict';
  const byId = id => document.getElementById(id);
  if (!byId('cartDrawer') || !byId('catalogGrid')) return;
  const CART_KEY = 'mercadinho_centro_cart_v1';
  const STORE_KEY = 'mercadinho_centro_demo_v1';
  const PROFILE_KEY = 'mercadinho_centro_checkout_v1';
  const money = new Intl.NumberFormat('pt-BR', {style:'currency',currency:'BRL'});
  const safeJSON = (key, fallback) => { try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; } };
  const sanitize = value => String(value ?? '').replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  const digits = value => String(value ?? '').replace(/\D/g,'');
  const actualItems = () => Array.from(byId('cartItems').querySelectorAll('.cart-item')).map(node => ({
    name: node.querySelector('strong')?.textContent?.trim() || 'Produto',
    count: Math.max(1, Number(node.querySelector('.qty b')?.textContent) || 1),
    price: node.querySelector('small')?.textContent?.replace(' cada','')?.trim() || ''
  }));
  const cartData = () => {
    const cart = safeJSON(CART_KEY,{});
    const count = Object.values(cart).reduce((sum,quantity)=> sum + Math.max(0, Number(quantity)||0),0);
    return {cart,count};
  };
  const totalText = () => byId('cartSubtotal')?.textContent || money.format(0);
  const quickBar = document.createElement('button');
  quickBar.id = 'quickCartBar';
  quickBar.type = 'button';
  quickBar.className = 'quick-cart-bar';
  quickBar.setAttribute('aria-label','Ver sacola e continuar o pedido');
  quickBar.innerHTML = '<span class="quick-cart-icon">🛍️<b id="quickCartCount">0</b></span><span class="quick-cart-copy"><strong>Ver sacola</strong><small id="quickCartTotal">R$ 0,00</small></span><span class="quick-cart-next">Continuar <span aria-hidden="true">→</span></span>';
  document.body.appendChild(quickBar);
  quickBar.addEventListener('click',()=>byId('cartOpen')?.click());
  const categoryStrip = document.createElement('div');
  categoryStrip.className = 'order-category-strip';
  categoryStrip.setAttribute('aria-label', 'Atalhos para categorias');
  categoryStrip.innerHTML = [
    ['all','✨','Todos'],['combos','🍹','Combos'],['cervejas','🍺','Cervejas'],
    ['whisky','🥃','Whiskies'],['bebidas','🥤','Bebidas'],['energeticos','⚡','Energéticos'],
    ['gelo','🧊','Gelo'],['petiscos','🍟','Petiscos'],['mercearia','🛒','Mercado']
  ].map(([id,emoji,title]) => `<button type="button" data-pick="${id}"><span aria-hidden="true">${emoji}</span>${title}</button>`).join('');
  const headerMobileSearch = document.querySelector('.mobile-search');
  if (headerMobileSearch) headerMobileSearch.after(categoryStrip);
  categoryStrip.addEventListener('click', e => {
    const btn = e.target.closest('[data-pick]');
    if (!btn) return;
    categoryStrip.querySelectorAll('[data-pick]').forEach(el => {
      const isSelected = el === btn;
      el.classList.toggle('selected', isSelected);
      el.setAttribute('aria-pressed', String(isSelected));
    });
  });
  categoryStrip.querySelector('[data-pick="all"]')?.classList.add('selected');
  categoryStrip.querySelector('[data-pick="all"]')?.setAttribute('aria-pressed', 'true');
  document.addEventListener('click', e => {
    const filter = e.target.closest('[data-filter]');
    if (!filter) return;
    const selected = filter.dataset.filter;
    categoryStrip.querySelectorAll('[data-pick]').forEach(el => {
      const match = el.dataset.pick === selected;
      el.classList.toggle('selected', match);
      el.setAttribute('aria-pressed', String(match));
    });
  });

  const catalog = byId('catalogo');
  if (byId('categorias') && catalog) byId('categorias').after(catalog);

  function refreshCards() {
    const {cart,count} = cartData();
    for (const card of document.querySelectorAll('#featuredGrid .product-card, #catalogGrid .product-card')) {
      const addButton = card.querySelector('button[data-add]');
      const actionRow = card.querySelector('.card-actions');
      if (!addButton || !actionRow) continue;
      const id = addButton.dataset.add;
      if (!addButton.classList.contains('quick-add-ready')) {
        addButton.classList.add('quick-add-ready');
        addButton.textContent = '+ Adicionar';
        const stepper = document.createElement('div');
        stepper.className = 'card-quantity';
        stepper.innerHTML = '<button type="button" class="card-minus" aria-label="Diminuir quantidade">−</button><b aria-live="polite">0</b><button type="button" class="card-plus" aria-label="Aumentar quantidade">+</button>';
        stepper.querySelectorAll('button').forEach((button,index)=>{
          button.dataset.qty = id;
          button.dataset.step = index === 0 ? '-1' : '1';
        });
        actionRow.append(stepper);
      }
      const quantity = Number(cart[id]) || 0;
      addButton.hidden = quantity > 0;
      const stepper = actionRow.querySelector('.card-quantity');
      if (stepper) {
        stepper.hidden = quantity === 0;
        stepper.querySelector('b').textContent = quantity;
      }
    }
    quickBar.classList.toggle('is-visible', count > 0);
    document.body.classList.toggle('has-quick-order',count > 0);
    byId('quickCartCount').textContent = count;
    byId('quickCartTotal').textContent = totalText();
    const checkout = byId('checkoutBtn');
    if (checkout) checkout.textContent = 'Continuar • Dados do pedido →';
  }

  const checkoutLayer = document.createElement('section');
  checkoutLayer.id = 'checkoutLayer';
  checkoutLayer.className = 'checkout-layer';
  checkoutLayer.setAttribute('role','dialog');
  checkoutLayer.setAttribute('aria-modal','true');
  checkoutLayer.setAttribute('aria-labelledby','checkoutTitle');
  checkoutLayer.innerHTML = `
    <div class="checkout-backdrop" data-checkout-close></div>
    <div class="checkout-panel">
      <div class="checkout-top">
        <button type="button" class="checkout-back" id="checkoutBack" aria-label="Voltar para sacola">←</button>
        <div><div class="checkout-kicker">FINALIZE SEU PEDIDO</div><h2 id="checkoutTitle">Dados para o pedido</h2></div>
        <button type="button" class="checkout-dismiss" data-checkout-close aria-label="Fechar">✕</button>
      </div>
      <form id="quickCheckoutForm" class="checkout-content">
        <div class="checkout-intro"><span class="checkout-intro-icon">✓</span><span>Preencha seus dados, confira tudo e envie ao WhatsApp da loja. <strong>O pedido só é confirmado pela equipe.</strong></span></div>
        <div class="checkout-group">
          <h3>Como deseja receber?</h3>
          <div class="checkout-choices" role="group" aria-label="Tipo de pedido">
            <button type="button" data-delivery="entrega" aria-pressed="true">🛵 <span><b>Entrega</b><small>Consultar disponibilidade</small></span></button>
            <button type="button" data-delivery="retirada" aria-pressed="false">🏪 <span><b>Retirada</b><small>Combinar horário</small></span></button>
          </div>
          <p class="checkout-caveat" id="fulfillmentNotice">Taxa, área de entrega e prazo serão confirmados pela loja.</p>
        </div>
        <div class="checkout-group">
          <h3>Seus dados</h3>
          <div class="checkout-fields">
            <label class="checkout-field"><span>Nome *</span><input id="orderCustomer" name="nome" autocomplete="name" maxlength="80" placeholder="Como podemos chamar você?" required></label>
            <label class="checkout-field"><span>WhatsApp com DDD *</span><input id="orderPhone" name="telefone" inputmode="tel" autocomplete="tel" maxlength="19" placeholder="(54) 99999-9999" required></label>
          </div>
        </div>
        <div class="checkout-group" id="deliveryFields">
          <h3>Endereço para entrega</h3>
          <div class="checkout-fields">
            <label class="checkout-field checkout-field-wide"><span>Rua / Avenida *</span><input id="orderStreet" autocomplete="address-line1" maxlength="120" placeholder="Ex.: Rua das Flores" required></label>
            <label class="checkout-field"><span>Número *</span><input id="orderNumber" maxlength="20" placeholder="Ex.: 125" required></label>
            <label class="checkout-field"><span>Bairro *</span><input id="orderDistrict" autocomplete="address-level3" maxlength="70" placeholder="Ex.: Centro" required></label>
            <label class="checkout-field"><span>Complemento</span><input id="orderComplement" maxlength="100" placeholder="Apto, bloco, casa..."></label>
            <label class="checkout-field"><span>Referência</span><input id="orderReference" maxlength="100" placeholder="Perto de..."></label>
          </div>
        </div>
        <div class="checkout-group">
          <h3>Forma de pagamento preferida</h3>
          <div class="checkout-payment" role="group" aria-label="Pagamento a combinar com a loja">
            <button type="button" data-payment="pix" aria-pressed="true">PIX</button>
            <button type="button" data-payment="dinheiro" aria-pressed="false">Dinheiro</button>
            <button type="button" data-payment="cartao" aria-pressed="false">Cartão</button>
            <button type="button" data-payment="combinar" aria-pressed="false">Combinar</button>
          </div>
          <label class="checkout-field" id="changeField" hidden><span>Precisa de troco para quanto?</span><input id="orderChange" inputmode="decimal" maxlength="25" placeholder="Ex.: 100,00"></label>
          <p class="checkout-caveat">A forma de pagamento depende da confirmação do estabelecimento. Nenhuma cobrança é feita neste site.</p>
        </div>
        <div class="checkout-group">
          <label class="checkout-field"><span>Observações (opcional)</span><textarea id="orderNotes" rows="2" maxlength="400" placeholder="Ex.: preferência de sabor, informações para entrega..."></textarea></label>
        </div>
        <label class="checkout-save"><input id="rememberDetails" type="checkbox"> Guardar meus dados neste aparelho para a próxima compra</label>
        <div class="checkout-group checkout-review">
          <h3>Resumo do pedido <button type="button" id="editCartFromCheckout">Editar sacola</button></h3>
          <div id="checkoutOrderLines" class="checkout-order-lines"></div>
          <div class="checkout-total"><span>Subtotal estimado</span><strong id="checkoutGrandTotal"></strong></div>
          <p>Entrega, preços e disponibilidade ainda serão confirmados. Os itens são exemplos demonstrativos.</p>
        </div>
        <div class="checkout-footer">
          <div class="checkout-notification" id="checkoutStatus" role="status"></div>
          <button type="submit" class="checkout-submit" id="sendCheckoutOrder">Enviar pedido no WhatsApp <span aria-hidden="true">→</span></button>
          <button type="button" class="checkout-copy" id="copyCheckoutOrder">Copiar pedido</button>
          <small>O envio abre uma conversa no WhatsApp. Aguarde a confirmação da loja.</small>
        </div>
      </form>
    </div>`;
  document.body.append(checkoutLayer);
  const checkoutForm = byId('quickCheckoutForm');
  let deliveryMode = 'entrega', paymentMode = 'pix';
  let lastFocus = null;
  const fields = ['orderCustomer','orderPhone','orderStreet','orderNumber','orderDistrict','orderComplement','orderReference','orderChange','orderNotes'];
  function chooseDelivery(value) {
    deliveryMode = value;
    checkoutLayer.querySelectorAll('[data-delivery]').forEach(b=> b.setAttribute('aria-pressed',String(b.dataset.delivery===value)));
    const delivery = value === 'entrega';
    byId('deliveryFields').hidden = !delivery;
    ['orderStreet','orderNumber','orderDistrict'].forEach(id => byId(id).required=delivery);
    byId('fulfillmentNotice').textContent = delivery
      ? 'Taxa, área de entrega e prazo serão confirmados pela loja.'
      : 'O horário e o local de retirada serão combinados diretamente com a loja.';
  }
  function choosePayment(value) {
    paymentMode = value;
    checkoutLayer.querySelectorAll('[data-payment]').forEach(b=> b.setAttribute('aria-pressed',String(b.dataset.payment===value)));
    byId('changeField').hidden = value!=='dinheiro';
  }
  function showSummary() {
    const rows=actualItems();
    byId('checkoutOrderLines').replaceChildren();
    for(const item of rows) {
      const row=document.createElement('div');
      const label=document.createElement('span');label.textContent=`${item.count}× ${item.name}`;
      const price=document.createElement('b');price.textContent=item.price;
      row.append(label,price);byId('checkoutOrderLines').append(row);
    }
    byId('checkoutGrandTotal').textContent=totalText();
  }
  function getProfile() {
    const saved=safeJSON(PROFILE_KEY,{});
    byId('rememberDetails').checked=Boolean(saved.remember);
    for(const id of fields) byId(id).value=saved[id]||'';
    chooseDelivery(saved.mode==='retirada'?'retirada':'entrega');
    choosePayment(['pix','dinheiro','cartao','combinar'].includes(saved.payment)?saved.payment:'pix');
  }
  function persistProfile() {
    const data={mode:deliveryMode,payment:paymentMode};
    for(const id of fields) data[id]=byId(id).value.trim();
    try {if(byId('rememberDetails').checked){data.remember=true;localStorage.setItem(PROFILE_KEY,JSON.stringify(data));}else{localStorage.removeItem(PROFILE_KEY);}} catch {}
  }
  function openCheckout() {
    if(!cartData().count) return;
    lastFocus=document.activeElement;
    document.querySelector('#cartDrawer [data-close]')?.click();
    getProfile();
    showSummary();
    byId('checkoutStatus').textContent='';
    checkoutLayer.classList.add('open');
    document.body.style.overflow='hidden';
    byId('orderCustomer').focus({preventScroll:true});
  }
  function closeCheckout() {
    checkoutLayer.classList.remove('open');
    document.body.style.overflow='';
    lastFocus?.focus?.({preventScroll:true});
  }
  function editCart() {
    closeCheckout();
    byId('cartOpen')?.click();
  }
  function readStorePhone() {
    const store=safeJSON(STORE_KEY,{}).store||{};
    const phone=digits(store.phone);
    if(phone.length===10||phone.length===11) return '55'+phone;
    if(phone.startsWith('55') && (phone.length===12||phone.length===13)) return phone;
    return '';
  }
  function buildOrderMessage() {
    const rows=actualItems();
    const name=byId('orderCustomer').value.trim();
    const phone=byId('orderPhone').value.trim();
    const payLabel={pix:'PIX',dinheiro:'Dinheiro',cartao:'Cartão (verificar aceitação)',combinar:'Combinar com a loja'}[paymentMode];
    const lines=['🛒 *PEDIDO • MERCADINHO DO CENTRO*','','*DADOS DO CLIENTE*',`👤 ${name}`,`📱 ${phone}`,''];
    if(deliveryMode==='entrega') {
      lines.push('🛵 *Solicito entrega*',`📍 ${byId('orderStreet').value.trim()}, nº ${byId('orderNumber').value.trim()} — ${byId('orderDistrict').value.trim()}`);
      if(byId('orderComplement').value.trim()) lines.push(`Complemento: ${byId('orderComplement').value.trim()}`);
      if(byId('orderReference').value.trim()) lines.push(`Referência: ${byId('orderReference').value.trim()}`);
      lines.push('Taxa e prazo: a confirmar pela loja','');
    } else lines.push('🏪 *Solicito retirada na loja*','Horário: a combinar','');
    lines.push(`💳 *Pagamento pretendido:* ${payLabel}`);
    if(paymentMode==='dinheiro' && byId('orderChange').value.trim()) lines.push(`Troco para: ${byId('orderChange').value.trim()}`);
    lines.push('','*PRODUTOS*');
    rows.forEach(item=>lines.push(`• ${item.count}x ${item.name} — ${item.price} cada`));
    lines.push('',`*Subtotal estimado:* ${totalText()}`);
    if(byId('orderNotes').value.trim()) lines.push('',`*Observações:* ${byId('orderNotes').value.trim()}`);
    lines.push('','Por favor, confirmem itens disponíveis, valor final, entrega/retirada e forma de pagamento.','*Aguardo a confirmação da loja.*');
    return lines.join('\n');
  }
  function validateOrder() {
    const phone = digits(byId('orderPhone').value);
    if(!(phone.length===10 || phone.length===11 || (phone.startsWith('55') && [12,13].includes(phone.length)))) {
      byId('orderPhone').setCustomValidity('Informe um celular ou telefone com DDD.');
    } else byId('orderPhone').setCustomValidity('');
    if(!checkoutForm.reportValidity()) return false;
    if(!cartData().count) {byId('checkoutStatus').textContent='A sacola está vazia. Adicione produtos para continuar.';return false;}
    return true;
  }
  function showStatus(text) {byId('checkoutStatus').textContent=text;}
  async function copyOrder() {
    if(!validateOrder()) return;
    persistProfile();
    const msg=buildOrderMessage();
    try {
      await navigator.clipboard.writeText(msg);
      showStatus('✓ Pedido copiado! Cole na conversa da loja.');
    } catch {
      const temp=document.createElement('textarea');
      temp.value=msg;temp.style.position='fixed';temp.style.opacity='0';document.body.append(temp);temp.select();
      try {document.execCommand('copy');showStatus('✓ Pedido copiado! Cole na conversa da loja.');}
      catch {showStatus('Não foi possível copiar automaticamente.');}
      temp.remove();
    }
  }
  checkoutForm.addEventListener('submit',e=>{
    e.preventDefault();
    if(!validateOrder()) return;
    persistProfile();
    const phone=readStorePhone();
    if(!phone) {
      showStatus('O WhatsApp da loja não está configurado neste protótipo. Use “Copiar pedido” ou configure o número no editor demo.');
      return;
    }
    window.open(`https://wa.me/${phone}?text=${encodeURIComponent(buildOrderMessage())}`,'_blank','noopener,noreferrer');
    showStatus('WhatsApp aberto. Envie a mensagem e aguarde a confirmação da loja.');
  });
  checkoutLayer.addEventListener('click',e=>{
    const target=e.target.closest('[data-checkout-close],[data-delivery],[data-payment],#checkoutBack,#editCartFromCheckout,#copyCheckoutOrder');
    if(!target) return;
    if(target.matches('[data-checkout-close]')) closeCheckout();
    if(target.matches('[data-delivery]')) chooseDelivery(target.dataset.delivery);
    if(target.matches('[data-payment]')) choosePayment(target.dataset.payment);
    if(target.id==='checkoutBack'||target.id==='editCartFromCheckout') editCart();
    if(target.id==='copyCheckoutOrder') copyOrder();
  });
  byId('orderPhone').addEventListener('input',()=>byId('orderPhone').setCustomValidity(''));
  document.addEventListener('click', e=>{
    if(e.target.closest('#checkoutBtn')) {
      e.preventDefault();
      e.stopImmediatePropagation();
      openCheckout();
    }
  }, true);
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&checkoutLayer.classList.contains('open')){e.stopImmediatePropagation();closeCheckout();}},true);
  document.addEventListener('click',e=>{const image=e.target.closest?.('.product-card .product-art');if(image)image.closest('.product-card')?.querySelector('[data-detail]')?.click();});
  const cardObserver=new MutationObserver(()=>refreshCards());
  ['featuredGrid','catalogGrid'].forEach(id=>cardObserver.observe(byId(id),{childList:true}));
  const countObserver=new MutationObserver(()=>refreshCards());
  countObserver.observe(byId('cartCount'),{childList:true,characterData:true,subtree:true});
  refreshCards();
})();