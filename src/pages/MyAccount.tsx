import { useSearchParams, Link } from "react-router-dom";
import { CustomerLayout } from "@/components/customer/CustomerLayout";
import { ProfileTab } from "@/components/customer/ProfileTab";
import { OrdersTab } from "@/components/customer/OrdersTab";
import { FavoritesTab } from "@/components/customer/FavoritesTab";
import { NotificationsTab } from "@/components/customer/NotificationsTab";
import { AlertsTab } from "@/components/customer/AlertsTab";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useUnifiedAuth } from "@/hooks/useUnifiedAuth";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { AlertCircle, Plus, Store, Bell, BellRing } from "lucide-react";
import { useState } from "react";
import { CreateCustomerProfileModal } from "@/components/customer/CreateCustomerProfileModal";
import { useQueryClient } from "@tanstack/react-query";
import { useSmartNotifications } from "@/hooks/useSmartNotifications";
import { useAvailabilityAlerts } from "@/hooks/useAvailabilityAlerts";

const MyAccount = () => {
  const [searchParams] = useSearchParams();
  const defaultTab = searchParams.get("tab") || "profile";
  const { isCustomer, isStoreOwner, userId, userEmail, isLoading } = useUnifiedAuth();
  const queryClient = useQueryClient();
  const [showCreateModal, setShowCreateModal] = useState(false);

  if (isLoading) {
    return (
      <CustomerLayout>
        <div className="max-w-4xl mx-auto">
          <div className="animate-pulse space-y-4">
            <div className="h-8 bg-muted rounded w-1/3" />
            <div className="h-64 bg-muted rounded" />
          </div>
        </div>
      </CustomerLayout>
    );
  }

  // Store owner without customer profile
  if (isStoreOwner && !isCustomer) {
    return (
      <CustomerLayout>
        <div className="max-w-4xl mx-auto space-y-4">
          <h1 className="text-3xl font-bold">Minha Conta</h1>

          <Alert>
            <AlertCircle className="h-4 w-4" />
            <AlertTitle>Perfil de Comprador Necessário</AlertTitle>
            <AlertDescription>
              Você ainda não tem um perfil de comprador. Crie um perfil para poder fazer compras no marketplace.
            </AlertDescription>
          </Alert>

          <div className="flex gap-2">
            <Button onClick={() => setShowCreateModal(true)}>
              <Plus className="mr-2 h-4 w-4" />
              Criar Perfil de Comprador
            </Button>
            <Button variant="outline" asChild>
              <Link to="/admin">
                <Store className="mr-2 h-4 w-4" />
                Ir para Painel da Loja
              </Link>
            </Button>
          </div>

          {showCreateModal && userId && userEmail && (
            <CreateCustomerProfileModal
              open={showCreateModal}
              onOpenChange={setShowCreateModal}
              userId={userId}
              userEmail={userEmail}
              onSuccess={() => {
                queryClient.invalidateQueries({ queryKey: ["customer"] });
                queryClient.invalidateQueries({ queryKey: ["unified-auth"] });
                setShowCreateModal(false);
              }}
            />
          )}
        </div>
      </CustomerLayout>
    );
  }

  return (
    <CustomerLayout>
      <div className="max-w-4xl mx-auto">
        <h1 className="text-3xl font-bold mb-6">Minha Conta</h1>

        <Tabs defaultValue={defaultTab} className="w-full">
          <TabsList className="flex w-full overflow-x-auto md:grid md:grid-cols-5 gap-1">
            <TabsTrigger value="profile">Perfil</TabsTrigger>
            <TabsTrigger value="orders">Compras</TabsTrigger>
            <TabsTrigger value="favorites">Favoritos</TabsTrigger>
            <TabsTrigger value="alerts" className="gap-1">
              <BellRing className="h-4 w-4" />
              Alertas
            </TabsTrigger>
            <TabsTrigger value="notifications" className="gap-1">
              <Bell className="h-4 w-4" />
              Notificações
            </TabsTrigger>
          </TabsList>

          <TabsContent value="profile" className="mt-6">
            <ProfileTab />
          </TabsContent>

          <TabsContent value="orders" className="mt-6">
            <OrdersTab />
          </TabsContent>

          <TabsContent value="favorites" className="mt-6">
            <FavoritesTab />
          </TabsContent>

          <TabsContent value="alerts" className="mt-6">
            <AlertsTab />
          </TabsContent>

          <TabsContent value="notifications" className="mt-6">
            <NotificationsTab />
          </TabsContent>
        </Tabs>
      </div>
    </CustomerLayout>
  );
};

export default MyAccount;
