import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  Image,
  SafeAreaView,
  ScrollView,
} from 'react-native';
import { check, request, PERMISSIONS, RESULTS } from 'react-native-permissions';
import { launchCamera, launchImageLibrary } from 'react-native-image-picker';

const CameraScreen = () => {
  const [cameraPermission, setCameraPermission] = useState('unknown');
  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [debugInfo, setDebugInfo] = useState<string[]>([]);

  const addDebugInfo = (info: string) => {
    console.log(info);
    setDebugInfo(prev => [...prev, info]);
  };

  // Check camera permission
  const checkCameraPermission = async () => {
    try {
      addDebugInfo('Checking camera permission...');
      const result = await check(PERMISSIONS.ANDROID.CAMERA);

      addDebugInfo(`Camera permission result: ${result}`);
      setCameraPermission(result);

      return result;
    } catch (error) {
      addDebugInfo(`Error checking camera permission: ${error}`);
      return 'error';
    }
  };

  // Request camera permission
  const requestCameraPermission = async () => {
    try {
      addDebugInfo('Requesting camera permission...');
      const result = await request(PERMISSIONS.ANDROID.CAMERA);

      addDebugInfo(`Camera permission request result: ${result}`);
      setCameraPermission(result);

      let message = '';
      switch (result) {
        case RESULTS.GRANTED:
          message = 'Camera permission granted! You can now take photos.';
          break;
        case RESULTS.DENIED:
          message = 'Camera permission denied. You cannot take photos.';
          break;
        case RESULTS.BLOCKED:
          message =
            'Camera permission blocked. Please enable in Settings > Apps > Your App > Permissions > Camera';
          break;
        default:
          message = 'Unknown permission status';
      }

      Alert.alert('Camera Permission', message);
    } catch (error) {
      addDebugInfo(`Error requesting camera permission: ${error}`);
      Alert.alert('Error', `Failed to request camera permission: ${error}`);
    }
  };

  // Take photo using camera
  const takePhoto = async () => {
    if (cameraPermission !== RESULTS.GRANTED) {
      Alert.alert(
        'Permission Required',
        'Camera permission is required to take photos. Please grant camera permission first.',
      );
      return;
    }

    try {
      addDebugInfo('Launching camera...');

      const result = await launchCamera({
        mediaType: 'photo',
        quality: 0.8,
        includeBase64: false,
        saveToPhotos: false,
      });

      if (result.assets && result.assets.length > 0) {
        const photo = result.assets[0];
        addDebugInfo(`Photo taken: ${photo.uri}`);
        setPhotoUri(photo.uri);
        Alert.alert('Success!', 'Photo taken successfully!');
      } else if (result.didCancel) {
        addDebugInfo('User cancelled camera');
        Alert.alert('Cancelled', 'Photo taking was cancelled.');
      } else {
        addDebugInfo('No photo taken');
        Alert.alert('Error', 'No photo was taken.');
      }
    } catch (error) {
      addDebugInfo(`Error taking photo: ${error}`);
      Alert.alert('Error', `Failed to take photo: ${error}`);
    }
  };

  // Pick photo from gallery
  const pickPhoto = async () => {
    try {
      addDebugInfo('Launching image picker...');

      const result = await launchImageLibrary({
        mediaType: 'photo',
        quality: 0.8,
        includeBase64: false,
      });

      if (result.assets && result.assets.length > 0) {
        const photo = result.assets[0];
        addDebugInfo(`Photo selected: ${photo.uri}`);
        setPhotoUri(photo.uri);
        Alert.alert('Success!', 'Photo selected from gallery!');
      } else if (result.didCancel) {
        addDebugInfo('User cancelled image picker');
        Alert.alert('Cancelled', 'Photo selection was cancelled.');
      } else {
        addDebugInfo('No photo selected');
        Alert.alert('Error', 'No photo was selected.');
      }
    } catch (error) {
      addDebugInfo(`Error picking photo: ${error}`);
      Alert.alert('Error', `Failed to pick photo: ${error}`);
    }
  };

  // Check permission on component mount
  useEffect(() => {
    addDebugInfo('CameraScreen mounted, checking camera permission...');
    checkCameraPermission();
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

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContainer}>
        <Text style={styles.title}>Camera Permission Learning</Text>
        <Text style={styles.subtitle}>
          Learn how to use camera permissions in practice
        </Text>

        {/* Permission Status */}
        <View style={styles.permissionContainer}>
          <Text style={styles.sectionTitle}>Camera Permission Status:</Text>
          <View style={styles.permissionItem}>
            <View style={styles.permissionHeader}>
              <Text style={styles.permissionName}>CAMERA</Text>
              <View
                style={[
                  styles.statusBadge,
                  { backgroundColor: getPermissionColor(cameraPermission) },
                ]}
              >
                <Text style={styles.statusText}>
                  {getPermissionText(cameraPermission)}
                </Text>
              </View>
            </View>

            <View style={styles.buttonContainer}>
              <TouchableOpacity
                style={styles.button}
                onPress={checkCameraPermission}
              >
                <Text style={styles.buttonText}>Check Status</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.button, styles.requestButton]}
                onPress={requestCameraPermission}
              >
                <Text style={styles.buttonText}>Request Permission</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>

        {/* Camera Actions */}
        <View style={styles.actionsContainer}>
          <Text style={styles.sectionTitle}>Camera Actions:</Text>

          <TouchableOpacity
            style={[
              styles.actionButton,
              cameraPermission !== RESULTS.GRANTED && styles.disabledButton,
            ]}
            onPress={takePhoto}
            disabled={cameraPermission !== RESULTS.GRANTED}
          >
            <Text style={styles.actionButtonText}>
              📸 Take Photo with Camera
            </Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.actionButton} onPress={pickPhoto}>
            <Text style={styles.actionButtonText}>
              🖼️ Pick Photo from Gallery
            </Text>
          </TouchableOpacity>
        </View>

        {/* Photo Display */}
        {photoUri && (
          <View style={styles.photoContainer}>
            <Text style={styles.sectionTitle}>Captured Photo:</Text>
            <Image source={{ uri: photoUri }} style={styles.photo} />
            <Text style={styles.photoInfo}>
              Photo URI: {photoUri.substring(0, 50)}...
            </Text>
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
            • Check permission status before using camera
          </Text>
          <Text style={styles.infoText}>
            • Request permission if not granted
          </Text>
          <Text style={styles.infoText}>
            • Handle different permission states (GRANTED, DENIED, BLOCKED)
          </Text>
          <Text style={styles.infoText}>
            • Use camera only when permission is GRANTED
          </Text>
          <Text style={styles.infoText}>
            • Provide fallback options (gallery picker)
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
  photoContainer: {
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
  photo: {
    width: '100%',
    height: 200,
    borderRadius: 8,
    marginBottom: 8,
  },
  photoInfo: {
    fontSize: 12,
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

export default CameraScreen;
