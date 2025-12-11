import { Button } from "@/components/ui/button";
import { HelpCircle } from "lucide-react";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

interface TourTriggerButtonProps {
  onClick: () => void;
}

export const TourTriggerButton = ({ onClick }: TourTriggerButtonProps) => {
  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            variant="outline"
            size="icon"
            className="h-8 w-8 rounded-full hidden lg:flex"
            onClick={onClick}
          >
            <HelpCircle className="h-4 w-4" />
          </Button>
        </TooltipTrigger>
        <TooltipContent>
          <p>Ver tour guiado</p>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
};
