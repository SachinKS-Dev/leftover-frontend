@echo off
REM Verification script for development build setup (Windows)

echo.
echo [94m============================================[0m
echo [94m LeftoverLink Development Build Verification[0m
echo [94m============================================[0m
echo.

set PASS=0
set FAIL=0

REM Check 1: Network security config file
echo Checking files...
if exist "android\app\src\main\res\xml\network_security_config.xml" (
    echo [92m[PASS][0m network_security_config.xml exists
    set /a PASS+=1
) else (
    echo [91m[FAIL][0m network_security_config.xml is missing
    echo       Run: mkdir android\app\src\main\res\xml\
    set /a FAIL+=1
)

REM Check 2: Error boundary component
if exist "src\components\ErrorBoundary.js" (
    echo [92m[PASS][0m ErrorBoundary component exists
    set /a PASS+=1
) else (
    echo [91m[FAIL][0m ErrorBoundary component is missing
    set /a FAIL+=1
)

REM Check 3: Loading screen component
if exist "src\components\LoadingScreen.js" (
    echo [92m[PASS][0m LoadingScreen component exists
    set /a PASS+=1
) else (
    echo [91m[FAIL][0m LoadingScreen component is missing
    set /a FAIL+=1
)

REM Check 4: Check AndroidManifest
findstr /C:"networkSecurityConfig" android\app\src\main\AndroidManifest.xml >nul 2>&1
if %errorlevel% equ 0 (
    echo [92m[PASS][0m AndroidManifest.xml references network config
    set /a PASS+=1
) else (
    echo [91m[FAIL][0m AndroidManifest.xml missing networkSecurityConfig
    set /a FAIL+=1
)

REM Check 5: Check App.js
findstr /C:"ErrorBoundary" App.js >nul 2>&1
if %errorlevel% equ 0 (
    echo [92m[PASS][0m App.js uses ErrorBoundary
    set /a PASS+=1
) else (
    echo [91m[FAIL][0m App.js doesn't use ErrorBoundary
    set /a FAIL+=1
)

REM Check 6: Check AuthContext
findstr /C:"SecureStore timeout" src\context\AuthContext.js >nul 2>&1
if %errorlevel% equ 0 (
    echo [92m[PASS][0m AuthContext has timeout protection
    set /a PASS+=1
) else (
    echo [91m[FAIL][0m AuthContext missing timeout protection
    set /a FAIL+=1
)

REM Check 7: Node modules
if exist "node_modules\" (
    echo [92m[PASS][0m node_modules exists
    set /a PASS+=1
) else (
    echo [91m[FAIL][0m node_modules missing - run: npm install
    set /a FAIL+=1
)

REM Check 8: ADB
where adb >nul 2>&1
if %errorlevel% equ 0 (
    echo [92m[PASS][0m ADB is installed
    set /a PASS+=1
    
    REM Check devices
    adb devices | findstr /C:"device" | findstr /V "List" >nul 2>&1
    if %errorlevel% equ 0 (
        echo [92m[PASS][0m Android device/emulator connected
        set /a PASS+=1
    ) else (
        echo [93m[WARN][0m No Android devices connected
        echo       Connect a device or start an emulator
    )
) else (
    echo [93m[WARN][0m ADB not found in PATH
    echo       Install Android SDK platform tools
)

echo.
echo [94m============================================[0m
echo Tests Passed: %PASS%
echo Tests Failed: %FAIL%
echo [94m============================================[0m
echo.
echo Next steps:
echo 1. Clean previous builds:
echo    cd android ^&^& gradlew clean ^&^& cd ..
echo.
echo 2. Rebuild the app:
echo    npx expo run:android
echo.
echo 3. Monitor logs in another terminal:
echo    adb logcat ^| findstr "leftoverlink ReactNative ERROR"
echo.
echo See DEBUG_BUILD.md for detailed troubleshooting
echo [94m============================================[0m
echo.

pause


