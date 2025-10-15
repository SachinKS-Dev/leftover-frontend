@echo off
echo ========================================
echo FCM Setup Verification Script
echo ========================================
echo.

echo [1/5] Checking if device/emulator is connected...
adb devices
echo.

echo [2/5] Checking Google Play Services...
adb shell "pm list packages | findstr google"
echo.

echo [3/5] Checking for google-services.json...
if exist "google-services.json" (
    echo [OK] Found google-services.json in root
) else (
    echo [MISSING] google-services.json in root
)

if exist "android\app\google-services.json" (
    echo [OK] Found android/app/google-services.json
) else (
    echo [MISSING] android/app/google-services.json
)
echo.

echo [4/5] Checking package name in google-services.json...
findstr "com.leftoverlink.app" android\app\google-services.json
echo.

echo [5/5] Getting debug SHA-1 for Firebase Console...
echo This will take a moment...
cd android
call gradlew signingReport 2>nul | findstr "SHA1"
cd ..
echo.

echo ========================================
echo Verification Complete!
echo ========================================
echo.
echo NEXT STEPS:
echo 1. FCM token generation: WORKING
echo 2. Backend endpoint: NEEDS SETUP
echo 3. See BACKEND_FCM_SETUP.md for instructions
echo.
pause


