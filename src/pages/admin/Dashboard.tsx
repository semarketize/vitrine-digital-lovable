import { Calendar, Copy, DollarSign, FileText, TrendingUp, Bell, Package, BarChart3, Rocket, Store, Tag, Settings, ExternalLink, Sparkles, Target, ArrowRight, ShoppingBag, MapPin, Truck } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { SEOHead } from "@/components/SEOHead";
import { LoadingCard } from "@/components/ui/loading-skeleton";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useEffect, useState, useRef } from "react";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar } from "recharts";
import { SetupChecklist } from "@/components/admin/SetupChecklist";
import { QuickSetupWizard } from "@/components/admin/QuickSetupWizard";
import { useOnboardingProgress } from "@/hooks/useOnboardingProgress";
import { Progress } from "@/components/ui/progress";
import { motion, type Variants } from "framer-motion";
import { AnimatedCheckmark, AnimatedSuccessBadge, PulsingDot } from "@/components/ui/animated-checkmark";
import { CelebrationModal } from "@/components/ui/confetti-celebration";
import { AdminBannerCarousel } from "@/components/admin/AdminBannerCarousel";
import { DeliveryConfigAlert } from "@/components/admin/DeliveryConfigAlert";
import { PaymentConfigAlert } from "@/components/admin/PaymentConfigAlert";
import { useNotificationSound } from "@/hooks/useNotificationSound";
import { useSubscription } from "@/hooks/useSubscription";
import { hasExplicitPaymentConfig } from "@/lib/paymentMethods";

const containerVariants: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.1
    }
  }
};

const itemVariants: Variants = {
  hidden: { opacity: 0, y: 20 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.4,
      ease: [0.25, 0.1, 0.25, 1]
    }
  }
};

const cardHover = {
  scale: 1.02,
  transition: { duration: 0.2 }
};

