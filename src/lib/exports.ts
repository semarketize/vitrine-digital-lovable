import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

// ============= PDF EXPORTS =============

export function exportOrdersToPDF(orders: any[], filename: string = 'pedidos.pdf', storeName?: string): void {
  if (!orders || orders.length === 0) {
    return;
  }

  const doc = new jsPDF();
  
  // Header
  doc.setFontSize(18);
  doc.setFont('helvetica', 'bold');
  doc.text(storeName ? `Relatório de Pedidos - ${storeName}` : 'Relatório de Pedidos', 14, 20);
  
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.text(`Gerado em: ${new Date().toLocaleString('pt-BR')}`, 14, 28);
  doc.text(`Total de pedidos: ${orders.length}`, 14, 34);

  const tableData = orders.map(order => [
    order.order_number,
    new Date(order.created_at).toLocaleDateString('pt-BR'),
    order.customer_name,
    order.customer_phone,
    formatCurrency(order.total_amount),
    getStatusText(order.status),
    order.delivery_option === 'delivery' ? 'Entrega' : 'Retirada',
  ]);

  autoTable(doc, {
    startY: 42,
    head: [['Pedido', 'Data', 'Cliente', 'Telefone', 'Total', 'Status', 'Entrega']],
    body: tableData,
    styles: { fontSize: 8, cellPadding: 2 },
    headStyles: { fillColor: [59, 130, 246], textColor: 255, fontStyle: 'bold' },
    alternateRowStyles: { fillColor: [245, 247, 250] },
    columnStyles: {
      0: { cellWidth: 22 },
      1: { cellWidth: 22 },
      2: { cellWidth: 35 },
      3: { cellWidth: 28 },
      4: { cellWidth: 25, halign: 'right' },
      5: { cellWidth: 22 },
      6: { cellWidth: 20 },
    },
  });

  // Summary
  const totalRevenue = orders.filter(o => o.status === 'converted').reduce((sum, o) => sum + Number(o.total_amount), 0);
  const pendingOrders = orders.filter(o => o.status === 'pending').length;
  const convertedOrders = orders.filter(o => o.status === 'converted').length;
  
  const finalY = (doc as any).lastAutoTable?.finalY || 50;
  
  doc.setFontSize(10);
  doc.setFont('helvetica', 'bold');
  doc.text('Resumo:', 14, finalY + 12);
  doc.setFont('helvetica', 'normal');
  doc.text(`Receita Total (convertidos): ${formatCurrency(totalRevenue)}`, 14, finalY + 20);
  doc.text(`Pedidos Convertidos: ${convertedOrders}`, 14, finalY + 26);
  doc.text(`Pedidos Pendentes: ${pendingOrders}`, 14, finalY + 32);

  doc.save(filename);
}

export function exportProductsToPDF(products: any[], filename: string = 'produtos.pdf', storeName?: string): void {
  if (!products || products.length === 0) {
    return;
  }

  const doc = new jsPDF();
  
  // Header
  doc.setFontSize(18);
  doc.setFont('helvetica', 'bold');
  doc.text(storeName ? `Catálogo de Produtos - ${storeName}` : 'Catálogo de Produtos', 14, 20);
  
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.text(`Gerado em: ${new Date().toLocaleString('pt-BR')}`, 14, 28);
  doc.text(`Total de produtos: ${products.length}`, 14, 34);

  const tableData = products.map(product => [
    product.name,
    product.product_categories?.name || '-',
    formatCurrency(product.current_price),
    product.original_price ? formatCurrency(product.original_price) : '-',
    product.stock_quantity !== null ? product.stock_quantity.toString() : '∞',
    product.is_active ? 'Ativo' : 'Inativo',
  ]);

  autoTable(doc, {
    startY: 42,
    head: [['Nome', 'Categoria', 'Preço', 'Preço Original', 'Estoque', 'Status']],
    body: tableData,
    styles: { fontSize: 8, cellPadding: 2 },
    headStyles: { fillColor: [59, 130, 246], textColor: 255, fontStyle: 'bold' },
    alternateRowStyles: { fillColor: [245, 247, 250] },
    columnStyles: {
      0: { cellWidth: 50 },
      1: { cellWidth: 30 },
      2: { cellWidth: 25, halign: 'right' },
      3: { cellWidth: 25, halign: 'right' },
      4: { cellWidth: 20, halign: 'center' },
      5: { cellWidth: 20 },
    },
  });

  // Summary
  const activeProducts = products.filter(p => p.is_active).length;
  const featuredProducts = products.filter(p => p.is_featured).length;
  const lowStockProducts = products.filter(p => p.stock_quantity !== null && p.stock_quantity <= (p.low_stock_threshold || 5)).length;
  
  const finalY = (doc as any).lastAutoTable?.finalY || 50;
  
  doc.setFontSize(10);
  doc.setFont('helvetica', 'bold');
  doc.text('Resumo:', 14, finalY + 12);
  doc.setFont('helvetica', 'normal');
  doc.text(`Produtos Ativos: ${activeProducts}`, 14, finalY + 20);
  doc.text(`Produtos em Destaque: ${featuredProducts}`, 14, finalY + 26);
  doc.text(`Produtos com Estoque Baixo: ${lowStockProducts}`, 14, finalY + 32);

  doc.save(filename);
}

