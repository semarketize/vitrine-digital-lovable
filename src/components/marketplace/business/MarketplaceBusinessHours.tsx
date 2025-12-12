import { Clock } from "lucide-react";
import { Json } from "@/integrations/supabase/types";

interface MarketplaceBusinessHoursProps {
  businessHours: Json | null;
}

const DAY_NAMES: Record<string, string> = {
  monday: "Segunda-feira",
  tuesday: "Terça-feira",
  wednesday: "Quarta-feira",
  thursday: "Quinta-feira",
  friday: "Sexta-feira",
  saturday: "Sábado",
  sunday: "Domingo",
};

const DAY_ORDER = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"];

export function MarketplaceBusinessHours({ businessHours }: MarketplaceBusinessHoursProps) {
  if (!businessHours || typeof businessHours !== "object") return null;

  const hours = businessHours as Record<string, string>;
  const today = new Date().getDay();
  const todayKey = DAY_ORDER[today === 0 ? 6 : today - 1];

  return (
    <section className="space-y-4">
      <div className="flex items-center gap-2">
        <Clock className="h-5 w-5 text-primary" />
        <h2 className="text-lg font-semibold">Horário de Atendimento</h2>
      </div>

      <div className="rounded-xl border bg-card p-4">
        <ul className="space-y-2">
          {DAY_ORDER.map((day) => {
            const isToday = day === todayKey;
            const time = hours[day] || "Não informado";
            
            return (
              <li
                key={day}
                className={`flex justify-between items-center py-2 px-3 rounded-lg ${
                  isToday ? "bg-primary/10 font-medium" : ""
                }`}
              >
                <span className={isToday ? "text-primary" : "text-foreground"}>
                  {DAY_NAMES[day]}
                  {isToday && " (Hoje)"}
                </span>
                <span
                  className={
                    time.toLowerCase() === "fechado"
                      ? "text-muted-foreground"
                      : isToday
                      ? "text-primary"
                      : "text-foreground"
                  }
                >
                  {time}
                </span>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
