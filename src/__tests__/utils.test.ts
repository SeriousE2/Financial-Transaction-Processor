/**
 * Utility functions tests
 * @fileoverview Tests for utility functions used in transaction processing
 */

import {
  toCents,
  centsToDollars,
  validateAmountMagnitude,
  normalizeCategory,
  validateTransactionStructure,
  generateSuggestion,
  mapErrorsToRules
} from '../utils';
import { ValidationRule } from '../types';

describe('Utility Functions', () => {
  describe('toCents', () => {
    test('should convert valid amounts to cents', () => {
      expect(toCents(1.00)).toBe(100);
      expect(toCents(1.23)).toBe(123);
      expect(toCents(0.01)).toBe(1);
    });

    test('should apply banker\'s rounding correctly', () => {
      expect(toCents(1.005)).toBe(100); // Round half to even
      expect(toCents(1.015)).toBe(102); // Round half to even
      expect(toCents(1.025)).toBe(102); // Round half to even
      expect(toCents(1.035)).toBe(104); // Round half to even
    });

    test('should reject amounts with more than 3 decimal places', () => {
      expect(toCents(1.1234)).toBeNull();
      expect(toCents(1.12345)).toBeNull();
    });

    test('should reject zero and negative amounts', () => {
      expect(toCents(0)).toBeNull();
      expect(toCents(-1)).toBeNull();
      expect(toCents(-0.01)).toBeNull();
    });

    test('should reject non-finite numbers', () => {
      expect(toCents(NaN)).toBeNull();
      expect(toCents(Infinity)).toBeNull();
      expect(toCents(-Infinity)).toBeNull();
    });
  });

  describe('centsToDollars', () => {
    test('should convert cents to dollars with exact precision', () => {
      expect(centsToDollars(100)).toBe(1.00);
      expect(centsToDollars(123)).toBe(1.23);
      expect(centsToDollars(1)).toBe(0.01);
      expect(centsToDollars(0)).toBe(0.00);
    });

    test('should handle negative amounts', () => {
      expect(centsToDollars(-100)).toBe(-1.00);
      expect(centsToDollars(-123)).toBe(-1.23);
    });

    test('should ensure exact 2 decimal places', () => {
      const result = centsToDollars(1);
      expect(result).toBe(0.01);
      expect(result.toString()).toBe('0.01');
    });
  });

  describe('validateAmountMagnitude', () => {
    test('should accept valid magnitudes', () => {
      expect(validateAmountMagnitude(1)).toBe(true);
      expect(validateAmountMagnitude(9999999999.99)).toBe(true);
      expect(validateAmountMagnitude(0.01)).toBe(true);
    });

    test('should reject excessive magnitudes', () => {
      expect(validateAmountMagnitude(10000000000)).toBe(false);
      expect(validateAmountMagnitude(99999999999)).toBe(false);
    });

    test('should reject non-finite numbers', () => {
      expect(validateAmountMagnitude(NaN)).toBe(false);
      expect(validateAmountMagnitude(Infinity)).toBe(false);
    });
  });

  describe('normalizeCategory', () => {
    test('should normalize valid categories to lowercase', () => {
      expect(normalizeCategory('SALARY')).toBe('salary');
      expect(normalizeCategory('Rent')).toBe('rent');
      expect(normalizeCategory('groceries')).toBe('groceries');
      expect(normalizeCategory('ENTERTAINMENT')).toBe('entertainment');
      expect(normalizeCategory('Other')).toBe('other');
    });

    test('should reject invalid categories', () => {
      expect(normalizeCategory('unknown')).toBeNull();
      expect(normalizeCategory('invalid')).toBeNull();
      expect(normalizeCategory('')).toBeNull();
    });

    test('should handle edge cases', () => {
      expect(normalizeCategory('  salary  ')).toBe('salary'); // Trim whitespace
      expect(normalizeCategory('SALARY')).toBe('salary'); // Case insensitive
    });

    test('should reject non-string inputs', () => {
      expect(normalizeCategory(null as unknown as string)).toBeNull();
      expect(normalizeCategory(undefined as unknown as string)).toBeNull();
      expect(normalizeCategory(123 as unknown as string)).toBeNull();
    });
  });

  describe('validateTransactionStructure', () => {
    test('should validate correct transaction structure', () => {
      const validTx = { id: 'T1', type: 'deposit', amount: 100, category: 'salary' };
      const errors = validateTransactionStructure(validTx);
      expect(errors).toHaveLength(0);
    });

    test('should detect missing required fields', () => {
      const invalidTx = { id: 'T1', type: 'deposit' }; // Missing amount and category
      const errors = validateTransactionStructure(invalidTx);
      expect(errors).toContain('Missing required field: amount');
      expect(errors).toContain('Missing required field: category');
    });

    test('should detect wrong field types', () => {
      const invalidTx = { id: 123, type: 'invalid', amount: '100', category: 456 };
      const errors = validateTransactionStructure(invalidTx);
      expect(errors).toContain('Field "id" must be a string');
      expect(errors).toContain('Field "type" must be "deposit" or "withdrawal"');
      expect(errors).toContain('Field "amount" must be a number');
      expect(errors).toContain('Field "category" must be a string');
    });

    test('should handle null and undefined values', () => {
      const invalidTx = { id: null, type: undefined, amount: null, category: undefined };
      const errors = validateTransactionStructure(invalidTx);
      expect(errors).toContain('Missing required field: id');
      expect(errors).toContain('Missing required field: type');
      expect(errors).toContain('Missing required field: amount');
      expect(errors).toContain('Missing required field: category');
    });

    test('should reject non-object inputs', () => {
      expect(validateTransactionStructure(null)).toContain('Transaction must be an object');
      expect(validateTransactionStructure(undefined)).toContain('Transaction must be an object');
      expect(validateTransactionStructure('string')).toContain('Transaction must be an object');
      expect(validateTransactionStructure(123)).toContain('Transaction must be an object');
    });
  });

  describe('generateSuggestion', () => {
    test('should generate suggestions for common errors', () => {
      const errors = ['Amount must be greater than zero'];
      const suggestion = generateSuggestion(errors);
      expect(suggestion).toContain('Enter a positive amount greater than zero');
    });

    test('should generate suggestions for missing fields', () => {
      const errors = ['Missing required field: amount'];
      const suggestion = generateSuggestion(errors);
      expect(suggestion).toContain('Ensure all required fields');
    });

    test('should generate suggestions for decimal precision', () => {
      const errors = ['Amount has more than 3 decimal places'];
      const suggestion = generateSuggestion(errors);
      expect(suggestion).toContain('Use at most 3 decimal places');
    });

    test('should generate suggestions for category errors', () => {
      const errors = ['Category must be one of: salary, rent, groceries, entertainment, other'];
      const suggestion = generateSuggestion(errors);
      expect(suggestion).toContain('Use one of: salary, rent, groceries, entertainment, other');
    });

    test('should generate suggestions for overdraft', () => {
      const errors = ['Withdrawal would cause overdraft'];
      const suggestion = generateSuggestion(errors);
      expect(suggestion).toContain('Reduce withdrawal amount or add funds first');
    });

    test('should generate suggestions for duplicate IDs', () => {
      const errors = ['Duplicate transaction ID: T1'];
      const suggestion = generateSuggestion(errors);
      expect(suggestion).toContain('Use unique transaction IDs');
    });

    test('should return undefined for empty errors', () => {
      const suggestion = generateSuggestion([]);
      expect(suggestion).toBeUndefined();
    });
  });

  describe('mapErrorsToRules', () => {
    test('should map validation errors to rule IDs', () => {
      const errors = [
        'Missing required field: amount',
        'Amount must be greater than zero',
        'Category must be one of: salary, rent, groceries, entertainment, other'
      ];
      const rules = mapErrorsToRules(errors);
      
      expect(rules).toContain(ValidationRule.MISSING_FIELDS);
      expect(rules).toContain(ValidationRule.INVALID_AMOUNT);
      expect(rules).toContain(ValidationRule.INVALID_CATEGORY);
    });

    test('should map duplicate ID errors', () => {
      const errors = ['Duplicate transaction ID: T1'];
      const rules = mapErrorsToRules(errors);
      expect(rules).toContain(ValidationRule.DUPLICATE_ID);
    });

    test('should map decimal precision errors', () => {
      const errors = ['Amount has more than 3 decimal places'];
      const rules = mapErrorsToRules(errors);
      expect(rules).toContain(ValidationRule.INVALID_AMOUNT_PRECISION);
    });

    test('should map magnitude errors', () => {
      const errors = ['Amount exceeds maximum allowed magnitude'];
      const rules = mapErrorsToRules(errors);
      expect(rules).toContain(ValidationRule.INVALID_AMOUNT_MAGNITUDE);
    });

    test('should map type errors', () => {
      const errors = ['Transaction type must be "deposit" or "withdrawal"'];
      const rules = mapErrorsToRules(errors);
      expect(rules).toContain(ValidationRule.INVALID_TYPE);
    });

    test('should map overdraft errors', () => {
      const errors = ['Withdrawal would cause overdraft'];
      const rules = mapErrorsToRules(errors);
      expect(rules).toContain(ValidationRule.OVERDRAFT);
    });

    test('should return empty array for unrecognized errors', () => {
      const errors = ['Some unknown error'];
      const rules = mapErrorsToRules(errors);
      expect(rules).toHaveLength(0);
    });
  });
});
