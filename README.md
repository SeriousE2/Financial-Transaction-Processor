# Financial Transaction Processor

High-Level Overview

This project is structured to implement and test a financial transaction processing module (Per Product Requirements). The layout reflects a modern, modular, and publish-ready TypeScript package, with dual-build support, strict linting, and automated testing.

A robust TypeScript/JavaScript module that processes financial transactions and generates comprehensive summary reports with strict validation and integer-based precision to prevent floating-point rounding errors.

## Features

- ✔️ **Strict Validation**: Comprehensive validation rules for all transaction fields
- ✔️ **Precision Handling**: Uses integer cents internally with banker's rounding
- ✔️ **Overdraft Prevention**: Rejects transactions that would cause negative balances
- ✔️ **Duplicate Detection**: Prevents duplicate transaction IDs
- ✔️ **Category Breakdown**: Tracks spending by category with case-insensitive matching
- ✔️ **Error Reporting**: Detailed rejection reasons with helpful suggestions
- ✔️ **TypeScript Support**: Full type safety with comprehensive interfaces
- ✔️ **Dual Language Support**: Works with both JavaScript and TypeScript
- ✔️ **Comprehensive Testing**: 90%+ test coverage with Jest
- ✔️ **CLI Interface**: Interactive and command-line modes for easy usage
- ✔️ **File Input Support**: Process transactions from JSON files

## Installation
```
npm install 
```
## Quick Start

```bash
# 1. Build the application
npm run build

# 2. run the test
npm test

# 3. Try command-line mode
node dist/index.js 1000 "T1,deposit,500,salary" "T2,withdrawal,50,groceries"

# 4. Try interactive mode
node dist/index.js

# 5. Process a file
node dist/index.js --file sample-transactions.json 1000

# 6. System Manual  
 node dist/index.js --help

```
## CLI Usage

The application includes a built-in command-line interface with three modes:

### Interactive Mode

Start the interactive mode by running without arguments:

```bash
npm run interactive
# or
node dist/index.js
```

This will prompt you to:
1. Enter initial balance
2. Add transactions one by one
3. Type "done" to process and view results

### Command-Line Mode

Process transactions directly from command line:

```bash
npm run cli 1000 "T1,deposit,500,salary" "T2,withdrawal,50,groceries"
# or
node dist/index.js 1000 "T1,deposit,500,salary" "T2,withdrawal,50,groceries"
```

### File Input Mode

Process transactions from a JSON file:

```bash
node dist/index.js --file sample-transactions.json 1000
```

The JSON file can contain either:
- Direct array of transactions: `[{...}, {...}]`
- Object with transactions property: `{"transactions": [{...}, {...}]}`

### Help

View all available options:

```bash
npm run help
# or
node dist/index.js --help
```

