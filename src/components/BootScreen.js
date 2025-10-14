import React from 'react';
import { View, Text, StyleSheet, ActivityIndicator, Image } from 'react-native';

const BootScreen = ({ message = 'Loading...', error = null }) => {
  return (
    <View style={styles.container}>
      <Image source={require('../../assets/splash.png')} style={styles.logo} resizeMode="contain" />
      {error ? (
        <Text style={styles.error}>{String(error)}</Text>
      ) : (
        <>
          <ActivityIndicator size="large" color="#FF6B35" />
          <Text style={styles.message}>{message}</Text>
        </>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    paddingHorizontal: 24,
  },
  logo: {
    width: 200,
    height: 200,
    marginBottom: 24,
  },
  message: {
    marginTop: 16,
    fontSize: 16,
    color: '#666',
  },
  error: {
    marginTop: 16,
    fontSize: 14,
    color: '#d32f2f',
    textAlign: 'center',
  },
});

export default BootScreen;


