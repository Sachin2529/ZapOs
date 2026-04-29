/**
 * Utility functions for data formatting and conversion
 */

/**
 * Safely convert a value to a number and format as currency
 * @param {string|number} value - The value to convert
 * @param {number} decimals - Number of decimal places (default: 2)
 * @returns {string} Formatted number string
 */
export const formatPrice = (value, decimals = 2) => {
  return parseFloat(value || 0).toFixed(decimals);
};

/**
 * Safely convert a value to a number
 * @param {string|number} value - The value to convert
 * @returns {number} The numeric value
 */
export const toNumber = (value) => {
  return parseFloat(value || 0);
};

/**
 * Format currency with rupee symbol
 * @param {string|number} value - The value to format
 * @returns {string} Formatted currency string (e.g., "₹12.50")
 */
export const formatCurrency = (value) => {
  return `₹${formatPrice(value)}`;
};

/**
 * Calculate total from cart items
 * @param {Array} items - Array of cart items with price and quantity
 * @returns {number} Total amount
 */
export const calculateCartTotal = (items) => {
  return items.reduce((sum, item) => {
    const price = toNumber(item.price);
    const quantity = parseInt(item.quantity || 0);
    return sum + (price * quantity);
  }, 0);
};

/**
 * Check if a product is low stock
 * @param {object} product - Product object with stock_quantity and min_stock_threshold
 * @returns {boolean} True if low stock
 */
export const isLowStock = (product) => {
  const stock = parseInt(product.stock_quantity || 0);
  const threshold = parseInt(product.min_stock_threshold || 10);
  return stock < threshold;
};
