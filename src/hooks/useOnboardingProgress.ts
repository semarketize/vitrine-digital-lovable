import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

interface OnboardingProgress {
  id: string;
  store_id: string;
  tour_completed: boolean;
  wizard_completed: boolean;
  checklist_dismissed: boolean;
  steps_completed: Record<string, boolean>;
}

interface StoreSetupStatus {
  hasProducts: boolean;
  hasLocation: boolean;
  hasDeliveryConfig: boolean;
  productCount: number;
  isComplete: boolean;
  completionPercentage: number;
}

export const useOnboardingProgress = (storeId: string | undefined) => {
  const queryClient = useQueryClient();

  // Fetch onboarding progress record
  const { data: progress, isLoading: isLoadingProgress } = useQuery({
    queryKey: ["onboarding-progress", storeId],
    queryFn: async () => {
      if (!storeId) return null;
      
      const { data, error } = await supabase
        .from("store_onboarding_progress")
        .select("*")
        .eq("store_id", storeId)
        .maybeSingle();

      if (error) throw error;
      
      // If no record exists, create one
      if (!data) {
        const { data: newRecord, error: insertError } = await supabase
          .from("store_onboarding_progress")
          .insert({ store_id: storeId })
          .select()
          .single();
        
        if (insertError) throw insertError;
        return newRecord as OnboardingProgress;
      }
      
      return data as OnboardingProgress;
    },
    enabled: !!storeId,
  });

  // Fetch actual setup status from database
  const { data: setupStatus, isLoading: isLoadingStatus } = useQuery({
    queryKey: ["store-setup-status", storeId],
    queryFn: async (): Promise<StoreSetupStatus> => {
      if (!storeId) {
        return {
          hasProducts: false,
          hasLocation: false,
          hasDeliveryConfig: false,
          productCount: 0,
          isComplete: false,
          completionPercentage: 0,
        };
      }

      // Check products count
      const { count: productCount } = await supabase
        .from("products")
        .select("*", { count: "exact", head: true })
        .eq("store_id", storeId);

      // Check store location
      const { data: store } = await supabase
        .from("stores")
        .select("city, zip_code")
        .eq("id", storeId)
        .maybeSingle();

      // Check delivery zones
      const { count: zonesCount } = await supabase
        .from("delivery_zones")
        .select("*", { count: "exact", head: true })
        .eq("store_id", storeId);

      // Check city delivery fees
      const { count: feesCount } = await supabase
        .from("city_delivery_fees")
        .select("*", { count: "exact", head: true })
        .eq("store_id", storeId);

      const hasProducts = (productCount ?? 0) > 0;
      const hasLocation = !!(store?.city && store?.zip_code);
      const hasDeliveryConfig = (zonesCount ?? 0) > 0 || (feesCount ?? 0) > 0;

      // Calculate completion (account created = always true, so 4 steps total)
      let completedSteps = 1; // Account created
      if (hasProducts) completedSteps++;
      if (hasLocation) completedSteps++;
      if (hasDeliveryConfig) completedSteps++;

      const totalSteps = 4;
      const completionPercentage = Math.round((completedSteps / totalSteps) * 100);

      return {
        hasProducts,
        hasLocation,
        hasDeliveryConfig,
        productCount: productCount ?? 0,
        isComplete: completedSteps === totalSteps,
        completionPercentage,
      };
    },
    enabled: !!storeId,
  });

  // Update progress mutation
  const updateProgress = useMutation({
    mutationFn: async (updates: Partial<OnboardingProgress>) => {
      if (!storeId) throw new Error("Store ID required");
      
      const { error } = await supabase
        .from("store_onboarding_progress")
        .update(updates)
        .eq("store_id", storeId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["onboarding-progress", storeId] });
    },
  });

  const completeTour = () => updateProgress.mutate({ tour_completed: true });
  const completeWizard = () => updateProgress.mutate({ wizard_completed: true });
  const dismissChecklist = () => updateProgress.mutate({ checklist_dismissed: true });

  const shouldShowWizard = progress && !progress.wizard_completed && setupStatus && !setupStatus.isComplete;
  const shouldShowChecklist = progress && !progress.checklist_dismissed && setupStatus && !setupStatus.isComplete;
  const shouldShowTour = progress && !progress.tour_completed;

  return {
    progress,
    setupStatus,
    isLoading: isLoadingProgress || isLoadingStatus,
    completeTour,
    completeWizard,
    dismissChecklist,
    shouldShowWizard,
    shouldShowChecklist,
    shouldShowTour,
    updateProgress: updateProgress.mutate,
  };
};