export function exportReportToPDF(
  data: any[],
  columns: { header: string; key: string; format?: (value: any) => string }[],
  title: string,
  filename: string = 'relatorio.pdf'
): void {
  if (!data || data.length === 0) {
    return;
  }

  const doc = new jsPDF();
  
  // Header
  doc.setFontSize(18);
  doc.setFont('helvetica', 'bold');
  doc.text(title, 14, 20);
  
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.text(`Gerado em: ${new Date().toLocaleString('pt-BR')}`, 14, 28);
  doc.text(`Total de registros: ${data.length}`, 14, 34);

  const tableData = data.map(item => 
    columns.map(col => col.format ? col.format(item[col.key]) : String(item[col.key] ?? '-'))
  );

  autoTable(doc, {
    startY: 42,
    head: [columns.map(col => col.header)],
    body: tableData,
    styles: { fontSize: 8, cellPadding: 2 },
    headStyles: { fillColor: [59, 130, 246], textColor: 255, fontStyle: 'bold' },
    alternateRowStyles: { fillColor: [245, 247, 250] },
  });

  doc.save(filename);
}

export function exportCitiesToPDF(cities: any[], filename: string = 'cidades.pdf'): void {
  if (!cities || cities.length === 0) {
    return;
  }

  const doc = new jsPDF();
  
  // Header
  doc.setFontSize(18);
  doc.setFont('helvetica', 'bold');
  doc.text('Cidades do Marketplace', 14, 20);
  
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.text(`Gerado em: ${new Date().toLocaleString('pt-BR')}`, 14, 28);
  doc.text(`Total de cidades: ${cities.length}`, 14, 34);

  const tableData = cities.map(city => [
    city.name,
    city.state || '-',
    city.stores_count?.toString() || '0',
    city.is_active ? 'Ativa' : 'Inativa',
  ]);

  autoTable(doc, {
    startY: 42,
    head: [['Cidade', 'Estado', 'Lojas', 'Status']],
    body: tableData,
    styles: { fontSize: 9, cellPadding: 3 },
    headStyles: { fillColor: [59, 130, 246], textColor: 255, fontStyle: 'bold' },
    alternateRowStyles: { fillColor: [245, 247, 250] },
    columnStyles: {
      0: { cellWidth: 60 },
      1: { cellWidth: 40 },
      2: { cellWidth: 30, halign: 'center' },
      3: { cellWidth: 30 },
    },
  });

  // Summary
  const activeCities = cities.filter(c => c.is_active).length;
  const totalStores = cities.reduce((sum, c) => sum + (c.stores_count || 0), 0);
  
  const finalY = (doc as any).lastAutoTable?.finalY || 50;
  
  doc.setFontSize(10);
  doc.setFont('helvetica', 'bold');
  doc.text('Resumo:', 14, finalY + 12);
  doc.setFont('helvetica', 'normal');
  doc.text(`Cidades Ativas: ${activeCities}`, 14, finalY + 20);
  doc.text(`Total de Lojas: ${totalStores}`, 14, finalY + 26);

  doc.save(filename);
}

// ============= CSV EXPORTS (mantidos para compatibilidade) =============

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
    `R$ ${Number(order.subtotal).toFixed(2)}`,
    `R$ ${Number(order.shipping_fee || 0).toFixed(2)}`,
    `R$ ${Number(order.discount_amount || 0).toFixed(2)}`,
    `R$ ${Number(order.total_amount).toFixed(2)}`,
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
    `R$ ${Number(product.current_price).toFixed(2)}`,
    product.original_price ? `R$ ${Number(product.original_price).toFixed(2)}` : '-',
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

// ============= HELPERS =============

function formatCurrency(value: number): string {
  return Number(value).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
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
