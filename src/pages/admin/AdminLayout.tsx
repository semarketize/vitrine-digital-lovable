import { Outlet, NavLink, useNavigate } from "react-router-dom";
import { LayoutDashboard, Package, ShoppingBag, Tag, Settings, Store, Copy, Eye, LogOut, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import vitrineLogo from "@/assets/vitrine-digital-logo.png";

const AdminLayout = () => {
  const navigate = useNavigate();
  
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
    navigate("/admin/preview");
  };

  return (
    <div className="min-h-screen bg-slate-50/50">
      {/* Sidebar */}
      <aside className="fixed left-0 top-0 h-screen w-56 bg-background border-r border-border flex flex-col">
        <div className="p-4">
          <div className="flex items-center justify-center">
            <img 
              src={vitrineLogo} 
              alt="Vitrine Digital" 
              className="h-10 w-auto"
            />
          </div>
        </div>

        <nav className="flex-1 px-3">
          <div className="space-y-0.5">
            {navigation.map((item) => (
              <NavLink
                key={item.name}
                to={item.href}
                end={item.href === "/admin"}
                className={({ isActive }) =>
                  `flex items-center gap-2.5 px-3 py-2 rounded-md text-sm transition-colors ${
                    isActive
                      ? "bg-primary text-primary-foreground font-medium"
                      : "text-foreground hover:bg-muted"
                  }`
                }
              >
                <item.icon className="w-4 h-4" />
                {item.name}
              </NavLink>
            ))}
          </div>

          {store && (
            <div className="mt-6 p-3 border rounded-md bg-muted/40">
              <div className="text-xs font-semibold mb-2 text-muted-foreground">SUA VITRINE</div>
              <div className="flex items-center gap-2 mb-2">
                {store.logo_url ? (
                  <img src={store.logo_url} alt={store.name} className="w-8 h-8 rounded object-cover" />
                ) : (
                  <div className="w-8 h-8 rounded bg-primary flex items-center justify-center text-primary-foreground text-xs font-bold">
                    {store.name.charAt(0).toUpperCase()}
                  </div>
                )}
                <div className="flex-1 min-w-0">
                  <div className="font-semibold text-xs truncate">{store.name}</div>
                  <div className="text-[10px] text-muted-foreground">Ativa</div>
                </div>
              </div>
              <div className="space-y-1">
                <Button variant="outline" size="sm" className="w-full gap-2 h-7 text-xs" onClick={copyStoreLink}>
                  <Copy className="w-3 h-3" />
                  Copiar Link
                </Button>
                <Button variant="outline" size="sm" className="w-full gap-2 h-7 text-xs" onClick={viewStore}>
                  <Eye className="w-3 h-3" />
                  Preview
                </Button>
              </div>
            </div>
          )}
        </nav>

        <div className="p-3 border-t border-border">
          <div className="flex items-center gap-2">
            <Avatar className="h-8 w-8">
              <AvatarFallback className="bg-primary text-primary-foreground text-xs">
                {user?.email?.charAt(0).toUpperCase() || "U"}
              </AvatarFallback>
            </Avatar>
            <div className="flex-1 min-w-0">
              <div className="font-semibold text-xs truncate">{user?.email?.split("@")[0] || "Usuário"}</div>
              <div className="text-[10px] text-muted-foreground truncate">{user?.email || ""}</div>
            </div>
            <Button variant="ghost" size="icon" className="h-8 w-8" onClick={handleLogout}>
              <LogOut className="w-3.5 h-3.5" />
            </Button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="ml-56 p-6">
        <Outlet />
      </main>
    </div>
  );
};

export default AdminLayout;