const Dashboard = () => {
  const navigate = useNavigate();
  const [newOrdersCount, setNewOrdersCount] = useState(0);
  const [dateRange, setDateRange] = useState("30");
  const [showCelebration, setShowCelebration] = useState(false);
  const celebrationShownRef = useRef(false);
  const { playOrderSound } = useNotificationSound();

  const { data: user } = useQuery({
    queryKey: ["user"],
    queryFn: async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");
      return user;
    },
  });

  const { data: store } = useQuery({
    queryKey: ["store", user?.id],
    enabled: !!user?.id,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("stores")
        .select("*")
        .eq("user_id", user!.id)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
  });

  // Get subscription info for adaptive dashboard
  const { plan } = useSubscription(user?.id);
  const isBasicPlan = plan?.slug === "basico";

  const {
    setupStatus,
    progress,
    shouldShowWizard,
    shouldShowChecklist,
    completeWizard,
    dismissChecklist,
    isLoading: isLoadingOnboarding,
  } = useOnboardingProgress(store?.id);

  const { data: orders, isLoading: isLoadingOrders } = useQuery({
    queryKey: ["dashboard-orders", store?.id, dateRange],
    enabled: !!store?.id,
    queryFn: async () => {
      const now = new Date();
      const daysAgo = parseInt(dateRange);
      const startDate = new Date(now.setDate(now.getDate() - daysAgo));
      
      const { data, error } = await supabase
        .from("orders")
        .select("*, order_items(product_name, quantity, unit_price)")
        .eq("store_id", store!.id)
        .gte("created_at", startDate.toISOString())
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  // Realtime notifications for new orders
  useEffect(() => {
    if (!store?.id) return;

    const channel = supabase
      .channel("orders-changes")
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "orders",
          filter: `store_id=eq.${store.id}`,
        },
        (payload) => {
          setNewOrdersCount((prev) => prev + 1);
          playOrderSound();
          toast.success("💰 Novo pedido recebido!", {
            description: `Pedido ${payload.new.order_number}`,
            duration: 5000,
          });
        }
      )
      .subscribe();

    return () => {
      channel.unsubscribe();
      supabase.removeChannel(channel);
    };
  }, [store?.id, playOrderSound]);

  const totalRevenue = orders?.filter(o => o.status === "converted").reduce((sum, o) => sum + Number(o.total_amount), 0) || 0;
  const pendingOrders = orders?.filter(o => o.status === "pending").length || 0;
  const pendingValue = orders?.filter(o => o.status === "pending").reduce((sum, o) => sum + Number(o.total_amount), 0) || 0;
  const avgTicket = orders?.filter(o => o.status === "converted").length ? totalRevenue / orders.filter(o => o.status === "converted").length : 0;
  const conversionRate = orders?.length ? (orders.filter(o => o.status === "converted").length / orders.length) * 100 : 0;
  
  // Check if this is a new store (no orders yet)
  const isNewStore = !orders || orders.length === 0;
  const hasCompletedSetup = setupStatus?.completionPercentage === 100;

  // Show celebration when setup is completed for the first time
  useEffect(() => {
    if (hasCompletedSetup && !celebrationShownRef.current && store?.id) {
      const celebrationKey = `celebration_shown_${store.id}`;
      const alreadyShown = localStorage.getItem(celebrationKey);
      
      if (!alreadyShown) {
        setShowCelebration(true);
        localStorage.setItem(celebrationKey, 'true');
        celebrationShownRef.current = true;
      }
    }
  }, [hasCompletedSetup, store?.id]);

  // Sales chart data
  const salesChartData = orders
    ?.filter(o => o.status === "converted")
    .reduce((acc: any[], order) => {
      const date = new Date(order.created_at).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });
      const existing = acc.find(item => item.date === date);
      if (existing) {
        existing.value += Number(order.total_amount);
      } else {
        acc.push({ date, value: Number(order.total_amount) });
      }
      return acc;
    }, [])
    .slice(-7) || [];

  // Top products data
  const topProducts = orders
    ?.flatMap(o => o.order_items || [])
    .reduce((acc: any[], item) => {
      const existing = acc.find(p => p.name === item.product_name);
      if (existing) {
        existing.quantity += item.quantity;
        existing.revenue += Number(item.unit_price) * item.quantity;
      } else {
        acc.push({
          name: item.product_name,
          quantity: item.quantity,
          revenue: Number(item.unit_price) * item.quantity,
        });
      }
      return acc;
    }, [])
    .sort((a, b) => b.revenue - a.revenue)
    .slice(0, 5) || [];

  const copyStoreLink = () => {
    if (store?.slug) {
      // For basic plan, copy marketplace link with city. For professional, copy store link
      if (isBasicPlan) {
        if (!store.city) {
          toast.error("Configure a cidade primeiro nas configurações");
          return;
        }
        const citySlug = store.city.toLowerCase()
          .normalize("NFD")
          .replace(/[\u0300-\u036f]/g, "")
          .replace(/\s+/g, "-");
        const link = `${window.location.origin}/${citySlug}/negocio/${store.slug}`;
        navigator.clipboard.writeText(link);
        toast.success("Link do negócio copiado!");
      } else {
        const link = `${window.location.origin}/store/${store.slug}`;
        navigator.clipboard.writeText(link);
        toast.success("Link da vitrine copiado!");
      }
    }
  };

  return (
    <div className="space-y-5">
      <SEOHead
        title="Dashboard - Admin"
        description="Visão geral das suas vendas e métricas"
        noindex={true}
      />
      
      {/* Celebration Modal when setup is complete */}
      <CelebrationModal 
        show={showCelebration} 
        onClose={() => setShowCelebration(false)} 
      />
      
      {/* Quick Setup Wizard for new stores */}
      {store && shouldShowWizard && !isLoadingOnboarding && (
        <QuickSetupWizard
          open={true}
          onComplete={completeWizard}
          storeId={store.id}
          storeSlug={store.slug}
        />
      )}
      
      {/* Setup Checklist for incomplete setups */}
      {store && shouldShowChecklist && setupStatus && !shouldShowWizard && !isLoadingOnboarding && (
        <SetupChecklist
          hasProducts={setupStatus.hasProducts}
          hasLocation={setupStatus.hasLocation}
          hasDeliveryConfig={setupStatus.hasDeliveryConfig}
          completionPercentage={setupStatus.completionPercentage}
          storeSlug={store.slug}
          onDismiss={dismissChecklist}
          isBasicPlan={isBasicPlan}
        />
      )}
      
      <div className="flex flex-col gap-5">
        {/* Greeting */}
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
            Olá, <span className="text-gradient-primary">{user?.email?.split("@")[0] || "Usuário"}</span> 👋
          </h1>
          <p className="text-muted-foreground mt-1 text-sm">Aqui está o resumo da sua loja</p>
        </div>
        
        {/* Banner Carousel */}
        <AdminBannerCarousel />
        
        {/* Actions Bar */}
        <div className="flex flex-wrap items-center gap-3">
          {newOrdersCount > 0 && (
            <Button variant="default" size="sm" className="gap-2 animate-pulse shadow-glow-primary" onClick={() => setNewOrdersCount(0)}>
              <Bell className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{newOrdersCount} {newOrdersCount === 1 ? "novo pedido" : "novos pedidos"}</span>
              <span className="sm:hidden">{newOrdersCount}</span>
            </Button>
          )}
          <Select value={dateRange} onValueChange={setDateRange}>
            <SelectTrigger className="w-full sm:w-44 bg-background">
              <Calendar className="w-3.5 h-3.5 mr-2" />
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="7">Últimos 7 dias</SelectItem>
              <SelectItem value="30">Últimos 30 dias</SelectItem>
              <SelectItem value="90">Últimos 90 dias</SelectItem>
            </SelectContent>
          </Select>
          <Button variant="outline" size="sm" className="gap-2 flex-1 sm:flex-initial bg-background hover:shadow-sm transition-shadow" onClick={copyStoreLink}>
            <Copy className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Copiar Link</span>
          </Button>
        </div>
      </div>

      {isLoadingOrders ? (
        <div className="grid gap-4 md:grid-cols-4">
          <LoadingCard />
          <LoadingCard />
          <LoadingCard />
          <LoadingCard />
        </div>
      ) : isNewStore ? (
        /* ========== ADAPTIVE DASHBOARD FOR NEW STORES ========== */
        <motion.div 
          className="space-y-6"
          variants={containerVariants}
          initial="hidden"
          animate="visible"
        >
          {/* Welcome Hero Card */}
          <motion.div variants={itemVariants}>
            <Card className="border-primary/30 bg-gradient-to-br from-primary/5 via-background to-primary/10 overflow-hidden relative">
              <div className="absolute top-0 right-0 w-64 h-64 bg-primary/5 rounded-full -translate-y-1/2 translate-x-1/2" />
              <CardHeader className="pb-2">
                <motion.div 
                  className="flex items-center gap-2 text-primary mb-2"
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.3 }}
                >
                  <Rocket className="w-5 h-5" />
                  <span className="text-sm font-medium">Sua loja está quase pronta!</span>
                </motion.div>
                <CardTitle className="text-xl sm:text-2xl">
                  Vamos configurar tudo para você começar a vender
                </CardTitle>
                <CardDescription className="text-base">
                  Complete os passos abaixo para sua loja aparecer no marketplace e começar a receber pedidos.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <motion.div 
                  className="flex items-center gap-4 mt-2"
                  initial={{ opacity: 0, width: 0 }}
                  animate={{ opacity: 1, width: "100%" }}
                  transition={{ delay: 0.5, duration: 0.6 }}
                >
                  <Progress value={setupStatus?.completionPercentage || 0} className="flex-1 h-2" />
                  <span className="text-sm font-medium text-muted-foreground whitespace-nowrap">
                    {setupStatus?.completionPercentage || 0}% completo
                  </span>
                </motion.div>
              </CardContent>
            </Card>
          </motion.div>

          {/* Quick Actions Grid */}
          <motion.div 
            className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
            variants={containerVariants}
          >
            <motion.div variants={itemVariants} whileHover={cardHover}>
              <Card 
                className={`cursor-pointer transition-all hover:shadow-md hover:border-primary/50 h-full ${setupStatus?.hasProducts ? 'border-green-500/50 bg-green-50/30' : 'border-amber-500/50 bg-amber-50/30'}`}
                onClick={() => navigate("/admin/products")}
              >
                <CardContent className="pt-6">
                  <div className="flex items-start justify-between mb-3">
                    <div className={`p-2 rounded-lg ${setupStatus?.hasProducts ? 'bg-green-100 text-green-600' : 'bg-amber-100 text-amber-600'}`}>
                      <ShoppingBag className="w-5 h-5" />
                    </div>
                    {setupStatus?.hasProducts ? (
                      <AnimatedCheckmark size="md" />
                    ) : (
                      <span className="text-xs font-medium text-amber-600 bg-amber-100 px-2 py-1 rounded flex items-center gap-1">
                        <PulsingDot color="amber" /> Pendente
                      </span>
                    )}
                  </div>
                  <h3 className="font-semibold mb-1">Adicionar Produtos</h3>
                  <p className="text-sm text-muted-foreground mb-3">
                    {setupStatus?.hasProducts 
                      ? "Seus produtos já estão cadastrados" 
                      : "Cadastre seu primeiro produto para começar"}
                  </p>
                  <Button variant="ghost" size="sm" className="gap-1 p-0 h-auto text-primary">
                    {setupStatus?.hasProducts ? "Gerenciar" : "Começar"} <ArrowRight className="w-3 h-3" />
                  </Button>
                </CardContent>
              </Card>
            </motion.div>

            <motion.div variants={itemVariants} whileHover={cardHover}>
              <Card 
                className={`cursor-pointer transition-all hover:shadow-md hover:border-primary/50 h-full ${setupStatus?.hasLocation ? 'border-green-500/50 bg-green-50/30' : 'border-amber-500/50 bg-amber-50/30'}`}
                onClick={() => navigate("/admin/settings")}
              >
                <CardContent className="pt-6">
                  <div className="flex items-start justify-between mb-3">
                    <div className={`p-2 rounded-lg ${setupStatus?.hasLocation ? 'bg-green-100 text-green-600' : 'bg-amber-100 text-amber-600'}`}>
                      <MapPin className="w-5 h-5" />
                    </div>
                  {setupStatus?.hasLocation ? (
                    <AnimatedCheckmark size="md" />
                  ) : (
                    <span className="text-xs font-medium text-amber-600 bg-amber-100 px-2 py-1 rounded flex items-center gap-1">
                      <PulsingDot color="amber" /> Pendente
                    </span>
                  )}
                </div>
                <h3 className="font-semibold mb-1">Configurar Localização</h3>
                <p className="text-sm text-muted-foreground mb-3">
                  {setupStatus?.hasLocation 
                    ? "Sua cidade está configurada" 
                    : "Defina sua cidade para aparecer no marketplace"}
                </p>
                <Button variant="ghost" size="sm" className="gap-1 p-0 h-auto text-primary">
                  {setupStatus?.hasLocation ? "Editar" : "Configurar"} <ArrowRight className="w-3 h-3" />
                </Button>
              </CardContent>
            </Card>
          </motion.div>

          <motion.div variants={itemVariants} whileHover={cardHover}>
            <Card 
              className={`cursor-pointer transition-all hover:shadow-md hover:border-primary/50 h-full ${setupStatus?.hasDeliveryConfig ? 'border-green-500/50 bg-green-50/30' : 'border-amber-500/50 bg-amber-50/30'}`}
              onClick={() => navigate("/admin/settings")}
            >
              <CardContent className="pt-6">
                <div className="flex items-start justify-between mb-3">
                  <div className={`p-2 rounded-lg ${setupStatus?.hasDeliveryConfig ? 'bg-green-100 text-green-600' : 'bg-amber-100 text-amber-600'}`}>
                    <Truck className="w-5 h-5" />
                  </div>
                  {setupStatus?.hasDeliveryConfig ? (
                    <AnimatedCheckmark size="md" />
                  ) : (
                    <span className="text-xs font-medium text-amber-600 bg-amber-100 px-2 py-1 rounded flex items-center gap-1">
                      <PulsingDot color="amber" /> Pendente
                    </span>
                  )}
                </div>
                <h3 className="font-semibold mb-1">Opções de Entrega</h3>
                <p className="text-sm text-muted-foreground mb-3">
                  {setupStatus?.hasDeliveryConfig 
                    ? "Entregas configuradas" 
                    : "Configure frete ou retirada na loja"}
                </p>
                <Button variant="ghost" size="sm" className="gap-1 p-0 h-auto text-primary">
                  {setupStatus?.hasDeliveryConfig ? "Editar" : "Configurar"} <ArrowRight className="w-3 h-3" />
                </Button>
              </CardContent>
            </Card>
          </motion.div>

          <motion.div variants={itemVariants} whileHover={cardHover}>
            <Card 
              className="cursor-pointer transition-all hover:shadow-md hover:border-primary/50 h-full border-blue-500/30 bg-blue-50/30"
              onClick={copyStoreLink}
            >
              <CardContent className="pt-6">
                <div className="flex items-start justify-between mb-3">
                  <div className="p-2 rounded-lg bg-blue-100 text-blue-600">
                    <ExternalLink className="w-5 h-5" />
                  </div>
                  <Sparkles className="w-5 h-5 text-blue-500" />
                </div>
                <h3 className="font-semibold mb-1">Compartilhar Loja</h3>
                <p className="text-sm text-muted-foreground mb-3">
                  Copie o link da sua loja e envie para seus clientes
                </p>
                <Button variant="ghost" size="sm" className="gap-1 p-0 h-auto text-primary">
                  Copiar Link <Copy className="w-3 h-3" />
                </Button>
              </CardContent>
            </Card>
          </motion.div>
        </motion.div>

          {/* Tips Section */}
          <motion.div 
            className="grid gap-4 md:grid-cols-2"
            variants={containerVariants}
          >
            <motion.div variants={itemVariants}>
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-base">
                    <Target className="w-4 h-4 text-primary" />
                    Dicas para Começar
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex gap-3">
                    <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                      <span className="text-sm font-bold text-primary">1</span>
                    </div>
                    <div>
                      <p className="font-medium text-sm">Fotos de qualidade</p>
                      <p className="text-xs text-muted-foreground">Produtos com boas fotos vendem até 3x mais</p>
                    </div>
                  </div>
                  <div className="flex gap-3">
                    <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                      <span className="text-sm font-bold text-primary">2</span>
                    </div>
                    <div>
                      <p className="font-medium text-sm">Descrições completas</p>
                      <p className="text-xs text-muted-foreground">Inclua tamanhos, cores e detalhes importantes</p>
                    </div>
                  </div>
                  <div className="flex gap-3">
                    <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                      <span className="text-sm font-bold text-primary">3</span>
                    </div>
                    <div>
                      <p className="font-medium text-sm">Preços competitivos</p>
                      <p className="text-xs text-muted-foreground">Pesquise a concorrência e ofereça valor justo</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </motion.div>

            <motion.div variants={itemVariants}>
              <Card className="border-primary/30">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-base">
                    <Tag className="w-4 h-4 text-primary" />
                    Aumente suas Vendas
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div 
                    className="flex items-center gap-3 p-3 rounded-lg bg-muted/50 cursor-pointer hover:bg-muted transition-colors"
                    onClick={() => navigate("/admin/coupons")}
                  >
                    <Tag className="w-4 h-4 text-muted-foreground" />
                    <div className="flex-1">
                      <p className="font-medium text-sm">Criar Cupom de Desconto</p>
                      <p className="text-xs text-muted-foreground">Atraia novos clientes com promoções</p>
                    </div>
                    <ArrowRight className="w-4 h-4 text-muted-foreground" />
                  </div>
                  <div 
                    className="flex items-center gap-3 p-3 rounded-lg bg-muted/50 cursor-pointer hover:bg-muted transition-colors"
                    onClick={() => navigate("/admin/products")}
                  >
                    <Sparkles className="w-4 h-4 text-muted-foreground" />
                    <div className="flex-1">
                      <p className="font-medium text-sm">Destacar Produtos</p>
                      <p className="text-xs text-muted-foreground">Marque produtos como destaque na vitrine</p>
                    </div>
                    <ArrowRight className="w-4 h-4 text-muted-foreground" />
                  </div>
                  <div 
                    className="flex items-center gap-3 p-3 rounded-lg bg-muted/50 cursor-pointer hover:bg-muted transition-colors"
                    onClick={() => navigate("/admin/settings")}
                  >
                    <Store className="w-4 h-4 text-muted-foreground" />
                    <div className="flex-1">
                      <p className="font-medium text-sm">Personalizar Loja</p>
                      <p className="text-xs text-muted-foreground">Adicione logo, cores e banners</p>
                    </div>
                    <ArrowRight className="w-4 h-4 text-muted-foreground" />
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          </motion.div>
        </motion.div>
      ) : (
        /* ========== REGULAR DASHBOARD WITH DATA ========== */
        <>
          {/* Configuration Alerts */}
          <DeliveryConfigAlert hasDeliveryConfig={setupStatus?.hasDeliveryConfig ?? true} />
          <PaymentConfigAlert hasPaymentConfig={hasExplicitPaymentConfig(store?.payment_methods)} />
          
          {/* Metrics Grid */}
          <div className="grid gap-4 md:grid-cols-4">
            <Card className="admin-metric-card group border-border/50 bg-background hover-lift">
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-xs font-semibold text-muted-foreground tracking-wide uppercase">
                  Faturamento Total
                </CardTitle>
                <div className="metric-icon p-2 rounded-xl bg-emerald-100 text-emerald-600">
                  <DollarSign className="w-4 h-4" />
                </div>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold tracking-tight">R$ {totalRevenue.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
                <p className="text-xs text-muted-foreground mt-1.5 flex items-center gap-1">
                  <TrendingUp className="w-3 h-3 text-emerald-500" />
                  {orders?.filter(o => o.status === "converted").length || 0} vendas
                </p>
              </CardContent>
            </Card>

            <Card className="admin-metric-card group border-primary/30 bg-primary/5 hover-lift">
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-xs font-semibold text-muted-foreground tracking-wide uppercase">
                  Oportunidades
                </CardTitle>
                <div className="p-2 rounded-xl bg-primary/20 text-primary">
                  <FileText className="w-4 h-4" />
                </div>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold tracking-tight">{pendingOrders}</div>
                <p className="text-xs text-primary mt-1.5 font-semibold">
                  Valor total: R$ {pendingValue.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </p>
              </CardContent>
            </Card>

            <Card className="admin-metric-card group border-border/50 bg-background hover-lift">
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-xs font-semibold text-muted-foreground tracking-wide uppercase">
                  Ticket Médio
                </CardTitle>
                <div className="metric-icon p-2 rounded-xl bg-blue-100 text-blue-600">
                  <TrendingUp className="w-4 h-4" />
                </div>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold tracking-tight">R$ {avgTicket.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
                <p className="text-xs text-muted-foreground mt-1.5">
                  {orders?.filter(o => o.status === "converted").length || 0} vendas convertidas
                </p>
              </CardContent>
            </Card>

            <Card className="admin-metric-card group border-border/50 bg-background hover-lift">
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-xs font-semibold text-muted-foreground tracking-wide uppercase">
                  Taxa de Conversão
                </CardTitle>
                <div className="metric-icon p-2 rounded-xl bg-purple-100 text-purple-600">
                  <Package className="w-4 h-4" />
                </div>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold tracking-tight">{conversionRate.toFixed(1)}%</div>
                <p className="text-xs text-muted-foreground mt-1.5">
                  {orders?.filter(o => o.status === "converted").length || 0} de {orders?.length || 0} pedidos
                </p>
              </CardContent>
            </Card>
          </div>

          {/* Charts */}
          {salesChartData.length > 0 && (
            <div className="grid gap-4 md:grid-cols-2">
              <Card className="hover-lift border-border/50">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-base">
                    <div className="p-1.5 rounded-lg bg-primary/10">
                      <TrendingUp className="w-4 h-4 text-primary" />
                    </div>
                    Vendas dos Últimos 7 Dias
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={200}>
                    <LineChart data={salesChartData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                      <XAxis dataKey="date" stroke="hsl(var(--muted-foreground))" fontSize={12} />
                      <YAxis stroke="hsl(var(--muted-foreground))" fontSize={12} />
                      <Tooltip 
                        formatter={(value: number) => `R$ ${value.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}`}
                        contentStyle={{ borderRadius: '8px', border: '1px solid hsl(var(--border))' }}
                      />
                      <Line type="monotone" dataKey="value" stroke="hsl(var(--primary))" strokeWidth={2.5} dot={{ fill: 'hsl(var(--primary))' }} />
                    </LineChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              <Card className="hover-lift border-border/50">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-base">
                    <div className="p-1.5 rounded-lg bg-primary/10">
                      <Package className="w-4 h-4 text-primary" />
                    </div>
                    Top 5 Produtos
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={200}>
                    <BarChart data={topProducts}>
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                      <XAxis dataKey="name" tick={{ fontSize: 10 }} stroke="hsl(var(--muted-foreground))" />
                      <YAxis stroke="hsl(var(--muted-foreground))" fontSize={12} />
                      <Tooltip 
                        formatter={(value: number) => `R$ ${value.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}`}
                        contentStyle={{ borderRadius: '8px', border: '1px solid hsl(var(--border))' }}
                      />
                      <Bar dataKey="revenue" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            </div>
          )}

          {/* Bottom Cards */}
          <div className="grid gap-4 md:grid-cols-2">
            <Card className="hover-lift border-border/50">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <div className="p-1.5 rounded-lg bg-primary/10">
                    <FileText className="w-4 h-4 text-primary" />
                  </div>
                  Últimos Pedidos
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {orders?.slice(0, 5).map((order) => (
                    <div key={order.id} className="flex items-center justify-between border-b border-border/50 pb-3 last:border-0 last:pb-0">
                      <div>
                        <div className="font-semibold text-sm">{order.order_number}</div>
                        <div className="text-xs text-muted-foreground">{order.customer_name}</div>
                      </div>
                      <div className="text-right">
                        <div className="font-semibold text-sm">R$ {Number(order.total_amount).toLocaleString("pt-BR", { minimumFractionDigits: 2 })}</div>
                        <div className={`text-xs font-medium ${
                          order.status === "converted" ? "text-success" :
                          order.status === "pending" ? "text-warning" :
                          "text-destructive"
                        }`}>
                          {order.status === "pending" && "Pendente"}
                          {order.status === "converted" && "Convertido"}
                          {order.status === "cancelled" && "Cancelado"}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            <Card 
              className="cursor-pointer hover-lift border-primary/30 bg-gradient-to-br from-primary/5 to-primary/10"
              onClick={() => navigate("/admin/reports")}
            >
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <div className="p-1.5 rounded-lg bg-primary/20">
                    <BarChart3 className="w-4 h-4 text-primary" />
                  </div>
                  Relatórios Financeiros
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-sm text-muted-foreground mb-4">
                  Análise detalhada de custos, lucros e produtos mais rentáveis
                </div>
                <Button variant="outline" className="w-full shadow-sm hover:shadow-md transition-shadow">
                  Ver Relatório Completo
                </Button>
              </CardContent>
            </Card>
          </div>
        </>
      )}
    </div>
  );
};

export default Dashboard;
