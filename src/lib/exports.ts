export function exportOrdersToCSV(orders: any[], filename: string = 'pedidos.csv'): void {
  if (!orders || orders.length === 0) {
    return;
  }

  const headers = [
    'Número do Pedido',
    'Data',
    'Cliente',
    'Telefone',
    'Email',
    'Subtotal',
    'Frete',
    'Desconto',
    'Total',
    'Status',
    'Forma de Entrega',
    'Endereço',
    'Cupom',
  ];

  const rows = orders.map(order => [
    order.order_number,
    new Date(order.created_at).toLocaleString('pt-BR'),
    order.customer_name,
    order.customer_phone,
    order.customer_email || '-',
    `R$ ${order.subtotal.toFixed(2)}`,
    `R$ ${order.shipping_fee.toFixed(2)}`,
    `R$ ${order.discount_amount.toFixed(2)}`,
    `R$ ${order.total_amount.toFixed(2)}`,
    getStatusText(order.status),
    order.delivery_option === 'delivery' ? 'Entrega' : 'Retirada',
    order.delivery_address || '-',
    order.coupon_code || '-',
  ]);

  const csvContent = [
    headers.join(','),
    ...rows.map(row => row.map(cell => `"${cell}"`).join(',')),
  ].join('\n');

  const blob = new Blob(['\ufeff' + csvContent], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  const url = URL.createObjectURL(blob);
  
  link.setAttribute('href', url);
  link.setAttribute('download', filename);
  link.style.visibility = 'hidden';
  
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export function exportProductsToCSV(products: any[], filename: string = 'produtos.csv'): void {
  if (!products || products.length === 0) {
    return;
  }

  const headers = [
    'Nome',
    'Categoria',
    'Preço Atual',
    'Preço Original',
    'Estoque',
    'Status',
    'Destaque',
    'Gênero',
    'Data de Criação',
  ];

  const rows = products.map(product => [
    product.name,
    product.product_categories?.name || '-',
    `R$ ${product.current_price.toFixed(2)}`,
    product.original_price ? `R$ ${product.original_price.toFixed(2)}` : '-',
    product.stock_quantity !== null ? product.stock_quantity.toString() : 'Ilimitado',
    product.is_active ? 'Ativo' : 'Inativo',
    product.is_featured ? 'Sim' : 'Não',
    getGenderText(product.gender),
    new Date(product.created_at).toLocaleString('pt-BR'),
  ]);

  const csvContent = [
    headers.join(','),
    ...rows.map(row => row.map(cell => `"${cell}"`).join(',')),
  ].join('\n');

  const blob = new Blob(['\ufeff' + csvContent], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  const url = URL.createObjectURL(blob);
  
  link.setAttribute('href', url);
  link.setAttribute('download', filename);
  link.style.visibility = 'hidden';
  
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

function getStatusText(status: string): string {
  const statusMap: Record<string, string> = {
    pending: 'Pendente',
    converted: 'Convertido',
    cancelled: 'Cancelado',
  };
  return statusMap[status] || status;
}

function getGenderText(gender: string): string {
  const genderMap: Record<string, string> = {
    male: 'Masculino',
    female: 'Feminino',
    unisex: 'Unissex',
  };
  return genderMap[gender] || gender;
}
