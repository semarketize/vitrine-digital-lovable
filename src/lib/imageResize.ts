/**
 * Banner dimension standards
 * Desktop: 16:9 aspect ratio (1920x1080)
 * Mobile: 4:3 aspect ratio (1080x810)
 */
export const BANNER_STANDARDS = {
  desktop: {
    width: 1920,
    height: 300,
    aspectRatio: 1920 / 300, // 6.4:1 or 16:2.5
    minWidth: 1280,
    minHeight: 200,
  },
  mobile: {
    width: 1080,
    height: 500,
    aspectRatio: 1080 / 500, // ~2.16:1
    minWidth: 720,
    minHeight: 333,
  },
  // Featured banners - smaller, 2:1 aspect ratio
  featuredDesktop: {
    width: 600,
    height: 300,
    aspectRatio: 2, // 2:1
    minWidth: 400,
    minHeight: 200,
  },
  featuredMobile: {
    width: 400,
    height: 200,
    aspectRatio: 2, // 2:1
    minWidth: 300,
    minHeight: 150,
  },
} as const;

/**
 * Resizes and crops an image to match the target aspect ratio
 * Uses center crop to maintain focus on the main content
 */
export async function resizeToAspectRatio(
  file: File,
  type: 'desktop' | 'mobile' | 'featuredDesktop' | 'featuredMobile',
  maxWidth?: number
): Promise<File> {
  const standard = BANNER_STANDARDS[type];
  const targetAspectRatio = standard.aspectRatio;
  const targetMaxWidth = maxWidth || standard.width;

  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);

    img.onload = () => {
      URL.revokeObjectURL(url);

      try {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');

        if (!ctx) {
          resolve(file); // Fallback to original
          return;
        }

        const srcWidth = img.width;
        const srcHeight = img.height;
        const srcAspectRatio = srcWidth / srcHeight;

        // Calculate crop dimensions to match target aspect ratio
        let cropWidth: number;
        let cropHeight: number;
        let cropX: number;
        let cropY: number;

        if (srcAspectRatio > targetAspectRatio) {
          // Image is wider than target - crop width
          cropHeight = srcHeight;
          cropWidth = srcHeight * targetAspectRatio;
          cropX = (srcWidth - cropWidth) / 2;
          cropY = 0;
        } else {
          // Image is taller than target - crop height
          cropWidth = srcWidth;
          cropHeight = srcWidth / targetAspectRatio;
          cropX = 0;
          cropY = (srcHeight - cropHeight) / 2;
        }

        // Calculate output dimensions
        let outputWidth = cropWidth;
        let outputHeight = cropHeight;

        // Scale down if larger than max width
        if (outputWidth > targetMaxWidth) {
          outputWidth = targetMaxWidth;
          outputHeight = targetMaxWidth / targetAspectRatio;
        }

        // Set canvas dimensions
        canvas.width = outputWidth;
        canvas.height = outputHeight;

        // Draw cropped and resized image
        ctx.drawImage(
          img,
          cropX,
          cropY,
          cropWidth,
          cropHeight,
          0,
          0,
          outputWidth,
          outputHeight
        );

        // Convert to blob
        canvas.toBlob(
          (blob) => {
            if (blob) {
              const resizedFile = new File([blob], file.name, {
                type: file.type || 'image/jpeg',
                lastModified: Date.now(),
              });
              resolve(resizedFile);
            } else {
              resolve(file); // Fallback to original
            }
          },
          file.type || 'image/jpeg',
          0.9 // Quality
        );
      } catch (error) {
        console.error('Error resizing image:', error);
        resolve(file); // Fallback to original
      }
    };

    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Failed to load image'));
    };

    img.src = url;
  });
}

/**
 * Check if an image needs resizing based on aspect ratio tolerance
 */
export async function needsResize(
  file: File,
  type: 'desktop' | 'mobile',
  tolerance: number = 0.05
): Promise<boolean> {
  return new Promise((resolve) => {
    const img = new Image();
    const url = URL.createObjectURL(file);

    img.onload = () => {
      URL.revokeObjectURL(url);
      const targetRatio = BANNER_STANDARDS[type].aspectRatio;
      const actualRatio = img.width / img.height;
      const difference = Math.abs(actualRatio - targetRatio) / targetRatio;
      resolve(difference > tolerance);
    };

    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(false);
    };

    img.src = url;
  });
}
