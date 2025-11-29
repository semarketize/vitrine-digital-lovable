import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { 
  Search, 
  Store, 
  ShoppingBag, 
  Shield, 
  Eye, 
  Ban,
  CheckCircle,
  Users as UsersIcon
} from "lucide-react";
import { toast } from "sonner";
import { 
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";

interface UserWithDetails {
  id: string;
  email: string;
  created_at: string;
  last_sign_in_at: string | null;
  is_customer: boolean;
  customer_name?: string;
  customer_phone?: string;
  is_store_owner: boolean;
  store_name?: string;
  store_id?: string;
  is_admin: boolean;
}

const SuperAdminUsers = () => {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedUser, setSelectedUser] = useState<UserWithDetails | null>(null);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const queryClient = useQueryClient();

  // Fetch all users with their roles
  const { data: users, isLoading } = useQuery({
    queryKey: ["superadmin-users"],
    queryFn: async () => {
      // Get all customers
      const { data: customers, error: customersError } = await supabase
        .from("customers")
        .select("id, name, email, phone, created_at");
      
      if (customersError) throw customersError;

      // Get all store owners
      const { data: stores, error: storesError } = await supabase
        .from("stores")
        .select("id, name, user_id, created_at");
      
      if (storesError) throw storesError;

      // Get all admins
      const { data: admins, error: adminsError } = await supabase
        .from("user_roles")
        .select("user_id")
        .eq("role", "admin");
      
      if (adminsError) throw adminsError;

      const adminIds = new Set(admins?.map(a => a.user_id) || []);
      const storeOwnerMap = new Map(stores?.map(s => [s.user_id, s]) || []);
      const customerMap = new Map(customers?.map(c => [c.id, c]) || []);

      // Combine all unique user IDs
      const allUserIds = new Set([
        ...(customers?.map(c => c.id) || []),
        ...(stores?.map(s => s.user_id) || []),
        ...adminIds
      ]);

      const usersWithDetails: UserWithDetails[] = Array.from(allUserIds).map(userId => {
        const customer = customerMap.get(userId);
        const store = storeOwnerMap.get(userId);
        const isAdmin = adminIds.has(userId);

        return {
          id: userId,
          email: customer?.email || "Verificar no perfil",
          created_at: customer?.created_at || store?.created_at || new Date().toISOString(),
          last_sign_in_at: null,
          is_customer: !!customer,
          customer_name: customer?.name,
          customer_phone: customer?.phone,
          is_store_owner: !!store,
          store_name: store?.name,
          store_id: store?.id,
          is_admin: isAdmin,
        };
      });

      return usersWithDetails.sort((a, b) => 
        new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      );
    },
  });

  // Promote user to admin
  const promoteToAdminMutation = useMutation({
    mutationFn: async (userId: string) => {
      const { error } = await supabase
        .from("user_roles")
        .insert({ user_id: userId, role: "admin" });
      
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Usuário promovido a administrador!");
      queryClient.invalidateQueries({ queryKey: ["superadmin-users"] });
    },
    onError: (error) => {
      toast.error("Erro ao promover usuário: " + error.message);
    },
  });

  // Filter users based on search and tab
  const filterUsers = (users: UserWithDetails[], type: "all" | "customers" | "store_owners" | "admins") => {
    let filtered = users;

    // Filter by type
    if (type === "customers") {
      filtered = filtered.filter(u => u.is_customer);
    } else if (type === "store_owners") {
      filtered = filtered.filter(u => u.is_store_owner);
    } else if (type === "admins") {
      filtered = filtered.filter(u => u.is_admin);
    }

    // Filter by search query
    if (searchQuery) {
      filtered = filtered.filter(u => 
        u.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
        u.customer_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        u.store_name?.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    return filtered;
  };

  const showUserDetails = (user: UserWithDetails) => {
    setSelectedUser(user);
    setDetailsOpen(true);
  };

  const UserTable = ({ users }: { users: UserWithDetails[] }) => (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Usuário</TableHead>
          <TableHead>Tipo</TableHead>
          <TableHead>Cadastro</TableHead>
          <TableHead>Último Acesso</TableHead>
          <TableHead>Status</TableHead>
          <TableHead className="text-right">Ações</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {users.map((user) => (
          <TableRow key={user.id}>
            <TableCell>
              <div className="flex items-center gap-3">
                <Avatar className="h-8 w-8">
                  <AvatarFallback className="bg-purple-100 text-purple-600 text-xs">
                    {user.email.charAt(0).toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                <div>
                  <div className="font-medium text-sm">
                    {user.customer_name || user.store_name || user.email.split("@")[0]}
                  </div>
                  <div className="text-xs text-muted-foreground">{user.email}</div>
                </div>
              </div>
            </TableCell>
            <TableCell>
              <div className="flex flex-wrap gap-1">
                {user.is_admin && (
                  <Badge variant="default" className="bg-purple-600">
                    <Shield className="w-3 h-3 mr-1" />
                    Admin
                  </Badge>
                )}
                {user.is_store_owner && (
                  <Badge variant="secondary">
                    <Store className="w-3 h-3 mr-1" />
                    Lojista
                  </Badge>
                )}
                {user.is_customer && (
                  <Badge variant="outline">
                    <ShoppingBag className="w-3 h-3 mr-1" />
                    Cliente
                  </Badge>
                )}
              </div>
            </TableCell>
            <TableCell className="text-sm">
              {new Date(user.created_at).toLocaleDateString("pt-BR")}
            </TableCell>
            <TableCell className="text-sm">
              {user.last_sign_in_at 
                ? new Date(user.last_sign_in_at).toLocaleDateString("pt-BR")
                : "-"}
            </TableCell>
            <TableCell>
              <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">
                <CheckCircle className="w-3 h-3 mr-1" />
                Ativo
              </Badge>
            </TableCell>
            <TableCell className="text-right">
              <div className="flex gap-2 justify-end">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => showUserDetails(user)}
                >
                  <Eye className="w-4 h-4" />
                </Button>
                {!user.is_admin && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => promoteToAdminMutation.mutate(user.id)}
                    disabled={promoteToAdminMutation.isPending}
                  >
                    <Shield className="w-4 h-4 mr-1" />
                    Promover
                  </Button>
                )}
              </div>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-12 w-64" />
        <Card>
          <CardHeader>
            <Skeleton className="h-6 w-48" />
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {[...Array(5)].map((_, i) => (
                <Skeleton key={i} className="h-16 w-full" />
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  const allUsers = users || [];
  const customerCount = allUsers.filter(u => u.is_customer).length;
  const storeOwnerCount = allUsers.filter(u => u.is_store_owner).length;
  const adminCount = allUsers.filter(u => u.is_admin).length;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold bg-gradient-to-r from-purple-600 to-blue-600 bg-clip-text text-transparent">
          Gestão de Usuários
        </h1>
        <p className="text-muted-foreground mt-1">
          {allUsers.length} usuários cadastrados na plataforma
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <UsersIcon className="w-5 h-5" />
            Todos os Usuários
          </CardTitle>
          <CardDescription>
            Gerencie clientes, lojistas e administradores
          </CardDescription>
        </CardHeader>
        <CardContent>
          {/* Search */}
          <div className="mb-6">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Buscar por email, nome ou loja..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9"
              />
            </div>
          </div>

          {/* Tabs */}
          <Tabs defaultValue="all">
            <TabsList className="mb-4">
              <TabsTrigger value="all">
                Todos ({allUsers.length})
              </TabsTrigger>
              <TabsTrigger value="customers">
                Clientes ({customerCount})
              </TabsTrigger>
              <TabsTrigger value="store_owners">
                Lojistas ({storeOwnerCount})
              </TabsTrigger>
              <TabsTrigger value="admins">
                Admins ({adminCount})
              </TabsTrigger>
            </TabsList>

            <TabsContent value="all">
              <UserTable users={filterUsers(allUsers, "all")} />
            </TabsContent>

            <TabsContent value="customers">
              <UserTable users={filterUsers(allUsers, "customers")} />
            </TabsContent>

            <TabsContent value="store_owners">
              <UserTable users={filterUsers(allUsers, "store_owners")} />
            </TabsContent>

            <TabsContent value="admins">
              <UserTable users={filterUsers(allUsers, "admins")} />
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>

      {/* User Details Dialog */}
      <Dialog open={detailsOpen} onOpenChange={setDetailsOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Detalhes do Usuário</DialogTitle>
            <DialogDescription>
              Informações completas sobre este usuário
            </DialogDescription>
          </DialogHeader>
          {selectedUser && (
            <div className="space-y-4">
              <div>
                <div className="text-sm font-medium text-muted-foreground">Email</div>
                <div className="text-sm">{selectedUser.email}</div>
              </div>
              <div>
                <div className="text-sm font-medium text-muted-foreground">ID</div>
                <div className="text-xs font-mono bg-muted px-2 py-1 rounded">
                  {selectedUser.id}
                </div>
              </div>
              {selectedUser.customer_name && (
                <>
                  <div>
                    <div className="text-sm font-medium text-muted-foreground">Nome (Cliente)</div>
                    <div className="text-sm">{selectedUser.customer_name}</div>
                  </div>
                  <div>
                    <div className="text-sm font-medium text-muted-foreground">Telefone</div>
                    <div className="text-sm">{selectedUser.customer_phone}</div>
                  </div>
                </>
              )}
              {selectedUser.store_name && (
                <div>
                  <div className="text-sm font-medium text-muted-foreground">Loja</div>
                  <div className="text-sm">{selectedUser.store_name}</div>
                </div>
              )}
              <div>
                <div className="text-sm font-medium text-muted-foreground">Tipos de Conta</div>
                <div className="flex flex-wrap gap-2 mt-1">
                  {selectedUser.is_admin && (
                    <Badge className="bg-purple-600">Admin</Badge>
                  )}
                  {selectedUser.is_store_owner && (
                    <Badge variant="secondary">Lojista</Badge>
                  )}
                  {selectedUser.is_customer && (
                    <Badge variant="outline">Cliente</Badge>
                  )}
                </div>
              </div>
              <div>
                <div className="text-sm font-medium text-muted-foreground">Data de Cadastro</div>
                <div className="text-sm">
                  {new Date(selectedUser.created_at).toLocaleString("pt-BR")}
                </div>
              </div>
              {selectedUser.last_sign_in_at && (
                <div>
                  <div className="text-sm font-medium text-muted-foreground">Último Acesso</div>
                  <div className="text-sm">
                    {new Date(selectedUser.last_sign_in_at).toLocaleString("pt-BR")}
                  </div>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default SuperAdminUsers;
