# Mercadinho do Centro — Catálogo online (protótipo)

Protótipo estático, responsivo e navegável, desenvolvido a partir da logo fornecida pelo cliente.

## Como abrir

1. Abra `index.html` em um navegador ou publique a pasta inteira na Vercel (projeto estático, sem build).
2. Na primeira visita, confirme a faixa etária para visualizar o catálogo com bebidas alcoólicas.
3. Use a busca, filtros, vitrines, carrinho e pedido pelo WhatsApp.
4. No rodapé, clique em **Editar catálogo (demo)** para adicionar ou alterar produtos, preços ilustrativos, fotos, disponibilidade e dados da loja.
5. Em **Dados da loja**, configure o WhatsApp da loja (com DDD) para habilitar o envio do carrinho como mensagem.
6. Em **Backup e importação**, exporte e importe um arquivo JSON com os produtos e dados da loja.

## Importante — limitações do esboço

- **Os 34 produtos, imagens ilustradas, valores, composição de combos e demais informações são todos exemplos fictícios.** Não representam o estoque, os preços nem os serviços reais do estabelecimento.
- As alterações feitas no painel demo são salvas **apenas no `localStorage` do navegador atual**. Outros clientes não verão essas alterações. Este painel **não possui autenticação e não é um administrador seguro para produção**.
- O carrinho monta uma **mensagem de pedido para o WhatsApp**, mas não cria pedidos no servidor, não cobra pagamentos nem reserva estoque. É necessário cadastrar o número da loja na aba Dados da loja.
- A confirmação 18+ é um recurso **visual demonstrativo**, não substitui verificação de idade, procedimentos de entrega e requisitos legais aplicáveis.
- Antes de publicar como loja real: integrar banco de dados (por exemplo Supabase), autenticação de administradores, políticas de acesso/RLS, armazenamento de fotos, controle de estoque, preços reais, gerenciamento de pedidos, confirmação de entrega/retirada e validações apropriadas.
- Não inclua credenciais `service_role` ou outras chaves secretas no frontend.

## Estrutura

- `index.html`: aplicativo completo (HTML, CSS, JavaScript, animações e editor demo).
- `assets/icone-mercadinho.svg`: ícone vetorial demonstrativo inspirado na identidade dourada enviada.
- `assets/logo-original.svg`: adaptação vetorial demonstrativa da logo; substitua por uma versão exportada da arte original para fidelidade exata.

## Publicação (Vercel)

Crie um repositório, envie os arquivos deste diretório e importe o repositório na Vercel. Framework: **Other**. Build command: **vazio**. Output directory: **vazio** ou `.` conforme a interface. Para alterações da loja refletirem para todos os visitantes, é necessário substituir o salvamento local por um backend.