# Flutter

This poc runs a basic mobile client in Dart with Flutter.

## Install dependencies

```bash
# Install Flutter: https://docs.flutter.dev/get-started/install/linux
# Install Android Studio (Android SDK + emulator), then check the setup
flutter doctor
```

```bash
# enter the working directory
cd src
```

```bash
# Fetch the Dart packages
flutter pub get
```

## Launch

```bash
# List the available devices / emulators
flutter devices
flutter emulators --launch <emulator_id>
```

```bash
# Run the app on the connected device or emulator (hot reload with `r`)
flutter run
```

```bash
# Build a debug APK (build/app/outputs/flutter-apk/app-debug.apk)
flutter build apk --debug
```

The app entry point is `src/lib/main.dart`.
