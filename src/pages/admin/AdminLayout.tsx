import { Outlet, NavLink, useNavigate } from "react-router-dom";
import { LayoutDashboard, Package, ShoppingBag, Tag, Settings, Store, Copy, Eye, LogOut, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useState } from "react";
import StorePreviewDialog from "@/components/admin/StorePreviewDialog";

const AdminLayout = () => {
  const navigate = useNavigate();
  const [previewOpen, setPreviewOpen] = useState(false);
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

  const navigation = [
    { name: "Dashboard", href: "/admin", icon: LayoutDashboard },
    { name: "Produtos", href: "/admin/products", icon: Package },
    { name: "Vendas", href: "/admin/orders", icon: ShoppingBag },
    { name: "Cupons", href: "/admin/coupons", icon: Tag },
    { name: "Configurações", href: "/admin/settings", icon: Settings },
    { name: "Perfil", href: "/admin/profile", icon: User },
  ];

  const handleLogout = async () => {
    await supabase.auth.signOut();
    navigate("/login");
  };

  const copyStoreLink = () => {
    if (store?.slug) {
      const link = `${window.location.origin}/store/${store.slug}`;
      navigator.clipboard.writeText(link);
      toast.success("Link copiado!");
    }
  };

  const viewStore = () => {
    if (store?.slug) {
      setPreviewOpen(true);
    }
  };

  return (
    <div className="min-h-screen bg-muted/20">
      {/* Sidebar */}
      <aside className="fixed left-0 top-0 h-screen w-64 bg-background border-r border-border flex flex-col">
        <div className="p-6">
          <div className="flex items-center gap-2 mb-2">
            <Store className="w-8 h-8 text-primary" />
            <div>
              <div className="font-bold text-lg text-primary">Vitrine</div>
              <div className="font-bold text-lg text-primary">Digital</div>
            </div>
          </div>
        </div>

        <nav className="flex-1 px-4">
          <div className="space-y-1">
            <div className="text-xs font-semibold text-muted-foreground mb-4 px-3">
              GESTÃO DA LOJA
            </div>
            {navigation.map((item) => (
              <NavLink
                key={item.name}
                to={item.href}
                end={item.href === "/admin"}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3 py-2 rounded-lg transition-colors ${
                    isActive
                      ? "bg-primary text-primary-foreground"
                      : "text-foreground hover:bg-muted"
                  }`
                }
              >
                <item.icon className="w-5 h-5" />
                {item.name}
              </NavLink>
            ))}
          </div>

          {store && (
            <div className="mt-8 p-4 bg-muted rounded-lg">
              <div className="text-sm font-semibold mb-2">SUA VITRINE DIGITAL</div>
              <div className="flex items-center gap-2 mb-3">
                {store.logo_url ? (
                  <img src={store.logo_url} alt={store.name} className="w-10 h-10 rounded-lg object-cover" />
                ) : (
                  <div className="w-10 h-10 rounded-lg bg-primary flex items-center justify-center text-primary-foreground font-bold">
                    {store.name.charAt(0).toUpperCase()}
                  </div>
                )}
                <div className="flex-1">
                  <div className="font-semibold text-sm">{store.name}</div>
                  <div className="text-xs text-muted-foreground">Ativa e funcionando</div>
                </div>
              </div>
              <Button variant="outline" size="sm" className="w-full gap-2 mb-2" onClick={copyStoreLink}>
                <Copy className="w-3 h-3" />
                Copiar Link da sua Vitrine
              </Button>
              <Button variant="outline" size="sm" className="w-full gap-2" onClick={viewStore}>
                <Eye className="w-3 h-3" />
                Preview da Vitrine
              </Button>
            </div>
          )}
        </nav>

        <div className="p-4 border-t border-border">
          <div className="flex items-center gap-3">
            <Avatar>
              <AvatarFallback className="bg-primary text-primary-foreground">
                {user?.email?.charAt(0).toUpperCase() || "U"}
              </AvatarFallback>
            </Avatar>
            <div className="flex-1">
              <div className="font-semibold text-sm">{user?.email?.split("@")[0] || "Usuário"}</div>
              <div className="text-xs text-muted-foreground truncate">{user?.email || ""}</div>
            </div>
            <Button variant="ghost" size="icon" onClick={handleLogout}>
              <LogOut className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="ml-64 p-8">
        <Outlet />
      </main>

      {/* Onboarding Helper */}
      <Button
        className="fixed bottom-6 right-6 z-50 w-14 h-14 rounded-full bg-primary hover:bg-primary/90 shadow-lg"
        size="icon"
      >
        <div className="relative">
          <div className="w-6 h-6 text-primary-foreground">✨</div>
          <div className="absolute -top-1 -right-1 w-3 h-3 bg-destructive rounded-full" />
        </div>
      </Button>

      {store && (
        <StorePreviewDialog
          open={previewOpen}
          onOpenChange={setPreviewOpen}
          storeSlug={store.slug}
        />
      )}
    </div>
  );
};

export default AdminLayout;
