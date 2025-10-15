import axios from 'axios';
import * as SecureStore from 'expo-secure-store';

// Base URL for your Django backend
// Updated to use hosted backend server
export const BASE_URL = 'https://sachinks.pythonanywhere.com';
// export const BASE_URL = 'http://192.168.18.118:8000';

// Create axios instance
const api = axios.create({
  baseURL: BASE_URL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Helper: build absolute URL from relative path using the axios instance
function buildRequestUrl(path) {
  try {
    return api.getUri({ url: path });
  } catch (e) {
    return `${BASE_URL}${path}`;
  }
}

// Helper: structured axios error logs
function logAxiosError(error, contextLabel) {
  const status = error?.response?.status;
  const data = error?.response?.data;
  const headers = error?.response?.headers;
  const url = error?.config?.url;
  const method = error?.config?.method;
  const baseURL = error?.config?.baseURL;
  const message = error?.message;
  const code = error?.code;
  console.error(`${contextLabel} error:`, {
    message,
    code,
    status,
    url,
    baseURL,
    method,
    data,
    headers,
  });
}

// Request interceptor to add auth token
api.interceptors.request.use(
  async (config) => {
    try {
      const token = await SecureStore.getItemAsync('authToken');
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    } catch (error) {
      console.error('Error getting auth token:', error);
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor to handle token expiration
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (error.response?.status === 401) {
      // Token expired or invalid
      await SecureStore.deleteItemAsync('authToken');
      // You might want to redirect to login here
    }
    return Promise.reject(error);
  }
);


// Authentication API
// Helper to retry with/without trailing slash on 404
async function postWithSlashFallback(path, data) {
  try {
    console.log('POST attempt', { url: buildRequestUrl(path) });
    const res = await api.post(path, data);
    return res.data;
  } catch (err) {
    if (err?.response?.status === 404) {
      const altPath = path.endsWith('/') ? path.slice(0, -1) : path + '/';
      console.log('POST retry due to 404', { original: buildRequestUrl(path), retry: buildRequestUrl(altPath) });
      const altRes = await api.post(altPath, data);
      return altRes.data;
    }
    logAxiosError(err, 'POST failed');
    throw err;
  }
}

export const authAPI = {
  register: async (userData) => {
    try {
      console.log('Attempting registration to:', BASE_URL + '/auth/register/');
      const data = await postWithSlashFallback('/auth/register/', userData);
      console.log('Registration successful:', data);
      return data;
    } catch (error) {
      logAxiosError(error, 'Registration');
      throw error;
    }
  },

  login: async (username, password) => {
    try {
      const loginPath = '/auth/login/';
      console.log('Login request', {
        url: buildRequestUrl(loginPath),
        baseURL: BASE_URL,
        username,
        passwordLength: typeof password === 'string' ? password.length : undefined,
      });
      const data = await postWithSlashFallback(loginPath, { username, password });
      console.log('Login successful:', data);
      return data;
    } catch (error) {
      logAxiosError(error, 'Login');
      throw error;
    }
  },

  getProfile: async () => {
    try {
      console.log('Attempting to get profile from:', BASE_URL + '/auth/profile/');
      const response = await api.get('/auth/profile/');
      console.log('Profile API response:', response.data);
      return response.data;
    } catch (error) {
      console.error('Profile API error details:', error);
      throw error;
    }
  },

  refreshToken: async (refreshToken) => {
    const response = await api.post('/api/token/refresh/', {
      refresh: refreshToken,
    });
    return response.data;
  },
};

// Food API
export const foodAPI = {
  getFoods: async () => {
    try {
      console.log('Attempting to get foods from:', BASE_URL + '/foods/');
      const response = await api.get('/foods/');
      console.log('Foods API response:', response.data);
      return response.data;
    } catch (error) {
      console.error('Foods API error details:', error);
      throw error;
    }
  },

  getFoodById: async (id) => {
    try {
      console.log('Attempting to get food by ID from:', BASE_URL + `/foods/${id}/`);
      const response = await api.get(`/foods/${id}/`);
      console.log('Food by ID API response:', response.data);
      return response.data;
    } catch (error) {
      console.error('Food by ID API error details:', error);
      throw error;
    }
  },
};

// Cart API
export const cartAPI = {
  getCart: async () => {
    try {
      console.log('Attempting to get cart from:', BASE_URL + '/cart/');
      const response = await api.get('/cart/');
      console.log('Cart API response:', response.data);
      return response.data;
    } catch (error) {
      console.error('Cart API error details:', error);
      throw error;
    }
  },

  addToCart: async (foodId, quantity) => {
    const response = await api.post(`/food/${foodId}/add-to-cart/`, {
      quantity,
    });
    return response.data;
  },

  removeFromCart: async (foodId, quantity) => {
    const response = await api.delete(`/food/${foodId}/remove-from-cart/`, {
      data: { quantity },
    });
    return response.data;
  },

  clearCart: async () => {
    const response = await api.delete('/cart/clear/');
    return response.data;
  },
};

// Checkout API
export const checkoutAPI = {
  getCheckout: async (deliveryCharge = 0, deliveryType = 'delivery', latitude = null, longitude = null, platformFeePercentage = 5) => {
    const params = { 
      delivery_charge: deliveryCharge, 
      delivery_type: deliveryType,
      platform_fee_percentage: platformFeePercentage 
    };
    
    if (latitude && longitude) {
      params.latitude = latitude;
      params.longitude = longitude;
    }
    
    const response = await api.get('/checkout/', { params });
    return response.data;
  },

  processPayment: async (paymentData) => {
    const response = await api.post('/payment/process/', paymentData);
    return response.data;
  },
};

// Wallet API
export const walletAPI = {
  getWallet: async () => {
    const response = await api.get('/wallet/');
    return response.data;
  },

  addMoney: async (amount, description = 'Wallet top-up') => {
    const response = await api.post('/wallet/add-money/', {
      amount,
      description,
    });
    return response.data;
  },
};

// Orders API
export const ordersAPI = {
  getOrders: async () => {
    try {
      console.log('Attempting to get orders from:', BASE_URL + '/orders/');
      const response = await api.get('/orders/');
      console.log('Orders API response:', response.data);
      return response.data;
    } catch (error) {
      console.error('Orders API error details:', error);
      throw error;
    }
  },
};

// Delivery API
export const deliveryAPI = {
  getAvailableOrders: async () => {
    try {
      console.log('Attempting to get available orders from:', BASE_URL + '/delivery/available-orders/');
      const response = await api.get('/delivery/available-orders/');
      console.log('Available Orders API response:', response.data);
      return response.data;
    } catch (error) {
      console.error('Available Orders API error details:', error);
      throw error;
    }
  },

  getMyOrders: async () => {
    try {
      console.log('Attempting to get my orders from:', BASE_URL + '/delivery/my-orders/');
      const response = await api.get('/delivery/my-orders/');
      console.log('My Orders API response:', response.data);
      return response.data;
    } catch (error) {
      console.error('My Orders API error details:', error);
      throw error;
    }
  },

  assignOrder: async (orderId) => {
    const response = await api.post('/delivery/assign-order/', {
      order_id: orderId,
    });
    return response.data;
  },

  updateDeliveryStatus: async (orderId, status) => {
    const response = await api.post('/delivery/update-status/', {
      order_id: orderId,
      status,
    });
    return response.data;
  },

  collectCOD: async (orderId, amountCollected) => {
    const response = await api.post('/delivery/collect-cod/', {
      order_id: orderId,
      amount_collected: amountCollected,
    });
    return response.data;
  },

  getEarnings: async () => {
    try {
      console.log('Attempting to get earnings from:', BASE_URL + '/delivery/earnings/');
      const response = await api.get('/delivery/earnings/');
      console.log('Earnings API response:', response.data);
      return response.data;
    } catch (error) {
      console.error('Earnings API error details:', error);
      throw error;
    }
  },

  getProfile: async () => {
    try {
      console.log('Attempting to get profile from:', BASE_URL + '/delivery/profile/');
      const response = await api.get('/delivery/profile/');
      console.log('Profile API response:', response.data);
      return response.data;
    } catch (error) {
      console.error('Profile API error details:', error);
      throw error;
    }
  },

  updateProfile: async (profileData) => {
    const response = await api.post('/delivery/profile/update/', profileData);
    return response.data;
  },

  submitCOD: async (orderId, amountSubmitted, submissionMethod = 'cash', notes = '') => {
    const response = await api.post('/delivery/submit-cod/', {
      order_id: orderId,
      amount_submitted: amountSubmitted,
      submission_method: submissionMethod,
      notes,
    });
    return response.data;
  },

  getMyCODSubmissions: async () => {
    const response = await api.get('/delivery/my-cod-submissions/');
    return response.data;
  },
};

export default api;
