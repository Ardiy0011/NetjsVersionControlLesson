import { formatMoney } from '@/lib/money';

/**
 * Format a date string to a localized date format
 * @param dateString ISO date string
 * @returns Formatted date string
 */
export const formatDate = (dateString: string): string => {
  try {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  } catch (e) {
    return dateString || 'N/A';
  }
};

/**
 * Format a number as a currency, using the SYMBOL (GH₵) rather than the code.
 *
 * Delegates to `formatMoney` so this and the two other money formatters in the
 * app cannot drift apart again. The old implementation here called Intl with the
 * default `currencyDisplay`, which resolves GHS to the literal text "GHS" —
 * which is precisely the bug.
 *
 * The default is GHS, not USD. This platform bills in cedis (Hubtel, GHS); a
 * missing currency field used to fall back to USD and render a dollar sign on a
 * cedi invoice, which is a worse failure than showing nothing.
 *
 * @param amount Number to format
 * @param currency Currency code (default: GHS)
 * @returns Formatted currency string
 */
export const formatCurrency = (amount: number, currency = 'GHS'): string =>
  formatMoney(amount, currency);

/**
 * Format a file size in bytes to a human-readable format
 * @param bytes Size in bytes
 * @returns Formatted file size
 */
export const formatFileSize = (bytes: number): string => {
  if (bytes === 0) return '0 Bytes';
  
  const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(1024));
  
  return parseFloat((bytes / Math.pow(1024, i)).toFixed(2)) + ' ' + sizes[i];
};

/**
 * Format a phone number to a standard format
 * @param phoneNumber Phone number to format
 * @returns Formatted phone number
 */
export const formatPhoneNumber = (phoneNumber: string): string => {
  // Remove all non-numeric characters
  const cleaned = phoneNumber.replace(/\D/g, '');
  
  // Check if the input is of correct length
  const match = cleaned.match(/^(\d{3})(\d{3})(\d{4})$/);
  
  if (match) {
    return '(' + match[1] + ') ' + match[2] + '-' + match[3];
  }
  
  return phoneNumber;
};

/**
 * Format a percentage value
 * @param value Value to format as percentage
 * @param decimalPlaces Number of decimal places
 * @returns Formatted percentage
 */
export const formatPercentage = (value: number, decimalPlaces = 1): string => {
  return value.toFixed(decimalPlaces) + '%';
};