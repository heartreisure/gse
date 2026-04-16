// @ts-check

/**
 * @typedef {Object} ExpenseRecord
 * @property {string} id
 * @property {string} category
 * @property {number} amount
 * @property {string} date
 */

/**
 * @typedef {Object} BudgetSummaryItem
 * @property {string} category
 * @property {number} budget
 * @property {number} spent
 * @property {number} remaining
 */

/**
 * @typedef {Object} BudgetMonthlyView
 * @property {BudgetSummaryItem[]} summary
 * @property {ExpenseRecord[]} expenses
 */

/**
 * @typedef {Object} ClientRecord
 * @property {string} id
 * @property {string} name
 * @property {string} email
 */

/**
 * @typedef {Object} IncomeRecord
 * @property {string} id
 * @property {string} clientId
 * @property {string} clientName
 * @property {string} description
 * @property {number} amount
 * @property {string} date
 */

/**
 * @typedef {Object} BusinessMonthlyView
 * @property {IncomeRecord[]} income
 * @property {number} revenue
 * @property {number} expenses
 * @property {number} profit
 * @property {number} clientCount
 */

/**
 * @typedef {Object} ImportResult
 * @property {number} imported
 * @property {number} skipped
 * @property {string[]} errors
 */

export {};
