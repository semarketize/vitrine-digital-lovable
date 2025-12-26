# Vitrine Digital 🛍️

> Plataforma completa de marketplace e lojas virtuais com painel administrativo, área do cliente e Progressive Web App (PWA).

![React](https://img.shields.io/badge/React-18.3-61DAFB?logo=react)
![TypeScript](https://img.shields.io/badge/TypeScript-5.0-3178C6?logo=typescript)
![Tailwind CSS](https://img.shields.io/badge/Tailwind-3.4-06B6D4?logo=tailwindcss)
![Supabase](https://img.shields.io/badge/Supabase-Cloud-3FCF8E?logo=supabase)
![PWA](https://img.shields.io/badge/PWA-Ready-5A0FC8?logo=pwa)

---

## 📋 Índice

- [Visão Geral](#-visão-geral)
- [Funcionalidades](#-funcionalidades)
- [Stack Tecnológico](#-stack-tecnológico)
- [Arquitetura do Projeto](#-arquitetura-do-projeto)
- [Banco de Dados](#-banco-de-dados)
- [Edge Functions](#-edge-functions)
- [PWA](#-progressive-web-app-pwa)
- [Rotas da Aplicação](#-rotas-da-aplicação)
- [Segurança](#-segurança)
- [Instalação](#-instalação)
- [Deploy](#-deploy)
- [Contribuição](#-contribuição)
- [Licença](#-licença)

---

## 🎯 Visão Geral

**Vitrine Digital** é uma plataforma multi-tenant de marketplace que permite:

- **Lojistas** criarem e gerenciarem suas próprias lojas virtuais
- **Clientes** descobrirem lojas e produtos por cidade, categoria ou busca
- **SuperAdmins** administrarem todo o ecossistema do marketplace

### Níveis de Acesso

| Nível | Descrição | Acesso |
|-------|-----------|--------|
| 🔑 **SuperAdmin** | Administrador da plataforma | `/superadmin/*` |
| 👨‍💼 **Lojista** | Dono de loja | `/admin/*` |
| 👤 **Cliente** | Consumidor final | `/minha-conta`, lojas públicas |
| 🌐 **Visitante** | Usuário não autenticado | Marketplace e lojas públicas |

---

## ✨ Funcionalidades

### 🏪 Marketplace

- **Busca geolocalizada** por cidade com autodetecção
- **Categorias e subcategorias** hierárquicas com ícones
- **Lojas em destaque** com agendamento por período
- **Banners promocionais** com segmentação geográfica
- **Cupons do marketplace** visíveis para todos
- **Filtros** por segmento, avaliação e novidades
- **Seções dinâmicas**: Novas lojas, Promoções, Produtos recentes

### 👨‍💼 Painel do Lojista (Admin)

#### Dashboard
- Métricas em tempo real (vendas, pedidos, conversão)
- Gráficos de vendas por período
- Top produtos e categorias
- Alertas de estoque baixo
- Pipeline de vendas (Kanban)

#### Gestão de Produtos
- CRUD completo com múltiplas imagens
- **Variantes** (tamanho, cor, etc.) com estoque individual
- Categorias hierárquicas (até 3 níveis)
- Preços promocionais com badge automático
- Produtos em destaque
- Quantidade mínima por pedido

#### Gestão de Pedidos
- Visualização em lista e Kanban
- Status: Pendente → Confirmado → Preparando → Enviado → Entregue
- Notas internas por pedido
- Exportação para CSV
- Carrinhos abandonados com recuperação

#### Cupons de Desconto
- Tipos: Percentual ou Valor fixo
- Limites de uso e valor mínimo
- Período de validade
- Desconto máximo configurável

#### Configurações de Entrega
- **Zonas de entrega** por faixa de distância (km)
- **Taxas por cidade** específicas
- Frete grátis a partir de valor
- Opção de retirada na loja

#### Avaliações
- Reviews de produtos e da loja
- Moderação e respostas
- Média de avaliação automática

#### Configurações da Loja
- Logo e banners personalizados
- Cores primária e secundária
- Horário de funcionamento
- Políticas (devolução, privacidade, frete)
- Integração Google Tag Manager e Facebook Pixel
- WhatsApp para pedidos

### 🔑 SuperAdmin

- **Gestão de Lojas**: Visualizar, bloquear/desbloquear lojas
- **Categorias do Marketplace**: Hierarquia com ícones e cores
- **Banners de Marketing**: Segmentação por estado/cidade
- **Popups Globais**: Promoções com frequência configurável
- **Lojas em Destaque**: Agendamento e ordenação
- **Notificações**: Avisos para lojistas e clientes
- **Usuários**: Gestão de roles e permissões
- **Logs de Auditoria**: Rastreamento de ações administrativas
- **Relatórios Globais**: Métricas do marketplace

### 👤 Área do Cliente

- **Perfil**: Dados pessoais e preferências
- **Pedidos**: Histórico completo com status
- **Endereços**: Múltiplos endereços salvos
- **Avaliações**: Reviews feitas pelo cliente

### 📱 PWA (Progressive Web App)

- **Instalação** no dispositivo (Android, iOS, Desktop)
- **Cache offline** inteligente com Workbox
- **Indicador de conexão** quando offline
- **Atualização automática** com notificação

---

## 🚀 Stack Tecnológico

### Frontend

| Tecnologia | Versão | Uso |
|------------|--------|-----|
| React | 18.3 | Framework UI |
| TypeScript | 5.0+ | Tipagem estática |
| Vite | 5.0+ | Build tool |
| Tailwind CSS | 3.4 | Estilização |
| Shadcn/ui | - | Componentes UI |
| Radix UI | - | Primitivos acessíveis |
| Framer Motion | 12.x | Animações |
| React Query | 5.x | Cache e estado servidor |
| React Router | 6.x | Roteamento |
| React Hook Form | 7.x | Formulários |
| Zod | 3.x | Validação |
| Recharts | 2.x | Gráficos |

### Backend (Lovable Cloud / Supabase)

| Serviço | Uso |
|---------|-----|
| PostgreSQL | Banco de dados relacional |
| Supabase Auth | Autenticação (email/senha) |
| Supabase Storage | Armazenamento de imagens |
| Edge Functions | Lógica serverless (Deno) |
| Row Level Security | Segurança em nível de linha |
| Realtime | Atualizações em tempo real |

### PWA

| Tecnologia | Uso |
|------------|-----|
| vite-plugin-pwa | Geração de Service Worker |
| Workbox | Estratégias de cache |
| Web App Manifest | Metadados do app |

---

## 📁 Arquitetura do Projeto

```
vitrine-digital/
├── public/
│   ├── favicon.png
│   ├── pwa-192x192.png
│   ├── pwa-512x512.png
│   ├── pwa-maskable-512x512.png
│   ├── robots.txt
│   └── sitemap.xml
├── src/
│   ├── assets/              # Imagens e recursos estáticos
│   ├── components/
│   │   ├── admin/           # Componentes do painel admin
│   │   │   ├── abandoned-carts/
│   │   │   ├── sales-pipeline/
│   │   │   └── settings/
│   │   ├── customer/        # Área do cliente
│   │   ├── marketing/       # Popups, notificações
│   │   ├── marketplace/     # Componentes do marketplace
│   │   │   └── business/    # Página da loja no marketplace
│   │   ├── pwa/             # InstallPrompt, UpdatePrompt, OfflineIndicator
│   │   ├── shared/          # Componentes compartilhados
│   │   ├── store/           # Vitrine da loja
│   │   ├── superadmin/      # Painel SuperAdmin
│   │   │   └── marketplace/
│   │   └── ui/              # Design System (Shadcn)
│   ├── contexts/
│   │   ├── CartContext.tsx
│   │   ├── MarketplaceAuthContext.tsx
│   │   └── MarketplaceContext.tsx
│   ├── hooks/
│   │   ├── use-mobile.tsx
│   │   ├── use-product-variants.ts
│   │   ├── useCustomerAddresses.ts
│   │   ├── useCustomerAuth.ts
│   │   ├── useCustomerOrders.ts
│   │   ├── useOnboardingProgress.ts
│   │   ├── useUnifiedAuth.ts
│   │   └── useUserZipCode.ts
│   ├── integrations/
│   │   └── supabase/
│   │       ├── client.ts    # Cliente Supabase (auto-gerado)
│   │       └── types.ts     # Tipos do banco (auto-gerado)
│   ├── lib/
│   │   ├── cookies.ts
│   │   ├── coupons.ts
│   │   ├── exports.ts
│   │   ├── geolocation.ts
│   │   ├── imageCompression.ts
│   │   ├── imageValidation.ts
│   │   ├── marketplaceAnalytics.ts
│   │   ├── shipping.ts
│   │   ├── utils.ts
│   │   └── whatsapp.ts
│   ├── pages/
│   │   ├── admin/           # Rotas do painel admin
│   │   ├── superadmin/      # Rotas do SuperAdmin
│   │   ├── Index.tsx        # Landing page
│   │   ├── Marketplace.tsx
│   │   ├── MarketplaceBusiness.tsx
│   │   ├── MarketplaceCategory.tsx
│   │   ├── MarketplaceCity.tsx
│   │   ├── MarketplaceCoupons.tsx
│   │   ├── MarketplaceProduct.tsx
│   │   ├── MarketplacePromotions.tsx
│   │   ├── MarketplaceStore.tsx
│   │   ├── MyAccount.tsx
│   │   ├── Store.tsx
│   │   └── ...
│   ├── App.tsx
│   ├── App.css
│   ├── main.tsx
│   └── index.css            # Design tokens e variáveis CSS
├── supabase/
│   ├── config.toml          # Configuração do Supabase
│   ├── functions/
│   │   ├── compress-image/
│   │   │   └── index.ts
│   │   └── send-order-email/
│   │       └── index.ts
│   └── migrations/          # Migrações SQL
├── index.html
├── tailwind.config.ts
├── vite.config.ts
└── package.json
```

---

## 🗄️ Banco de Dados

### Diagrama Simplificado

```mermaid
erDiagram
    stores ||--o{ products : has
    stores ||--o{ orders : receives
    stores ||--o{ product_categories : defines
    stores ||--o{ discount_coupons : offers
    stores ||--o{ store_banners : displays
    stores ||--o{ city_delivery_fees : configures
    stores ||--o{ delivery_zones : sets
    stores ||--o{ store_reviews : receives
    stores ||--o{ marketplace_highlights : shows
    
    products ||--o{ product_images : has
    products ||--o{ product_variants : has
    products ||--o{ product_reviews : receives
    products ||--o{ product_category_relations : belongs
    
    orders ||--o{ order_items : contains
    orders }o--|| customers : placed_by
    
    customers ||--o{ customer_addresses : has
    
    marketplace_categories ||--o{ marketplace_categories : parent
```

### Tabelas Principais (35 tabelas)

#### Lojas e Produtos
| Tabela | Descrição |
|--------|-----------|
| `stores` | Dados da loja (nome, slug, cores, configurações) |
| `products` | Catálogo de produtos |
| `product_images` | Galeria de imagens dos produtos |
| `product_variants` | Variantes (tamanho, cor) com estoque |
| `product_categories` | Categorias da loja (hierárquicas) |
| `product_category_relations` | Relação N:N produto-categoria |
| `product_reviews` | Avaliações de produtos |
| `store_banners` | Banners da loja |
| `store_reviews` | Avaliações da loja |
| `store_users` | Usuários com acesso à loja |
| `store_analytics` | Eventos de analytics |
| `store_onboarding_progress` | Progresso do onboarding |

#### Pedidos e Clientes
| Tabela | Descrição |
|--------|-----------|
| `orders` | Pedidos realizados |
| `order_items` | Itens dos pedidos |
| `customers` | Dados dos clientes |
| `customer_addresses` | Endereços dos clientes |
| `abandoned_carts` | Carrinhos abandonados |

#### Entrega e Cupons
| Tabela | Descrição |
|--------|-----------|
| `delivery_zones` | Zonas de entrega por km |
| `city_delivery_fees` | Taxas por cidade |
| `discount_coupons` | Cupons de desconto |

#### Marketplace
| Tabela | Descrição |
|--------|-----------|
| `marketplace_categories` | Categorias do marketplace |
| `marketplace_cities` | Cidades do marketplace |
| `marketplace_featured_banners` | Banners em destaque |
| `marketplace_highlights` | Destaques (stories) das lojas |
| `marketplace_store_profiles` | Perfil da loja no marketplace |
| `featured_stores` | Lojas em destaque |

#### Marketing e Notificações
| Tabela | Descrição |
|--------|-----------|
| `marketing_banners` | Banners de marketing |
| `marketing_notifications` | Notificações do sistema |
| `marketing_popups` | Popups promocionais |
| `announcements` | Anúncios globais |

#### Administração
| Tabela | Descrição |
|--------|-----------|
| `user_roles` | Roles dos usuários (admin, customer) |
| `profiles` | Perfis de usuário |
| `admin_audit_logs` | Logs de auditoria |
| `email_logs` | Logs de emails enviados |

### Views
| View | Descrição |
|------|-----------|
| `stores_public` | Dados públicos das lojas (sem informações sensíveis) |

---

## ⚙️ Edge Functions

### `compress-image`

Faz upload e validação de imagens para o Supabase Storage.

**Endpoint:** `POST /functions/v1/compress-image`

**Parâmetros:**
```json
{
  "image_data": "base64...",
  "file_name": "produto-1.jpg",
  "bucket": "product-images"
}
```

**Validações:**
- Buckets permitidos: `product-images`, `store-logos`, `store-banners`, `marketplace-banners`, `category-images`, `highlight-images`
- Extensões: `.jpg`, `.jpeg`, `.png`, `.gif`, `.webp`
- Tamanho máximo: 10MB
- Nome máximo: 255 caracteres

### `send-order-email`

Envia emails relacionados a pedidos.

**Endpoint:** `POST /functions/v1/send-order-email`

**Parâmetros:**
```json
{
  "order_id": "uuid",
  "event": "order_confirmed"
}
```

**Eventos suportados:**
- `order_confirmed`
- `order_shipped`
- `order_delivered`
- `order_cancelled`

---

## 📱 Progressive Web App (PWA)

### Recursos Implementados

| Recurso | Descrição |
|---------|-----------|
| **Instalação** | Prompt customizado após 3s, reaparece após 7 dias |
| **Cache Offline** | Workbox com estratégias por tipo de recurso |
| **Indicador Offline** | Banner animado quando sem conexão |
| **Atualização** | Notificação quando nova versão disponível |

### Estratégias de Cache

| Recurso | Estratégia | TTL |
|---------|------------|-----|
| Imagens Supabase | CacheFirst | 30 dias |
| API Supabase | NetworkFirst | 5 minutos |
| ViaCEP | CacheFirst | 7 dias |
| Assets estáticos | CacheFirst | - |

### Manifest

```json
{
  "name": "Vitrine Digital",
  "short_name": "Vitrine",
  "theme_color": "#3b82f6",
  "background_color": "#ffffff",
  "display": "standalone",
  "start_url": "/marketplace",
  "icons": ["192x192", "512x512", "maskable"]
}
```

---

## 🛣️ Rotas da Aplicação

### Públicas

| Rota | Página | Descrição |
|------|--------|-----------|
| `/` | Index | Landing page |
| `/marketplace` | Marketplace | Página principal do marketplace |
| `/marketplace/:citySlug` | MarketplaceCity | Lojas por cidade |
| `/marketplace/categoria/:slug` | MarketplaceCategory | Lojas por categoria |
| `/marketplace/loja/:slug` | MarketplaceBusiness | Perfil da loja no marketplace |
| `/marketplace/cupons` | MarketplaceCoupons | Todos os cupons |
| `/marketplace/promocoes` | MarketplacePromotions | Produtos em promoção |
| `/marketplace/produto/:id` | MarketplaceProduct | Detalhes do produto |
| `/store/:slug` | Store | Vitrine da loja |
| `/store/:slug/produto/:id` | ProductDetails | Detalhes do produto na loja |
| `/store/:slug/sobre` | AboutStore | Sobre a loja |
| `/para-empresas` | ParaEmpresas | Página institucional |
| `/para-lojistas` | ForMerchants | Página para lojistas |
| `/auth` | CustomerAuth | Login/Cadastro de clientes |

### Protegidas (Cliente)

| Rota | Página | Descrição |
|------|--------|-----------|
| `/minha-conta` | MyAccount | Área do cliente |

### Protegidas (Lojista)

| Rota | Página | Descrição |
|------|--------|-----------|
| `/admin` | Dashboard | Painel principal |
| `/admin/produtos` | Products | Gestão de produtos |
| `/admin/pedidos` | Orders | Gestão de pedidos |
| `/admin/cupons` | Coupons | Gestão de cupons |
| `/admin/avaliacoes` | Reviews | Avaliações |
| `/admin/relatorios` | Reports | Relatórios |
| `/admin/configuracoes` | Settings | Configurações |
| `/admin/perfil` | Profile | Perfil do usuário |
| `/admin/preview` | StorePreview | Preview da loja |
| `/onboarding` | Onboarding | Wizard inicial |

### Protegidas (SuperAdmin)

| Rota | Página | Descrição |
|------|--------|-----------|
| `/superadmin` | Dashboard | Painel principal |
| `/superadmin/lojas` | Stores | Gestão de lojas |
| `/superadmin/usuarios` | Users | Gestão de usuários |
| `/superadmin/marketplace` | Marketplace | Categorias e cidades |
| `/superadmin/marketing` | Marketing | Banners e popups |
| `/superadmin/relatorios` | Reports | Relatórios globais |
| `/superadmin/configuracoes` | Settings | Configurações |

---

## 🔐 Segurança

### Row Level Security (RLS)

Todas as tabelas possuem políticas RLS que garantem:

- **Lojistas** só acessam dados de suas próprias lojas
- **Clientes** só acessam seus próprios dados
- **SuperAdmins** têm acesso total via role `admin`
- **Visitantes** só veem dados públicos

### Exemplos de Políticas

```sql
-- Lojistas veem apenas seus pedidos
CREATE POLICY "Store owners can view their orders"
ON orders FOR SELECT
USING (EXISTS (
  SELECT 1 FROM stores
  WHERE stores.id = orders.store_id
  AND stores.user_id = auth.uid()
));

-- Clientes veem apenas seus próprios pedidos
CREATE POLICY "Customers can view own orders"
ON orders FOR SELECT
USING (auth.uid() = customer_id);
```

### Autenticação

- Email/senha com validação forte
- Auto-confirmação de email (configurável)
- Sessões gerenciadas pelo Supabase Auth
- Tokens JWT com refresh automático

### Validações

- **Zod** para validação de formulários
- **Edge Functions** validam inputs no servidor
- Sanitização de dados antes de salvar

---

## 💻 Instalação

### Pré-requisitos

- Node.js 18+
- npm ou bun

### Setup Local

```bash
# Clone o repositório
git clone https://github.com/seu-usuario/vitrine-digital.git
cd vitrine-digital

# Instale as dependências
npm install

# Inicie o servidor de desenvolvimento
npm run dev
```

O projeto estará disponível em `http://localhost:8080`

### Scripts Disponíveis

| Script | Descrição |
|--------|-----------|
| `npm run dev` | Servidor de desenvolvimento |
| `npm run build` | Build de produção |
| `npm run preview` | Preview do build |
| `npm run lint` | Verificação de código |

---

## 🚀 Deploy

### Via Lovable (Recomendado)

1. Clique em **"Publish"** no canto superior direito
2. Sua aplicação estará online em segundos
3. Conecte um domínio customizado nas configurações

### Self-Hosting

```bash
# Build do projeto
npm run build

# A pasta dist/ contém os arquivos estáticos
# Deploy em qualquer serviço de hospedagem estática
```

**Requisitos para self-hosting:**
- Configurar variáveis de ambiente do Supabase
- Configurar CORS nas Edge Functions
- Configurar domínio para PWA

---

## 📊 Métricas e Analytics

### Dashboard do Lojista

- **Vendas**: Total, média por pedido, comparativo
- **Pedidos**: Por status, por período
- **Conversão**: Visitantes → Pedidos
- **Produtos**: Mais vendidos, sem estoque
- **Carrinhos Abandonados**: Taxa, recuperação

### SuperAdmin

- **Lojas**: Total, ativas, bloqueadas
- **Pedidos**: Volume do marketplace
- **Usuários**: Novos clientes, lojistas

---

## 🔜 Roadmap

- [ ] Integração com gateway de pagamento (Stripe, Mercado Pago)
- [ ] Chat ao vivo com clientes
- [ ] Programa de fidelidade
- [ ] Multi-idioma (i18n)
- [ ] App mobile nativo
- [ ] Integração com marketplaces externos
- [ ] Sistema de afiliados
- [ ] Relatórios avançados com IA

---

## 👥 Contribuição

Contribuições são bem-vindas! Para contribuir:

1. Fork o projeto
2. Crie uma branch (`git checkout -b feature/nova-funcionalidade`)
3. Commit suas mudanças (`git commit -m 'Adiciona nova funcionalidade'`)
4. Push para a branch (`git push origin feature/nova-funcionalidade`)
5. Abra um Pull Request

### Guidelines

- Siga o padrão de código existente
- Adicione tipos TypeScript
- Teste suas alterações
- Atualize a documentação se necessário

---

## 📄 Licença

Este projeto está sob a licença MIT. Veja o arquivo [LICENSE](LICENSE) para mais detalhes.

---

## 📞 Suporte

- **Issues**: Abra uma issue no GitHub
- **Documentação**: [docs.lovable.dev](https://docs.lovable.dev)
- **Comunidade**: Discord da Lovable

---

<p align="center">
  Desenvolvido com ❤️ usando <a href="https://lovable.dev">Lovable</a>
</p>
