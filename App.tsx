import React, { useState, useEffect } from 'react';
import {
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  useColorScheme,
  View,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { check, request, PERMISSIONS, RESULTS } from 'react-native-permissions';

function App(): React.JSX.Element {
  const isDarkMode = useColorScheme() === 'dark';

  const [permissions, setPermissions] = useState({
    camera: 'unknown',
    location: 'unknown',
    contacts: 'unknown',
    storage: 'unknown',
  });
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [debugInfo, setDebugInfo] = useState<string[]>([]);
  const [currentScreen, setCurrentScreen] = useState('main');

  const addDebugInfo = (info: string) => {
    setDebugInfo(prev => [
      ...prev,
      `${new Date().toLocaleTimeString()}: ${info}`,
    ]);
  };

  const getPermissionType = (permission: string) => {
    switch (permission) {
      case 'camera':
        return PERMISSIONS.ANDROID.CAMERA;
      case 'location':
        return PERMISSIONS.ANDROID.ACCESS_FINE_LOCATION;
      case 'contacts':
        return PERMISSIONS.ANDROID.READ_CONTACTS;
      case 'storage':
        return PERMISSIONS.ANDROID.READ_EXTERNAL_STORAGE;
      default:
        return null;
    }
  };

  const checkPermission = async (permission: string) => {
    try {
      const permissionType = getPermissionType(permission);
      if (!permissionType) {
        addDebugInfo(`Unknown permission type: ${permission}`);
        return 'unknown';
      }

      const result = await check(permissionType);
      addDebugInfo(`Checked ${permission}: ${result}`);
      return result;
    } catch (error) {
      addDebugInfo(`Error checking ${permission}: ${error}`);
      return 'unknown';
    }
  };

  const requestPermission = async (permission: string) => {
    try {
      const permissionType = getPermissionType(permission);
      if (!permissionType) {
        Alert.alert('Error', `Unknown permission type: ${permission}`);
        return;
      }

      addDebugInfo(`Requesting ${permission}...`);
      const result = await request(permissionType);
      addDebugInfo(`Requested ${permission}: ${result}`);

      // Update the specific permission
      setPermissions(prev => ({
        ...prev,
        [permission]: result,
      }));
    } catch (error) {
      addDebugInfo(`Error requesting ${permission}: ${error}`);
      Alert.alert(
        'Permission Error',
        `Failed to request ${permission}: ${error}`,
      );
    }
  };

  useEffect(() => {
    const checkAllPermissions = async () => {
      setIsLoading(true);
      addDebugInfo('Checking all permissions...');

      try {
        const results = await Promise.all([
          checkPermission('camera'),
          checkPermission('location'),
          checkPermission('contacts'),
          checkPermission('storage'),
        ]);

        setPermissions({
          camera: results[0],
          location: results[1],
          contacts: results[2],
          storage: results[3],
        });

        addDebugInfo('All permissions checked');
      } catch (error) {
        setError(`Error checking permissions: ${error}`);
        addDebugInfo(`Error: ${error}`);
      } finally {
        setIsLoading(false);
      }
    };

    checkAllPermissions();
  }, []);

  const getStatusColor = (status: string) => {
    switch (status) {
      case RESULTS.GRANTED:
        return '#4CAF50';
      case RESULTS.DENIED:
        return '#FF9800';
      case RESULTS.BLOCKED:
        return '#F44336';
      case RESULTS.LIMITED:
        return '#9C27B0';
      case RESULTS.UNAVAILABLE:
        return '#607D8B';
      default:
        return '#757575';
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case RESULTS.GRANTED:
        return 'GRANTED';
      case RESULTS.DENIED:
        return 'DENIED';
      case RESULTS.BLOCKED:
        return 'BLOCKED';
      case RESULTS.LIMITED:
        return 'LIMITED';
      case RESULTS.UNAVAILABLE:
        return 'UNAVAILABLE';
      default:
        return 'UNKNOWN';
    }
  };

  const goToCameraScreen = () => {
    setCurrentScreen('camera');
  };

  const goToLocationScreen = () => {
    setCurrentScreen('location');
  };

  const goToGoogleFitScreen = () => {
    setCurrentScreen('googlefit');
  };

  const goToCaloriesScreen = () => {
    setCurrentScreen('calories');
  };

  const goToMainScreen = () => {
    setCurrentScreen('main');
  };

  if (currentScreen === 'camera') {
    const CameraScreen = require('./CameraScreen').default;
    return <CameraScreen onBack={goToMainScreen} />;
  }

  if (currentScreen === 'location') {
    const LocationScreen = require('./LocationScreen').default;
    return <LocationScreen onBack={goToMainScreen} />;
  }

  if (currentScreen === 'googlefit') {
    const GoogleFitScreen = require('./GoogleFitScreen').default;
    return <GoogleFitScreen onBack={goToMainScreen} />;
  }

  if (currentScreen === 'calories') {
    const CaloriesScreen = require('./CaloriesScreen').default;
    return <CaloriesScreen onBack={goToMainScreen} />;
  }

  const backgroundStyle = {
    backgroundColor: isDarkMode ? '#000' : '#F5F5F5',
  };

  if (isLoading) {
    return (
      <SafeAreaView style={[styles.container, backgroundStyle]}>
        <View style={styles.loadingContainer}>
          <Text
            style={[
              styles.loadingText,
              { color: isDarkMode ? '#fff' : '#000' },
            ]}
          >
            Loading permissions...
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  if (error) {
    return (
      <SafeAreaView style={[styles.container, backgroundStyle]}>
        <View style={styles.errorContainer}>
          <Text
            style={[styles.errorText, { color: isDarkMode ? '#fff' : '#000' }]}
          >
            Error: {error}
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.container, backgroundStyle]}>
      <StatusBar
        barStyle={isDarkMode ? 'light-content' : 'dark-content'}
        backgroundColor={backgroundStyle.backgroundColor}
      />
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        style={backgroundStyle}
      >
        <View style={styles.content}>
          <Text style={[styles.title, { color: isDarkMode ? '#fff' : '#000' }]}>
            React Native Permissions Learning
          </Text>
          <Text
            style={[styles.subtitle, { color: isDarkMode ? '#ccc' : '#666' }]}
          >
            Android Permissions Practice
          </Text>

          <View style={styles.permissionsContainer}>
            <Text
              style={[
                styles.sectionTitle,
                { color: isDarkMode ? '#fff' : '#000' },
              ]}
            >
              Permission Status
            </Text>

            {Object.entries(permissions).map(([permission, status]) => (
              <View key={permission} style={styles.permissionItem}>
                <View style={styles.permissionHeader}>
                  <Text
                    style={[
                      styles.permissionName,
                      { color: isDarkMode ? '#fff' : '#000' },
                    ]}
                  >
                    {permission.charAt(0).toUpperCase() + permission.slice(1)}
                  </Text>
                  <View
                    style={[
                      styles.statusBadge,
                      { backgroundColor: getStatusColor(status) },
                    ]}
                  >
                    <Text style={styles.statusText}>
                      {getStatusText(status)}
                    </Text>
                  </View>
                </View>

                <TouchableOpacity
                  style={styles.requestButton}
                  onPress={() => requestPermission(permission)}
                >
                  <Text style={styles.requestButtonText}>
                    Request Permission
                  </Text>
                </TouchableOpacity>
              </View>
            ))}
          </View>

          <View style={styles.learningContainer}>
            <Text
              style={[
                styles.sectionTitle,
                { color: isDarkMode ? '#fff' : '#000' },
              ]}
            >
              Practical Learning Screens
            </Text>

            <View style={styles.learningItem}>
              <View style={styles.learningItemTitle}>
                <Text
                  style={[
                    styles.learningItemTitleText,
                    { color: isDarkMode ? '#fff' : '#000' },
                  ]}
                >
                  📷 Camera Permission
                </Text>
              </View>
              <Text
                style={[
                  styles.learningItemText,
                  { color: isDarkMode ? '#ccc' : '#666' },
                ]}
              >
                Learn camera permissions with actual photo-taking functionality
              </Text>
              <TouchableOpacity
                style={styles.learningButton}
                onPress={goToCameraScreen}
              >
                <Text style={styles.learningButtonText}>
                  Open Camera Screen
                </Text>
              </TouchableOpacity>
            </View>

            <View style={styles.learningItem}>
              <View style={styles.learningItemTitle}>
                <Text
                  style={[
                    styles.learningItemTitleText,
                    { color: isDarkMode ? '#fff' : '#000' },
                  ]}
                >
                  📍 Location Permission
                </Text>
              </View>
              <Text
                style={[
                  styles.learningItemText,
                  { color: isDarkMode ? '#ccc' : '#666' },
                ]}
              >
                Learn location permissions with GPS tracking functionality
              </Text>
              <TouchableOpacity
                style={styles.learningButton}
                onPress={goToLocationScreen}
              >
                <Text style={styles.learningButtonText}>
                  Open Location Screen
                </Text>
              </TouchableOpacity>
            </View>

            <View style={styles.learningItem}>
              <View style={styles.learningItemTitle}>
                <Text
                  style={[
                    styles.learningItemTitleText,
                    { color: isDarkMode ? '#fff' : '#000' },
                  ]}
                >
                  🏃‍♂️ Google Fit Integration
                </Text>
              </View>
              <Text
                style={[
                  styles.learningItemText,
                  { color: isDarkMode ? '#ccc' : '#666' },
                ]}
              >
                Learn Google Fit integration with steps, heart rate, and
                distance data
              </Text>
              <TouchableOpacity
                style={styles.learningButton}
                onPress={goToGoogleFitScreen}
              >
                <Text style={styles.learningButtonText}>
                  Open Google Fit Screen
                </Text>
              </TouchableOpacity>
            </View>

            <View style={styles.learningItem}>
              <View style={styles.learningItemTitle}>
                <Text
                  style={[
                    styles.learningItemTitleText,
                    { color: isDarkMode ? '#fff' : '#000' },
                  ]}
                >
                  🔥 Calories Practice
                </Text>
              </View>
              <Text
                style={[
                  styles.learningItemText,
                  { color: isDarkMode ? '#ccc' : '#666' },
                ]}
              >
                Practice with Google Fit calories data and BMR calculations
              </Text>
              <TouchableOpacity
                style={styles.learningButton}
                onPress={goToCaloriesScreen}
              >
                <Text style={styles.learningButtonText}>
                  Open Calories Screen
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          <View style={styles.debugContainer}>
            <Text
              style={[
                styles.sectionTitle,
                { color: isDarkMode ? '#fff' : '#000' },
              ]}
            >
              Debug Information
            </Text>
            <ScrollView style={styles.debugScroll}>
              {debugInfo.map((info, index) => (
                <Text
                  key={index}
                  style={[
                    styles.debugText,
                    { color: isDarkMode ? '#ccc' : '#666' },
                  ]}
                >
                  {info}
                </Text>
              ))}
            </ScrollView>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    padding: 20,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    textAlign: 'center',
    marginBottom: 30,
  },
  permissionsContainer: {
    marginBottom: 30,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 15,
  },
  permissionItem: {
    backgroundColor: '#fff',
    padding: 15,
    borderRadius: 8,
    marginBottom: 10,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  permissionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  permissionName: {
    fontSize: 16,
    fontWeight: '600',
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
  },
  statusText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: 'bold',
  },
  requestButton: {
    backgroundColor: '#2196F3',
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 6,
    alignItems: 'center',
  },
  requestButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  learningContainer: {
    marginBottom: 30,
  },
  learningItem: {
    backgroundColor: '#fff',
    padding: 15,
    borderRadius: 8,
    marginBottom: 15,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  learningItemTitle: {
    marginBottom: 8,
  },
  learningItemTitleText: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  learningItemText: {
    fontSize: 14,
    marginBottom: 12,
    lineHeight: 20,
  },
  learningButton: {
    backgroundColor: '#4CAF50',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 6,
    alignItems: 'center',
  },
  learningButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  debugContainer: {
    marginBottom: 20,
  },
  debugScroll: {
    maxHeight: 200,
    backgroundColor: '#f8f8f8',
    padding: 10,
    borderRadius: 6,
  },
  debugText: {
    fontSize: 12,
    marginBottom: 2,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 18,
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  errorText: {
    fontSize: 16,
    textAlign: 'center',
  },
});

export default App;
