import { Clock, ChevronDown } from "lucide-react";
import { Json } from "@/integrations/supabase/types";
import { useState } from "react";
import { cn } from "@/lib/utils";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";

interface MarketplaceBusinessHoursProps {
  businessHours: Json | null;
}

const DAY_NAMES: Record<string, string> = {
  monday: "Segunda",
  tuesday: "Terça",
  wednesday: "Quarta",
  thursday: "Quinta",
  friday: "Sexta",
  saturday: "Sábado",
  sunday: "Domingo",
};

const DAY_ORDER = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"];

export function MarketplaceBusinessHours({ businessHours }: MarketplaceBusinessHoursProps) {
  const [isOpen, setIsOpen] = useState(false);

  if (!businessHours || typeof businessHours !== "object") return null;

  const hours = businessHours as Record<string, string>;
  const today = new Date().getDay();
  const todayKey = DAY_ORDER[today === 0 ? 6 : today - 1];
  const todayHours = hours[todayKey] || "Não informado";
  const isClosed = todayHours.toLowerCase() === "fechado";

  return (
    <Collapsible open={isOpen} onOpenChange={setIsOpen}>
      <CollapsibleTrigger className="w-full">
        <div className="flex items-center justify-between p-4 rounded-xl bg-muted/50 hover:bg-muted/70 transition-colors">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
              <Clock className="h-5 w-5 text-primary" />
            </div>
            <div className="text-left">
              <p className="text-sm font-medium">Horário de Atendimento</p>
              <p className={cn(
                "text-sm",
                isClosed ? "text-muted-foreground" : "text-primary font-medium"
              )}>
                Hoje: {todayHours}
              </p>
            </div>
          </div>
          <ChevronDown className={cn(
            "h-5 w-5 text-muted-foreground transition-transform",
            isOpen && "rotate-180"
          )} />
        </div>
      </CollapsibleTrigger>

      <CollapsibleContent>
        <div className="mt-2 p-4 rounded-xl border bg-card">
          <ul className="space-y-1">
            {DAY_ORDER.map((day) => {
              const isToday = day === todayKey;
              const time = hours[day] || "Não informado";
              const dayIsClosed = time.toLowerCase() === "fechado";
              
              return (
                <li
                  key={day}
                  className={cn(
                    "flex justify-between items-center py-2.5 px-3 rounded-lg transition-colors",
                    isToday && "bg-primary/5"
                  )}
                >
                  <span className={cn(
                    "text-sm",
                    isToday ? "text-primary font-medium" : "text-foreground"
                  )}>
                    {DAY_NAMES[day]}
                    {isToday && (
                      <span className="ml-2 text-xs bg-primary/10 text-primary px-2 py-0.5 rounded-full">
                        Hoje
                      </span>
                    )}
                  </span>
                  <span
                    className={cn(
                      "text-sm",
                      dayIsClosed ? "text-muted-foreground" : isToday ? "text-primary font-medium" : "text-foreground"
                    )}
                  >
                    {time}
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      </CollapsibleContent>
    </Collapsible>
  );
}
