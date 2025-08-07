import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  SafeAreaView,
  ScrollView,
} from 'react-native';
import { check, request, PERMISSIONS, RESULTS } from 'react-native-permissions';
import Geolocation from '@react-native-community/geolocation';

const LocationScreen = () => {
  const [locationPermission, setLocationPermission] = useState('unknown');
  const [currentLocation, setCurrentLocation] = useState<any>(null);
  const [isGettingLocation, setIsGettingLocation] = useState(false);
  const [debugInfo, setDebugInfo] = useState<string[]>([]);

  const addDebugInfo = (info: string) => {
    console.log(info);
    setDebugInfo(prev => [...prev, info]);
  };

  // Check location permission
  const checkLocationPermission = async () => {
    try {
      addDebugInfo('Checking location permission...');
      const result = await check(PERMISSIONS.ANDROID.ACCESS_FINE_LOCATION);

      addDebugInfo(`Location permission result: ${result}`);
      setLocationPermission(result);

      return result;
    } catch (error) {
      addDebugInfo(`Error checking location permission: ${error}`);
      return 'error';
    }
  };

  // Request location permission
  const requestLocationPermission = async () => {
    try {
      addDebugInfo('Requesting location permission...');
      const result = await request(PERMISSIONS.ANDROID.ACCESS_FINE_LOCATION);

      addDebugInfo(`Location permission request result: ${result}`);
      setLocationPermission(result);

      let message = '';
      switch (result) {
        case RESULTS.GRANTED:
          message =
            'Location permission granted! You can now get your current location.';
          break;
        case RESULTS.DENIED:
          message = 'Location permission denied. You cannot get location.';
          break;
        case RESULTS.BLOCKED:
          message =
            'Location permission blocked. Please enable in Settings > Apps > Your App > Permissions > Location';
          break;
        default:
          message = 'Unknown permission status';
      }

      Alert.alert('Location Permission', message);
    } catch (error) {
      addDebugInfo(`Error requesting location permission: ${error}`);
      Alert.alert('Error', `Failed to request location permission: ${error}`);
    }
  };

  // Get current location
  const getCurrentLocation = () => {
    if (locationPermission !== RESULTS.GRANTED) {
      Alert.alert(
        'Permission Required',
        'Location permission is required to get your current location. Please grant location permission first.',
      );
      return;
    }

    setIsGettingLocation(true);
    addDebugInfo('Getting current location...');

    Geolocation.getCurrentPosition(
      position => {
        addDebugInfo(`Location obtained: ${JSON.stringify(position)}`);
        setCurrentLocation(position);
        setIsGettingLocation(false);
        Alert.alert('Success!', 'Current location obtained successfully!');
      },
      error => {
        addDebugInfo(`Location error: ${error.message}`);
        setIsGettingLocation(false);
        Alert.alert(
          'Location Error',
          `Failed to get location: ${error.message}`,
        );
      },
      {
        enableHighAccuracy: true,
        timeout: 15000,
        maximumAge: 10000,
      },
    );
  };

  // Watch location (continuous updates)
  const [isWatchingLocation, setIsWatchingLocation] = useState(false);
  const [watchId, setWatchId] = useState<number | null>(null);

  const startWatchingLocation = () => {
    if (locationPermission !== RESULTS.GRANTED) {
      Alert.alert(
        'Permission Required',
        'Location permission is required to watch location. Please grant location permission first.',
      );
      return;
    }

    setIsWatchingLocation(true);
    addDebugInfo('Starting location watch...');

    const id = Geolocation.watchPosition(
      position => {
        addDebugInfo(`Location update: ${JSON.stringify(position)}`);
        setCurrentLocation(position);
      },
      error => {
        addDebugInfo(`Location watch error: ${error.message}`);
        setIsWatchingLocation(false);
        Alert.alert(
          'Location Watch Error',
          `Failed to watch location: ${error.message}`,
        );
      },
      {
        enableHighAccuracy: true,
        distanceFilter: 10, // Update every 10 meters
        timeout: 15000,
        maximumAge: 10000,
      },
    );

    setWatchId(id);
    Alert.alert(
      'Location Watch Started',
      'Now watching for location updates. Location will update when you move.',
    );
  };

  const stopWatchingLocation = () => {
    if (watchId !== null) {
      Geolocation.clearWatch(watchId);
      setWatchId(null);
      setIsWatchingLocation(false);
      addDebugInfo('Stopped location watch');
      Alert.alert(
        'Location Watch Stopped',
        'No longer watching for location updates.',
      );
    }
  };

  // Check permission on component mount
  useEffect(() => {
    addDebugInfo('LocationScreen mounted, checking location permission...');
    checkLocationPermission();
  }, []);

  // Get permission status color
  const getPermissionColor = (status: string) => {
    switch (status) {
      case RESULTS.GRANTED:
        return '#4CAF50'; // Green
      case RESULTS.DENIED:
        return '#FF9800'; // Orange
      case RESULTS.BLOCKED:
        return '#F44336'; // Red
      case RESULTS.UNAVAILABLE:
        return '#9C27B0'; // Purple
      default:
        return '#9E9E9E'; // Grey
    }
  };

  // Get permission status text
  const getPermissionText = (status: string) => {
    switch (status) {
      case RESULTS.GRANTED:
        return 'GRANTED';
      case RESULTS.DENIED:
        return 'DENIED';
      case RESULTS.BLOCKED:
        return 'BLOCKED';
      case RESULTS.UNAVAILABLE:
        return 'UNAVAILABLE';
      default:
        return 'UNKNOWN';
    }
  };

  // Format location data
  const formatLocation = (location: any) => {
    if (!location) return 'No location data';

    return {
      latitude: location.coords.latitude,
      longitude: location.coords.longitude,
      accuracy: `${location.coords.accuracy}m`,
      altitude: location.coords.altitude
        ? `${location.coords.altitude}m`
        : 'N/A',
      speed: location.coords.speed ? `${location.coords.speed}m/s` : 'N/A',
      timestamp: new Date(location.timestamp).toLocaleString(),
    };
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContainer}>
        <Text style={styles.title}>Location Permission Learning</Text>
        <Text style={styles.subtitle}>
          Learn how to use location permissions in practice
        </Text>

        {/* Permission Status */}
        <View style={styles.permissionContainer}>
          <Text style={styles.sectionTitle}>Location Permission Status:</Text>
          <View style={styles.permissionItem}>
            <View style={styles.permissionHeader}>
              <Text style={styles.permissionName}>LOCATION</Text>
              <View
                style={[
                  styles.statusBadge,
                  { backgroundColor: getPermissionColor(locationPermission) },
                ]}
              >
                <Text style={styles.statusText}>
                  {getPermissionText(locationPermission)}
                </Text>
              </View>
            </View>

            <View style={styles.buttonContainer}>
              <TouchableOpacity
                style={styles.button}
                onPress={checkLocationPermission}
              >
                <Text style={styles.buttonText}>Check Status</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.button, styles.requestButton]}
                onPress={requestLocationPermission}
              >
                <Text style={styles.buttonText}>Request Permission</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>

        {/* Location Actions */}
        <View style={styles.actionsContainer}>
          <Text style={styles.sectionTitle}>Location Actions:</Text>

          <TouchableOpacity
            style={[
              styles.actionButton,
              locationPermission !== RESULTS.GRANTED && styles.disabledButton,
            ]}
            onPress={getCurrentLocation}
            disabled={
              locationPermission !== RESULTS.GRANTED || isGettingLocation
            }
          >
            <Text style={styles.actionButtonText}>
              {isGettingLocation
                ? '📍 Getting Location...'
                : '📍 Get Current Location'}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.actionButton,
              locationPermission !== RESULTS.GRANTED && styles.disabledButton,
            ]}
            onPress={
              isWatchingLocation ? stopWatchingLocation : startWatchingLocation
            }
            disabled={locationPermission !== RESULTS.GRANTED}
          >
            <Text style={styles.actionButtonText}>
              {isWatchingLocation
                ? '⏹️ Stop Watching Location'
                : '👁️ Watch Location Updates'}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Location Display */}
        {currentLocation && (
          <View style={styles.locationContainer}>
            <Text style={styles.sectionTitle}>Current Location:</Text>
            <View style={styles.locationData}>
              {Object.entries(formatLocation(currentLocation)).map(
                ([key, value]) => (
                  <View key={key} style={styles.locationRow}>
                    <Text style={styles.locationLabel}>{key}:</Text>
                    <Text style={styles.locationValue}>{value}</Text>
                  </View>
                ),
              )}
            </View>
          </View>
        )}

        {/* Debug Info */}
        <View style={styles.debugContainer}>
          <Text style={styles.debugTitle}>Debug Info:</Text>
          {debugInfo.slice(-8).map((info, index) => (
            <Text key={index} style={styles.debugText}>
              {info}
            </Text>
          ))}
        </View>

        {/* Learning Info */}
        <View style={styles.infoContainer}>
          <Text style={styles.infoTitle}>What You're Learning:</Text>
          <Text style={styles.infoText}>
            • Check location permission before using GPS
          </Text>
          <Text style={styles.infoText}>
            • Request permission if not granted
          </Text>
          <Text style={styles.infoText}>
            • Handle different permission states (GRANTED, DENIED, BLOCKED)
          </Text>
          <Text style={styles.infoText}>
            • Get current location with high accuracy
          </Text>
          <Text style={styles.infoText}>
            • Watch for location updates in real-time
          </Text>
          <Text style={styles.infoText}>
            • Handle location errors gracefully
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  scrollContainer: {
    padding: 20,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 8,
    color: '#333',
  },
  subtitle: {
    fontSize: 16,
    textAlign: 'center',
    marginBottom: 30,
    color: '#666',
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 12,
    color: '#333',
  },
  permissionContainer: {
    marginBottom: 30,
  },
  permissionItem: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  permissionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  permissionName: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusText: {
    color: 'white',
    fontSize: 12,
    fontWeight: '600',
  },
  buttonContainer: {
    flexDirection: 'row',
    gap: 8,
  },
  button: {
    flex: 1,
    backgroundColor: '#007AFF',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 8,
    alignItems: 'center',
  },
  requestButton: {
    backgroundColor: '#34C759',
  },
  buttonText: {
    color: 'white',
    fontSize: 14,
    fontWeight: '600',
  },
  actionsContainer: {
    marginBottom: 30,
  },
  actionButton: {
    backgroundColor: '#2196F3',
    paddingVertical: 15,
    paddingHorizontal: 20,
    borderRadius: 12,
    marginBottom: 12,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  disabledButton: {
    backgroundColor: '#ccc',
  },
  actionButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  locationContainer: {
    marginBottom: 30,
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  locationData: {
    marginTop: 8,
  },
  locationRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 4,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  locationLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    textTransform: 'capitalize',
  },
  locationValue: {
    fontSize: 14,
    color: '#666',
    fontFamily: 'monospace',
  },
  debugContainer: {
    backgroundColor: '#f0f0f0',
    padding: 12,
    borderRadius: 8,
    marginBottom: 16,
  },
  debugTitle: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
    color: '#333',
  },
  debugText: {
    fontSize: 12,
    color: '#666',
    marginBottom: 4,
  },
  infoContainer: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  infoTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 12,
    color: '#333',
  },
  infoText: {
    fontSize: 14,
    color: '#666',
    marginBottom: 8,
    lineHeight: 20,
  },
});

export default LocationScreen;
