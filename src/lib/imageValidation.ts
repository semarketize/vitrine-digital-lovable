export interface ImageDimensions {
  width: number;
  height: number;
}

export interface ImageValidationResult {
  isValid: boolean;
  actualDimensions: ImageDimensions;
  message: string;
  severity: 'success' | 'warning' | 'error';
}

export interface ImageRequirements {
  minWidth?: number;
  minHeight?: number;
  maxWidth?: number;
  maxHeight?: number;
  recommendedWidth?: number;
  recommendedHeight?: number;
  aspectRatio?: number; // width / height
  aspectRatioTolerance?: number; // default 0.1 (10%)
  maxSizeBytes?: number;
}

export const IMAGE_REQUIREMENTS = {
  // ========================================
  // STANDARD BANNERS (Unified dimensions)
  // ========================================
  
  // Desktop banner - 1920x300 (16:2.5 aspect ratio - strip banner)
  standardBanner: {
    recommendedWidth: 1920,
    recommendedHeight: 300,
    minWidth: 1280,
    minHeight: 200,
    aspectRatio: 1920 / 300, // 6.4:1 or 16:2.5
    aspectRatioTolerance: 0.15,
    maxSizeBytes: 2 * 1024 * 1024, // 2MB
  },
  
  // Mobile banner - 1080x500 aspect ratio
  standardBannerMobile: {
    recommendedWidth: 1080,
    recommendedHeight: 500,
    minWidth: 720,
    minHeight: 333,
    aspectRatio: 1080 / 500, // ~2.16:1
    aspectRatioTolerance: 0.15,
    maxSizeBytes: 2 * 1024 * 1024, // 2MB
  },

  // ========================================
  // FEATURED BANNERS (smaller, 2:1 aspect ratio)
  // ========================================
  
  // Featured Desktop - 600x300 (2:1 aspect ratio)
  featuredBannerDesktop: {
    recommendedWidth: 600,
    recommendedHeight: 300,
    minWidth: 400,
    minHeight: 200,
    aspectRatio: 2, // 2:1
    aspectRatioTolerance: 0.15,
    maxSizeBytes: 1 * 1024 * 1024, // 1MB
  },
  
  // Featured Mobile - 400x200 (2:1 aspect ratio)
  featuredBannerMobile: {
    recommendedWidth: 400,
    recommendedHeight: 200,
    minWidth: 300,
    minHeight: 150,
    aspectRatio: 2, // 2:1
    aspectRatioTolerance: 0.15,
    maxSizeBytes: 1 * 1024 * 1024, // 1MB
  },

  // ========================================
  // LEGACY (kept for backwards compatibility)
  // ========================================
  marketingBanner: {
    recommendedWidth: 1920,
    recommendedHeight: 1080,
    minWidth: 1280,
    minHeight: 720,
    aspectRatio: 16 / 9,
    aspectRatioTolerance: 0.15,
    maxSizeBytes: 2 * 1024 * 1024,
  },
  marketingBannerMarketplace: {
    recommendedWidth: 1920,
    recommendedHeight: 1080,
    minWidth: 1280,
    minHeight: 720,
    aspectRatio: 16 / 9,
    aspectRatioTolerance: 0.15,
    maxSizeBytes: 2 * 1024 * 1024,
  },
  marketingBannerAdmin: {
    recommendedWidth: 1280,
    recommendedHeight: 720,
    minWidth: 854,
    minHeight: 480,
    aspectRatio: 16 / 9,
    aspectRatioTolerance: 0.15,
    maxSizeBytes: 2 * 1024 * 1024,
  },
  marketingPopup: {
    recommendedWidth: 600,
    recommendedHeight: 400,
    minWidth: 300,
    minHeight: 200,
    maxSizeBytes: 2 * 1024 * 1024,
  },
  storeBanner: {
    recommendedWidth: 1920,
    recommendedHeight: 1080,
    minWidth: 1280,
    minHeight: 720,
    aspectRatio: 16 / 9,
    aspectRatioTolerance: 0.15,
    maxSizeBytes: 2 * 1024 * 1024,
  },
  mobileBanner: {
    recommendedWidth: 1080,
    recommendedHeight: 500,
    minWidth: 720,
    minHeight: 333,
    aspectRatio: 1080 / 500,
    aspectRatioTolerance: 0.15,
    maxSizeBytes: 2 * 1024 * 1024,
  },
  productImage: {
    recommendedWidth: 800,
    recommendedHeight: 800,
    minWidth: 400,
    minHeight: 400,
    aspectRatio: 1,
    aspectRatioTolerance: 0.5,
    maxSizeBytes: 2 * 1024 * 1024,
  },
  storeLogo: {
    recommendedWidth: 400,
    recommendedHeight: 400,
    minWidth: 100,
    minHeight: 100,
    aspectRatio: 1,
    aspectRatioTolerance: 0.2,
    maxSizeBytes: 2 * 1024 * 1024,
  },
} as const;

