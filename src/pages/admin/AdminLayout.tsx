import { Outlet, NavLink, useNavigate, useLocation } from "react-router-dom";
import { LayoutDashboard, Package, ShoppingBag, Tag, Settings, Copy, Eye, LogOut, User, Users, Menu, Shield, AlertCircle, HelpCircle, Ban, MessageCircle, Star, CreditCard, Globe, ChevronDown, ChevronRight, Boxes, TrendingUp, SlidersHorizontal, FileBarChart, Sparkles, Monitor, Plug } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import vitrineLogo from "@/assets/vitrine-digital-logo.png";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { useIsMobile } from "@/hooks/use-mobile";
import { useState, useEffect } from "react";
import { useOnboardingProgress } from "@/hooks/useOnboardingProgress";
import { GuidedTour } from "@/components/admin/GuidedTour";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { GlobalPopup } from "@/components/marketing/GlobalPopup";
import { NotificationBell } from "@/components/marketing/NotificationBell";
import { FloatingWhatsAppButton } from "@/components/admin/FloatingWhatsAppButton";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useQueryClient } from "@tanstack/react-query";
import { performFullLogout } from "@/lib/authUtils";
import { useSubscription } from "@/hooks/useSubscription";

const AdminLayout = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const location = useLocation();
  const isMobile = useIsMobile();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  
  const isDashboard = location.pathname === "/admin" || location.pathname === "/admin/";
  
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

  // Get subscription info for adaptive menu
  const { hasFeature, plan, isLoading: isLoadingPlan } = useSubscription(user?.id);
  const isBasicPlan = plan?.slug === "basico";

  const { setupStatus, shouldShowTour, completeTour, progress } = useOnboardingProgress(store?.id);
  const [isTourOpen, setIsTourOpen] = useState(false);

  // Auto-start tour for new users
  useEffect(() => {
    if (shouldShowTour && store && !isTourOpen) {
      // Small delay to ensure DOM is ready
      const timer = setTimeout(() => setIsTourOpen(true), 500);
      return () => clearTimeout(timer);
    }
  }, [shouldShowTour, store]);

  const handleTourComplete = () => {
    setIsTourOpen(false);
    completeTour();
    toast.success("Tour concluído! 🎉", {
      description: "Agora você conhece os principais recursos da sua vitrine.",
    });
  };

  const handleTourSkip = () => {
    setIsTourOpen(false);
    completeTour();
  };

  const startTour = () => {
    setIsTourOpen(true);
  };

  const { data: isAdmin } = useQuery({
    queryKey: ["is-admin", user?.id],
    queryFn: async () => {
      if (!user?.id) return false;
      
      const { data, error } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", user.id)
        .eq("role", "admin")
        .maybeSingle();
      
      if (error) return false;
      return !!data;
    },
    enabled: !!user?.id,
  });

  // Define badges based on setup status
  const getBadge = (href: string) => {
    if (!setupStatus || setupStatus.isComplete) return null;
    
    if (href === "/admin/products" && !setupStatus.hasProducts) {
      return <AlertCircle className="w-3.5 h-3.5 text-amber-500" />;
    }
    if (href === "/admin/settings" && (!setupStatus.hasLocation || !setupStatus.hasDeliveryConfig)) {
      return <AlertCircle className="w-3.5 h-3.5 text-amber-500" />;
    }
    return null;
  };

  // Navigation organized into sections with submenus
  // Menu adapts based on user's plan (Básico vs Profissional)
  
  // VITRINE Section - Direct links (only for Professional plan)
  const vitrineDirectLinks = isBasicPlan ? [] : [
    { name: "Dashboard", href: "/admin", icon: LayoutDashboard, tourId: "dashboard" },
  ];

  // VITRINE Section - Collapsible submenus (only for Professional plan)
  const vitrineSubmenus = isBasicPlan ? [] : [
    {
      name: "Gestão",
      icon: Boxes,
      items: [
        { name: "Produtos", href: "/admin/products", icon: Package, tourId: "products" },
        { name: "Pedidos", href: "/admin/orders", icon: ShoppingBag, tourId: "orders" },
        { name: "PDV", href: "/admin/pdv", icon: Monitor, tourId: "pdv" },
        { name: "Clientes", href: "/admin/customers", icon: Users, tourId: "customers" },
        { name: "Cupons", href: "/admin/coupons", icon: Tag, tourId: "coupons" },
      ]
    },
    {
      name: "Análises",
      icon: TrendingUp,
      items: [
        { name: "Relatórios", href: "/admin/reports", icon: FileBarChart, tourId: "reports" },
        { name: "Avaliações", href: "/admin/reviews", icon: Star, tourId: "reviews" },
      ]
    },
  ];

  // MARKETPLACE Section - Adapts based on plan
  const marketplaceNavigation = isBasicPlan 
    ? [
        { name: "Dashboard", href: "/admin", icon: LayoutDashboard, tourId: "dashboard" },
        { name: "Meu Negócio", href: "/admin/marketplace", icon: Globe, tourId: "marketplace" },
        { name: "Cupons", href: "/admin/coupons", icon: Tag, tourId: "coupons" },
        { name: "Avaliações", href: "/admin/reviews", icon: Star, tourId: "reviews" },
      ]
    : [
        { name: "Meu Negócio", href: "/admin/marketplace", icon: Globe, tourId: "marketplace" },
      ];

  // CONTA Section - Collapsible submenu
  const accountSubmenu = {
    name: "Configurações",
    icon: SlidersHorizontal,
    items: [
      { name: "Meu Plano", href: "/admin/my-plan", icon: CreditCard, tourId: "my-plan" },
      { name: "Configurações", href: "/admin/settings", icon: Settings, tourId: "settings" },
      { name: "Perfil", href: "/admin/profile", icon: User, tourId: "profile" },
    ]
  };

  // Top-level direct link shown in CONTA, below Perfil
  const accountDirectLinks = [
    { name: "Integrações", href: "/admin/integrations", icon: Plug, tourId: "integrations" },
  ];

  // Collapsible Submenu Component with improved visuals
  const CollapsibleSubmenu = ({ submenu, onItemClick }: { 
    submenu: { name: string; icon: any; items: { name: string; href: string; icon: any; tourId: string }[] };
    onItemClick?: () => void;
  }) => {
    const currentPathWithSearch = `${location.pathname}${location.search}`;
    // Check if any item in the submenu is active
    const isSubmenuActive = submenu.items.some(item => 
      currentPathWithSearch === item.href ||
      location.pathname === item.href || 
      (item.href !== "/admin" && !item.href.includes("?") && location.pathname.startsWith(`${item.href}/`))
    );
    
    const [isOpen, setIsOpen] = useState(isSubmenuActive);

    // Auto-open when an item is active
    useEffect(() => {
      if (isSubmenuActive) setIsOpen(true);
    }, [isSubmenuActive, location.pathname]);

    const IconComponent = submenu.icon;

    return (
      <Collapsible open={isOpen} onOpenChange={setIsOpen}>
        <CollapsibleTrigger className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 ${
          isSubmenuActive 
            ? "text-foreground bg-muted/60" 
            : "text-muted-foreground hover:text-foreground hover:bg-muted/80"
        }`}>
          <div className={`p-1.5 rounded-lg transition-colors ${
            isSubmenuActive ? "bg-primary/10" : "bg-transparent"
          }`}>
            <IconComponent className={`w-4 h-4 ${isSubmenuActive ? "text-primary" : ""}`} />
          </div>
          <span className="flex-1 text-left">{submenu.name}</span>
          <ChevronDown className={`w-4 h-4 transition-transform duration-200 ${isOpen ? "" : "-rotate-90"}`} />
        </CollapsibleTrigger>
        <CollapsibleContent className="relative ml-5 mt-1 space-y-0.5 before:absolute before:left-[7px] before:top-0 before:bottom-2 before:w-px before:bg-border/60">
          {submenu.items.map(item => {
            const badge = getBadge(item.href);
            const isActive = currentPathWithSearch === item.href ||
              location.pathname === item.href || 
              (item.href !== "/admin" && !item.href.includes("?") && location.pathname.startsWith(`${item.href}/`));
            return (
              <NavLink
                key={item.name}
                to={item.href}
                onClick={onItemClick}
                data-tour={item.tourId}
                className={`relative flex items-center gap-2.5 pl-5 pr-3 py-2 rounded-lg text-sm transition-all ${
                  isActive
                    ? "bg-primary/10 text-primary font-medium"
                    : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
                }`}
              >
                <span className="absolute left-[3px] w-2.5 h-px bg-border/60" />
                <item.icon className="w-3.5 h-3.5" />
                <span className="flex-1">{item.name}</span>
                {badge}
              </NavLink>
            );
          })}
        </CollapsibleContent>
      </Collapsible>
    );
  };

  const handleLogout = async () => {
    await performFullLogout(queryClient, navigate, "/para-empresas/auth");
    toast.success("Logout realizado com sucesso");
  };

  const copyStoreLink = () => {
    if (store?.slug) {
      const link = `${window.location.origin}/store/${store.slug}`;
      navigator.clipboard.writeText(link);
      toast.success("Link copiado!");
    }
  };

  const viewStore = () => {
    navigate("/admin/preview");
  };

  const openSupportWhatsApp = () => {
    window.open("https://wa.me/5575992794737?text=Olá! Preciso de ajuda com minha loja suspensa.", "_blank");
  };

  // Show blocked store screen
  if (store?.is_blocked) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50/50 p-4">
        <Card className="max-w-md w-full">
          <CardHeader className="text-center pb-2">
            <div className="mx-auto w-16 h-16 rounded-full bg-destructive/10 flex items-center justify-center mb-4">
              <Ban className="w-8 h-8 text-destructive" />
            </div>
            <CardTitle className="text-xl text-destructive">Loja Suspensa</CardTitle>
          </CardHeader>
          <CardContent className="text-center space-y-4">
            <p className="text-muted-foreground">
              Sua loja foi temporariamente suspensa devido a pendências de pagamento.
            </p>
            
            {store.blocked_reason && (
              <div className="bg-muted/50 p-3 rounded-lg">
                <p className="text-sm font-medium text-muted-foreground">Motivo:</p>
                <p className="text-sm">{store.blocked_reason}</p>
              </div>
            )}

            {store.blocked_at && (
              <p className="text-xs text-muted-foreground">
                Bloqueado em: {new Date(store.blocked_at).toLocaleDateString("pt-BR", {
                  day: "2-digit",
                  month: "long",
                  year: "numeric",
                  hour: "2-digit",
                  minute: "2-digit"
                })}
              </p>
            )}

            <div className="border-t pt-4">
              <p className="text-sm text-muted-foreground mb-3">
                Para regularizar sua situação, entre em contato conosco:
              </p>
              <Button onClick={openSupportWhatsApp} className="w-full gap-2">
                <MessageCircle className="w-4 h-4" />
                Falar com Suporte
              </Button>
            </div>

            <Button variant="ghost" size="sm" onClick={handleLogout} className="w-full mt-2">
              <LogOut className="w-4 h-4 mr-2" />
              Sair da conta
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const SidebarContent = () => (
    <div className="flex flex-col h-full">
      {/* Sidebar Header - Fixed */}
      <div className="p-5 border-b border-border/50 shrink-0">
        <div className="flex items-center justify-center">
          <img 
            src={vitrineLogo} 
            alt="Vitrine Digital" 
            className="h-12 w-auto transition-transform hover:scale-105"
          />
        </div>
      </div>

      {/* Navigation - Scrollable */}
      <ScrollArea className="flex-1">
        <nav className="px-3 py-4 space-y-4">
          {/* VITRINE Section - Only for Professional plan */}
          {!isBasicPlan && vitrineDirectLinks.length > 0 && (
            <div className="space-y-1">
              <div className="text-[10px] font-bold tracking-wider text-muted-foreground/70 px-3 mb-2">VITRINE</div>
              
              {/* Direct links */}
              {vitrineDirectLinks.map((item) => {
                const badge = getBadge(item.href);
                return (
                  <NavLink
                    key={item.name}
                    to={item.href}
                    end={item.href === "/admin"}
                    onClick={() => isMobile && setMobileMenuOpen(false)}
                    data-tour={item.tourId}
                    className={({ isActive }) =>
                      `group relative flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 ${
                        isActive
                          ? "bg-primary text-primary-foreground shadow-sm"
                          : "text-muted-foreground hover:text-foreground hover:bg-muted/80"
                      }`
                    }
                  >
                    {({ isActive }) => (
                      <>
                        <div className={`p-1.5 rounded-lg transition-colors ${
                          isActive 
                            ? "bg-primary-foreground/20" 
                            : "bg-transparent group-hover:bg-muted"
                        }`}>
                          <item.icon className="w-4 h-4" />
                        </div>
                        <span className="flex-1">{item.name}</span>
                        {badge}
                      </>
                    )}
                  </NavLink>
                );
              })}

              {/* Collapsible submenus */}
              {vitrineSubmenus.map((submenu) => (
                <CollapsibleSubmenu 
                  key={submenu.name} 
                  submenu={submenu} 
                  onItemClick={() => isMobile && setMobileMenuOpen(false)}
                />
              ))}
            </div>
          )}

          {/* MARKETPLACE Section */}
          <div className="space-y-1">
            <div className="text-[10px] font-bold tracking-wider text-muted-foreground/70 px-3 mb-2">
              {isBasicPlan ? "MEU NEGÓCIO" : "MARKETPLACE"}
            </div>
            {marketplaceNavigation.map((item) => (
              <NavLink
                key={item.name}
                to={item.href}
                end={item.href === "/admin"}
                onClick={() => isMobile && setMobileMenuOpen(false)}
                data-tour={item.tourId}
                className={({ isActive }) =>
                  `group relative flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 ${
                    isActive
                      ? "bg-primary text-primary-foreground shadow-sm"
                      : "text-muted-foreground hover:text-foreground hover:bg-muted/80"
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <div className={`p-1.5 rounded-lg transition-colors ${
                      isActive 
                        ? "bg-primary-foreground/20" 
                        : "bg-transparent group-hover:bg-muted"
                    }`}>
                      <item.icon className="w-4 h-4" />
                    </div>
                    <span className="flex-1">{item.name}</span>
                  </>
                )}
              </NavLink>
            ))}

            {/* Upgrade CTA for Basic plan */}
            {isBasicPlan && (
              <div className="mt-3 mx-1 p-3 rounded-xl bg-gradient-to-br from-primary/10 to-primary/5 border border-primary/20">
                <div className="flex items-center gap-2 mb-2">
                  <Sparkles className="w-4 h-4 text-primary" />
                  <span className="text-xs font-semibold text-primary">Plano Profissional</span>
                </div>
                <p className="text-[10px] text-muted-foreground mb-2">
                  Desbloqueie vendas online, gestão de produtos e muito mais!
                </p>
                <Button 
                  size="sm" 
                  variant="default"
                  className="w-full h-7 text-xs"
                  onClick={() => navigate("/admin/my-plan")}
                >
                  Fazer Upgrade
                </Button>
              </div>
            )}
          </div>

          {/* CONTA Section */}
          <div className="space-y-1">
            <div className="text-[10px] font-bold tracking-wider text-muted-foreground/70 px-3 mb-2">CONTA</div>
            <CollapsibleSubmenu 
              submenu={accountSubmenu} 
              onItemClick={() => isMobile && setMobileMenuOpen(false)}
            />
            {accountDirectLinks.map((item) => (
              <NavLink
                key={item.name}
                to={item.href}
                onClick={() => isMobile && setMobileMenuOpen(false)}
                data-tour={item.tourId}
                className={({ isActive }) =>
                  `group relative flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 ${
                    isActive
                      ? "bg-primary text-primary-foreground shadow-sm"
                      : "text-muted-foreground hover:text-foreground hover:bg-muted/80"
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <div className={`p-1.5 rounded-lg transition-colors ${
                      isActive ? "bg-primary-foreground/20" : "bg-transparent group-hover:bg-muted"
                    }`}>
                      <item.icon className="w-4 h-4" />
                    </div>
                    <span className="flex-1">{item.name}</span>
                  </>
                )}
              </NavLink>
            ))}
          </div>
        </nav>
      </ScrollArea>

      {/* Fixed Footer Area */}
      <div className="shrink-0 border-t border-border/50 bg-muted/10">
        {/* Store Card - Only for Professional plan */}
        {store && !isBasicPlan && (
          <div className="p-3">
            <div className="p-3 rounded-xl bg-gradient-to-br from-muted/80 to-muted/40 border border-border/50">
              <div className="text-[10px] font-bold tracking-wider text-muted-foreground/70 mb-2">SUA VITRINE</div>
              <div className="flex items-center gap-2.5 mb-3">
                {store.logo_url ? (
                  <img src={store.logo_url} alt={store.name} className="w-9 h-9 rounded-lg object-cover ring-2 ring-background shadow-sm" />
                ) : (
                  <div className="w-9 h-9 rounded-lg bg-primary flex items-center justify-center text-primary-foreground text-sm font-bold shadow-sm">
                    {store.name.charAt(0).toUpperCase()}
                  </div>
                )}
                <div className="flex-1 min-w-0">
                  <div className="font-semibold text-sm truncate">{store.name}</div>
                  <div className="flex items-center gap-1">
                    <div className="w-1.5 h-1.5 rounded-full bg-success animate-pulse" />
                    <span className="text-[10px] text-muted-foreground">Ativa</span>
                  </div>
                </div>
              </div>
              <div className="flex gap-2">
                <Button 
                  variant="secondary" 
                  size="sm" 
                  className="flex-1 gap-1.5 h-8 text-xs font-medium shadow-sm" 
                  onClick={copyStoreLink}
                  data-tour="copy-link"
                >
                  <Copy className="w-3 h-3" />
                  Copiar
                </Button>
                <Button variant="outline" size="sm" className="flex-1 gap-1.5 h-8 text-xs font-medium" onClick={viewStore}>
                  <Eye className="w-3 h-3" />
                  Preview
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* Marketplace Card - Only for Basic plan */}
        {store && isBasicPlan && (
          <div className="p-3">
            <div className="p-3 rounded-xl bg-gradient-to-br from-muted/80 to-muted/40 border border-border/50">
              <div className="text-[10px] font-bold tracking-wider text-muted-foreground/70 mb-2">SEU NEGÓCIO</div>
              <div className="flex items-center gap-2.5 mb-3">
                {store.logo_url ? (
                  <img src={store.logo_url} alt={store.name} className="w-9 h-9 rounded-lg object-cover ring-2 ring-background shadow-sm" />
                ) : (
                  <div className="w-9 h-9 rounded-lg bg-primary flex items-center justify-center text-primary-foreground text-sm font-bold shadow-sm">
                    {store.name.charAt(0).toUpperCase()}
                  </div>
                )}
                <div className="flex-1 min-w-0">
                  <div className="font-semibold text-sm truncate">{store.name}</div>
                  <div className="flex items-center gap-1">
                    <Globe className="w-3 h-3 text-muted-foreground" />
                    <span className="text-[10px] text-muted-foreground">Marketplace</span>
                  </div>
                </div>
              </div>
              <Button 
                variant="secondary" 
                size="sm" 
                className="w-full gap-1.5 h-8 text-xs font-medium shadow-sm" 
                onClick={() => navigate("/admin/marketplace")}
              >
                <Globe className="w-3 h-3" />
                Gerenciar Negócio
              </Button>
            </div>
          </div>
        )}

        {/* Tour Button & Super Admin */}
        <div className="px-3 pb-2 space-y-2">
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="sm"
                  className="w-full gap-2 h-8 text-xs text-muted-foreground hover:text-foreground"
                  onClick={startTour}
                >
                  <HelpCircle className="w-3.5 h-3.5" />
                  Ver Tour Guiado
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                <p>Reveja o tour de apresentação</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>

          {isAdmin && (
            <Button 
              variant="outline" 
              size="sm" 
              className="w-full gap-2 h-8 text-xs border-purple-200 hover:bg-purple-100 dark:border-purple-800 dark:hover:bg-purple-900/30"
              onClick={() => navigate('/superadmin')}
            >
              <Shield className="w-3.5 h-3.5 text-purple-600 dark:text-purple-400" />
              <span className="text-purple-600 dark:text-purple-400">Painel Master</span>
            </Button>
          )}
        </div>
      </div>

      {/* User Footer - Fixed */}
      <div className="shrink-0 p-3 border-t border-border/50 bg-muted/20">
        <div className="flex items-center gap-2.5">
          <Avatar className="h-9 w-9 ring-2 ring-background shadow-sm">
            <AvatarFallback className="bg-primary text-primary-foreground text-xs font-semibold">
              {user?.email?.charAt(0).toUpperCase() || "U"}
            </AvatarFallback>
          </Avatar>
          <div className="flex-1 min-w-0">
            <div className="font-semibold text-sm truncate">{user?.email?.split("@")[0] || "Usuário"}</div>
            <div className="text-[10px] text-muted-foreground truncate">{user?.email || ""}</div>
          </div>
          <Button 
            variant="ghost" 
            size="icon" 
            className="h-8 w-8 text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors" 
            onClick={handleLogout}
          >
            <LogOut className="w-4 h-4" />
          </Button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50/50">
      {/* Guided Tour */}
      <GuidedTour
        isOpen={isTourOpen}
        onComplete={handleTourComplete}
        onSkip={handleTourSkip}
      />

      {/* Mobile Header */}
      {isMobile && (
        <header className="fixed top-0 left-0 right-0 h-14 bg-background/95 backdrop-blur-lg border-b border-border/50 z-50 flex items-center justify-between px-4 shadow-soft">
          <div className="flex items-center">
            <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon" className="mr-3 hover:bg-muted/80">
                  <Menu className="h-5 w-5" />
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="w-72 p-0">
                <div className="h-full flex flex-col">
                  <SidebarContent />
                </div>
              </SheetContent>
            </Sheet>
            <img src={vitrineLogo} alt="Vitrine Digital" className="h-9 w-auto" />
          </div>
          {isDashboard && <NotificationBell />}
        </header>
      )}

      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex fixed left-0 top-0 h-screen w-60 bg-background border-r border-border/50 flex-col shadow-soft">
        <SidebarContent />
      </aside>

      {/* Desktop Notification Bell - Only on Dashboard */}
      {!isMobile && isDashboard && (
        <div className="hidden lg:block fixed top-4 right-6 z-40">
          <NotificationBell />
        </div>
      )}

      {/* Main Content */}
      <main className={`min-h-screen bg-muted/30 ${isMobile ? 'p-4 pt-20' : 'lg:ml-60 p-6'}`}>
        <Outlet />
      </main>

      {/* Global Popup for Admin */}
      <GlobalPopup position="admin" />

      {/* Floating WhatsApp Support Button */}
      <FloatingWhatsAppButton />
    </div>
  );
};

export default AdminLayout;