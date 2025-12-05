import { useState } from "react";
import { ChevronRight, ChevronDown, Plus, Pencil, Trash2, FolderOpen, Folder } from "lucide-react";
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
  const isMainCategory = category.level === 0;

  const renderCategoryIcon = () => {
    if (category.display_type === "image" && category.image_url) {
      return (
        <img
          src={category.image_url}
          alt={category.label}
          className={cn(
            "rounded-full object-cover flex-shrink-0",
            isMainCategory ? "w-10 h-10" : "w-7 h-7"
          )}
        />
      );
    }
    return (
      <div
        className={cn(
          "rounded-full flex items-center justify-center flex-shrink-0",
          isMainCategory ? "w-10 h-10" : "w-7 h-7"
        )}
        style={{ backgroundColor: category.color }}
      >
        <IconComponent className={cn("text-white", isMainCategory ? "h-5 w-5" : "h-3.5 w-3.5")} />
      </div>
    );
  };

  // Main category card style
  if (isMainCategory) {
    return (
      <div className="mb-3">
        {/* Main Category Header Card */}
        <div
          className={cn(
            "rounded-lg border-2 transition-all",
            !category.is_active && "opacity-60",
            isExpanded && hasChildren ? "rounded-b-none border-b-0" : ""
          )}
          style={{ 
            borderColor: category.color + "40",
            backgroundColor: category.color + "08"
          }}
        >
          <div className="flex items-center gap-3 p-4">
            {/* Expand/Collapse Button */}
            <button
              onClick={() => setIsExpanded(!isExpanded)}
              className={cn(
                "w-8 h-8 flex items-center justify-center rounded-lg transition-colors",
                hasChildren 
                  ? "hover:bg-black/5 cursor-pointer" 
                  : "opacity-0 pointer-events-none"
              )}
            >
              {hasChildren && (
                isExpanded ? (
                  <FolderOpen className="h-5 w-5" style={{ color: category.color }} />
                ) : (
                  <Folder className="h-5 w-5" style={{ color: category.color }} />
                )
              )}
            </button>

            {/* Icon */}
            {renderCategoryIcon()}

            {/* Name & Info */}
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <span className="font-semibold text-base">{category.label}</span>
                <Badge 
                  variant="outline" 
                  className="text-[10px] px-1.5 py-0 bg-primary/5 border-primary/20 text-primary"
                >
                  Categoria Principal
                </Badge>
                {!category.is_active && (
                  <Badge variant="secondary" className="text-[10px]">Inativa</Badge>
                )}
                {!category.show_in_carousel && (
                  <Badge variant="outline" className="text-[10px]">Oculta no Carrossel</Badge>
                )}
              </div>
              <div className="flex items-center gap-2 text-sm text-muted-foreground mt-0.5">
                <span>{category.stores_count} {category.stores_count === 1 ? "loja" : "lojas"}</span>
                {hasChildren && (
                  <>
                    <span>•</span>
                    <span>{category.children!.length} {category.children!.length === 1 ? "subcategoria" : "subcategorias"}</span>
                  </>
                )}
              </div>
            </div>

            {/* Actions - Always Visible */}
            <div className="flex items-center gap-1">
              {canAddSubcategory && (
                <Button
                  variant="outline"
                  size="sm"
                  className="h-8 gap-1.5 text-xs"
                  onClick={() => onAddSubcategory(category)}
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Subcategoria</span>
                </Button>
              )}
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8"
                onClick={() => onEdit(category)}
                title="Editar categoria"
              >
                <Pencil className="h-4 w-4" />
              </Button>
              {category.name !== "all" && (
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 text-destructive hover:text-destructive hover:bg-destructive/10"
                  onClick={() => onDelete(category)}
                  title="Excluir categoria"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              )}
            </div>
          </div>
        </div>

        {/* Subcategories Container */}
        {hasChildren && isExpanded && (
          <div 
            className="rounded-b-lg border-2 border-t-0 py-2"
            style={{ 
              borderColor: category.color + "40",
              backgroundColor: category.color + "05"
            }}
          >
            <div className="px-4 pb-2 mb-2 border-b" style={{ borderColor: category.color + "20" }}>
              <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                Subcategorias de "{category.label}"
              </span>
            </div>
            {category.children!.map((child) => (
              <SubcategoryItem
                key={child.id}
                category={child}
                parentColor={category.color}
                onEdit={onEdit}
                onDelete={onDelete}
                onAddSubcategory={onAddSubcategory}
                maxLevel={maxLevel}
              />
            ))}
            
            {/* Inline Add Subcategory Button */}
            <div className="px-4 pt-2">
              <Button
                variant="ghost"
                size="sm"
                className="w-full h-9 border-2 border-dashed gap-2 text-muted-foreground hover:text-foreground hover:border-solid"
                style={{ borderColor: category.color + "30" }}
                onClick={() => onAddSubcategory(category)}
              >
                <Plus className="h-4 w-4" />
                Adicionar subcategoria em "{category.label}"
              </Button>
            </div>
          </div>
        )}

        {/* Empty state for main category without children */}
        {!hasChildren && isExpanded && canAddSubcategory && (
          <div 
            className="rounded-b-lg border-2 border-t-0 p-4"
            style={{ 
              borderColor: category.color + "40",
              backgroundColor: category.color + "05"
            }}
          >
            <Button
              variant="ghost"
              size="sm"
              className="w-full h-9 border-2 border-dashed gap-2 text-muted-foreground hover:text-foreground hover:border-solid"
              style={{ borderColor: category.color + "30" }}
              onClick={() => onAddSubcategory(category)}
            >
              <Plus className="h-4 w-4" />
              Adicionar primeira subcategoria em "{category.label}"
            </Button>
          </div>
        )}
      </div>
    );
  }

  // Subcategory (rendered via SubcategoryItem)
  return null;
}

