// Cookie utility functions for CEP persistence

const ZIP_CODE_COOKIE_NAME = "user_zip_code";
const COOKIE_EXPIRY_DAYS = 365; // 1 year

export const setZipCodeCookie = (zipCode: string): void => {
  const expiryDate = new Date();
  expiryDate.setDate(expiryDate.getDate() + COOKIE_EXPIRY_DAYS);
  
  document.cookie = `${ZIP_CODE_COOKIE_NAME}=${encodeURIComponent(zipCode)}; expires=${expiryDate.toUTCString()}; path=/; SameSite=Lax`;
};

export const getZipCodeCookie = (): string | null => {
  const cookies = document.cookie.split(";");
  
  for (const cookie of cookies) {
    const [name, value] = cookie.trim().split("=");
    if (name === ZIP_CODE_COOKIE_NAME && value) {
      return decodeURIComponent(value);
    }
  }
  
  return null;
};

export const clearZipCodeCookie = (): void => {
  document.cookie = `${ZIP_CODE_COOKIE_NAME}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/`;
};
