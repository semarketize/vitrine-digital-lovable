import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { Badge } from "@/components/ui/badge";
import { Filter, ChevronDown, X } from "lucide-react";

export interface UserFiltersState {
  dateFrom: string;
  dateTo: string;
  city: string;
  planId: string;
  activityStatus: "all" | "active_30d" | "inactive_30d" | "never";
}

interface UserFiltersProps {
  filters: UserFiltersState;
  onFiltersChange: (filters: UserFiltersState) => void;
  cities: string[];
  plans: { id: string; name: string }[];
}

const defaultFilters: UserFiltersState = {
  dateFrom: "",
  dateTo: "",
  city: "",
  planId: "",
  activityStatus: "all",
};

export function UserFilters({
  filters,
  onFiltersChange,
  cities,
  plans,
}: UserFiltersProps) {
  const [isOpen, setIsOpen] = useState(false);

  const activeFiltersCount = Object.entries(filters).filter(([key, value]) => {
    if (key === "activityStatus") return value !== "all";
    return value !== "";
  }).length;

  const handleClearFilters = () => {
    onFiltersChange(defaultFilters);
  };

  const updateFilter = <K extends keyof UserFiltersState>(
    key: K,
    value: UserFiltersState[K]
  ) => {
    onFiltersChange({ ...filters, [key]: value });
  };

  return (
    <Collapsible open={isOpen} onOpenChange={setIsOpen}>
      <Card>
        <CollapsibleTrigger asChild>
          <div className="flex items-center justify-between p-4 cursor-pointer hover:bg-muted/50 transition-colors">
            <div className="flex items-center gap-2">
              <Filter className="w-4 h-4 text-muted-foreground" />
              <span className="font-medium text-sm">Filtros Avançados</span>
              {activeFiltersCount > 0 && (
                <Badge variant="secondary" className="ml-2">
                  {activeFiltersCount} ativo{activeFiltersCount !== 1 ? "s" : ""}
                </Badge>
              )}
            </div>
            <ChevronDown
              className={`w-4 h-4 text-muted-foreground transition-transform ${
                isOpen ? "rotate-180" : ""
              }`}
            />
          </div>
        </CollapsibleTrigger>
        <CollapsibleContent>
          <CardContent className="pt-0 pb-4">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {/* Date Range */}
              <div className="space-y-2">
                <Label className="text-xs text-muted-foreground">
                  Data de Cadastro (De)
                </Label>
                <Input
                  type="date"
                  value={filters.dateFrom}
                  onChange={(e) => updateFilter("dateFrom", e.target.value)}
                  className="h-9"
                />
              </div>
              <div className="space-y-2">
                <Label className="text-xs text-muted-foreground">
                  Data de Cadastro (Até)
                </Label>
                <Input
                  type="date"
                  value={filters.dateTo}
                  onChange={(e) => updateFilter("dateTo", e.target.value)}
                  className="h-9"
                />
              </div>

              {/* City */}
              <div className="space-y-2">
                <Label className="text-xs text-muted-foreground">Cidade</Label>
                <Select
                  value={filters.city}
                  onValueChange={(value) => updateFilter("city", value)}
                >
                  <SelectTrigger className="h-9">
                    <SelectValue placeholder="Todas as cidades" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todas as cidades</SelectItem>
                    {cities.map((city) => (
                      <SelectItem key={city} value={city}>
                        {city}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Plan */}
              <div className="space-y-2">
                <Label className="text-xs text-muted-foreground">
                  Plano Ativo
                </Label>
                <Select
                  value={filters.planId}
                  onValueChange={(value) => updateFilter("planId", value)}
                >
                  <SelectTrigger className="h-9">
                    <SelectValue placeholder="Todos os planos" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todos os planos</SelectItem>
                    <SelectItem value="none">Sem plano</SelectItem>
                    {plans.map((plan) => (
                      <SelectItem key={plan.id} value={plan.id}>
                        {plan.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Activity Status */}
              <div className="space-y-2">
                <Label className="text-xs text-muted-foreground">
                  Última Atividade
                </Label>
                <Select
                  value={filters.activityStatus}
                  onValueChange={(value) =>
                    updateFilter(
                      "activityStatus",
                      value as UserFiltersState["activityStatus"]
                    )
                  }
                >
                  <SelectTrigger className="h-9">
                    <SelectValue placeholder="Todos" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todos</SelectItem>
                    <SelectItem value="active_30d">
                      Ativos nos últimos 30 dias
                    </SelectItem>
                    <SelectItem value="inactive_30d">
                      Inativos há mais de 30 dias
                    </SelectItem>
                    <SelectItem value="never">Nunca acessaram</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Clear Filters Button */}
              <div className="flex items-end">
                {activeFiltersCount > 0 && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={handleClearFilters}
                    className="text-muted-foreground hover:text-foreground"
                  >
                    <X className="w-4 h-4 mr-1" />
                    Limpar Filtros
                  </Button>
                )}
              </div>
            </div>
          </CardContent>
        </CollapsibleContent>
      </Card>
    </Collapsible>
  );
}

export { defaultFilters as userFiltersDefaults };
