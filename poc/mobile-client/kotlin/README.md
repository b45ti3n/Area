# Kotlin

This poc runs a basic native Android client in Kotlin with Jetpack Compose.

## Install dependencies

```bash
# Install Android Studio (ships the Android SDK, the emulator and a JDK)
# https://developer.android.com/studio
sudo snap install android-studio --classic
```

```bash
# enter the working directory
cd src
```

```bash
# Point Gradle to the Android SDK (Android Studio does this automatically)
echo "sdk.dir=$HOME/Android/Sdk" > local.properties
```

```bash
# Gradle needs a JDK 17+. If `java -version` fails, use Android Studio's bundled one
export JAVA_HOME=/opt/android-studio/jbr   # or /snap/android-studio/current/jbr
```

## Launch

Easiest: open `src/` in Android Studio and press **Run** ▶.

From the command line:

```bash
# Build the debug APK (app/build/outputs/apk/debug/app-debug.apk)
./gradlew assembleDebug
```

```bash
# Install it on the running emulator / connected device and start it
./gradlew installDebug
adb shell am start -n com.area.poc/.MainActivity
```

The app entry point is `src/app/src/main/java/com/area/poc/MainActivity.kt`.
