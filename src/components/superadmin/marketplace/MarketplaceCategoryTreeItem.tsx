import { useState } from "react";
import { ChevronRight, ChevronDown, Plus, Pencil, Trash2, GripVertical } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { getIconComponent } from "./IconPicker";

export interface CategoryTreeNode {
  id: string;
  name: string;
  label: string;
  slug: string;
  icon: string;
  color: string;
  description: string | null;
  order_position: number;
  is_active: boolean;
  show_in_carousel: boolean;
  stores_count: number;
  parent_category_id: string | null;
  level: number;
  display_type?: string;
  image_url?: string | null;
  children?: CategoryTreeNode[];
}

interface MarketplaceCategoryTreeItemProps {
  category: CategoryTreeNode;
  onEdit: (category: CategoryTreeNode) => void;
  onDelete: (category: CategoryTreeNode) => void;
  onAddSubcategory: (parentCategory: CategoryTreeNode) => void;
  maxLevel?: number;
}

export function MarketplaceCategoryTreeItem({
  category,
  onEdit,
  onDelete,
  onAddSubcategory,
  maxLevel = 2,
}: MarketplaceCategoryTreeItemProps) {
  const [isExpanded, setIsExpanded] = useState(true);
  const hasChildren = category.children && category.children.length > 0;
  const canAddSubcategory = category.level < maxLevel;
  const IconComponent = getIconComponent(category.icon);

  const renderCategoryIcon = () => {
    if (category.display_type === "image" && category.image_url) {
      return (
        <img
          src={category.image_url}
          alt={category.label}
          className="w-8 h-8 rounded-full object-cover flex-shrink-0"
        />
      );
    }
    return (
      <div
        className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0"
        style={{ backgroundColor: category.color }}
      >
        <IconComponent className="h-4 w-4 text-white" />
      </div>
    );
  };

  return (
    <div className="select-none">
      <div
        className={cn(
          "flex items-center gap-2 py-2 px-3 rounded-lg transition-colors hover:bg-muted/50 group",
          !category.is_active && "opacity-60"
        )}
        style={{ paddingLeft: `${category.level * 24 + 12}px` }}
      >
        {/* Expand/Collapse */}
        <button
          onClick={() => setIsExpanded(!isExpanded)}
          className={cn(
            "w-5 h-5 flex items-center justify-center rounded transition-colors",
            hasChildren ? "hover:bg-muted cursor-pointer" : "invisible"
          )}
        >
          {hasChildren && (
            isExpanded ? (
              <ChevronDown className="h-4 w-4 text-muted-foreground" />
            ) : (
              <ChevronRight className="h-4 w-4 text-muted-foreground" />
            )
          )}
        </button>

        {/* Drag handle */}
        <GripVertical className="h-4 w-4 text-muted-foreground/50 opacity-0 group-hover:opacity-100 cursor-grab" />

        {/* Icon or Image */}
        {renderCategoryIcon()}

        {/* Name & Info */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span className="font-medium text-sm truncate">{category.label}</span>
            {category.level > 0 && (
              <Badge variant="outline" className="text-[10px] px-1.5 py-0">
                Nível {category.level}
              </Badge>
            )}
            {category.display_type === "image" && (
              <Badge variant="secondary" className="text-[10px] px-1.5 py-0">
                Imagem
              </Badge>
            )}
          </div>
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <span>{category.name}</span>
            <span>•</span>
            <span>{category.stores_count} {category.stores_count === 1 ? "loja" : "lojas"}</span>
          </div>
        </div>

        {/* Status badges */}
        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
          {!category.is_active && (
            <Badge variant="secondary" className="text-[10px]">Inativo</Badge>
          )}
          {!category.show_in_carousel && (
            <Badge variant="outline" className="text-[10px]">Oculto</Badge>
          )}
        </div>

        {/* Actions */}
        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
          {canAddSubcategory && (
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7"
              onClick={() => onAddSubcategory(category)}
              title="Adicionar subcategoria"
            >
              <Plus className="h-3.5 w-3.5" />
            </Button>
          )}
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7"
            onClick={() => onEdit(category)}
            title="Editar"
          >
            <Pencil className="h-3.5 w-3.5" />
          </Button>
          {category.name !== "all" && (
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7 text-destructive hover:text-destructive"
              onClick={() => onDelete(category)}
              title="Excluir"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </Button>
          )}
        </div>
      </div>

      {/* Children */}
      {hasChildren && isExpanded && (
        <div className="border-l-2 border-muted ml-6">
          {category.children!.map((child) => (
            <MarketplaceCategoryTreeItem
              key={child.id}
              category={child}
              onEdit={onEdit}
              onDelete={onDelete}
              onAddSubcategory={onAddSubcategory}
              maxLevel={maxLevel}
            />
          ))}
        </div>
      )}
    </div>
  );
}
