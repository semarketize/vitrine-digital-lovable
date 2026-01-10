import { 
  HeaderSkeleton, 
  BannerSkeleton, 
  StoreContentSkeleton 
} from "./index";

export const StorePageSkeleton = () => (
  <div className="min-h-screen bg-gradient-to-br from-background via-muted/30 to-accent/10">
    {/* Header Skeleton */}
    <HeaderSkeleton />
    
    {/* Banner Skeleton */}
    <div className="px-4 pt-4 sm:pt-6">
      <div className="max-w-7xl mx-auto">
        <BannerSkeleton />
      </div>
    </div>
    
    {/* Content */}
    <div className="container max-w-7xl mx-auto px-4 py-6 sm:py-8">
      <StoreContentSkeleton />
    </div>
  </div>
);

export default StorePageSkeleton;
