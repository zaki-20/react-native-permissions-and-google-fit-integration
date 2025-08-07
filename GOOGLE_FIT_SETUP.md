# Google Fit Integration Setup Guide

## Step 1: Google Cloud Console Setup

### 1.1 Create a Google Cloud Project

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Click "Select a project" → "New Project"
3. Enter project name: `MyPracClient-GoogleFit`
4. Click "Create"

### 1.2 Enable Fitness API

1. In your project, go to "APIs & Services" → "Library"
2. Search for "Fitness API"
3. Click on "Fitness API" → "Enable"

### 1.3 Configure OAuth Consent Screen

1. Go to "APIs & Services" → "OAuth consent screen"
2. Select "External" user type
3. Fill in required information:
   - **App name**: `MyPracClient Google Fit`
   - **User support email**: Your email
   - **Developer contact information**: Your email
4. Click "Save and Continue"
5. On "Scopes" page, click "Save and Continue"
6. On "Test users" page, add your email as a test user
7. Click "Save and Continue"

### 1.4 Create OAuth Client ID

1. Go to "APIs & Services" → "Credentials"
2. Click "Create Credentials" → "OAuth client ID"
3. Select "Android" as application type
4. Fill in the details:
   - **Name**: `MyPracClient Android`
   - **Package name**: `com.mypracclient`
   - **SHA-1 certificate fingerprint**: (We'll get this in the next step)

## Step 2: Get SHA-1 Certificate Fingerprint

### For Debug Build:
```bash
cd android
./gradlew signingReport
```

Look for the SHA-1 fingerprint in the debug variant output.

### For Release Build:
```bash
keytool -list -v -keystore your-release-key.keystore -alias your-key-alias
```

## Step 3: Update OAuth Client ID

1. Go back to Google Cloud Console → "Credentials"
2. Edit your OAuth client ID
3. Add the SHA-1 fingerprint you got from the previous step
4. Save the changes

## Step 4: Get Your OAuth Client ID

1. In the credentials page, copy your OAuth client ID
2. It will look like: `123456789-abcdefghijklmnop.apps.googleusercontent.com`

## Step 5: Configure Android App

### 5.1 Add OAuth Client ID to Android

Create a file: `android/app/src/main/res/values/strings.xml`

```xml
<?xml version="1.0" encoding="utf-8"?>
<resources>
    <string name="app_name">MyPracClient</string>
    <string name="google_fit_client_id">YOUR_OAUTH_CLIENT_ID_HERE</string>
</resources>
```

### 5.2 Update Android Manifest

The manifest is already updated with required permissions.

## Step 6: Test the Integration

1. Build and run your app
2. Navigate to the Google Fit screen
3. Request permissions
4. Test reading fitness data

## Troubleshooting

### Common Issues:

1. **"Google Play Services not available"**
   - Make sure Google Play Services is installed on the device
   - Use a real device or emulator with Google Play Services

2. **"OAuth consent screen not configured"**
   - Make sure you've completed the OAuth consent screen setup
   - Add your email as a test user

3. **"Invalid client ID"**
   - Double-check the SHA-1 fingerprint
   - Make sure the package name matches exactly

4. **"Permission denied"**
   - Make sure the user grants permissions in the OAuth flow
   - Check that all required scopes are included

### Debug Tips:

1. Check the debug information in the app
2. Use Android Studio's logcat to see detailed error messages
3. Verify your Google Cloud Console configuration
4. Test with a real device (emulators may have issues with Google Fit)

## Security Notes:

1. Never commit your OAuth client ID to public repositories
2. Use different client IDs for debug and release builds
3. Regularly rotate your OAuth credentials
4. Monitor your API usage in Google Cloud Console

## Next Steps:

1. Implement data synchronization
2. Add more fitness data types
3. Implement background sync
4. Add data visualization
5. Implement offline support 