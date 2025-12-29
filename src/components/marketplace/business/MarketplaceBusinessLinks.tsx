import { MapPin, Instagram, Phone, Globe, Facebook } from "lucide-react";
import { Button } from "@/components/ui/button";
import { trackMarketplaceEvent } from "@/lib/marketplaceAnalytics";
import { normalizeUrl, isValidUrl } from "@/lib/urlUtils";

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
  storeId?: string;
}

// TikTok Icon Component
const TikTokIcon = ({ className }: { className?: string }) => (
  <svg 
    viewBox="0 0 24 24" 
    fill="currentColor" 
    className={className}
  >
    <path d="M19.59 6.69a4.83 4.83 0 01-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 01-5.2 1.74 2.89 2.89 0 012.31-4.64 2.93 2.93 0 01.88.13V9.4a6.84 6.84 0 00-1-.05A6.33 6.33 0 005 20.1a6.34 6.34 0 0010.86-4.43v-7a8.16 8.16 0 004.77 1.52v-3.4a4.85 4.85 0 01-1-.1z"/>
  </svg>
);

export function MarketplaceBusinessLinks({ profile, whatsapp, storeId }: MarketplaceBusinessLinksProps) {
  const handleLinkClick = (linkType: string, url: string) => {
    if (storeId) {
      const eventTypeMap: Record<string, 'link_click_instagram' | 'link_click_facebook' | 'link_click_website' | 'link_click_maps'> = {
        Instagram: 'link_click_instagram',
        Facebook: 'link_click_facebook',
        Site: 'link_click_website',
        Localização: 'link_click_maps',
      };
      const eventType = eventTypeMap[linkType];
      if (eventType) {
        trackMarketplaceEvent({ storeId, eventType, eventData: { url } });
      }
    }
  };

  const links = [
    {
      icon: MapPin,
      label: "Localização",
      url: normalizeUrl(profile?.google_maps_url),
      show: isValidUrl(profile?.google_maps_url),
      color: "text-red-500",
      bgColor: "bg-red-50 dark:bg-red-500/10 hover:bg-red-100 dark:hover:bg-red-500/20",
    },
    {
      icon: Instagram,
      label: "Instagram",
      url: normalizeUrl(profile?.instagram_url),
      show: isValidUrl(profile?.instagram_url),
      color: "text-pink-500",
      bgColor: "bg-pink-50 dark:bg-pink-500/10 hover:bg-pink-100 dark:hover:bg-pink-500/20",
    },
    {
      icon: Facebook,
      label: "Facebook",
      url: normalizeUrl(profile?.facebook_url),
      show: isValidUrl(profile?.facebook_url),
      color: "text-blue-600",
      bgColor: "bg-blue-50 dark:bg-blue-500/10 hover:bg-blue-100 dark:hover:bg-blue-500/20",
    },
    {
      icon: TikTokIcon,
      label: "TikTok",
      url: normalizeUrl(profile?.tiktok_url),
      show: isValidUrl(profile?.tiktok_url),
      color: "text-foreground",
      bgColor: "bg-muted hover:bg-muted/80",
    },
    {
      icon: Globe,
      label: "Site",
      url: normalizeUrl(profile?.website_url),
      show: isValidUrl(profile?.website_url),
      color: "text-primary",
      bgColor: "bg-primary/10 hover:bg-primary/20",
    },
    {
      icon: Phone,
      label: "Ligar",
      url: `tel:${whatsapp}`,
      show: !!whatsapp,
      color: "text-green-600",
      bgColor: "bg-green-50 dark:bg-green-500/10 hover:bg-green-100 dark:hover:bg-green-500/20",
    },
  ].filter((link) => link.show);

  if (!links.length) return null;

  return (
    <section className="py-2">
      <div className="flex flex-wrap items-center gap-2">
        {links.map((link) => (
          <Button
            key={link.label}
            variant="ghost"
            size="sm"
            className={`${link.bgColor} ${link.color} rounded-full px-4 gap-2 transition-all`}
            asChild
          >
            <a 
              href={link.url!} 
              target="_blank" 
              rel="noopener noreferrer"
              onClick={() => handleLinkClick(link.label, link.url!)}
            >
              <link.icon className="h-4 w-4" />
              <span className="text-sm font-medium">{link.label}</span>
            </a>
          </Button>
        ))}
      </div>
    </section>
  );
}