// Subcategory Component
interface SubcategoryItemProps {
  category: CategoryTreeNode;
  parentColor: string;
  onEdit: (category: CategoryTreeNode) => void;
  onDelete: (category: CategoryTreeNode) => void;
  onAddSubcategory: (parentCategory: CategoryTreeNode) => void;
  maxLevel: number;
}

function SubcategoryItem({
  category,
  parentColor,
  onEdit,
  onDelete,
  onAddSubcategory,
  maxLevel,
}: SubcategoryItemProps) {
  const [isExpanded, setIsExpanded] = useState(true);
  const hasChildren = category.children && category.children.length > 0;
  const canAddSubcategory = category.level < maxLevel;
  const IconComponent = getIconComponent(category.icon);

  const renderIcon = () => {
    if (category.display_type === "image" && category.image_url) {
      return (
        <img
          src={category.image_url}
          alt={category.label}
          className="w-7 h-7 rounded-full object-cover flex-shrink-0"
        />
      );
    }
    return (
      <div
        className="w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0"
        style={{ backgroundColor: category.color }}
      >
        <IconComponent className="h-3.5 w-3.5 text-white" />
      </div>
    );
  };

  return (
    <div>
      <div
        className={cn(
          "flex items-center gap-2 py-2 px-4 mx-2 rounded-lg transition-colors hover:bg-black/5 group",
          !category.is_active && "opacity-60"
        )}
        style={{ marginLeft: `${(category.level - 1) * 20 + 8}px` }}
      >
        {/* Left border indicator */}
        <div 
          className="w-1 h-8 rounded-full -ml-2 mr-1"
          style={{ backgroundColor: parentColor + "60" }}
        />

        {/* Expand/Collapse for nested subcategories */}
        <button
          onClick={() => setIsExpanded(!isExpanded)}
          className={cn(
            "w-5 h-5 flex items-center justify-center rounded transition-colors",
            hasChildren ? "hover:bg-black/10 cursor-pointer" : "invisible"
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

        {/* Icon */}
        {renderIcon()}

        {/* Name & Info */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span className="font-medium text-sm">{category.label}</span>
            {category.level > 1 && (
              <Badge variant="outline" className="text-[10px] px-1.5 py-0">
                Sub-subcategoria
              </Badge>
            )}
            {!category.is_active && (
              <Badge variant="secondary" className="text-[10px]">Inativa</Badge>
            )}
          </div>
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <span>{category.stores_count} {category.stores_count === 1 ? "loja" : "lojas"}</span>
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
          {canAddSubcategory && (
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7"
              onClick={() => onAddSubcategory(category)}
              title={`Adicionar sub-subcategoria em "${category.label}"`}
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

      {/* Nested Children */}
      {hasChildren && isExpanded && (
        <div>
          {category.children!.map((child) => (
            <SubcategoryItem
              key={child.id}
              category={child}
              parentColor={parentColor}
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
