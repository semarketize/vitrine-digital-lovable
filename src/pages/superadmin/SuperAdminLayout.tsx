import { Outlet, NavLink, useNavigate } from "react-router-dom";
import { Shield, Users, Store, BarChart3, Settings, LogOut, Menu, Megaphone, LayoutGrid, CreditCard, DollarSign, Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import vitrineLogo from "@/assets/vitrine-digital-logo.png";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { useIsMobile } from "@/hooks/use-mobile";
import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { performFullLogout } from "@/lib/authUtils";
import { toast } from "sonner";

const SuperAdminLayout = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const isMobile = useIsMobile();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  
  const { data: user } = useQuery({
    queryKey: ["user"],
    queryFn: async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");
      return user;
    },
  });

  const navigation = [
    { name: "Dashboard", href: "/superadmin", icon: Shield },
    { name: "Usuários", href: "/superadmin/users", icon: Users },
    { name: "Lojas", href: "/superadmin/stores", icon: Store },
    { name: "Planos", href: "/superadmin/plans", icon: CreditCard },
    { name: "Marketplace", href: "/superadmin/marketplace", icon: LayoutGrid },
    { name: "Relatórios", href: "/superadmin/reports", icon: BarChart3 },
    { name: "Marketing", href: "/superadmin/marketing", icon: Megaphone },
    { name: "Financeiro", href: "/superadmin/finance", icon: DollarSign },
    { name: "Segurança", href: "/superadmin/security", icon: Lock },
    { name: "Configurações", href: "/superadmin/settings", icon: Settings },
  ];

  const handleLogout = async () => {
    await performFullLogout(queryClient, navigate, "/");
    toast.success("Logout realizado com sucesso");
  };

  const SidebarContent = () => (
    <>
      <div className="p-4 bg-gradient-to-br from-purple-600 to-blue-600">
        <div className="flex items-center justify-center mb-2">
          <img 
            src={vitrineLogo} 
            alt="Vitrine Digital" 
            className="h-10 w-auto brightness-0 invert"
          />
        </div>
        <div className="text-center">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/20 backdrop-blur-sm">
            <Shield className="w-3 h-3 text-white" />
            <span className="text-xs font-bold text-white tracking-wider">PAINEL MASTER</span>
          </div>
        </div>
      </div>

      <nav className="flex-1 px-3 py-4">
        <div className="space-y-0.5">
          {navigation.map((item) => (
            <NavLink
              key={item.name}
              to={item.href}
              end={item.href === "/superadmin"}
              onClick={() => isMobile && setMobileMenuOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-2.5 px-3 py-2.5 rounded-md text-sm transition-colors ${
                  isActive
                    ? "bg-gradient-to-r from-purple-600 to-blue-600 text-white font-medium shadow-md"
                    : "text-foreground hover:bg-purple-50 dark:hover:bg-purple-950/20"
                }`
              }
            >
              <item.icon className="w-4 h-4" />
              {item.name}
            </NavLink>
          ))}
        </div>
      </nav>

      <div className="p-3 border-t border-border bg-muted/30">
        <div className="flex items-center gap-2">
          <Avatar className="h-8 w-8 ring-2 ring-purple-600">
            <AvatarFallback className="bg-gradient-to-br from-purple-600 to-blue-600 text-white text-xs">
              {user?.email?.charAt(0).toUpperCase() || "A"}
            </AvatarFallback>
          </Avatar>
          <div className="flex-1 min-w-0">
            <div className="font-semibold text-xs truncate">{user?.email?.split("@")[0] || "Admin"}</div>
            <div className="text-[10px] text-muted-foreground truncate">Administrador</div>
          </div>
          <Button variant="ghost" size="icon" className="h-8 w-8 hover:bg-red-100 hover:text-red-600" onClick={handleLogout}>
            <LogOut className="w-3.5 h-3.5" />
          </Button>
        </div>
      </div>
    </>
  );

  return (
    <div className="min-h-screen bg-slate-50/50">
      {/* Mobile Header */}
      {isMobile && (
        <header className="fixed top-0 left-0 right-0 h-14 bg-gradient-to-r from-purple-600 to-blue-600 border-b border-purple-700/50 z-50 flex items-center px-4">
          <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="mr-3 text-white hover:bg-white/20">
                <Menu className="h-5 w-5" />
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="w-64 p-0">
              <div className="h-full flex flex-col">
                <SidebarContent />
              </div>
            </SheetContent>
          </Sheet>
          <img src={vitrineLogo} alt="Vitrine Digital" className="h-8 w-auto brightness-0 invert" />
          <div className="ml-2 text-xs text-white/90 font-medium">ADMIN</div>
        </header>
      )}

      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex fixed left-0 top-0 h-screen w-64 bg-background border-r border-purple-200 dark:border-purple-900/30 flex-col shadow-lg">
        <SidebarContent />
      </aside>

      {/* Main Content */}
      <main className={`p-6 ${isMobile ? 'pt-20' : 'lg:ml-64'}`}>
        <Outlet />
      </main>
    </div>
  );
};

export default SuperAdminLayout;
