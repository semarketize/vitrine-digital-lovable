import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { CheckCircle, X } from "lucide-react";

export function FirstTimeTutorial() {
  const [isVisible, setIsVisible] = useState(false);
  const [checklist, setChecklist] = useState({
    products: false,
    delivery: false,
    share: false,
  });

  useEffect(() => {
    const isFirstTime = localStorage.getItem('firstTimeUser');
    if (isFirstTime) {
      setIsVisible(true);
    }
  }, []);

  const handleDismiss = () => {
    localStorage.removeItem('firstTimeUser');
    setIsVisible(false);
  };

  if (!isVisible) return null;

  return (
    <Card className="mb-6 border-primary">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle>Bem-vindo! 🎉</CardTitle>
          <Button variant="ghost" size="sm" onClick={handleDismiss}>
            <X className="h-4 w-4" />
          </Button>
        </div>
        <CardDescription>
          Complete estes passos para começar a vender
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-2">
        <div className="flex items-center gap-2">
          <CheckCircle className="h-4 w-4 text-green-600" />
          <span className="text-sm">Adicione seu primeiro produto</span>
        </div>
        <div className="flex items-center gap-2">
          <CheckCircle className="h-4 w-4 text-green-600" />
          <span className="text-sm">Configure opções de entrega</span>
        </div>
        <div className="flex items-center gap-2">
          <CheckCircle className="h-4 w-4 text-green-600" />
          <span className="text-sm">Compartilhe o link da sua loja</span>
        </div>
      </CardContent>
    </Card>
  );
}
