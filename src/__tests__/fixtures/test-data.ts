/**
 * Test fixtures for Financial Transaction Processor
 * @fileoverview Sample data for testing various scenarios
 */

import { Transaction, TransactionType } from '../../types';

export const validTransactions: Transaction[] = [
  { id: "T1", type: "deposit", amount: 500, category: "salary" },
  { id: "T2", type: "withdrawal", amount: 50, category: "groceries" },
  { id: "T3", type: "withdrawal", amount: 100, category: "entertainment" }
];

export const invalidTransactions: Transaction[] = [
  { id: "T1", type: "deposit", amount: -100, category: "salary" }, // Negative amount
  { id: "", type: "withdrawal", amount: 50, category: "groceries" }, // Empty ID
  { id: "T3", type: "deposit" as TransactionType, amount: 100, category: "entertainment" }, // Invalid type
  { id: "T4", type: "deposit", amount: 200, category: "unknown" }, // Invalid category
  { id: "T5", type: "withdrawal", amount: 1.1234, category: "rent" } // Too many decimals
];

export const duplicateIdTransactions: Transaction[] = [
  { id: "T1", type: "deposit", amount: 100, category: "salary" },
  { id: "T1", type: "withdrawal", amount: 50, category: "groceries" }, // Duplicate ID
  { id: "T2", type: "deposit", amount: 200, category: "other" }
];

export const overdraftTransactions: Transaction[] = [
  { id: "T1", type: "withdrawal", amount: 150, category: "groceries" }, // Would cause overdraft with balance 100
  { id: "T2", type: "deposit", amount: 200, category: "other" }
];

export const edgeCaseTransactions: Transaction[] = [
  { id: "T1", type: "deposit", amount: 0.01, category: "salary" }, // Minimum amount
  { id: "T2", type: "deposit", amount: 1.005, category: "salary" }, // Banker's rounding test
  { id: "T3", type: "deposit", amount: 1.015, category: "salary" }, // Banker's rounding test
  { id: "T4", type: "deposit", amount: 1.025, category: "salary" } // Banker's rounding test
];

export const caseInsensitiveTransactions: Transaction[] = [
  { id: "T1", type: "deposit", amount: 100, category: "SALARY" }, // Uppercase
  { id: "T2", type: "deposit", amount: 200, category: "Rent" }, // Mixed case
  { id: "T3", type: "deposit", amount: 300, category: "groceries" }, // Lowercase
  { id: "T4", type: "deposit", amount: 400, category: "ENTERTAINMENT" } // Uppercase
];

export const emptyTransactions: Transaction[] = [];

export const allInvalidTransactions: Transaction[] = [
  { id: "T1", type: "deposit", amount: -100, category: "salary" },
  { id: "T2", type: "deposit" as TransactionType, amount: 50, category: "unknown" },
  { id: "T3", type: "withdrawal", amount: 1.1234, category: "rent" }
];

export const expectedValidResult = {
  final_balance: 1350.00,
  total_deposits: 500.00,
  total_withdrawals: 150.00,
  largest_transaction: { amount: 500.00, type: "deposit" as const },
  category_breakdown: {
    salary: 500.00,
    groceries: -50.00,
    entertainment: -100.00
  },
  rejected_transactions: [],
  error_summary: {
    by_rule: {},
    total_rejected: 0
  }
};
