import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import Constants from 'expo-constants';
import { BASE_URL } from './api';

class ExpoPushService {
  async requestPermission() {
    try {
      if (Platform.OS === 'android') {
        await Notifications.setNotificationChannelAsync('default', {
          name: 'default',
          importance: Notifications.AndroidImportance.MAX,
          vibrationPattern: [0, 250, 250, 250],
          lightColor: '#FF231F7C',
        });
      }

      const { status: existingStatus } = await Notifications.getPermissionsAsync();
      let finalStatus = existingStatus;
      
      if (existingStatus !== 'granted') {
        const { status } = await Notifications.requestPermissionsAsync();
        finalStatus = status;
      }
      
      if (finalStatus !== 'granted') {
        console.log('⚠️ Notification permission denied');
        return false;
      }
      
      console.log('✅ Notification permission granted');
      return true;
    } catch (error) {
      console.error('❌ Error requesting notification permission:', error);
      return false;
    }
  }

  async getExpoPushToken() {
    try {
      // Check if running on real device
      if (!Device.isDevice) {
        console.log('⚠️ Must use physical device for push notifications');
        // For development, we'll still try to get a token
      }

      // Request permission
      const hasPermission = await this.requestPermission();
      if (!hasPermission) {
        return null;
      }

      // Get Expo push token
      const projectId = Constants.expoConfig?.extra?.eas?.projectId;
      if (!projectId) {
        console.error('❌ No project ID found. Check app.config.js');
        console.log('Current config:', Constants.expoConfig?.extra);
        return null;
      }

      console.log('📱 Getting Expo Push Token with project ID:', projectId);
      
      const token = await Notifications.getExpoPushTokenAsync({
        projectId: projectId,
      });

      console.log('✅ Expo Push Token:', token.data);
      console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
      console.log('📋 COPY THIS TOKEN FOR TESTING:');
      console.log(token.data);
      console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
      
      // Store token locally
      await SecureStore.setItemAsync('expo_push_token', token.data);
      
      return token.data;
    } catch (error) {
      console.error('❌ Error getting Expo push token:', error);
      console.error('Error details:', error.message);
      return null;
    }
  }

  async sendTokenToServer(token, userId) {
    try {
      const authToken = await SecureStore.getItemAsync('authToken');
      if (!authToken) {
        console.log('⚠️ No auth token found, skipping Expo push registration');
        return false;
      }

      const url = `${BASE_URL}/expo-push/register/`;
      console.log('📤 Sending Expo push token to:', url);

      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${authToken}`
        },
        body: JSON.stringify({
          expo_push_token: token,
          device_type: Platform.OS
        })
      });

      if (response.ok) {
        const result = await response.json();
        console.log('✅ Expo push token sent to server successfully:', result);
        return true;
      } else {
        const contentType = response.headers.get('content-type');
        if (contentType && contentType.includes('application/json')) {
          const error = await response.json();
          console.error('❌ Expo push registration failed:', error);
        } else {
          const textError = await response.text();
          console.error('❌ Expo push registration failed (status ' + response.status + '):', textError.substring(0, 200));
        }
        return false;
      }
    } catch (error) {
      console.error('❌ Error sending Expo push token to server:', error);
      return false;
    }
  }

  setupNotificationHandlers() {
    // Configure how notifications are handled when app is in foreground
    Notifications.setNotificationHandler({
      handleNotification: async () => ({
        shouldShowAlert: true,
        shouldPlaySound: true,
        shouldSetBadge: true,
      }),
    });

    // Handle notification received while app is in foreground
    const foregroundSubscription = Notifications.addNotificationReceivedListener(
      notification => {
        console.log('📬 Notification received in foreground:', notification);
        const { title, body } = notification.request.content;
        console.log(`📬 Title: ${title}`);
        console.log(`📬 Body: ${body}`);
      }
    );

    // Handle notification tap
    const responseSubscription = Notifications.addNotificationResponseReceivedListener(
      response => {
        console.log('👆 Notification tapped:', response);
        const data = response.notification.request.content.data;
        
        if (data?.type === 'new_food') {
          console.log('🍕 New food notification! Food ID:', data.food_id);
          console.log('🍕 Food name:', data.food_name);
          // TODO: Add navigation logic here to navigate to food list
          // Example: navigation.navigate('FoodList');
        }
      }
    );

    console.log('✅ Notification handlers set up');

    return () => {
      foregroundSubscription.remove();
      responseSubscription.remove();
    };
  }

  async logStoredToken() {
    try {
      const token = await SecureStore.getItemAsync('expo_push_token');
      if (token) {
        console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
        console.log('📋 YOUR EXPO PUSH TOKEN:');
        console.log(token);
        console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
        console.log('🔗 Test it here: https://expo.dev/notifications');
        console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
        return token;
      } else {
        console.log('⚠️ No Expo Push Token found. Please login to generate one.');
        return null;
      }
    } catch (error) {
      console.error('❌ Error retrieving stored token:', error);
      return null;
    }
  }

  async initializeExpoPush(userId) {
    try {
      console.log('🔔 Initializing Expo Push for user:', userId);
      
      // Setup notification handlers
      this.setupNotificationHandlers();
      
      // Get and send Expo push token
      const token = await this.getExpoPushToken();
      if (token && userId) {
        const success = await this.sendTokenToServer(token, userId);
        if (success) {
          console.log('✅ Expo Push initialized successfully');
          console.log('🎉 You will now receive notifications when food is added!');
        } else {
          console.log('⚠️ Expo Push token registration failed');
        }
      } else {
        console.log('⚠️ Could not get Expo Push token');
      }
    } catch (error) {
      console.error('❌ Error initializing Expo Push:', error);
    }
  }

  async unregisterExpoPush() {
    try {
      const token = await SecureStore.getItemAsync('expo_push_token');
      if (token) {
        const authToken = await SecureStore.getItemAsync('authToken');
        if (authToken) {
          await fetch(`${BASE_URL}/expo-push/unregister/`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${authToken}`
            },
            body: JSON.stringify({
              expo_push_token: token
            })
          });
        }
        await SecureStore.deleteItemAsync('expo_push_token');
        console.log('✅ Expo Push unregistered successfully');
      }
    } catch (error) {
      console.error('❌ Error unregistering Expo Push:', error);
    }
  }
}

export default new ExpoPushService();
