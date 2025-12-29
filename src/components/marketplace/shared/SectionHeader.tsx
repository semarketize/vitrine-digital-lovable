import { LucideIcon } from "lucide-react";

interface SectionHeaderProps {
  icon?: LucideIcon;
  iconBgColor?: string;
  iconColor?: string;
  title: string;
  subtitle?: string;
}

export function SectionHeader({
  icon: Icon,
  iconBgColor = "from-primary/10 to-primary/5",
  iconColor = "text-primary",
  title,
  subtitle,
}: SectionHeaderProps) {
  return (
    <div className="flex items-center gap-3">
      {Icon && (
        <div className={`p-2.5 sm:p-3 bg-gradient-to-br ${iconBgColor} rounded-xl shadow-sm`}>
          <Icon className={`h-5 w-5 sm:h-6 sm:w-6 ${iconColor}`} />
        </div>
      )}
      <div>
        <h2 className="text-base sm:text-xl font-bold">{title}</h2>
        {subtitle && (
          <p className="text-xs sm:text-sm text-muted-foreground">{subtitle}</p>
        )}
      </div>
    </div>
  );
}
