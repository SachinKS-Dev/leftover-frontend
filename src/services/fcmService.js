import { getApp } from '@react-native-firebase/app';
import { 
  getMessaging, 
  getToken, 
  requestPermission, 
  setAutoInitEnabled, 
  registerDeviceForRemoteMessages, 
  AuthorizationStatus,
  onMessage,
  setBackgroundMessageHandler,
  onNotificationOpenedApp,
  getInitialNotification
} from '@react-native-firebase/messaging';
import { Platform, PermissionsAndroid, Alert } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import { BASE_URL } from './api';

class FCMService {
  async requestPermission() {
    try {
      if (Platform.OS === 'android') {
        // For Android 13+ (API level 33+)
        if (Platform.Version >= 33) {
          const granted = await PermissionsAndroid.request(
            PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS
          );
          if (granted !== PermissionsAndroid.RESULTS.GRANTED) {
            console.log('Notification permission denied');
            return false;
          }
        }
      }
      
      const messaging = getMessaging(getApp());
      const authStatus = await requestPermission(messaging);
      const enabled =
        authStatus === AuthorizationStatus.AUTHORIZED ||
        authStatus === AuthorizationStatus.PROVISIONAL;

      if (enabled) {
        console.log('Authorization status:', authStatus);
        return true;
      } else {
        console.log('Notification permission denied');
        return false;
      }
    } catch (error) {
      console.error('Error requesting notification permission:', error);
      return false;
    }
  }

  async getToken() {
    const permissionGranted = await this.requestPermission();
    if (!permissionGranted) {
      console.log('Notification permission denied');
      return null;
    }

    const messaging = getMessaging(getApp());
    
    // Ensure auto init and device registration
    try { await setAutoInitEnabled(messaging, true); } catch (e) { 
      console.log('setAutoInitEnabled warning:', e.message);
    }
    try { 
      await registerDeviceForRemoteMessages(messaging); 
    } catch (e) { 
      console.log('registerDeviceForRemoteMessages warning:', e.message);
    }

    const maxAttempts = 3;
    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        const token = await getToken(messaging);
        console.log('FCM Token:', token);
        console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
        console.log('📋 COPY THIS FCM TOKEN FOR TESTING:');
        console.log(token);
        console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
        await SecureStore.setItemAsync('fcm_token', token);
        return token;
      } catch (error) {
        const msg = String(error?.message || error);
        const isServiceNA = msg.includes('SERVICE_NOT_AVAILABLE');
        console.error(`Error getting FCM token (attempt ${attempt}/${maxAttempts}):`, error);
        
        if (isServiceNA) {
          console.error('Google Play Services is not available. Please ensure:');
          console.error('1. Google Play Services is installed and updated');
          console.error('2. You are using a physical device or emulator with Play Services');
          console.error('3. Your google-services.json is correctly configured');
        }
        
        if (!isServiceNA || attempt === maxAttempts) {
          return null;
        }
        // Exponential backoff for transient Play Services outages
        const delayMs = 1000 * Math.pow(2, attempt - 1);
        await new Promise(res => setTimeout(res, delayMs));
      }
    }
    return null;
  }

  async sendTokenToServer(token, userId) {
    try {
      const authToken = await SecureStore.getItemAsync('authToken');
      if (!authToken) {
        console.log('No auth token found, skipping FCM registration');
        return false;
      }

      const url = `${BASE_URL}/fcm/register/`;
      console.log('Sending FCM token to:', url);

      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${authToken}`
        },
        body: JSON.stringify({
          fcm_token: token,
          device_type: Platform.OS
        })
      });
      
      console.log('FCM registration response status:', response.status);
      
      if (response.ok) {
        const result = await response.json();
        console.log('FCM token sent to server successfully:', result);
        return true;
      } else {
        // Try to get error details
        const contentType = response.headers.get('content-type');
        if (contentType && contentType.includes('application/json')) {
          const error = await response.json();
          console.error('FCM registration failed (JSON error):', error);
        } else {
          const textError = await response.text();
          console.error('FCM registration failed (status ' + response.status + '):', textError.substring(0, 200));
        }
        return false;
      }
    } catch (error) {
      console.error('Error sending FCM token to server:', error);
      console.error('Error details:', {
        message: error.message,
        name: error.name
      });
      return false;
    }
  }

  setupMessageHandlers() {
    const messaging = getMessaging(getApp());
    
    // Handle foreground messages - just log, don't show alert
    const unsubscribe = onMessage(messaging, async remoteMessage => {
      console.log('📬 Foreground message received:', remoteMessage);
      console.log('📬 Title:', remoteMessage.notification?.title);
      console.log('📬 Body:', remoteMessage.notification?.body);
      // Note: System notification will still appear in notification tray
      // We're just not showing an in-app alert dialog
    });

    // Handle notification opened app
    const unsubscribeOpened = onNotificationOpenedApp(messaging, remoteMessage => {
      console.log('👆 Notification opened app:', remoteMessage);
      this.handleNotificationPress(remoteMessage);
    });

    // Check if app was opened from a notification
    getInitialNotification(messaging)
      .then(remoteMessage => {
        if (remoteMessage) {
          console.log('🔔 App opened from notification:', remoteMessage);
          this.handleNotificationPress(remoteMessage);
        }
      });
    
    return () => {
      unsubscribe();
      unsubscribeOpened();
    };
  }

  handleNotificationPress(remoteMessage) {
    const { data } = remoteMessage;
    
    if (data?.type === 'new_food') {
      // Navigate to food list or specific food item
      console.log('Navigate to food:', data.food_id);
      // You can use navigation here if you have access to it
      // navigation.navigate('FoodList');
    }
  }

  async logStoredToken() {
    try {
      const token = await SecureStore.getItemAsync('fcm_token');
      if (token) {
        console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
        console.log('📋 YOUR FCM TOKEN:');
        console.log(token);
        console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
        console.log('🔗 Use this for testing');
        console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
        return token;
      } else {
        console.log('⚠️ No FCM Token found. Please login to generate one.');
        return null;
      }
    } catch (error) {
      console.error('❌ Error retrieving stored FCM token:', error);
      return null;
    }
  }

  async initializeFCM(userId) {
    try {
      console.log('Initializing FCM for user:', userId);
      
      // Setup message handlers
      this.setupMessageHandlers();
      
      // Get and send FCM token
      const token = await this.getToken();
      if (token && userId) {
        const success = await this.sendTokenToServer(token, userId);
        if (success) {
          console.log('FCM initialized successfully');
        } else {
          console.log('FCM token registration failed');
        }
      }
    } catch (error) {
      console.error('Error initializing FCM:', error);
    }
  }

  async unregisterFCM() {
    try {
      const token = await SecureStore.getItemAsync('fcm_token');
      if (token) {
        const authToken = await SecureStore.getItemAsync('authToken');
        if (authToken) {
          await fetch(`${BASE_URL}/fcm/unregister/`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${authToken}`
            },
            body: JSON.stringify({
              fcm_token: token
            })
          });
        }
        await SecureStore.deleteItemAsync('fcm_token');
        console.log('FCM unregistered successfully');
      }
    } catch (error) {
      console.error('Error unregistering FCM:', error);
    }
  }
}

export default new FCMService();

