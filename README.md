# Mercadinho do Centro — catálogo mobile premium

Site refeito do zero a partir da referência de três telas enviada pelo cliente: **Início → Produto → Sua sacola**. Identidade escura com ouro, whisky gelado em destaque, categorias em grade e compra com poucos toques.

## Rodar e publicar

Abra `index.html` no navegador ou importe **este repositório** na Vercel como projeto estático (Framework: Other; nenhum comando de build). Os arquivos principais são `index.html`, `assets/loja.css` e `assets/loja.js`.

## Experiência de compra

- Home com identidade da loja, destaque “Whisky Premium”, categorias e vitrines de produtos.
- Cards com preço e controles de quantidade **+ / −**, favoritos locais, filtro por categoria e busca.
- Detalhe do produto em tela inteira, imagem em destaque, seleção de quantidade e recomendações.
- Sacola em tela inteira com itens, quantidades, subtotal estimado, entrega/retirada e pagamento preferido (PIX, dinheiro e cartão).
- Finalização em **duas etapas**: primeiro a sacola, depois dados do cliente e endereço, evitando um formulário longo na primeira tela.
- Solicitação enviada pelo WhatsApp, com mensagem organizada. Caso o número da loja não esteja configurado, o cliente pode **copiar a mensagem**.
- Produtos alcoólicos exigem confirmação visual de maioridade antes de serem adicionados.

## Configuração da loja e dos produtos

Abra o menu e toque em **Editar catálogo (demo)**, ou use o botão no rodapé. Ali é possível ajustar os produtos, preços, categorias, fotos, disponibilidade, itens em destaque e número de WhatsApp. Também há backup e importação JSON.

**Atenção:** o editor atual é **somente demonstrativo e local**; alterações feitas em um navegador **não são compartilhadas** com outros aparelhos ou clientes. Portanto, configurar o WhatsApp nesse editor não configura o número para outros visitantes. Antes de vender de verdade, o telefone e catálogo reais precisam ser publicados centralmente via banco de dados/administrador seguro, ou o telefone público precisa ser definido no código.

## O que é demonstração e o que não é

- Os produtos, fotos, valores, estoque e combos iniciais são **exemplos**, não dados confirmados da loja. Confirme o uso autorizado das imagens de produtos de terceiros antes de publicar comercialmente e substitua por fotos oficiais/próprias.
- Sem Supabase/back-end, **não existe pedido salvo, aprovação automática, gerenciamento de entregadores, pagamentos online, cupons válidos ou sincronização de estoque**.
- A taxa e o prazo de entrega aparecem como **“A confirmar”** — não há valores ou promessas inventadas.
- A escolha de PIX, dinheiro ou cartão apenas informa a **preferência do cliente**; o site não processa pagamentos.
- A confirmação 18+ na interface não substitui o cumprimento da legislação e as verificações na entrega/retirada.
- O nome/telefone/endereço só são armazenados no aparelho se o usuário marcar **Lembrar meus dados**.

## Para produção

Conectar **Supabase** com produtos, imagens, usuários administradores autenticados, políticas RLS, pedidos e endereço, com isolamento de dados. Depois, fornecer a forma correta de cobrança e operação comercial conforme a loja. Nunca colocar chave secret/service-role no frontend.
