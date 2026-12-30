#!/bin/bash
echo "==========================================="
echo "Generating Gradle Wrapper..."
docker run --rm -v $(pwd)/CyberSandboxAgent:/workspace -w /workspace gradle:8.5 gradle wrapper

echo "Building CyberSandbox Agent APK via Docker..."
docker run --rm -v $(pwd)/android:/workspace -w /workspace/android mobiledevops/android-sdk-image:latest bash -c "./gradlew assembleDebug"

if [ $? -eq 0 ]; then
    echo "==========================================="
    echo "BUILD SUCCESS!"
    echo "Your APK is located at: ./CyberSandboxAgent/app/build/outputs/apk/debug/app-debug.apk"
    echo "Transfer this file to your Android 16 device and install it."
    echo "==========================================="
else
    echo "==========================================="
    echo "BUILD FAILED. See error output above."
    echo "==========================================="
fi
