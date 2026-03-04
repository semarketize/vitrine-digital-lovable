import { useState, useMemo, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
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
  Users as UsersIcon,
  UserX,
  UserCheck,
  AlertTriangle,
  CreditCard,
  Star,
  UserPlus,
  Pencil,
  Trash2
} from "lucide-react";
import { toast } from "sonner";
import { 
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { Label } from "@/components/ui/label";
import { AssignPlanDialog } from "@/components/superadmin/AssignPlanDialog";
import { CreateUserDialog } from "@/components/superadmin/CreateUserDialog";
import { UserFilters, UserFiltersState, userFiltersDefaults } from "@/components/superadmin/UserFilters";
import { EditUserDialog } from "@/components/superadmin/EditUserDialog";

interface UserStore {
  id: string;
  name: string;
}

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
  stores: UserStore[];
  is_admin: boolean;
  is_suspended?: boolean;
  suspended_at?: string | null;
  suspended_reason?: string | null;
  plan_name?: string;
  plan_slug?: string;
  plan_id?: string;
  subscription_status?: string;
  has_custom_limits?: boolean;
  store_city?: string;
}

const SuperAdminUsers = () => {
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedUser, setSelectedUser] = useState<UserWithDetails | null>(null);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [suspendDialogOpen, setSuspendDialogOpen] = useState(false);
  const [reactivateDialogOpen, setReactivateDialogOpen] = useState(false);
  const [userToSuspend, setUserToSuspend] = useState<UserWithDetails | null>(null);
  const [userToReactivate, setUserToReactivate] = useState<UserWithDetails | null>(null);
  const [suspendReason, setSuspendReason] = useState("");
  const [planDialogOpen, setPlanDialogOpen] = useState(false);
  const [userForPlan, setUserForPlan] = useState<UserWithDetails | null>(null);
  const [createUserDialogOpen, setCreateUserDialogOpen] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [userToEdit, setUserToEdit] = useState<UserWithDetails | null>(null);
  const [demoteDialogOpen, setDemoteDialogOpen] = useState(false);
  const [userToDemote, setUserToDemote] = useState<UserWithDetails | null>(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [userToDelete, setUserToDelete] = useState<UserWithDetails | null>(null);
  const [deleteConfirmEmail, setDeleteConfirmEmail] = useState("");
  const [filters, setFilters] = useState<UserFiltersState>(userFiltersDefaults);
  const queryClient = useQueryClient();

  // Get current user ID
  useEffect(() => {
    supabase.auth.getUser().then(({ data: { user } }) => {
      setCurrentUserId(user?.id || null);
    });
  }, []);

  // Fetch cities for filter
  const { data: cities = [] } = useQuery({
    queryKey: ["filter-cities"],
    queryFn: async () => {
      const { data } = await supabase
        .from("stores")
        .select("city")
        .not("city", "is", null);
      const uniqueCities = [...new Set(data?.map((s) => s.city).filter(Boolean))] as string[];
      return uniqueCities.sort();
    },
  });

  // Fetch plans for filter
  const { data: plans = [] } = useQuery({
    queryKey: ["filter-plans"],
    queryFn: async () => {
      const { data } = await supabase
        .from("subscription_plans")
        .select("id, name")
        .eq("is_active", true)
        .order("display_order");
      return data || [];
    },
  });

  // Fetch all users with their roles and subscriptions
  const { data: users, isLoading } = useQuery({
    queryKey: ["superadmin-users"],
    queryFn: async () => {
      // Get all customers
      const { data: customers, error: customersError } = await supabase
        .from("customers")
        .select("id, name, email, phone, created_at, is_suspended, suspended_at, suspended_reason");
      
      if (customersError) throw customersError;

      // Get all stores with city
      const { data: stores, error: storesError } = await supabase
        .from("stores")
        .select("id, name, user_id, created_at, city");
      
      if (storesError) throw storesError;

      // Get all admins
      const { data: admins, error: adminsError } = await supabase
        .from("user_roles")
        .select("user_id")
        .eq("role", "admin");
      
      if (adminsError) throw adminsError;

      // Get all user subscriptions
      const { data: subscriptions, error: subscriptionsError } = await supabase
        .from("user_subscriptions")
        .select("user_id, status, custom_limits, plan_id, plan:subscription_plans(name, slug)");
      
      if (subscriptionsError) throw subscriptionsError;

      const adminIds = new Set(admins?.map(a => a.user_id) || []);
      const customerMap = new Map(customers?.map(c => [c.id, c]) || []);
      
      // Group stores by user_id
      const storesByUser = new Map<string, { stores: UserStore[]; city?: string }>();
      stores?.forEach(store => {
        const existing = storesByUser.get(store.user_id) || { stores: [], city: undefined };
        existing.stores.push({ id: store.id, name: store.name });
        if (store.city) existing.city = store.city;
        storesByUser.set(store.user_id, existing);
      });

      // Map subscriptions by user_id
      const subscriptionMap = new Map(subscriptions?.map(s => [s.user_id, s]) || []);

      // Combine all unique user IDs
      const allUserIds = new Set([
        ...(customers?.map(c => c.id) || []),
        ...(stores?.map(s => s.user_id) || []),
        ...adminIds
      ]);

      const usersWithDetails: UserWithDetails[] = Array.from(allUserIds).map(userId => {
        const customer = customerMap.get(userId);
        const userStoreData = storesByUser.get(userId) || { stores: [], city: undefined };
        const isAdmin = adminIds.has(userId);
        const subscription = subscriptionMap.get(userId);

        return {
          id: userId,
          email: customer?.email || "Verificar no perfil",
          created_at: customer?.created_at || userStoreData.stores[0]?.id ? stores?.find(s => s.user_id === userId)?.created_at : new Date().toISOString(),
          last_sign_in_at: null,
          is_customer: !!customer,
          customer_name: customer?.name,
          customer_phone: customer?.phone,
          is_store_owner: userStoreData.stores.length > 0,
          store_name: userStoreData.stores[0]?.name,
          store_id: userStoreData.stores[0]?.id,
          stores: userStoreData.stores,
          is_admin: isAdmin,
          is_suspended: customer?.is_suspended || false,
          suspended_at: customer?.suspended_at,
          suspended_reason: customer?.suspended_reason,
          plan_name: (subscription?.plan as any)?.name,
          plan_slug: (subscription?.plan as any)?.slug,
          plan_id: subscription?.plan_id,
          subscription_status: subscription?.status,
          has_custom_limits: !!subscription?.custom_limits,
          store_city: userStoreData.city,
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

      const { data: { user } } = await supabase.auth.getUser();
      await supabase.from("admin_audit_logs").insert({
        admin_user_id: user?.id,
        action_type: "promote_to_admin",
        target_type: "user",
        target_id: userId,
        details: { action: "User promoted to admin" }
      });
    },
    onSuccess: () => {
      toast.success("Usuário promovido a administrador!");
      queryClient.invalidateQueries({ queryKey: ["superadmin-users"] });
    },
    onError: (error) => {
      toast.error("Erro ao promover usuário: " + error.message);
    },
  });

  // Demote user from admin
  const demoteFromAdminMutation = useMutation({
    mutationFn: async (userId: string) => {
      const { error } = await supabase
        .from("user_roles")
        .delete()
        .eq("user_id", userId)
        .eq("role", "admin");
      
      if (error) throw error;

      const { data: { user } } = await supabase.auth.getUser();
      await supabase.from("admin_audit_logs").insert({
        admin_user_id: user?.id,
        action_type: "demote_from_admin",
        target_type: "user",
        target_id: userId,
        details: { action: "User demoted from admin" }
      });
    },
    onSuccess: () => {
      toast.success("Usuário rebaixado com sucesso!");
      queryClient.invalidateQueries({ queryKey: ["superadmin-users"] });
      setDemoteDialogOpen(false);
      setUserToDemote(null);
    },
    onError: (error) => {
      toast.error("Erro ao rebaixar usuário: " + error.message);
    },
  });

  // Suspend user mutation
  const suspendUserMutation = useMutation({
    mutationFn: async ({ userId, reason }: { userId: string; reason: string }) => {
      const { data: { user } } = await supabase.auth.getUser();
      
      const { error } = await supabase
        .from("customers")
        .update({
          is_suspended: true,
          suspended_at: new Date().toISOString(),
          suspended_reason: reason,
          suspended_by: user?.id
        })
        .eq("id", userId);

      if (error) throw error;

      await supabase.from("admin_audit_logs").insert({
        admin_user_id: user?.id,
        action_type: "suspend_user",
        target_type: "customer",
        target_id: userId,
        details: { reason }
      });
    },
    onSuccess: () => {
      toast.success("Usuário suspenso com sucesso");
      queryClient.invalidateQueries({ queryKey: ["superadmin-users"] });
      setSuspendDialogOpen(false);
      setUserToSuspend(null);
      setSuspendReason("");
    },
    onError: () => {
      toast.error("Erro ao suspender usuário");
    }
  });

  // Reactivate user mutation
  const reactivateUserMutation = useMutation({
    mutationFn: async (userId: string) => {
      const { data: { user } } = await supabase.auth.getUser();
      
      const { error } = await supabase
        .from("customers")
        .update({
          is_suspended: false,
          suspended_at: null,
          suspended_reason: null,
          suspended_by: null
        })
        .eq("id", userId);

      if (error) throw error;

      await supabase.from("admin_audit_logs").insert({
        admin_user_id: user?.id,
        action_type: "reactivate_user",
        target_type: "customer",
        target_id: userId,
        details: { action: "User reactivated" }
      });
    },
    onSuccess: () => {
      toast.success("Usuário reativado com sucesso");
      queryClient.invalidateQueries({ queryKey: ["superadmin-users"] });
      setReactivateDialogOpen(false);
      setUserToReactivate(null);
    },
    onError: () => {
      toast.error("Erro ao reativar usuário");
    }
  });

  // Delete user mutation
  const deleteUserMutation = useMutation({
    mutationFn: async (userId: string) => {
      const { data: response, error } = await supabase.functions.invoke("admin-user-operations", {
        body: { action: "delete_user", user_id: userId },
      });
      if (error) throw error;
      if (response?.error) throw new Error(response.error);
      return response;
    },
    onSuccess: () => {
      toast.success("Usuário deletado com sucesso");
      queryClient.invalidateQueries({ queryKey: ["superadmin-users"] });
      setDeleteDialogOpen(false);
      setUserToDelete(null);
      setDeleteConfirmEmail("");
    },
    onError: (error) => {
      toast.error("Erro ao deletar usuário: " + error.message);
    },
  });

  // Filter users based on search, tab and advanced filters
  const filterUsers = (users: UserWithDetails[], type: "all" | "customers" | "store_owners" | "admins" | "suspended") => {
    let filtered = users;

    // Filter by type
    if (type === "customers") {
      filtered = filtered.filter(u => u.is_customer && !u.is_suspended);
    } else if (type === "store_owners") {
      filtered = filtered.filter(u => u.is_store_owner);
    } else if (type === "admins") {
      filtered = filtered.filter(u => u.is_admin);
    } else if (type === "suspended") {
      filtered = filtered.filter(u => u.is_suspended);
    }

    // Filter by search query
    if (searchQuery) {
      filtered = filtered.filter(u => 
        u.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
        u.customer_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        u.store_name?.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    // Advanced filters
    // Date from
    if (filters.dateFrom) {
      const dateFrom = new Date(filters.dateFrom);
      dateFrom.setHours(0, 0, 0, 0);
      filtered = filtered.filter(u => new Date(u.created_at) >= dateFrom);
    }

    // Date to
    if (filters.dateTo) {
      const dateTo = new Date(filters.dateTo);
      dateTo.setHours(23, 59, 59, 999);
      filtered = filtered.filter(u => new Date(u.created_at) <= dateTo);
    }

    // City filter
    if (filters.city && filters.city !== "all") {
      filtered = filtered.filter(u => u.store_city === filters.city);
    }

    // Plan filter
    if (filters.planId && filters.planId !== "all") {
      if (filters.planId === "none") {
        filtered = filtered.filter(u => !u.plan_id);
      } else {
        filtered = filtered.filter(u => u.plan_id === filters.planId);
      }
    }

    // Activity status filter
    if (filters.activityStatus !== "all") {
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

      if (filters.activityStatus === "active_30d") {
        filtered = filtered.filter(u => 
          u.last_sign_in_at && new Date(u.last_sign_in_at) >= thirtyDaysAgo
        );
      } else if (filters.activityStatus === "inactive_30d") {
        filtered = filtered.filter(u => 
          u.last_sign_in_at && new Date(u.last_sign_in_at) < thirtyDaysAgo
        );
      } else if (filters.activityStatus === "never") {
        filtered = filtered.filter(u => !u.last_sign_in_at);
      }
    }

    return filtered;
  };

  const showUserDetails = (user: UserWithDetails) => {
    setSelectedUser(user);
    setDetailsOpen(true);
  };

  const openSuspendDialog = (user: UserWithDetails) => {
    setUserToSuspend(user);
    setSuspendReason("");
    setSuspendDialogOpen(true);
  };

  const openReactivateDialog = (user: UserWithDetails) => {
    setUserToReactivate(user);
    setReactivateDialogOpen(true);
  };

  const openPlanDialog = (user: UserWithDetails) => {
    setUserForPlan(user);
    setPlanDialogOpen(true);
  };

  const openEditDialog = (user: UserWithDetails) => {
    setUserToEdit(user);
    setEditDialogOpen(true);
  };

  const handleSuspendUser = () => {
    if (!userToSuspend || !suspendReason.trim()) {
      toast.error("Informe o motivo da suspensão");
      return;
    }
    suspendUserMutation.mutate({ userId: userToSuspend.id, reason: suspendReason });
  };

  const handleReactivateUser = () => {
    if (!userToReactivate) return;
    reactivateUserMutation.mutate(userToReactivate.id);
  };

  const getStatusBadge = (user: UserWithDetails) => {
    if (user.is_suspended) {
      return (
        <Badge variant="destructive" className="gap-1">
          <Ban className="w-3 h-3" />
          Suspenso
        </Badge>
      );
    }
    return (
      <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">
        <CheckCircle className="w-3 h-3 mr-1" />
        Ativo
      </Badge>
    );
  };

  const getPlanBadge = (user: UserWithDetails) => {
    if (!user.plan_name) {
      return <span className="text-xs text-muted-foreground">Sem plano</span>;
    }

    const statusColor = user.subscription_status === 'active' 
      ? 'bg-green-100 text-green-700 border-green-200'
      : user.subscription_status === 'trial'
      ? 'bg-blue-100 text-blue-700 border-blue-200'
      : 'bg-red-100 text-red-700 border-red-200';

    return (
      <div className="flex items-center gap-1">
        <Badge variant="outline" className={statusColor}>
          {user.plan_name}
        </Badge>
        {user.has_custom_limits && (
          <span title="Limites customizados">
            <Star className="w-3 h-3 text-amber-500" />
          </span>
        )}
      </div>
    );
  };

  const UserTable = ({ users, showSuspendAction = true }: { users: UserWithDetails[]; showSuspendAction?: boolean }) => (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Usuário</TableHead>
          <TableHead>Tipo</TableHead>
          <TableHead>Plano</TableHead>
          <TableHead>Cadastro</TableHead>
          <TableHead>Status</TableHead>
          <TableHead className="text-right">Ações</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {users.length === 0 ? (
          <TableRow>
            <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
              Nenhum usuário encontrado
            </TableCell>
          </TableRow>
        ) : (
          users.map((user) => (
            <TableRow key={user.id} className={user.is_suspended ? "bg-destructive/5" : ""}>
              <TableCell>
                <div className="flex items-center gap-3">
                  <Avatar className="h-8 w-8">
                    <AvatarFallback className={`text-xs ${user.is_suspended ? "bg-red-100 text-red-600" : "bg-purple-100 text-purple-600"}`}>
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
              <TableCell>
                {getPlanBadge(user)}
              </TableCell>
              <TableCell className="text-sm">
                {new Date(user.created_at).toLocaleDateString("pt-BR")}
              </TableCell>
              <TableCell>
                {getStatusBadge(user)}
              </TableCell>
              <TableCell className="text-right">
                <div className="flex gap-1 justify-end">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => showUserDetails(user)}
                    title="Ver detalhes"
                  >
                    <Eye className="w-4 h-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => openEditDialog(user)}
                    title="Editar usuário"
                  >
                    <Pencil className="w-4 h-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setUserToDelete(user);
                      setDeleteConfirmEmail("");
                      setDeleteDialogOpen(true);
                    }}
                    title="Deletar usuário"
                    className="text-destructive hover:text-destructive"
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                  {user.is_store_owner && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => openPlanDialog(user)}
                      title="Gerenciar plano"
                    >
                      <CreditCard className="w-4 h-4" />
                    </Button>
                  )}
                  {showSuspendAction && user.is_customer && !user.is_admin && (
                    <>
                      {user.is_suspended ? (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => openReactivateDialog(user)}
                          className="text-green-600 border-green-200 hover:bg-green-50"
                        >
                          <UserCheck className="w-4 h-4 mr-1" />
                          Reativar
                        </Button>
                      ) : (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => openSuspendDialog(user)}
                          className="text-destructive border-destructive/20 hover:bg-destructive/10"
                        >
                          <UserX className="w-4 h-4 mr-1" />
                          Suspender
                        </Button>
                      )}
                    </>
                  )}
                  {user.is_admin ? (
                    currentUserId !== user.id && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setUserToDemote(user);
                          setDemoteDialogOpen(true);
                        }}
                        disabled={demoteFromAdminMutation.isPending}
                        className="text-destructive border-destructive/20 hover:bg-destructive/10"
                      >
                        <Shield className="w-4 h-4 mr-1" />
                        Rebaixar
                      </Button>
                    )
                  ) : (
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
          ))
        )}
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
  const customerCount = allUsers.filter(u => u.is_customer && !u.is_suspended).length;
  const storeOwnerCount = allUsers.filter(u => u.is_store_owner).length;
  const adminCount = allUsers.filter(u => u.is_admin).length;
  const suspendedCount = allUsers.filter(u => u.is_suspended).length;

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

      {/* Statistics Cards */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <UsersIcon className="w-4 h-4 text-purple-600" />
              Total de Usuários
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{allUsers.length}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <ShoppingBag className="w-4 h-4 text-blue-600" />
              Clientes Ativos
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{customerCount}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <Store className="w-4 h-4 text-green-600" />
              Lojistas
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{storeOwnerCount}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <Ban className="w-4 h-4 text-destructive" />
              Suspensos
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-destructive">{suspendedCount}</div>
          </CardContent>
        </Card>
      </div>

      {/* Advanced Filters */}
      <UserFilters
        filters={filters}
        onFiltersChange={setFilters}
        cities={cities}
        plans={plans}
      />

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <UsersIcon className="w-5 h-5" />
                Todos os Usuários
              </CardTitle>
              <CardDescription>
                Gerencie clientes, lojistas e administradores
              </CardDescription>
            </div>
            <Button onClick={() => setCreateUserDialogOpen(true)}>
              <UserPlus className="w-4 h-4 mr-2" />
              Criar Usuário
            </Button>
          </div>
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
              <TabsTrigger value="suspended" className="text-destructive">
                Suspensos ({suspendedCount})
              </TabsTrigger>
            </TabsList>

            <TabsContent value="all">
              <UserTable users={filterUsers(allUsers, "all")} />
            </TabsContent>

            <TabsContent value="customers">
              <UserTable users={filterUsers(allUsers, "customers")} />
            </TabsContent>

            <TabsContent value="store_owners">
              <UserTable users={filterUsers(allUsers, "store_owners")} showSuspendAction={false} />
            </TabsContent>

            <TabsContent value="admins">
              <UserTable users={filterUsers(allUsers, "admins")} showSuspendAction={false} />
            </TabsContent>

            <TabsContent value="suspended">
              <UserTable users={filterUsers(allUsers, "suspended")} />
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
              <div className="flex items-center gap-3">
                <Avatar className="h-12 w-12">
                  <AvatarFallback className={`${selectedUser.is_suspended ? "bg-red-100 text-red-600" : "bg-purple-100 text-purple-600"}`}>
                    {selectedUser.email.charAt(0).toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                <div className="flex-1">
                  <div className="font-medium">{selectedUser.customer_name || selectedUser.store_name || selectedUser.email.split("@")[0]}</div>
                  <div className="text-sm text-muted-foreground">{selectedUser.email}</div>
                </div>
                {getStatusBadge(selectedUser)}
              </div>

              {selectedUser.is_suspended && selectedUser.suspended_reason && (
                <div className="bg-destructive/10 border border-destructive/20 rounded-lg p-3">
                  <div className="flex items-center gap-2 text-destructive font-medium text-sm mb-1">
                    <AlertTriangle className="w-4 h-4" />
                    Motivo da Suspensão
                  </div>
                  <p className="text-sm">{selectedUser.suspended_reason}</p>
                  {selectedUser.suspended_at && (
                    <p className="text-xs text-muted-foreground mt-2">
                      Suspenso em: {new Date(selectedUser.suspended_at).toLocaleDateString("pt-BR", {
                        day: "2-digit",
                        month: "long",
                        year: "numeric",
                        hour: "2-digit",
                        minute: "2-digit"
                      })}
                    </p>
                  )}
                </div>
              )}

              {selectedUser.plan_name && (
                <div>
                  <div className="text-sm font-medium text-muted-foreground">Plano</div>
                  <div className="flex items-center gap-2 mt-1">
                    {getPlanBadge(selectedUser)}
                  </div>
                </div>
              )}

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
              {selectedUser.store_city && (
                <div>
                  <div className="text-sm font-medium text-muted-foreground">Cidade da Loja</div>
                  <div className="text-sm">{selectedUser.store_city}</div>
                </div>
              )}
              {selectedUser.stores && selectedUser.stores.length > 0 && (
                <div>
                  <div className="text-sm font-medium text-muted-foreground">Lojas ({selectedUser.stores.length})</div>
                  <div className="flex flex-wrap gap-1 mt-1">
                    {selectedUser.stores.map((store) => (
                      <Badge key={store.id} variant="secondary" className="text-xs">
                        {store.name}
                      </Badge>
                    ))}
                  </div>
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
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Suspend User Dialog */}
      <Dialog open={suspendDialogOpen} onOpenChange={setSuspendDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-destructive">
              <UserX className="w-5 h-5" />
              Suspender Usuário
            </DialogTitle>
            <DialogDescription>
              Esta ação irá suspender o usuário "{userToSuspend?.customer_name || userToSuspend?.email}". Ele não poderá mais acessar a plataforma até ser reativado.
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4 py-4">
            <div className="bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900 rounded-lg p-3">
              <div className="flex items-center gap-2 text-amber-700 dark:text-amber-400 font-medium text-sm mb-1">
                <AlertTriangle className="w-4 h-4" />
                Consequências da suspensão
              </div>
              <ul className="text-sm text-amber-600 dark:text-amber-500 list-disc list-inside space-y-1">
                <li>Usuário não poderá fazer login</li>
                <li>Pedidos anteriores permanecem registrados</li>
                <li>Pode ser reativado a qualquer momento</li>
              </ul>
            </div>

            <div className="space-y-2">
              <Label>
                Motivo da suspensão <span className="text-destructive">*</span>
              </Label>
              <Textarea
                placeholder="Ex: Violação dos termos de uso"
                value={suspendReason}
                onChange={(e) => setSuspendReason(e.target.value)}
                rows={3}
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setSuspendDialogOpen(false)}>
              Cancelar
            </Button>
            <Button 
              variant="destructive" 
              onClick={handleSuspendUser}
              disabled={!suspendReason.trim() || suspendUserMutation.isPending}
            >
              {suspendUserMutation.isPending ? "Suspendendo..." : "Suspender Usuário"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Reactivate User Dialog */}
      <AlertDialog open={reactivateDialogOpen} onOpenChange={setReactivateDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <UserCheck className="w-5 h-5 text-green-600" />
              Reativar Usuário
            </AlertDialogTitle>
            <AlertDialogDescription>
              Tem certeza que deseja reativar o usuário "{userToReactivate?.customer_name || userToReactivate?.email}"? 
              Ele poderá voltar a acessar a plataforma normalmente.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction 
              onClick={handleReactivateUser}
              disabled={reactivateUserMutation.isPending}
              className="bg-green-600 hover:bg-green-700"
            >
              {reactivateUserMutation.isPending ? "Reativando..." : "Reativar"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Assign Plan Dialog */}
      <AssignPlanDialog
        open={planDialogOpen}
        onOpenChange={setPlanDialogOpen}
        user={userForPlan ? {
          id: userForPlan.id,
          name: userForPlan.customer_name || userForPlan.store_name || userForPlan.email.split("@")[0],
          email: userForPlan.email,
          stores: userForPlan.stores,
        } : null}
        onSuccess={() => {
          queryClient.invalidateQueries({ queryKey: ["superadmin-users"] });
        }}
      />

      {/* Create User Dialog */}
      <CreateUserDialog
        open={createUserDialogOpen}
        onOpenChange={setCreateUserDialogOpen}
      />

      {/* Edit User Dialog */}
      <EditUserDialog
        open={editDialogOpen}
        onOpenChange={setEditDialogOpen}
        user={userToEdit}
        onSuccess={() => {
          queryClient.invalidateQueries({ queryKey: ["superadmin-users"] });
        }}
      />
      {/* Demote Admin Dialog */}
      <AlertDialog open={demoteDialogOpen} onOpenChange={setDemoteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <Shield className="w-5 h-5 text-destructive" />
              Rebaixar Administrador
            </AlertDialogTitle>
            <AlertDialogDescription>
              Tem certeza que deseja remover os privilégios de administrador do usuário "{userToDemote?.customer_name || userToDemote?.email}"?
              Ele perderá acesso ao Painel Master imediatamente.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => userToDemote && demoteFromAdminMutation.mutate(userToDemote.id)}
              disabled={demoteFromAdminMutation.isPending}
              className="bg-destructive hover:bg-destructive/90"
            >
              {demoteFromAdminMutation.isPending ? "Rebaixando..." : "Rebaixar"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Delete User Dialog */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2 text-destructive">
              <Trash2 className="w-5 h-5" />
              Deletar Usuário Permanentemente
            </AlertDialogTitle>
            <AlertDialogDescription>
              Esta ação é <strong>irreversível</strong>. O usuário "{userToDelete?.customer_name || userToDelete?.email}" e todos os seus dados (loja, pedidos, etc.) serão removidos permanentemente.
            </AlertDialogDescription>
          </AlertDialogHeader>

          <div className="space-y-4 py-2">
            <div className="bg-destructive/10 border border-destructive/20 rounded-lg p-3">
              <div className="flex items-center gap-2 text-destructive font-medium text-sm mb-1">
                <AlertTriangle className="w-4 h-4" />
                Consequências da exclusão
              </div>
              <ul className="text-sm text-destructive/80 list-disc list-inside space-y-1">
                <li>Conta de autenticação removida</li>
                <li>Perfil de cliente excluído</li>
                <li>Lojas e produtos removidos (se lojista)</li>
                <li>Dados não podem ser recuperados</li>
              </ul>
            </div>

            <div className="space-y-2">
              <Label className="text-sm">
                Para confirmar, digite o email do usuário: <strong>{userToDelete?.email}</strong>
              </Label>
              <Input
                value={deleteConfirmEmail}
                onChange={(e) => setDeleteConfirmEmail(e.target.value)}
                placeholder="Digite o email para confirmar"
              />
            </div>
          </div>

          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setDeleteConfirmEmail("")}>
              Cancelar
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={() => userToDelete && deleteUserMutation.mutate(userToDelete.id)}
              disabled={
                deleteConfirmEmail !== userToDelete?.email ||
                deleteUserMutation.isPending
              }
              className="bg-destructive hover:bg-destructive/90"
            >
              {deleteUserMutation.isPending ? "Deletando..." : "Deletar Permanentemente"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default SuperAdminUsers;
