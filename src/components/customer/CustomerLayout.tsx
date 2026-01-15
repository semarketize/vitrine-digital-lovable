import { Link, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { LogOut, User, ShoppingBag, Store, Bell } from "lucide-react";
import { toast } from "sonner";
import vitrineLogo from "@/assets/vitrine-digital-logo.png";
import { useQueryClient } from "@tanstack/react-query";
import { performFullLogout } from "@/lib/authUtils";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { useUnifiedAuth } from "@/hooks/useUnifiedAuth";
import { SmartNotificationBell } from "@/components/customer/SmartNotificationBell";
import { BottomNavigation } from "@/components/marketplace/BottomNavigation";

interface CustomerLayoutProps {
  children: React.ReactNode;
}

export const CustomerLayout = ({ children }: CustomerLayoutProps) => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { customer, isStoreOwner, displayName } = useUnifiedAuth();

  const handleLogout = async () => {
    await performFullLogout(queryClient, navigate, "/");
    toast.success("Logout realizado com sucesso");
  };

  const getInitials = (name: string) => {
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);
  };

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container flex h-16 items-center justify-between">
          <Link to="/" className="flex items-center space-x-2">
            <img src={vitrineLogo} alt="Vitrine Digital" className="h-8" />
          </Link>

          <div className="flex items-center gap-2">
            <SmartNotificationBell />
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" className="relative h-10 w-10 rounded-full">
                  <Avatar>
                    <AvatarFallback>
                      {displayName ? getInitials(displayName) : "?"}
                    </AvatarFallback>
                  </Avatar>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                {isStoreOwner && (
                  <>
                    <DropdownMenuItem onClick={() => navigate("/admin")}>
                      <Store className="mr-2 h-4 w-4" />
                      Painel da Loja
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                  </>
                )}
                <DropdownMenuItem onClick={() => navigate("/minha-conta")}>
                  <User className="mr-2 h-4 w-4" />
                  Minha Conta
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => navigate("/minha-conta?tab=orders")}>
                  <ShoppingBag className="mr-2 h-4 w-4" />
                  Minhas Compras
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => navigate("/minha-conta?tab=notifications")}>
                  <Bell className="mr-2 h-4 w-4" />
                  Notificações
                </DropdownMenuItem>
                <DropdownMenuItem onClick={handleLogout}>
                  <LogOut className="mr-2 h-4 w-4" />
                  Sair
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </header>

      <main className="container py-4 pb-24 md:py-6 md:pb-6">{children}</main>
      
      <BottomNavigation />
    </div>
  );
};
