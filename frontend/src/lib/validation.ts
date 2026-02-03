// Thai Tax ID and Citizen ID validation utilities

export const validateTaxId = (taxId: string): boolean => {
  if (!/^\d{13}$/.test(taxId)) return false;
  
  let sum = 0;
  for (let i = 0; i < 12; i++) {
    sum += parseInt(taxId.charAt(i)) * (13 - i);
  }
  const checkDigit = (11 - (sum % 11)) % 10;
  return checkDigit === parseInt(taxId.charAt(12));
};

export const validateCitizenId = (citizenId: string): boolean => {
  if (!/^\d{13}$/.test(citizenId)) return false;
  
  let sum = 0;
  for (let i = 0; i < 12; i++) {
    sum += parseInt(citizenId.charAt(i)) * (13 - i);
  }
  const checkDigit = (11 - (sum % 11)) % 10;
  return checkDigit === parseInt(citizenId.charAt(12));
};

export const validatePhone = (phone: string): boolean => {
  return /^0\d{8,9}$/.test(phone);
};

export const validateZipCode = (zipCode: string): boolean => {
  return /^\d{5}$/.test(zipCode);
};

export const validateEmail = (email: string): boolean => {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
};
