// API base URL from environment or fallback to localhost
const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000';

/**
 * Wrapper for fetch with error handling
 */
const fetchAPI = async (endpoint, options = {}) => {
  try {
    const response = await fetch(`${API_BASE}${endpoint}`, {
      headers: {
        'Content-Type': 'application/json',
        ...options.headers
      },
      ...options
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }

    return await response.json();
  } catch (error) {
    console.error(`API Error (${endpoint}):`, error);
    throw error;
  }
};

// Stock APIs
export const stockAPI = {
  // AI-powered stock update
  update: (sentence) => fetchAPI('/api/stock/update', {
    method: 'POST',
    body: JSON.stringify({ sentence })
  }),

  // Get all products
  getAll: () => fetchAPI('/api/stock/all'),

  // Get single product
  getById: (id) => fetchAPI(`/api/stock/${id}`),

  // Manual stock update
  updateById: (id, data) => fetchAPI(`/api/stock/${id}`, {
    method: 'PUT',
    body: JSON.stringify(data)
  }),

  // Delete product
  deleteById: (id) => fetchAPI(`/api/stock/${id}`, {
    method: 'DELETE'
  })
};

// Search APIs
export const searchAPI = {
  // Search products
  products: (query) => fetchAPI(`/api/search?q=${encodeURIComponent(query)}`)
};

// Sales APIs
export const salesAPI = {
  // Checkout and generate WhatsApp receipt
  checkout: (cart, phone, total) => fetchAPI('/api/checkout', {
    method: 'POST',
    body: JSON.stringify({ cart, phone, total })
  }),

  // Get recent sales
  getRecent: (limit = 50) => fetchAPI(`/api/sales/recent?limit=${limit}`),

  // Get single sale
  getById: (id) => fetchAPI(`/api/sales/${id}`)
};

// Analytics APIs
export const analyticsAPI = {
  // Monthly revenue report
  monthly: () => fetchAPI('/api/reports/monthly'),

  // Top selling products
  topSelling: (limit = 10) => fetchAPI(`/api/reports/top-selling?limit=${limit}`),

  // Low stock items
  lowStock: () => fetchAPI('/api/reports/low-stock')
};

// AI APIs
export const aiAPI = {
  // Analyze image with GPT-4 Vision
  analyzeImage: (image, prompt = 'Analyze this retail shelf image') => fetchAPI('/api/ai/analyze-image', {
    method: 'POST',
    body: JSON.stringify({ image, prompt })
  }),

  // Chat with AI
  chat: (message) => fetchAPI('/api/ai/chat', {
    method: 'POST',
    body: JSON.stringify({ message })
  })
};

export default {
  stock: stockAPI,
  search: searchAPI,
  sales: salesAPI,
  analytics: analyticsAPI,
  ai: aiAPI
};
