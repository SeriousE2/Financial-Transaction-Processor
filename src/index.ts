/**
 * Financial Transaction Processor
 * @fileoverview Main processing function for financial transactions with strict validation
 */

import {
  Transaction,
  Summary,
  RejectedTransaction,
  ErrorSummary,
  LargestTransaction,
  ProcessingOptions,
  TransactionCategory,
  TransactionType
} from './types';

import {
  toCents,
  centsToDollars,
  validateAmountMagnitude,
  normalizeCategory,
  validateTransactionStructure,
  generateSuggestion,
  mapErrorsToRules
} from './utils';

// CLI functionality
import * as readline from 'readline';
import * as fs from 'fs';

/**
 * Processes a list of financial transactions and generates a summary report
 * 
 * @param transactions - Array of transaction objects to process
 * @param initialBalance - Initial account balance in dollars
 * @param options - Optional processing configuration
 * @returns Complete summary with final balance, totals, and rejected transactions
 * 
 * @example
 * ```typescript
 * const transactions = [
 *   { id: "T1", type: "deposit", amount: 500, category: "salary" },
 *   { id: "T2", type: "withdrawal", amount: 50, category: "groceries" }
 * ];
 * const result = processTransactions(transactions, 1000);
 * console.log(result.final_balance); // 1450.00
 * ```
 */
export function processTransactions(
  transactions: Transaction[],
  initialBalance: number,
  options: ProcessingOptions = {}
): Summary {
  // Validate initial balance
  if (!Number.isFinite(initialBalance) || initialBalance < 0) {
    throw new Error('Initial balance must be a non-negative number');
  }

  // Convert initial balance to cents
  const initialBalanceCents = Math.round(initialBalance * 100);
  
  // Initialize tracking variables
  let currentBalanceCents = initialBalanceCents;
  let totalDepositsCents = 0;
  let totalWithdrawalsCents = 0;
  let largestTransaction: LargestTransaction | null = null;
  let largestAmountCents = 0;
  
  // Track categories and seen IDs
  const categoryTotalsCents = new Map<string, number>();
  const seenIds = new Set<string>();
  const rejectedTransactions: RejectedTransaction[] = [];
  const errorSummary: ErrorSummary = {
    by_rule: {},
    total_rejected: 0
  };

  // Process each transaction sequentially
  for (const transaction of transactions) {
    const validationErrors = validateTransaction(transaction, seenIds, currentBalanceCents);
    
    if (validationErrors.length > 0) {
      // Transaction is invalid - add to rejected list
      const suggestion = generateSuggestion(validationErrors);
      const rejectedTx: RejectedTransaction = {
        id: transaction.id,
        reason: validationErrors,
        ...(suggestion && { suggestion }),
        original: { ...transaction }
      };
      
      rejectedTransactions.push(rejectedTx);
      errorSummary.total_rejected++;
      
      // Update error summary by rule
      const rules = mapErrorsToRules(validationErrors);
      for (const rule of rules) {
        errorSummary.by_rule[rule] = (errorSummary.by_rule[rule] || 0) + 1;
      }
      
      // Mark ID as seen even if rejected (prevents duplicates)
      seenIds.add(transaction.id);
      continue;
    }

    // Transaction is valid - process it
    const normalizedCategory = normalizeCategory(transaction.category)!;
    const amountCents = toCents(transaction.amount)!;
    
    // Update balance and totals
    if (transaction.type === 'deposit') {
      currentBalanceCents += amountCents;
      totalDepositsCents += amountCents;
      
      // Update category total (positive for deposits)
      const currentCategoryTotal = categoryTotalsCents.get(normalizedCategory) || 0;
      categoryTotalsCents.set(normalizedCategory, currentCategoryTotal + amountCents);
    } else {
      // withdrawal
      currentBalanceCents -= amountCents;
      totalWithdrawalsCents += amountCents;
      
      // Update category total (negative for withdrawals)
      const currentCategoryTotal = categoryTotalsCents.get(normalizedCategory) || 0;
      categoryTotalsCents.set(normalizedCategory, currentCategoryTotal - amountCents);
    }
    
    // Track largest transaction
    if (amountCents > largestAmountCents) {
      largestAmountCents = amountCents;
      largestTransaction = {
        amount: centsToDollars(amountCents),
        type: transaction.type
      };
    }
    
    // Mark ID as seen
    seenIds.add(transaction.id);
  }

  // Build category breakdown
  const categoryBreakdown: Record<string, number> = {};
  
  if (options.includeEmptyCategories) {
    // Include all allowed categories, even with zero amounts
    const allowedCategories: TransactionCategory[] = ['salary', 'rent', 'groceries', 'entertainment', 'other'];
    for (const category of allowedCategories) {
      const amountCents = categoryTotalsCents.get(category) || 0;
      categoryBreakdown[category] = centsToDollars(amountCents);
    }
  } else {
    // Include only used categories
    for (const [category, amountCents] of categoryTotalsCents) {
      categoryBreakdown[category] = centsToDollars(amountCents);
    }
  }

  // Return complete summary
  return {
    final_balance: centsToDollars(currentBalanceCents),
    total_deposits: centsToDollars(totalDepositsCents),
    total_withdrawals: centsToDollars(totalWithdrawalsCents),
    largest_transaction: largestTransaction,
    category_breakdown: categoryBreakdown,
    rejected_transactions: rejectedTransactions,
    error_summary: errorSummary
  };
}

