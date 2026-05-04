import { IntegrationsTab } from "@/components/admin/settings/IntegrationsTab";

export default function Integrations() {
  return (
    <div className="space-y-4 md:space-y-6">
      <div>
        <h1 className="text-xl md:text-2xl font-bold">Integrações</h1>
        <p className="text-sm text-muted-foreground">
          Conecte sua loja a apps externos como o Marketize.
        </p>
      </div>
      <IntegrationsTab />
    </div>
  );
}
