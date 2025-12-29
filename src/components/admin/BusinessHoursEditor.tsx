import { useState, useEffect } from "react";
import { Clock, Copy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface BusinessHoursEditorProps {
  initialHours: Record<string, string> | null;
  onSave: (hours: Record<string, string>) => Promise<void>;
  isSaving: boolean;
}

interface DayHours {
  isOpen: boolean;
  openTime: string;
  closeTime: string;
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

// Generate time options in 30-minute intervals
const generateTimeOptions = () => {
  const options: string[] = [];
  for (let hour = 0; hour < 24; hour++) {
    for (let minute = 0; minute < 60; minute += 30) {
      const h = hour.toString().padStart(2, "0");
      const m = minute.toString().padStart(2, "0");
      options.push(`${h}:${m}`);
    }
  }
  return options;
};

const TIME_OPTIONS = generateTimeOptions();

const DEFAULT_HOURS: Record<string, DayHours> = {
  monday: { isOpen: true, openTime: "08:00", closeTime: "18:00" },
  tuesday: { isOpen: true, openTime: "08:00", closeTime: "18:00" },
  wednesday: { isOpen: true, openTime: "08:00", closeTime: "18:00" },
  thursday: { isOpen: true, openTime: "08:00", closeTime: "18:00" },
  friday: { isOpen: true, openTime: "08:00", closeTime: "18:00" },
  saturday: { isOpen: true, openTime: "09:00", closeTime: "13:00" },
  sunday: { isOpen: false, openTime: "09:00", closeTime: "13:00" },
};

// Parse "08:00-18:00" or "Fechado" format to DayHours
const parseHoursString = (hoursString: string): DayHours => {
  if (!hoursString || hoursString.toLowerCase() === "fechado") {
    return { isOpen: false, openTime: "09:00", closeTime: "18:00" };
  }
  
  const match = hoursString.match(/(\d{1,2}:\d{2})\s*[-–]\s*(\d{1,2}:\d{2})/);
  if (match) {
    const openTime = match[1].padStart(5, "0");
    const closeTime = match[2].padStart(5, "0");
    return { isOpen: true, openTime, closeTime };
  }
  
  return { isOpen: true, openTime: "08:00", closeTime: "18:00" };
};

// Convert DayHours to string format
const formatHoursString = (hours: DayHours): string => {
  if (!hours.isOpen) return "Fechado";
  return `${hours.openTime}-${hours.closeTime}`;
};

export function BusinessHoursEditor({ initialHours, onSave, isSaving }: BusinessHoursEditorProps) {
  const [hours, setHours] = useState<Record<string, DayHours>>(() => {
    if (!initialHours) return DEFAULT_HOURS;
    
    const parsed: Record<string, DayHours> = {};
    DAY_ORDER.forEach(day => {
      parsed[day] = parseHoursString(initialHours[day] || "");
    });
    return parsed;
  });

  // Update state when initialHours changes
  useEffect(() => {
    if (initialHours) {
      const parsed: Record<string, DayHours> = {};
      DAY_ORDER.forEach(day => {
        parsed[day] = parseHoursString(initialHours[day] || "");
      });
      setHours(parsed);
    }
  }, [initialHours]);

  const updateDay = (day: string, updates: Partial<DayHours>) => {
    setHours(prev => ({
      ...prev,
      [day]: { ...prev[day], ...updates }
    }));
  };

  const copyToAllDays = (sourceDay: string) => {
    const sourceHours = hours[sourceDay];
    setHours(prev => {
      const updated = { ...prev };
      DAY_ORDER.forEach(day => {
        updated[day] = { ...sourceHours };
      });
      return updated;
    });
  };

  const copyToWeekdays = (sourceDay: string) => {
    const sourceHours = hours[sourceDay];
    setHours(prev => {
      const updated = { ...prev };
      ["monday", "tuesday", "wednesday", "thursday", "friday"].forEach(day => {
        updated[day] = { ...sourceHours };
      });
      return updated;
    });
  };

  const handleSave = async () => {
    const formatted: Record<string, string> = {};
    DAY_ORDER.forEach(day => {
      formatted[day] = formatHoursString(hours[day]);
    });
    await onSave(formatted);
  };

  const allDaysClosed = DAY_ORDER.every(day => !hours[day].isOpen);

  return (
    <Card>
      <CardHeader className="pb-4">
        <CardTitle className="flex items-center gap-2 text-base">
          <Clock className="h-4 w-4" />
          Horário de Funcionamento
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Quick actions */}
        <div className="flex flex-wrap gap-2">
          <Button 
            type="button" 
            variant="outline" 
            size="sm"
            onClick={() => copyToWeekdays("monday")}
            className="text-xs"
          >
            <Copy className="h-3 w-3 mr-1" />
            Copiar Seg para dias úteis
          </Button>
          <Button 
            type="button" 
            variant="outline" 
            size="sm"
            onClick={() => copyToAllDays("monday")}
            className="text-xs"
          >
            <Copy className="h-3 w-3 mr-1" />
            Copiar Seg para todos
          </Button>
        </div>

        {/* Days list */}
        <div className="space-y-3">
          {DAY_ORDER.map((day) => {
            const dayHours = hours[day];
            
            return (
              <div 
                key={day} 
                className={cn(
                  "flex flex-col sm:flex-row sm:items-center gap-3 p-3 rounded-lg border transition-colors",
                  dayHours.isOpen ? "bg-card" : "bg-muted/50"
                )}
              >
                <div className="flex items-center gap-3 min-w-[140px]">
                  <Switch
                    checked={dayHours.isOpen}
                    onCheckedChange={(checked) => updateDay(day, { isOpen: checked })}
                  />
                  <Label className={cn(
                    "text-sm font-medium",
                    !dayHours.isOpen && "text-muted-foreground"
                  )}>
                    {DAY_NAMES[day]}
                  </Label>
                </div>

                {dayHours.isOpen ? (
                  <div className="flex items-center gap-2 flex-1">
                    <Select
                      value={dayHours.openTime}
                      onValueChange={(value) => updateDay(day, { openTime: value })}
                    >
                      <SelectTrigger className="w-24">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {TIME_OPTIONS.map(time => (
                          <SelectItem key={time} value={time}>{time}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <span className="text-muted-foreground">às</span>
                    <Select
                      value={dayHours.closeTime}
                      onValueChange={(value) => updateDay(day, { closeTime: value })}
                    >
                      <SelectTrigger className="w-24">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {TIME_OPTIONS.map(time => (
                          <SelectItem key={time} value={time}>{time}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                ) : (
                  <span className="text-sm text-muted-foreground">Fechado</span>
                )}
              </div>
            );
          })}
        </div>

        {/* Warning if all days closed */}
        {allDaysClosed && (
          <div className="p-3 rounded-lg bg-yellow-500/10 border border-yellow-500/20 text-yellow-600 dark:text-yellow-400 text-sm">
            ⚠️ Todos os dias estão marcados como fechados. Considere definir horários de atendimento.
          </div>
        )}

        {/* Preview */}
        <div className="p-4 rounded-lg bg-muted/50 space-y-2">
          <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
            Preview no Marketplace
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2 text-sm">
            {DAY_ORDER.map(day => (
              <div key={day} className="flex justify-between gap-2">
                <span className="text-muted-foreground">{DAY_NAMES[day].slice(0, 3)}:</span>
                <span className={cn(
                  !hours[day].isOpen && "text-muted-foreground"
                )}>
                  {formatHoursString(hours[day])}
                </span>
              </div>
            ))}
          </div>
        </div>

        <Button 
          onClick={handleSave} 
          disabled={isSaving}
          className="w-full sm:w-auto"
        >
          {isSaving ? "Salvando..." : "Salvar Horários"}
        </Button>
      </CardContent>
    </Card>
  );
}