/**
 * Validates a single transaction against all business rules
 * @param transaction - Transaction to validate
 * @param seenIds - Set of already processed transaction IDs
 * @param currentBalanceCents - Current balance in cents
 * @returns Array of validation error messages
 */
function validateTransaction(
  transaction: Transaction,
  seenIds: Set<string>,
  currentBalanceCents: number
): string[] {
  const errors: string[] = [];

  // R1: Validate transaction structure and required fields
  const structureErrors = validateTransactionStructure(transaction);
  errors.push(...structureErrors);

  // If structure is invalid, don't proceed with other validations
  if (structureErrors.length > 0) {
    return errors;
  }

  // R1b: Check for duplicate ID
  if (seenIds.has(transaction.id)) {
    errors.push(`Duplicate transaction ID: ${transaction.id}`);
  }

  // R2: Validate amount is positive
  if (transaction.amount <= 0) {
    errors.push('Amount must be greater than zero');
  }

  // R2a: Validate amount precision and convert to cents
  const amountCents = toCents(transaction.amount);
  if (amountCents === null && transaction.amount > 0) {
    errors.push('Amount has more than 3 decimal places or is invalid');
  }

  // R2b: Validate amount magnitude
  if (amountCents !== null && !validateAmountMagnitude(transaction.amount)) {
    errors.push('Amount exceeds maximum allowed magnitude (10 digits before decimal)');
  }

  // R3: Validate transaction type
  if (!['deposit', 'withdrawal'].includes(transaction.type)) {
    errors.push('Transaction type must be "deposit" or "withdrawal"');
  }

  // R4: Validate category
  const normalizedCategory = normalizeCategory(transaction.category);
  if (normalizedCategory === null) {
    errors.push('Category must be one of: salary, rent, groceries, entertainment, other');
  }

  // R5: Check for overdraft (only for withdrawals)
  if (transaction.type === 'withdrawal' && amountCents !== null) {
    const newBalance = currentBalanceCents - amountCents;
    if (newBalance < 0) {
      errors.push('Withdrawal would cause overdraft (balance cannot go below $0.00)');
    }
  }

  return errors;
}

/**
 * Interactive console mode for transaction processing
 */
