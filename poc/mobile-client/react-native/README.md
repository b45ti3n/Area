# React Native

This poc runs a basic mobile client in TypeScript with React Native and Expo.

## Install dependencies

```bash
# Install NodeJS
sudo apt update
sudo apt install nodejs npm
```

```bash
# enter the working directory
cd src
```

```bash
# Install the node modules
npm install
```

To run on a physical phone, install the **Expo Go** app from the Play Store / App Store.
To run on an emulator, install Android Studio and create an Android Virtual Device.

## Launch

```bash
# Start the Expo dev server, then scan the QR code with Expo Go
npm start
```

```bash
# Start the dev server and open the app on the running Android emulator
npm run android
```

```bash
# Type-check the project
npx tsc --noEmit
```

Add packages with `npx expo install <package>` (not `npm install`) so versions match the Expo SDK.

The app entry point is `src/App.tsx`.
