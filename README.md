# Mercadinho do Centro — Catálogo online (protótipo)

Protótipo estático, responsivo e navegável, desenvolvido a partir da logo fornecida pelo cliente.

## Como abrir

1. Abra `index.html` em um navegador ou publique a pasta inteira na Vercel (projeto estático, sem build).
2. Na primeira visita, confirme a faixa etária para visualizar o catálogo com bebidas alcoólicas.
3. No celular, navegue pelas categorias horizontais, toque no produto e use **+ Adicionar** ou **− / +** para mudar quantidades sem abrir o carrinho.
4. A barra fixa **Ver sacola** aparece quando houver produtos. Abra a sacola, revise os itens e toque em **Continuar • Dados do pedido**.
5. Escolha entrega ou retirada, informe nome e telefone, endereço (se entrega), preferência de pagamento e observações.
6. Clique em **Enviar pedido no WhatsApp**. A equipe ainda precisa confirmar estoque, preço final, entrega, prazo e pagamento.
7. No rodapé, clique em **Editar catálogo (demo)** para adicionar ou alterar produtos, preços ilustrativos, fotos, disponibilidade e dados da loja.
8. Em **Dados da loja**, configure o WhatsApp da loja (com DDD) para habilitar o envio do carrinho como mensagem.
9. Em **Backup e importação**, exporte e importe um arquivo JSON com os produtos e dados da loja.

## Experiência atual (celular e desktop)

- Vitrine com **Jack Daniel's** a partir da fotografia enviada pelo cliente, recortada para remover o fundo quadriculado, com gelo, condensação e efeitos suaves de vapor frio criados em CSS (respeitando `prefers-reduced-motion`).
- Home compacta no celular: busca e categorias logo acima da vitrine, banner de destaque menor para mostrar os produtos mais cedo.
- Catálogo mobile em **lista estilo delivery**, com foto do produto à direita, nome, descrição, preço e botão grande **+ Adicionar**.
- Depois de adicionar, use **− / +** no próprio cartão e uma **sacola fixa** na base da tela.
- Finalização de pedido com entrega ou retirada, nome/WhatsApp, endereço quando necessário, meio de pagamento preferido, observações e envio do texto pelo WhatsApp da loja.
- É uma experiência de **pedido demonstrativo**: estoque, taxas, preços finais e entrega são confirmados pela equipe; o checkout não cobra diretamente.

## Importante — limitações do esboço

- **Os 34 produtos, imagens ilustradas, valores, composição de combos e demais informações são todos exemplos fictícios.** Não representam o estoque, os preços nem os serviços reais do estabelecimento.
- As alterações feitas no painel demo são salvas **apenas no `localStorage` do navegador atual**. Outros clientes não verão essas alterações. Este painel **não possui autenticação e não é um administrador seguro para produção**.
- O carrinho e o checkout montam uma **mensagem estruturada de pedido para o WhatsApp**, mas não criam pedidos no servidor, não cobram pagamentos nem reservam estoque. É necessário cadastrar o número da loja na aba Dados da loja. Sem número, o cliente ainda pode copiar o texto do pedido.
- Entrega, retirada e meios de pagamento são **preferências sujeitas à confirmação pela loja**. Nenhuma taxa de entrega é inventada. O pedido é uma solicitação, não uma compra confirmada.
- O cliente pode **optar** por guardar nome, telefone e endereço somente no próprio navegador. O checkout não envia estes dados a serviços externos, exceto quando o cliente opta por abrir o WhatsApp com a mensagem de pedido.
- A confirmação 18+ é um recurso **visual demonstrativo**, não substitui verificação de idade, procedimentos de entrega e requisitos legais aplicáveis.
- Antes de publicar como loja real: integrar banco de dados (por exemplo Supabase), autenticação de administradores, políticas de acesso/RLS, armazenamento de fotos, controle de estoque, preços reais, gerenciamento de pedidos, confirmação de entrega/retirada e validações apropriadas.
- Não inclua credenciais `service_role` ou outras chaves secretas no frontend.

## Estrutura

- `index.html`: aplicativo principal (HTML, CSS, JavaScript, animações e editor demo).
- `assets/pedido-rapido.js`: controles de quantidades no catálogo, barra de sacola, formulário de finalização e geração de mensagem para WhatsApp.
- `assets/pedido-rapido.css`: interface responsiva de compra rápida, categorias e finalização.
- `assets/icone-mercadinho.svg`: ícone vetorial demonstrativo inspirado na identidade dourada enviada.
- `assets/logo-original.svg`: adaptação vetorial demonstrativa da logo; substitua por uma versão exportada da arte original para fidelidade exata.
- `assets/jack-daniels-recortado.svg`: foto de referência enviada pelo cliente, com o fundo removido e imagem otimizada embutida; usada na vitrine principal.

## Publicação (Vercel)

Crie um repositório, envie os arquivos deste diretório e importe o repositório na Vercel. Framework: **Other**. Build command: **vazio**. Output directory: **vazio** ou `.` conforme a interface. Para alterações da loja refletirem para todos os visitantes, é necessário substituir o salvamento local por um backend.