export function getImageDimensions(file: File): Promise<ImageDimensions> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve({ width: img.width, height: img.height });
    };
    
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Falha ao carregar a imagem'));
    };
    
    img.src = url;
  });
}

export async function validateImage(
  file: File,
  requirements: ImageRequirements
): Promise<ImageValidationResult> {
  const warnings: string[] = [];
  const errors: string[] = [];

  // Check file size
  if (requirements.maxSizeBytes && file.size > requirements.maxSizeBytes) {
    const maxSizeMB = (requirements.maxSizeBytes / (1024 * 1024)).toFixed(1);
    const fileSizeMB = (file.size / (1024 * 1024)).toFixed(1);
    errors.push(`Arquivo muito grande (${fileSizeMB}MB). Máximo: ${maxSizeMB}MB`);
  }

  let dimensions: ImageDimensions;
  try {
    dimensions = await getImageDimensions(file);
  } catch {
    return {
      isValid: false,
      actualDimensions: { width: 0, height: 0 },
      message: 'Não foi possível ler as dimensões da imagem',
      severity: 'error',
    };
  }

  // Check minimum dimensions
  if (requirements.minWidth && dimensions.width < requirements.minWidth) {
    errors.push(`Largura mínima: ${requirements.minWidth}px (atual: ${dimensions.width}px)`);
  }
  if (requirements.minHeight && dimensions.height < requirements.minHeight) {
    errors.push(`Altura mínima: ${requirements.minHeight}px (atual: ${dimensions.height}px)`);
  }

  // Check maximum dimensions
  if (requirements.maxWidth && dimensions.width > requirements.maxWidth) {
    warnings.push(`Largura recomendada máxima: ${requirements.maxWidth}px (atual: ${dimensions.width}px)`);
  }
  if (requirements.maxHeight && dimensions.height > requirements.maxHeight) {
    warnings.push(`Altura recomendada máxima: ${requirements.maxHeight}px (atual: ${dimensions.height}px)`);
  }

  // Check aspect ratio
  if (requirements.aspectRatio) {
    const actualRatio = dimensions.width / dimensions.height;
    const tolerance = requirements.aspectRatioTolerance || 0.1;
    const minRatio = requirements.aspectRatio * (1 - tolerance);
    const maxRatio = requirements.aspectRatio * (1 + tolerance);
    
    if (actualRatio < minRatio || actualRatio > maxRatio) {
      const expectedRatio = requirements.aspectRatio >= 1 
        ? `${requirements.aspectRatio}:1` 
        : `1:${(1/requirements.aspectRatio).toFixed(1)}`;
      warnings.push(`Proporção recomendada: ${expectedRatio}`);
    }
  }

  // Check recommended dimensions (soft warning)
  if (requirements.recommendedWidth && requirements.recommendedHeight) {
    if (dimensions.width < requirements.recommendedWidth || dimensions.height < requirements.recommendedHeight) {
      if (errors.length === 0) {
        warnings.push(`Dimensões recomendadas: ${requirements.recommendedWidth}x${requirements.recommendedHeight}px`);
      }
    }
  }

  // Determine result
  if (errors.length > 0) {
    return {
      isValid: false,
      actualDimensions: dimensions,
      message: errors.join('. '),
      severity: 'error',
    };
  }

  if (warnings.length > 0) {
    return {
      isValid: true,
      actualDimensions: dimensions,
      message: warnings.join('. '),
      severity: 'warning',
    };
  }

  return {
    isValid: true,
    actualDimensions: dimensions,
    message: `Imagem válida (${dimensions.width}x${dimensions.height}px)`,
    severity: 'success',
  };
}

export function formatDimensionsHint(requirements: ImageRequirements): string {
  const parts: string[] = [];
  
  if (requirements.recommendedWidth && requirements.recommendedHeight) {
    parts.push(`Recomendado: ${requirements.recommendedWidth}x${requirements.recommendedHeight}px`);
  }
  
  if (requirements.maxSizeBytes) {
    const maxSizeMB = (requirements.maxSizeBytes / (1024 * 1024)).toFixed(0);
    parts.push(`Máx: ${maxSizeMB}MB`);
  }
  
  return parts.join(' | ');
}
