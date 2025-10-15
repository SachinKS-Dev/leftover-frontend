#!/bin/bash
# Verification script for development build setup

echo "🔍 LeftoverLink Development Build Verification"
echo "=============================================="
echo ""

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

check_pass() {
    echo -e "${GREEN}✓${NC} $1"
}

check_fail() {
    echo -e "${RED}✗${NC} $1"
}

check_warn() {
    echo -e "${YELLOW}⚠${NC} $1"
}

# Check 1: Network security config file
echo "Checking files..."
if [ -f "android/app/src/main/res/xml/network_security_config.xml" ]; then
    check_pass "network_security_config.xml exists"
else
    check_fail "network_security_config.xml is missing"
    echo "  Run: mkdir -p android/app/src/main/res/xml/"
fi

# Check 2: AndroidManifest.xml contains network config reference
if grep -q "networkSecurityConfig" android/app/src/main/AndroidManifest.xml; then
    check_pass "AndroidManifest.xml references network config"
else
    check_fail "AndroidManifest.xml missing networkSecurityConfig attribute"
fi

# Check 3: Error boundary component
if [ -f "src/components/ErrorBoundary.js" ]; then
    check_pass "ErrorBoundary component exists"
else
    check_fail "ErrorBoundary component is missing"
fi

# Check 4: Loading screen component
if [ -f "src/components/LoadingScreen.js" ]; then
    check_pass "LoadingScreen component exists"
else
    check_fail "LoadingScreen component is missing"
fi

# Check 5: App.js uses error boundary
if grep -q "ErrorBoundary" App.js; then
    check_pass "App.js uses ErrorBoundary"
else
    check_fail "App.js doesn't use ErrorBoundary"
fi

# Check 6: AuthContext has timeout protection
if grep -q "SecureStore timeout" src/context/AuthContext.js; then
    check_pass "AuthContext has timeout protection"
else
    check_fail "AuthContext missing timeout protection"
fi

# Check 7: Check if ADB is available
if command -v adb &> /dev/null; then
    check_pass "ADB is installed"
    
    # Check if device is connected
    DEVICES=$(adb devices | grep -v "List" | grep "device$" | wc -l)
    if [ $DEVICES -gt 0 ]; then
        check_pass "Android device/emulator connected ($DEVICES device(s))"
    else
        check_warn "No Android devices connected"
        echo "  Connect a device or start an emulator"
    fi
else
    check_warn "ADB not found in PATH"
    echo "  Install Android SDK platform tools"
fi

# Check 8: Node modules
if [ -d "node_modules" ]; then
    check_pass "node_modules exists"
else
    check_fail "node_modules missing - run: npm install"
fi

# Check 9: API endpoint
echo ""
echo "Testing backend connectivity..."
if command -v curl &> /dev/null; then
    HTTP_CODE=$(curl -s -o /dev/null -w "%{http_code}" https://sachinks.pythonanywhere.com/ --max-time 5)
    if [ $HTTP_CODE -eq 200 ] || [ $HTTP_CODE -eq 404 ] || [ $HTTP_CODE -eq 301 ]; then
        check_pass "Backend is reachable (HTTP $HTTP_CODE)"
    else
        check_warn "Backend returned HTTP $HTTP_CODE"
    fi
else
    check_warn "curl not available, skipping backend test"
fi

echo ""
echo "=============================================="
echo "Next steps:"
echo "1. Clean previous builds:"
echo "   cd android && ./gradlew clean && cd .."
echo ""
echo "2. Rebuild the app:"
echo "   npx expo run:android"
echo ""
echo "3. Monitor logs in another terminal:"
echo "   adb logcat | grep -i 'leftoverlink\\|ReactNative\\|ERROR'"
echo ""
echo "See DEBUG_BUILD.md for detailed troubleshooting"
echo "=============================================="


