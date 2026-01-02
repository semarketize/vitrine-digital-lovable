import { useEffect, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { generateWhatsAppURL } from '@/lib/whatsapp';
import { trackMarketplaceEvent } from '@/lib/marketplaceAnalytics';
import vitrineIcon from '@/assets/icone-vitrine-virtual-2.webp';

// WhatsApp Logo SVG
const WhatsAppLogo = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 24 24" className={className || "h-4 w-4 fill-current"}>
    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
  </svg>
);

interface MarketplaceContactCTAProps {
  storeName: string;
  hasContactForm: boolean;
  whatsapp?: string | null;
  profileId?: string;
  formSectionRef?: React.RefObject<HTMLElement>;
}

export function MarketplaceContactCTA({
  storeName,
  hasContactForm,
  whatsapp,
  profileId,
  formSectionRef
}: MarketplaceContactCTAProps) {
  const [isVisible, setIsVisible] = useState(false);
  const [hasScrolled, setHasScrolled] = useState(false);

  // Show CTA only if there's a form or WhatsApp
  const showCTA = hasContactForm || !!whatsapp;

  // Scroll detection
  useEffect(() => {
    const handleScroll = () => {
      setHasScrolled(window.scrollY > 200);
    };
    
    window.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll(); // Check initial position
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Visibility animation based on scroll
  useEffect(() => {
    if (showCTA && hasScrolled) {
      const timer = setTimeout(() => setIsVisible(true), 100);
      return () => clearTimeout(timer);
    } else {
      setIsVisible(false);
    }
  }, [showCTA, hasScrolled]);

  if (!showCTA) return null;

  const handleClick = () => {
    if (hasContactForm && formSectionRef?.current) {
      // Scroll to contact form
      formSectionRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
      
      // Add highlight effect to form
      formSectionRef.current.classList.add('ring-2', 'ring-primary', 'ring-offset-2');
      setTimeout(() => {
        formSectionRef.current?.classList.remove('ring-2', 'ring-primary', 'ring-offset-2');
      }, 2000);

      trackMarketplaceEvent({
        storeId: profileId,
        eventType: 'cta_scroll_to_form',
        eventData: { source: 'footer_cta' }
      });
    } else if (whatsapp) {
      // Open WhatsApp
      const message = `Olá! Vi ${storeName} no Vitrine Digital e gostaria de mais informações.`;
      const url = generateWhatsAppURL(whatsapp, message);
      window.open(url, '_blank');
      
      trackMarketplaceEvent({
        storeId: profileId,
        eventType: 'link_click_whatsapp',
        eventData: { source: 'footer_cta' }
      });
    }
  };

  const ctaText = hasContactForm ? 'Entre em Contato' : 'Fale pelo WhatsApp';
  const buttonText = hasContactForm ? 'Enviar Mensagem' : 'Abrir WhatsApp';

  return (
    <div 
      className={`fixed left-0 right-0 z-40 transition-all duration-300 ease-out
                  bottom-16 md:bottom-0
                  ${isVisible ? 'translate-y-0 opacity-100' : 'translate-y-full opacity-0'}`}
    >
      <div className="container max-w-4xl mx-auto px-2 sm:px-4">
        <div 
          className="bg-primary text-primary-foreground rounded-t-xl md:rounded-xl md:mb-3 
                     shadow-xl py-4 px-3.5 sm:py-5 sm:px-4
                     flex items-center justify-between gap-2 sm:gap-3
                     border-t border-primary-foreground/10"
        >
          {/* Icon */}
          <div className="flex p-1.5 sm:p-2 bg-primary-foreground/20 rounded-full flex-shrink-0">
            {hasContactForm ? (
              <img src={vitrineIcon} alt="" className="h-4 w-4 sm:h-5 sm:w-5" />
            ) : (
              <WhatsAppLogo className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            )}
          </div>
          
          {/* Text */}
          <div className="min-w-0 flex-1">
            <p className="font-medium text-sm truncate">
              <span className="sm:hidden">{hasContactForm ? 'Entre em Contato' : 'Fale no WhatsApp'}</span>
              <span className="hidden sm:inline">{ctaText}</span>
            </p>
          </div>
          
          {/* Button */}
          <Button 
            onClick={handleClick}
            variant="secondary"
            size="sm"
            className="whitespace-nowrap flex-shrink-0 font-medium shadow-sm
                       hover:scale-105 transition-transform duration-200
                       animate-[pulse_2s_ease-in-out_infinite]"
          >
            <span className="hidden sm:inline">{buttonText}</span>
            <span className="sm:hidden">Contato</span>
            <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
          </Button>
        </div>
      </div>
    </div>
  );
}