export function startInteractiveMode(): void {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
  });

  console.log('=== FINANCIAL TRANSACTION PROCESSOR ===');
  console.log('Interactive Mode\n');

  let transactions: Transaction[] = [];
  let initialBalance = 0;

  function askInitialBalance() {
    rl.question('Enter initial balance: $', (balance) => {
      const parsedBalance = parseFloat(balance);
      if (isNaN(parsedBalance)) {
        console.log('❌ Invalid balance. Please enter a valid number.');
        askInitialBalance();
        return;
      }
      initialBalance = parsedBalance;
      console.log(`✅ Initial balance set to: $${initialBalance}\n`);
      askTransaction();
    });
  }

  function askTransaction() {
    rl.question('Enter transaction (id,type,amount,category) or "done" to process: ', (input) => {
      if (input.toLowerCase() === 'done') {
        if (transactions.length === 0) {
          console.log('❌ No transactions entered. Please add at least one transaction.');
          askTransaction();
          return;
        }
        processAndDisplay();
        return;
      }
      
      const parts = input.split(',');
      if (parts.length !== 4) {
        console.log('❌ Invalid format. Use: id,type,amount,category');
        console.log('   Example: T1,deposit,500,salary');
        askTransaction();
        return;
      }
      
      const [id, type, amount, category] = parts.map(p => p.trim());
      
      if (!id || !type || !amount || !category) {
        console.log('❌ All fields are required. Please provide id,type,amount,category');
        askTransaction();
        return;
      }
      
      const parsedAmount = parseFloat(amount);
      if (isNaN(parsedAmount)) {
        console.log('❌ Invalid amount. Please enter a valid number.');
        askTransaction();
        return;
      }
      
      if (!['deposit', 'withdrawal'].includes(type.toLowerCase())) {
        console.log('❌ Invalid transaction type. Use "deposit" or "withdrawal"');
        askTransaction();
        return;
      }
      
      transactions.push({
        id,
        type: type.toLowerCase() as TransactionType,
        amount: parsedAmount,
        category
      });
      
      console.log(`✅ Added: ${type} $${parsedAmount} for ${category}`);
      console.log(`   Total transactions: ${transactions.length}\n`);
      askTransaction();
    });
  }

  function processAndDisplay() {
    console.log('\n🔄 Processing transactions...\n');
    
    const result = processTransactions(transactions, initialBalance);
    
    console.log('📊 PROCESSING RESULTS:');
    console.log('====================');
    console.log(`Final Balance: $${result.final_balance}`);
    console.log(`Total Deposits: $${result.total_deposits}`);
    console.log(`Total Withdrawals: $${result.total_withdrawals}`);
    
    if (result.largest_transaction) {
      console.log(`Largest Transaction: ${result.largest_transaction.type} $${result.largest_transaction.amount}`);
    }
    
    console.log('\n📈 Category Breakdown:');
    Object.entries(result.category_breakdown).forEach(([category, amount]) => {
      const sign = amount >= 0 ? '+' : '';
      console.log(`  ${category}: ${sign}$${amount}`);
    });
    
    if (result.rejected_transactions.length > 0) {
      console.log('\n❌ REJECTED TRANSACTIONS:');
      console.log('========================');
      result.rejected_transactions.forEach((rejected, index) => {
        console.log(`${index + 1}. ID: ${rejected.id}`);
        console.log(`   Reason: ${rejected.reason.join(', ')}`);
        if (rejected.suggestion) {
          console.log(`   Suggestion: ${rejected.suggestion}`);
        }
      });
    }
    
    console.log('\n✅ Processing complete!');
    rl.close();
  }

  askInitialBalance();
}

/**
 * Command-line mode for batch processing
 */
export function processFromCommandLine(args: string[]): void {
  if (args.length < 2) {
    console.log('Usage: node index.js <initial_balance> <transaction1> <transaction2> ...');
    console.log('Example: node index.js 1000 "T1,deposit,500,salary" "T2,withdrawal,50,groceries"');
    process.exit(1);
  }
  
  const initialBalance = parseFloat(args[0] || '0');
  if (isNaN(initialBalance)) {
    console.log('❌ Invalid initial balance. Please provide a valid number.');
    process.exit(1);
  }
  
  const transactions: Transaction[] = [];
  
  for (let i = 1; i < args.length; i++) {
    const txStr = args[i];
    if (!txStr) continue;
    
    const parts = txStr.split(',');
    
    if (parts.length !== 4) {
      console.log(`❌ Invalid transaction format: ${txStr}`);
      console.log('   Use: id,type,amount,category');
      process.exit(1);
    }
    
    const [id, type, amount, category] = parts.map(p => p.trim());
    
    if (!id || !type || !amount || !category) {
      console.log(`❌ Invalid transaction format: ${txStr}`);
      console.log('   All fields are required');
      process.exit(1);
    }
    
    const parsedAmount = parseFloat(amount);
    
    if (isNaN(parsedAmount)) {
      console.log(`❌ Invalid amount in transaction: ${txStr}`);
      process.exit(1);
    }
    
    if (!['deposit', 'withdrawal'].includes(type.toLowerCase())) {
      console.log(`❌ Invalid transaction type in: ${txStr}`);
      console.log('   Use "deposit" or "withdrawal"');
      process.exit(1);
    }
    
    transactions.push({
      id,
      type: type.toLowerCase() as TransactionType,
      amount: parsedAmount,
      category
    });
  }
  
  console.log(`🔄 Processing ${transactions.length} transactions with initial balance $${initialBalance}...\n`);
  
  const result = processTransactions(transactions, initialBalance);
  
  // Display results
  console.log('📊 PROCESSING RESULTS:');
  console.log('====================');
  console.log(`Final Balance: $${result.final_balance}`);
  console.log(`Total Deposits: $${result.total_deposits}`);
  console.log(`Total Withdrawals: $${result.total_withdrawals}`);
  
  if (result.largest_transaction) {
    console.log(`Largest Transaction: ${result.largest_transaction.type} $${result.largest_transaction.amount}`);
  }
  
  console.log('\n📈 Category Breakdown:');
  Object.entries(result.category_breakdown).forEach(([category, amount]) => {
    const sign = amount >= 0 ? '+' : '';
    console.log(`  ${category}: ${sign}$${amount}`);
  });
  
  if (result.rejected_transactions.length > 0) {
    console.log('\n❌ REJECTED TRANSACTIONS:');
    console.log('========================');
    result.rejected_transactions.forEach((rejected, index) => {
      console.log(`${index + 1}. ID: ${rejected.id}`);
      console.log(`   Reason: ${rejected.reason.join(', ')}`);
      if (rejected.suggestion) {
        console.log(`   Suggestion: ${rejected.suggestion}`);
      }
    });
  }
  
  console.log('\n✅ Processing complete!');
}

