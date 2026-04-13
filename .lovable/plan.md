

## Adicionar impressão de pedidos (térmica e normal)

### Contexto
O sistema já tem um componente `SaleReceipt` no PDV que imprime recibos em formato térmico (280px, monospace). Porém, o `OrderDetailsDialog` (onde se visualizam pedidos no pipeline/lista) não tem opção de imprimir. A funcionalidade precisa estar disponível em todos os pedidos, não apenas nas vendas do PDV.

### Alterações

| Arquivo | O que muda |
|---------|-----------|
| `src/components/admin/OrderPrintReceipt.tsx` | **Novo componente** reutilizável que recebe dados de um pedido e gera impressão em dois formatos: **térmica** (80mm, monospace, compacto) e **normal** (A4, com logo e layout completo). O usuário escolhe o formato antes de imprimir |
| `src/components/admin/OrderDetailsDialog.tsx` | Adicionar botão "Imprimir Pedido" (ícone Printer) ao lado do botão WhatsApp na seção do cliente, e também no rodapé. Abre o componente de impressão |
| `src/components/admin/sales-pipeline/PipelineCard.tsx` | Adicionar ícone de impressora ao lado do botão WhatsApp no card do pipeline, para impressão rápida |

### Detalhes do componente `OrderPrintReceipt`

- Dialog com duas opções: "Impressora Térmica (80mm)" e "Impressora Normal (A4)"
- **Modo térmico**: Layout estreito (280px), fonte monospace, estilo cupom fiscal — reutiliza o padrão visual do `SaleReceipt` já existente
- **Modo A4**: Layout completo com nome da loja, dados do cliente, tabela de itens, totais, forma de pagamento, data
- Ambos usam `window.open()` + `window.print()` para enviar à impressora do navegador
- Recebe os dados do pedido (order) como prop, sem precisar de fetch adicional

### Fluxo
1. Usuário clica no ícone de impressora (no card do pipeline ou no dialog de detalhes)
2. Abre modal com preview e opção de formato (térmica/normal)
3. Clica "Imprimir" → abre janela de impressão do navegador
4. Compatível com qualquer impressora conectada ao computador (térmica USB, rede, ou normal)

