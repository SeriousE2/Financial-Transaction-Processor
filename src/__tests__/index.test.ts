/**
 * Main processing function tests
 * @fileoverview Comprehensive tests for the processTransactions function
 */

import { processTransactions, Transaction, TransactionType } from '../index';
import {
  validTransactions,
  duplicateIdTransactions,
  overdraftTransactions,
  edgeCaseTransactions,
  caseInsensitiveTransactions,
  emptyTransactions,
  allInvalidTransactions
} from './fixtures/test-data';

describe('processTransactions', () => {
  describe('Basic functionality', () => {
    test('should process valid transactions correctly', () => {
      const result = processTransactions(validTransactions, 1000);
      
      expect(result.final_balance).toBe(1350.00);
      expect(result.total_deposits).toBe(500.00);
      expect(result.total_withdrawals).toBe(150.00);
      expect(result.largest_transaction).toEqual({ amount: 500.00, type: 'deposit' });
      expect(result.category_breakdown).toEqual({
        salary: 500.00,
        groceries: -50.00,
        entertainment: -100.00
      });
      expect(result.rejected_transactions).toHaveLength(0);
      expect(result.error_summary.total_rejected).toBe(0);
    });

    test('should handle zero transactions', () => {
      const result = processTransactions(emptyTransactions, 1000);
      
      expect(result.final_balance).toBe(1000.00);
      expect(result.total_deposits).toBe(0);
      expect(result.total_withdrawals).toBe(0);
      expect(result.largest_transaction).toBeNull();
      expect(result.category_breakdown).toEqual({});
      expect(result.rejected_transactions).toHaveLength(0);
    });

    test('should handle all invalid transactions', () => {
      const result = processTransactions(allInvalidTransactions, 1000);
      
      expect(result.final_balance).toBe(1000.00); // No changes
      expect(result.total_deposits).toBe(0);
      expect(result.total_withdrawals).toBe(0);
      expect(result.largest_transaction).toBeNull();
      expect(result.category_breakdown).toEqual({});
      expect(result.rejected_transactions).toHaveLength(3);
      expect(result.error_summary.total_rejected).toBe(3);
    });
  });

  describe('Validation rules', () => {
    test('should reject negative amounts', () => {
      const transactions = [{ id: 'T1', type: 'deposit' as const, amount: -100, category: 'salary' }];
      const result = processTransactions(transactions, 1000);
      
      expect(result.rejected_transactions).toHaveLength(1);
      expect(result.rejected_transactions[0]?.reason).toContain('Amount must be greater than zero');
      expect(result.error_summary.by_rule['R2']).toBe(1);
    });

    test('should reject zero amounts', () => {
      const transactions = [{ id: 'T1', type: 'deposit' as const, amount: 0, category: 'salary' }];
      const result = processTransactions(transactions, 1000);
      
      expect(result.rejected_transactions).toHaveLength(1);
      expect(result.rejected_transactions[0]?.reason).toContain('Amount must be greater than zero');
    });

    test('should reject missing required fields', () => {
      const transactions = [{ id: 'T1', type: 'deposit' as const, amount: 100 }] as Transaction[]; // Missing category
      const result = processTransactions(transactions, 1000);
      
      expect(result.rejected_transactions).toHaveLength(1);
      expect(result.rejected_transactions[0]?.reason).toContain('Missing required field: category');
    });

    test('should reject invalid transaction types', () => {
      const transactions = [{ id: 'T1', type: 'invalid' as TransactionType, amount: 100, category: 'salary' }];
      const result = processTransactions(transactions, 1000);
      
      expect(result.rejected_transactions).toHaveLength(1);
      expect(result.rejected_transactions[0]?.reason).toContain('Field "type" must be "deposit" or "withdrawal"');
    });

    test('should reject invalid categories', () => {
      const transactions = [{ id: 'T1', type: 'deposit' as const, amount: 100, category: 'unknown' }];
      const result = processTransactions(transactions, 1000);
      
      expect(result.rejected_transactions).toHaveLength(1);
      expect(result.rejected_transactions[0]?.reason).toContain('Category must be one of: salary, rent, groceries, entertainment, other');
    });

    test('should reject duplicate transaction IDs', () => {
      const result = processTransactions(duplicateIdTransactions, 1000);
      
      expect(result.rejected_transactions).toHaveLength(1);
      expect(result.rejected_transactions[0]?.reason).toContain('Duplicate transaction ID: T1');
      expect(result.error_summary.by_rule['R1b']).toBe(1);
    });

    test('should reject overdraft withdrawals', () => {
      const result = processTransactions(overdraftTransactions, 100); // Use lower initial balance
      
      expect(result.rejected_transactions).toHaveLength(1);
      expect(result.rejected_transactions[0]?.reason).toContain('Withdrawal would cause overdraft (balance cannot go below $0.00)');
      expect(result.error_summary.by_rule['R5']).toBe(1);
    });
  });

  describe('Amount precision and rounding', () => {
    test('should reject amounts with more than 3 decimal places', () => {
      const transactions = [{ id: 'T1', type: 'deposit' as const, amount: 1.1234, category: 'salary' }];
      const result = processTransactions(transactions, 1000);
      
      expect(result.rejected_transactions).toHaveLength(1);
      expect(result.rejected_transactions[0]?.reason).toContain('Amount has more than 3 decimal places or is invalid');
    });

    test('should apply banker\'s rounding correctly', () => {
      const result = processTransactions(edgeCaseTransactions, 1000);
      
      // 1.005 should round to 1.00 (even)
      // 1.015 should round to 1.02 (odd)
      // 1.025 should round to 1.02 (even)
      expect(result.final_balance).toBe(1003.05); // 1000 + 0.01 + 1.00 + 1.02 + 1.02
    });

    test('should handle maximum allowed magnitude', () => {
      const transactions = [{ id: 'T1', type: 'deposit' as const, amount: 9999999999.99, category: 'salary' }];
      const result = processTransactions(transactions, 1000);
      
      expect(result.rejected_transactions).toHaveLength(0);
      expect(result.final_balance).toBe(10000000999.99);
    });

    test('should reject amounts exceeding maximum magnitude', () => {
      const transactions = [{ id: 'T1', type: 'deposit' as const, amount: 10000000000.00, category: 'salary' }];
      const result = processTransactions(transactions, 1000);
      
      expect(result.rejected_transactions).toHaveLength(1);
      expect(result.rejected_transactions[0]?.reason).toContain('Amount exceeds maximum allowed magnitude (10 digits before decimal)');
    });
  });

  describe('Case insensitivity', () => {
    test('should handle case-insensitive categories', () => {
      const result = processTransactions(caseInsensitiveTransactions, 1000);
      
      expect(result.rejected_transactions).toHaveLength(0);
      expect(result.category_breakdown).toEqual({
        salary: 100.00,
        rent: 200.00,
        groceries: 300.00,
        entertainment: 400.00
      });
    });
  });

  describe('Options', () => {
    test('should include empty categories when requested', () => {
      const transactions = [{ id: 'T1', type: 'deposit' as const, amount: 100, category: 'salary' }];
      const result = processTransactions(transactions, 1000, { includeEmptyCategories: true });
      
      expect(result.category_breakdown).toEqual({
        salary: 100.00,
        rent: 0.00,
        groceries: 0.00,
        entertainment: 0.00,
        other: 0.00
      });
    });
  });

  describe('Error handling', () => {
    test('should throw error for negative initial balance', () => {
      expect(() => {
        processTransactions(validTransactions, -100);
      }).toThrow('Initial balance must be a non-negative number');
    });

    test('should throw error for non-finite initial balance', () => {
      expect(() => {
        processTransactions(validTransactions, NaN);
      }).toThrow('Initial balance must be a non-negative number');
    });

    test('should provide suggestions for rejected transactions', () => {
      const transactions = [{ id: 'T1', type: 'deposit' as const, amount: -100, category: 'salary' }];
      const result = processTransactions(transactions, 1000);
      
      expect(result.rejected_transactions[0]?.suggestion).toContain('Enter a positive amount greater than zero');
    });

    test('should include original transaction in rejection', () => {
      const transactions = [{ id: 'T1', type: 'deposit' as const, amount: -100, category: 'salary' }];
      const result = processTransactions(transactions, 1000);
      
      expect(result.rejected_transactions[0]?.original).toEqual(transactions[0]);
    });
  });

  describe('Sequential processing', () => {
    test('should process transactions in order', () => {
      const transactions = [
        { id: 'T1', type: 'deposit' as const, amount: 100, category: 'salary' },
        { id: 'T2', type: 'withdrawal' as const, amount: 50, category: 'groceries' },
        { id: 'T3', type: 'withdrawal' as const, amount: 60, category: 'groceries' } // Would cause overdraft if processed first
      ];
      const result = processTransactions(transactions, 100);
      
      expect(result.final_balance).toBe(90.00); // 100 + 100 - 50 - 60
      expect(result.rejected_transactions).toHaveLength(0);
    });

    test('should continue processing after rejections', () => {
      const transactions = [
        { id: 'T1', type: 'deposit' as const, amount: -100, category: 'salary' }, // Invalid
        { id: 'T2', type: 'deposit' as const, amount: 200, category: 'salary' }, // Valid
        { id: 'T3', type: 'withdrawal' as const, amount: 50, category: 'groceries' } // Valid
      ];
      const result = processTransactions(transactions, 1000);
      
      expect(result.final_balance).toBe(1150.00); // 1000 + 200 - 50
      expect(result.rejected_transactions).toHaveLength(1);
      expect(result.error_summary.total_rejected).toBe(1);
    });
  });
});
