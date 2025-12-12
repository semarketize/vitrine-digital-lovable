import { MapPin, Instagram, Phone, Globe, Facebook } from "lucide-react";
import { Button } from "@/components/ui/button";

interface MarketplaceProfile {
  instagram_url: string | null;
  facebook_url: string | null;
  tiktok_url: string | null;
  website_url: string | null;
  google_maps_url: string | null;
}

interface MarketplaceBusinessLinksProps {
  profile: MarketplaceProfile | null | undefined;
  whatsapp: string;
}

export function MarketplaceBusinessLinks({ profile, whatsapp }: MarketplaceBusinessLinksProps) {
  const links = [
    {
      icon: MapPin,
      label: "Localização",
      url: profile?.google_maps_url,
      show: !!profile?.google_maps_url,
    },
    {
      icon: Instagram,
      label: "Instagram",
      url: profile?.instagram_url,
      show: !!profile?.instagram_url,
    },
    {
      icon: Facebook,
      label: "Facebook",
      url: profile?.facebook_url,
      show: !!profile?.facebook_url,
    },
    {
      icon: Globe,
      label: "Site",
      url: profile?.website_url,
      show: !!profile?.website_url,
    },
    {
      icon: Phone,
      label: "Ligar",
      url: `tel:${whatsapp}`,
      show: !!whatsapp,
    },
  ].filter((link) => link.show);

  if (!links.length) return null;

  return (
    <section className="py-4">
      <div className="flex flex-wrap items-center justify-center gap-3">
        {links.map((link) => (
          <Button
            key={link.label}
            variant="outline"
            size="lg"
            className="flex items-center gap-2"
            asChild
          >
            <a href={link.url!} target="_blank" rel="noopener noreferrer">
              <link.icon className="h-5 w-5" />
              <span className="hidden sm:inline">{link.label}</span>
            </a>
          </Button>
        ))}
      </div>
    </section>
  );
}
