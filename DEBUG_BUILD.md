# Development Build Debugging Guide

## Changes Made to Fix Blank Screen Issue

### 1. Network Security Configuration

- **Added**: `android/app/src/main/res/xml/network_security_config.xml`
- **Purpose**: Allow secure communication with PythonAnywhere backend
- **Updated**: `AndroidManifest.xml` to reference the network config

### 2. Error Handling Improvements

- **Added**: `ErrorBoundary` component to catch React errors
- **Added**: `LoadingScreen` component instead of returning `null`
- **Updated**: `AuthContext` with timeout protection (5 seconds)
- **Added**: Comprehensive logging throughout the app

### 3. Loading State Fix

The main issue was that when `isLoading` was true, the app returned `null`, causing a white screen. Now it shows a proper loading screen.

## Steps to Test the Fix

### Step 1: Clean Build

```bash
# Clean previous builds
cd android
./gradlew clean
cd ..

# Clear Metro cache
npx expo start --clear

# Or use npm
npm start -- --clear
```

### Step 2: Rebuild the Development Build

**Option A: Using EAS (Recommended)**

```bash
eas build --profile development --platform android --clear-cache
```

**Option B: Local Build**

```bash
npx expo run:android
```

### Step 3: Monitor Logs

Open a new terminal and run:

```bash
# Android logs
adb logcat | grep -i "leftoverlink\|ReactNative\|ERROR"

# Or use React Native CLI
npx react-native log-android
```

## What to Look For in Logs

You should see these console messages in order:

1. `index.js: Loading app entry point`
2. `index.js: App registered`
3. `App: Component mounted`
4. `App: Rendering`
5. `AuthContext: Starting to load stored auth...`
6. `AuthContext: Loading complete, setting isLoading to false`
7. `AppNavigator: isLoading = false`
8. `AppNavigator: Rendering navigation`

## Common Issues & Solutions

### Issue 1: Still Seeing White Screen

**Check:**

- Are the logs showing up at all?
- Is the app actually loading? (Check with `adb logcat`)

**Solution:**

```bash
# Uninstall the old build completely
adb uninstall com.leftoverlink.app

# Rebuild
npx expo run:android
```

### Issue 2: SecureStore Timeout

**Log to look for:**
`Error loading stored auth: SecureStore timeout`

**Solution:**
This is normal for first-time installs. The app will continue and show the login screen.

### Issue 3: Network Errors

**Log to look for:**
`Network Error` or `timeout of 10000ms exceeded`

**Check:**

1. Is your device/emulator connected to the internet?
2. Can you access https://sachinks.pythonanywhere.com in a browser?
3. Try increasing timeout in `src/services/api.js`:
   ```javascript
   timeout: 30000, // Increase to 30 seconds
   ```

### Issue 4: Build Errors

**If build fails:**

```bash
# Make sure android/app/src/main/res/xml/ directory exists
mkdir -p android/app/src/main/res/xml/

# Sync Gradle
cd android
./gradlew --refresh-dependencies
cd ..
```

## Testing Network Connectivity

### Test 1: Check Backend Accessibility

```bash
# From your computer
curl https://sachinks.pythonanywhere.com/

# From Android device (via ADB)
adb shell "am start -a android.intent.action.VIEW -d https://sachinks.pythonanywhere.com"
```

### Test 2: Enable Debug Mode

In the app:

1. Shake the device
2. Select "Debug JS Remotely" or "Open React DevTools"
3. Check the Chrome DevTools console for errors

## Verification Checklist

- [ ] `network_security_config.xml` file exists in `android/app/src/main/res/xml/`
- [ ] `AndroidManifest.xml` references the network config
- [ ] App shows loading screen instead of white screen
- [ ] Console logs are visible in logcat
- [ ] Error boundary shows errors if they occur
- [ ] Login screen appears after loading

## Additional Debugging

### Enable Verbose Logging

Add this to your app before any other code runs (in `index.js`):

```javascript
if (__DEV__) {
  console.log = (...args) => {
    // Send to native logger
    if (typeof nativeLoggingHook !== "undefined") {
      nativeLoggingHook(...args);
    }
    // Still log to console
    console.info("[LOG]", ...args);
  };
}
```

### Check App Permissions

```bash
adb shell dumpsys package com.leftoverlink.app | grep permission
```

## Contact Information

If the issue persists:

1. Share the logcat output
2. Share screenshots of what you see
3. Confirm which step is failing

## Production Considerations

Before releasing to production:

1. Remove `android:usesCleartextTraffic="true"` from AndroidManifest.xml
2. Tighten network security config to only allow PythonAnywhere
3. Remove excessive console.log statements
4. Test on physical devices

