import React, { createContext, useContext, useState, useEffect } from 'react';
import * as SecureStore from 'expo-secure-store';
import { authAPI } from '../services/api';

const AuthContext = createContext({});

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [token, setToken] = useState(null);

  useEffect(() => {
    loadStoredAuth();
  }, []);

  const loadStoredAuth = async () => {
    try {
      const storedToken = await SecureStore.getItemAsync('authToken');
      const storedUser = await SecureStore.getItemAsync('userData');
      
      if (storedToken && storedUser) {
        setToken(storedToken);
        setUser(JSON.parse(storedUser));
      }
    } catch (error) {
      console.error('Error loading stored auth:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const register = async (userData) => {
    try {
      setIsLoading(true);
      const response = await authAPI.register(userData);
      console.log('Registration response:', response);
      
      if (response.tokens && response.tokens.access) {
        // Store token securely
        await SecureStore.setItemAsync('authToken', response.tokens.access);
        setToken(response.tokens.access);
        
        // Store user data
        await SecureStore.setItemAsync('userData', JSON.stringify(response.user));
        setUser(response.user);
        
        return { success: true, user: response.user };
      }
    } catch (error) {
      console.error('Registration error:', error);
      return { 
        success: false, 
        error: error.response?.data?.error || 'Registration failed' 
      };
    } finally {
      setIsLoading(false);
    }
  };

  const login = async (username, password) => {
    try {
      setIsLoading(true);
      const response = await authAPI.login(username, password);
      console.log('Login response:', response);
      
      if (response.tokens && response.tokens.access) {
        // Store token securely
        await SecureStore.setItemAsync('authToken', response.tokens.access);
        setToken(response.tokens.access);
        
        // Store user data
        await SecureStore.setItemAsync('userData', JSON.stringify(response.user));
        setUser(response.user);
        
        return { success: true, user: response.user };
      }
    } catch (error) {
      console.error('Login error:', error);
      return { 
        success: false, 
        error: error.response?.data?.error || 'Login failed' 
      };
    } finally {
      setIsLoading(false);
    }
  };

  const loginDelivery = async (username, password) => {
    try {
      setIsLoading(true);
      const response = await authAPI.login(username, password);
      console.log('Delivery login response:', response);
      
      if (response.tokens && response.tokens.access) {
        // Store token securely
        await SecureStore.setItemAsync('authToken', response.tokens.access);
        setToken(response.tokens.access);
        
        // Store user data
        await SecureStore.setItemAsync('userData', JSON.stringify(response.user));
        setUser(response.user);
        
        return { success: true, user: response.user };
      }
    } catch (error) {
      console.error('Delivery login error:', error);
      return { 
        success: false, 
        error: error.response?.data?.error || 'Login failed' 
      };
    } finally {
      setIsLoading(false);
    }
  };


  const logout = async () => {
    try {
      await SecureStore.deleteItemAsync('authToken');
      await SecureStore.deleteItemAsync('userData');
      setToken(null);
      setUser(null);
    } catch (error) {
      console.error('Logout error:', error);
    }
  };

  const value = {
    user,
    token,
    isLoading,
    register,
    login,
    loginDelivery,
    logout,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};
