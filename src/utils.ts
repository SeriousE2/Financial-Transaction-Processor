/**
 * Utility functions for financial transaction processing
 * @fileoverview Helper functions for validation, rounding, and conversion
 */

import { 
  ValidationRule, 
  ALLOWED_CATEGORIES, 
  MAX_DIGITS_BEFORE_DECIMAL
} from './types';

/**
 * Converts dollars to integer cents using banker's rounding
 * @param amount - Amount in dollars
 * @returns Amount in cents, or null if invalid
 */
export function toCents(amount: number): number | null {
  if (!Number.isFinite(amount)) {
    return null;
  }

  // Convert to millis for precision handling
  const millis = Math.round(amount * 1000);
  
  // Check if input has more than 3 decimal places
  if (Math.abs(millis / 1000 - amount) > 1e-9) {
    return null;
  }

  if (millis <= 0) {
    return null; // Zero or negative
  }

  // Apply banker's rounding (round half to even)
  return bankersRoundMillisToCents(millis);
}

/**
 * Applies banker's rounding to convert millis to cents
 * @param millis - Amount in millis
 * @returns Amount in cents with banker's rounding
 */
function bankersRoundMillisToCents(millis: number): number {
  const cents = Math.trunc(millis / 10);
  const remainder = Math.abs(millis % 10);
  
  if (remainder < 5) {
    return cents;
  }
  
  if (remainder > 5) {
    return millis >= 0 ? cents + 1 : cents - 1;
  }
  
  // remainder === 5: round half to even
  const isOdd = Math.abs(cents) % 2 === 1;
  if (!isOdd) {
    return cents;
  }
  
  return millis >= 0 ? cents + 1 : cents - 1;
}

/**
 * Converts integer cents back to dollars
 * @param cents - Amount in cents
 * @returns Amount in dollars (exactly 2 decimal places)
 */
export function centsToDollars(cents: number): number {
  const sign = cents < 0 ? -1 : 1;
  const absCents = Math.abs(cents);
  const dollars = Math.trunc(absCents / 100);
  const remainingCents = absCents % 100;
  
  // Format as string to ensure exact 2 decimal places
  const formatted = `${dollars}.${remainingCents.toString().padStart(2, '0')}`;
  return sign * Number(formatted);
}

/**
 * Validates that amount has acceptable magnitude
 * @param amount - Amount in dollars
 * @returns True if magnitude is acceptable
 */
export function validateAmountMagnitude(amount: number): boolean {
  if (!Number.isFinite(amount)) {
    return false;
  }
  
  const absAmount = Math.abs(amount);
  const digitsBeforeDecimal = Math.floor(Math.log10(Math.floor(absAmount))) + 1;
  
  return digitsBeforeDecimal <= MAX_DIGITS_BEFORE_DECIMAL;
}

/**
 * Normalizes category name to lowercase for comparison
 * @param category - Category string
 * @returns Normalized category or null if invalid
 */
export function normalizeCategory(category: string): string | null {
  if (typeof category !== 'string') {
    return null;
  }
  
  const normalized = category.toLowerCase().trim();
  
  if (normalized === '' || !ALLOWED_CATEGORIES.has(normalized)) {
    return null;
  }
  
  return normalized;
}

/**
 * Validates transaction structure and required fields
 * @param transaction - Transaction to validate
 * @returns Array of validation errors
 */
export function validateTransactionStructure(transaction: unknown): string[] {
  const errors: string[] = [];
  
  if (!transaction || typeof transaction !== 'object') {
    errors.push('Transaction must be an object');
    return errors;
  }
  
  const tx = transaction as Record<string, unknown>;
  
  // Check required fields
  const requiredFields = ['id', 'type', 'amount', 'category'];
  for (const field of requiredFields) {
    if (!(field in tx) || tx[field] === undefined || tx[field] === null) {
      errors.push(`Missing required field: ${field}`);
    }
  }
  
  // Validate field types
  if ('id' in tx && typeof tx.id !== 'string') {
    errors.push('Field "id" must be a string');
  }
  
  if ('type' in tx && !['deposit', 'withdrawal'].includes(tx.type as string)) {
    errors.push('Field "type" must be "deposit" or "withdrawal"');
  }
  
  if ('amount' in tx && typeof tx.amount !== 'number') {
    errors.push('Field "amount" must be a number');
  }
  
  if ('category' in tx && typeof tx.category !== 'string') {
    errors.push('Field "category" must be a string');
  }
  
  return errors;
}

/**
 * Generates suggestion for fixing validation errors
 * @param errors - Array of validation errors
 * @returns Suggestion string or undefined
 */
export function generateSuggestion(errors: string[]): string | undefined {
  if (errors.length === 0) {
    return undefined;
  }
  
  const suggestions: string[] = [];
  
  if (errors.some(e => e.includes('Missing required field'))) {
    suggestions.push('Ensure all required fields (id, type, amount, category) are present');
  }
  
  if (errors.some(e => e.includes('Amount must be greater than zero'))) {
    suggestions.push('Enter a positive amount greater than zero');
  }
  
  if (errors.some(e => e.includes('decimal'))) {
    suggestions.push('Use at most 3 decimal places (e.g., 1.234)');
  }
  
  if (errors.some(e => e.includes('Category must be one of'))) {
    suggestions.push('Use one of: salary, rent, groceries, entertainment, other');
  }
  
  if (errors.some(e => e.includes('overdraft'))) {
    suggestions.push('Reduce withdrawal amount or add funds first');
  }
  
  if (errors.some(e => e.includes('Duplicate transaction ID'))) {
    suggestions.push('Use unique transaction IDs');
  }
  
  return suggestions.length > 0 ? suggestions.join('; ') : undefined;
}

/**
 * Maps validation errors to rule IDs for error summary
 * @param errors - Array of validation errors
 * @returns Array of rule IDs
 */
export function mapErrorsToRules(errors: string[]): ValidationRule[] {
  const rules: ValidationRule[] = [];
  
  for (const error of errors) {
    if (error.includes('Missing required field')) {
      rules.push(ValidationRule.MISSING_FIELDS);
    } else if (error.includes('Field') && error.includes('must be')) {
      rules.push(ValidationRule.MISSING_FIELDS);
    } else if (error.includes('Duplicate transaction ID')) {
      rules.push(ValidationRule.DUPLICATE_ID);
    } else if (error.includes('Amount must be greater than zero')) {
      rules.push(ValidationRule.INVALID_AMOUNT);
    } else if (error.includes('Amount has more than 3 decimal places')) {
      rules.push(ValidationRule.INVALID_AMOUNT_PRECISION);
    } else if (error.includes('Amount exceeds maximum allowed magnitude')) {
      rules.push(ValidationRule.INVALID_AMOUNT_MAGNITUDE);
    } else if (error.includes('Transaction type must be "deposit" or "withdrawal"')) {
      rules.push(ValidationRule.INVALID_TYPE);
    } else if (error.includes('Field "type" must be "deposit" or "withdrawal"')) {
      rules.push(ValidationRule.INVALID_TYPE);
    } else if (error.includes('Category must be one of')) {
      rules.push(ValidationRule.INVALID_CATEGORY);
    } else if (error.includes('Withdrawal would cause overdraft')) {
      rules.push(ValidationRule.OVERDRAFT);
    }
  }
  
  return rules;
}
