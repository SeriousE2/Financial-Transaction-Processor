/**
 * Type definitions for the Financial Transaction Processor
 * @fileoverview Core interfaces and types for transaction processing
 */

/**
 * Valid transaction types
 */
export type TransactionType = 'deposit' | 'withdrawal';

/**
 * Valid transaction categories
 */
export type TransactionCategory = 'salary' | 'rent' | 'groceries' | 'entertainment' | 'other';

/**
 * Input transaction interface
 */
export interface Transaction {
  /** Unique identifier for the transaction */
  id: string;
  /** Type of transaction - deposit or withdrawal */
  type: TransactionType;
  /** Amount in dollars (will be converted to cents internally) */
  amount: number;
  /** Category for the transaction */
  category: string; // Will be validated against TransactionCategory
}

/**
 * Rejected transaction details
 */
export interface RejectedTransaction {
  /** Transaction ID (may be undefined if transaction is malformed) */
  id?: string;
  /** Array of validation failure reasons */
  reason: string[];
  /** Optional suggestion for fixing the transaction */
  suggestion?: string;
  /** Original transaction data for debugging */
  original: Partial<Transaction>;
}

/**
 * Error summary statistics
 */
export interface ErrorSummary {
  /** Count of rejections by validation rule ID */
  by_rule: Record<string, number>;
  /** Total number of rejected transactions */
  total_rejected: number;
}

/**
 * Largest transaction details
 */
export interface LargestTransaction {
  /** Amount in dollars */
  amount: number;
  /** Transaction type */
  type: TransactionType;
}

/**
 * Processing options
 */
export interface ProcessingOptions {
  /** Include categories with zero amounts in breakdown */
  includeEmptyCategories?: boolean;
}

/**
 * Complete processing result
 */
export interface Summary {
  /** Final account balance in dollars */
  final_balance: number;
  /** Total deposits in dollars */
  total_deposits: number;
  /** Total withdrawals in dollars */
  total_withdrawals: number;
  /** Largest transaction by absolute amount (null if no valid transactions) */
  largest_transaction: LargestTransaction | null;
  /** Category breakdown in dollars (positive for deposits, negative for withdrawals) */
  category_breakdown: Record<string, number>;
  /** Array of rejected transactions with reasons */
  rejected_transactions: RejectedTransaction[];
  /** Error summary statistics */
  error_summary: ErrorSummary;
}

/**
 * Validation rule identifiers
 */
export enum ValidationRule {
  INITIAL_BALANCE_NEGATIVE = 'R0',
  MISSING_FIELDS = 'R1',
  DUPLICATE_ID = 'R1b',
  INVALID_AMOUNT = 'R2',
  INVALID_AMOUNT_PRECISION = 'R2a',
  INVALID_AMOUNT_MAGNITUDE = 'R2b',
  INVALID_TYPE = 'R3',
  INVALID_CATEGORY = 'R4',
  OVERDRAFT = 'R5'
}

/**
 * Allowed transaction categories (case-insensitive)
 */
export const ALLOWED_CATEGORIES: ReadonlySet<string> = new Set([
  'salary',
  'rent', 
  'groceries',
  'entertainment',
  'other'
]);

/**
 * Maximum digits allowed before decimal point
 */
export const MAX_DIGITS_BEFORE_DECIMAL = 10;

/**
 * Maximum decimal places allowed in input
 */
export const MAX_DECIMAL_PLACES = 3;

/**
 * Decimal places for output
 */
export const OUTPUT_DECIMAL_PLACES = 2;
