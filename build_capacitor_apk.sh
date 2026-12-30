#!/bin/bash
echo "==========================================="
echo "Building Capacitor Mobile Agent APK..."
echo "==========================================="

echo "Downloading Gradle natively to bypass Java network timeout..."
wget -q -nc https://services.gradle.org/distributions/gradle-8.2.1-all.zip -O android/android/gradle-8.2.1-all.zip

docker run --rm -v $(pwd)/android:/workspace -w /workspace/android mobiledevops/android-sdk-image:latest bash -c "./gradlew assembleDebug"

if [ $? -eq 0 ]; then
    echo "==========================================="
    echo "BUILD SUCCESS!"
    echo "Your APK is located at: ./android/android/app/build/outputs/apk/debug/app-debug.apk"
    echo "Transfer this file to your Android phone and install it."
    echo "==========================================="
else
    echo "==========================================="
    echo "BUILD FAILED. See error output above."
    echo "==========================================="
fi
