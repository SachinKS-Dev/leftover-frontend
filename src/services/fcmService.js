import messaging from '@react-native-firebase/messaging';
import { Platform, PermissionsAndroid, Alert } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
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
      
      const authStatus = await messaging().requestPermission();
      const enabled =
        authStatus === messaging.AuthorizationStatus.AUTHORIZED ||
        authStatus === messaging.AuthorizationStatus.PROVISIONAL;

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
    try {
      const permissionGranted = await this.requestPermission();
      if (!permissionGranted) {
        console.log('Notification permission denied');
        return null;
      }

      const token = await messaging().getToken();
      console.log('FCM Token:', token);
      
      // Store token locally
      await AsyncStorage.setItem('fcm_token', token);
      return token;
    } catch (error) {
      console.error('Error getting FCM token:', error);
      return null;
    }
  }

  async sendTokenToServer(token, userId) {
    try {
      const authToken = await AsyncStorage.getItem('token');
      if (!authToken) {
        console.log('No auth token found, skipping FCM registration');
        return false;
      }

      const response = await fetch(`${BASE_URL}/api/fcm/register/`, {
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
      
      if (response.ok) {
        const result = await response.json();
        console.log('FCM token sent to server successfully:', result);
        return true;
      } else {
        const error = await response.json();
        console.error('Error sending FCM token to server:', error);
        return false;
      }
    } catch (error) {
      console.error('Error sending FCM token to server:', error);
      return false;
    }
  }

  setupMessageHandlers() {
    // Handle foreground messages
    messaging().onMessage(async remoteMessage => {
      console.log('Foreground message:', remoteMessage);
      this.showInAppNotification(remoteMessage);
    });

    // Handle background/quit state messages
    messaging().setBackgroundMessageHandler(async remoteMessage => {
      console.log('Background message:', remoteMessage);
    });

    // Handle notification opened app
    messaging().onNotificationOpenedApp(remoteMessage => {
      console.log('Notification opened app:', remoteMessage);
      this.handleNotificationPress(remoteMessage);
    });

    // Check if app was opened from a notification
    messaging()
      .getInitialNotification()
      .then(remoteMessage => {
        if (remoteMessage) {
          console.log('App opened from notification:', remoteMessage);
          this.handleNotificationPress(remoteMessage);
        }
      });
  }

  showInAppNotification(remoteMessage) {
    const { notification, data } = remoteMessage;
    
    Alert.alert(
      notification?.title || 'New Notification',
      notification?.body || 'You have a new message',
      [
        { text: 'OK', style: 'default' },
        { 
          text: 'View', 
          onPress: () => this.handleNotificationPress(remoteMessage)
        }
      ]
    );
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
      const token = await AsyncStorage.getItem('fcm_token');
      if (token) {
        const authToken = await AsyncStorage.getItem('token');
        if (authToken) {
          await fetch(`${BASE_URL}/api/fcm/unregister/`, {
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
        await AsyncStorage.removeItem('fcm_token');
        console.log('FCM unregistered successfully');
      }
    } catch (error) {
      console.error('Error unregistering FCM:', error);
    }
  }
}

export default new FCMService();