```
Project Structure
Code_Challange_Process_List/
├── 📦 **Source Code** (`src/`)
│   ├── 📄 `index.ts` - Main processing + CLI interface
│   ├── 📄 `types.ts` - TypeScript type definitions
│   ├── 📄 `utils.ts` - Utility functions
│   └── 🧪 **Tests** (`__tests__/`)
│       ├── 📄 `index.test.ts` (237 lines) - Core functionality tests
│       ├── 📄 `utils.test.ts` (249 lines) - Utility function tests
│       └── 📁 **Fixtures** (`fixtures/`)
│           └── 📄 `test-data.ts` (71 lines) - Test data sets
│
├── 🏗️ **Build Output** (`dist/`)
│   ├── 📄 `index.js` - CommonJS main file
│   ├── 📄 `index.d.ts` - TypeScript declarations
│   ├── 📄 `index.js.map` - Source map
│   ├── 📄 `types.js` - Compiled types
│   ├── 📄 `types.d.ts` - Type declarations
│   ├── 📄 `types.js.map` - Source map
│   ├── 📄 `utils.js` - Compiled utilities
│   ├── 📄 `utils.d.ts` - Type declarations
│   ├── 📄 `utils.js.map` - Source map
│   └── 🧪 **Test Build** (`__tests__/fixtures/`)
│       ├── 📄 `test-data.js` - Compiled test data
│       ├── 📄 `test-data.d.ts` - Test data types
│       └── 📄 `test-data.js.map` - Test data source map
│
├── 📊 **Test Coverage** (`coverage/`)
│   ├── 📄 `lcov.info` - Coverage data
│   ├── 📄 `index.html` - Coverage report
│   ├── 📄 `index.ts.html` - Source coverage
│   ├── 📄 `types.ts.html` - Types coverage
│   ├── 📄 `utils.ts.html` - Utils coverage
│   ├── 🎨 **Assets** (`*.css`, `*.js`, `*.png`)
│   └── 📁 **Detailed Report** (`lcov-report/`)
│       ├── 📄 `index.html` - Detailed coverage
│       ├── 📄 `index.ts.html` - Detailed source
│       ├── 📄 `types.ts.html` - Detailed types
│       ├── 📄 `utils.ts.html` - Detailed utils
│       └── 🎨 **Report Assets** (`*.css`, `*.js`, `*.png`)
│
├── ⚙️ **Configuration Files**
│   ├── 📄 `package.json` - Project metadata & scripts
│   ├── 📄 `package-lock.json` - Dependency lock file
│   ├── 📄 `tsconfig.json` - CommonJS TypeScript config
│   ├── 📄 `tsconfig.esm.json` - ES Modules TypeScript config
│   ├── 📄 `jest.config.js` - Testing configuration
│   ├── 📄 `.eslintrc.js` - Code quality rules
│   └── 📄 `.gitignore` - Git ignore patterns
│
├── 📚 **Documentation & Data**
│   ├── 📄 `README.md`  - Complete project documentation
│   └── 📄 `sample-transactions.json`  - Example transaction data
│
└── 📦 **Dependencies** (`node_modules/`) - NPM packages

```

## Validation Rules

The processor enforces strict validation rules:

| Rule | Description | Action |
|------|-------------|--------|
| **R0** | Initial balance must be ≥ 0 | Reject input |
| **R1** | All required fields present | Reject transaction |
| **R1b** | Transaction ID must be unique | Reject transaction |
| **R2** | Amount must be > 0 | Reject transaction |
| **R2a** | Amount must have ≤ 3 decimal places | Reject transaction |
| **R2b** | Amount must have ≤ 10 digits before decimal | Reject transaction |
| **R3** | Type must be 'deposit' or 'withdrawal' | Reject transaction |
| **R4** | Category must be from allowed list | Reject transaction |
| **R5** | Withdrawals cannot cause overdraft | Reject transaction |

## Precision Handling

- **Internal Storage**: All amounts stored as integer cents
- **Rounding Method**: Banker's rounding (round half to even)
- **Input Precision**: Accepts up to 3 decimal places
- **Output Precision**: Always 2 decimal places
- **No Floating Point**: Prevents rounding errors

### Basic Usage

Rejected transactions include:

- **Original transaction data** for debugging
- **Specific error reasons** for each validation failure
- **Helpful suggestions** for fixing the transaction
- **Error summary statistics** by validation rule

## Performance

- **Time Complexity**: O(n) where n is the number of transactions
- **Space Complexity**: O(k) where k is the number of unique categories
- **Capacity**: Efficiently handles up to 100,000 transactions
- **Memory**: Uses integer arithmetic to minimize memory usage

## Development

### Prerequisites

- Node.js ≥ 16.0.0
- npm or yarn

### Setup

```bash
git clone <repository-url>
cd financial-transaction-processor
npm install
```

### Scripts

```bash
npm run build          # Build TypeScript to JavaScript
npm run test           # Run Jest tests
npm run test:watch     # Run tests in watch mode
npm run test:coverage  # Run tests with coverage report
npm run lint           # Run ESLint
npm run dev            # Build in watch mode
```

### Testing

The project includes comprehensive tests covering:

- ✔️ All validation rules
- ✔️ Edge cases and error conditions
- ✔️ Precision and rounding behavior
- ✔️ Performance scenarios
- ✔️ Type safety

Run tests with:

```bash
npm test
```

### Building

The project builds to both CommonJS and ES modules:

```bash
npm run build
```

Outputs:
- `dist/index.js` - CommonJS module
- `dist/index.mjs` - ES module
- `dist/index.d.ts` - TypeScript declarations