/**
 * Process transactions from a JSON file
 */
export function processFromFile(filePath: string, initialBalance: number): void {
  try {
    const fileContent = fs.readFileSync(filePath, 'utf8');
    const data = JSON.parse(fileContent);
    
    let transactions: Transaction[];
    
    if (Array.isArray(data)) {
      // Direct array of transactions
      transactions = data;
    } else if (data.transactions && Array.isArray(data.transactions)) {
      // Object with transactions property
      transactions = data.transactions;
    } else {
      throw new Error('Invalid file format. Expected array of transactions or object with "transactions" property.');
    }
    
    console.log(`🔄 Processing ${transactions.length} transactions from ${filePath} with initial balance $${initialBalance}...\n`);
    
    const result = processTransactions(transactions, initialBalance);
    
    // Display results
    console.log('📊 PROCESSING RESULTS:');
    console.log('====================');
    console.log(`Final Balance: $${result.final_balance}`);
    console.log(`Total Deposits: $${result.total_deposits}`);
    console.log(`Total Withdrawals: $${result.total_withdrawals}`);
    
    if (result.largest_transaction) {
      console.log(`Largest Transaction: ${result.largest_transaction.type} $${result.largest_transaction.amount}`);
    }
    
    console.log('\n📈 Category Breakdown:');
    Object.entries(result.category_breakdown).forEach(([category, amount]) => {
      const sign = amount >= 0 ? '+' : '';
      console.log(`  ${category}: ${sign}$${amount}`);
    });
    
    if (result.rejected_transactions.length > 0) {
      console.log('\n❌ REJECTED TRANSACTIONS:');
      console.log('========================');
      result.rejected_transactions.forEach((rejected, index) => {
        console.log(`${index + 1}. ID: ${rejected.id}`);
        console.log(`   Reason: ${rejected.reason.join(', ')}`);
        if (rejected.suggestion) {
          console.log(`   Suggestion: ${rejected.suggestion}`);
        }
      });
    }
    
    console.log('\n✅ Processing complete!');
    
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    console.error(`❌ Error processing file ${filePath}:`, errorMessage);
    process.exit(1);
  }
}

// Main CLI entry point
function main() {
  const args = process.argv.slice(2);
  
  if (args.length === 0) {
    // No arguments - start interactive mode
    startInteractiveMode();
  } else if (args[0] === '--help' || args[0] === '-h') {
    console.log('Financial Transaction Processor CLI');
    console.log('==================================');
    console.log('');
    console.log('Usage:');
    console.log('  node index.js                    # Interactive mode');
    console.log('  node index.js <balance> <tx1> <tx2> ...  # Command-line mode');
    console.log('  node index.js --file <file> <balance>     # File input mode');
    console.log('  node index.js --help                      # Show this help');
    console.log('');
    console.log('Examples:');
    console.log('  node index.js 1000 "T1,deposit,500,salary" "T2,withdrawal,50,groceries"');
    console.log('  node index.js --file transactions.json 1000');
    console.log('');
    console.log('Transaction format: id,type,amount,category');
    console.log('  - id: unique identifier');
    console.log('  - type: "deposit" or "withdrawal"');
    console.log('  - amount: decimal number');
    console.log('  - category: description');
  } else if (args[0] === '--file' && args.length >= 3) {
    // File input mode
    const filePath = args[1];
    const initialBalance = parseFloat(args[2] || '0');
    
    if (!filePath) {
      console.log('❌ File path is required for --file mode');
      process.exit(1);
    }
    
    if (isNaN(initialBalance)) {
      console.log('❌ Invalid initial balance. Please provide a valid number.');
      process.exit(1);
    }
    
    processFromFile(filePath, initialBalance);
  } else {
    // Command-line mode
    processFromCommandLine(args);
  }
}

// Run CLI if this file is executed directly
if (require.main === module) {
  main();
}

// Export types for external use
export * from './types';
export * from './utils';
