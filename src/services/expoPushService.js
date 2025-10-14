import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import Constants from 'expo-constants';
import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import { BASE_URL } from './api';

// Configure notification behavior
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

class ExpoPushService {
  async requestPermission() {
    try {
      if (!Device.isDevice) {
        console.log('Must use physical device for Push Notifications');
        return false;
      }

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
        console.log('Failed to get push token for push notification!');
        return false;
      }

      return true;
    } catch (error) {
      console.error('Error requesting notification permission:', error);
      return false;
    }
  }

  async getToken() {
    try {
      const permissionGranted = await this.requestPermission();
      if (!permissionGranted) {
        console.log('Notification permission denied');
        return null;
      }
      const projectId = Constants.expoConfig?.extra?.eas?.projectId || Constants.easConfig?.projectId;
      const token = await Notifications.getExpoPushTokenAsync({ projectId });
      console.log('Expo Push Token:', token.data);
      
      // Store token locally
      await SecureStore.setItemAsync('expo_push_token', token.data);
      return token.data;
    } catch (error) {
      console.error('Error getting Expo push token:', error);
      return null;
    }
  }

  async sendTokenToServer(token, userId) {
    try {
      const authToken = await SecureStore.getItemAsync('authToken');
      if (!authToken) {
        console.log('No auth token found, skipping push token registration');
        return false;
      }

      const response = await fetch(`${BASE_URL}/api/expo-push/register/`, {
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
        console.log('Expo push token sent to server successfully:', result);
        return true;
      } else {
        const error = await response.json();
        console.error('Error sending Expo push token to server:', error);
        return false;
      }
    } catch (error) {
      console.error('Error sending Expo push token to server:', error);
      return false;
    }
  }

  setupNotificationHandlers() {
    // Handle notifications received while app is running
    const notificationListener = Notifications.addNotificationReceivedListener(notification => {
      console.log('Notification received:', notification);
      this.handleNotificationReceived(notification);
    });

    // Handle user tapping on notification
    const responseListener = Notifications.addNotificationResponseReceivedListener(response => {
      console.log('Notification response:', response);
      this.handleNotificationPress(response);
    });

    return () => {
      Notifications.removeNotificationSubscription(notificationListener);
      Notifications.removeNotificationSubscription(responseListener);
    };
  }

  handleNotificationReceived(notification) {
    const { title, body, data } = notification.request.content;
    console.log('Received notification:', { title, body, data });
    
    // You can show custom UI here if needed
    // For now, Expo handles the notification display automatically
  }

  handleNotificationPress(response) {
    const { data } = response.notification.request.content;
    
    if (data?.type === 'new_food') {
      console.log('Navigate to food:', data.food_id);
      // You can use navigation here if you have access to it
      // navigation.navigate('FoodList');
    }
  }

  async initializePushNotifications(userId) {
    try {
      console.log('Initializing Expo push notifications for user:', userId);
      
      // Setup notification handlers
      this.setupNotificationHandlers();
      
      // Get and send push token
      const token = await this.getToken();
      if (token && userId) {
        const success = await this.sendTokenToServer(token, userId);
        if (success) {
          console.log('Expo push notifications initialized successfully');
        } else {
          console.log('Expo push token registration failed');
        }
      }
    } catch (error) {
      console.error('Error initializing Expo push notifications:', error);
    }
  }

  async unregisterPushNotifications() {
    try {
      const token = await SecureStore.getItemAsync('expo_push_token');
      if (token) {
        const authToken = await SecureStore.getItemAsync('authToken');
        if (authToken) {
          await fetch(`${BASE_URL}/api/expo-push/unregister/`, {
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
        console.log('Expo push notifications unregistered successfully');
      }
    } catch (error) {
      console.error('Error unregistering Expo push notifications:', error);
    }
  }
}

export default new ExpoPushService();
