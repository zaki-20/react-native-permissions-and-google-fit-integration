import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
  SafeAreaView,
  ActivityIndicator,
  PermissionsAndroid,
} from 'react-native';
import GoogleFit, { Scopes } from 'react-native-google-fit';
import StyledModal from './components/StyledModal';

interface CaloriesScreenProps {
  onBack: () => void;
}

const CaloriesScreen: React.FC<CaloriesScreenProps> = ({ onBack }) => {
  const [isAuthorized, setIsAuthorized] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [caloriesData, setCaloriesData] = useState<any>(null);
  const [debugInfo, setDebugInfo] = useState<string[]>([]);
  const [modalVisible, setModalVisible] = useState(false);
  const [modalData, setModalData] = useState<any>(null);
  const [modalTitle, setModalTitle] = useState('');
  const [modalType, setModalType] = useState<'calories' | 'general'>(
    'calories',
  );

  const addDebugInfo = (info: string) => {
    setDebugInfo(prev => [
      ...prev,
      `${new Date().toLocaleTimeString()}: ${info}`,
    ]);
  };

  useEffect(() => {
    checkAuthorization();
  }, []);

  const checkAuthorization = async () => {
    try {
      addDebugInfo('Checking Google Fit authorization...');
      const authorized = await GoogleFit.isAuthorized;
      setIsAuthorized(authorized);
      addDebugInfo(`Authorization status: ${authorized}`);
    } catch (error) {
      addDebugInfo(`Error checking authorization: ${error}`);
    }
  };

  const requestActivityRecognitionPermission = async () => {
    try {
      addDebugInfo('Requesting ACTIVITY_RECOGNITION permission...');
      const granted = await PermissionsAndroid.request(
        PermissionsAndroid.PERMISSIONS.ACTIVITY_RECOGNITION,
        {
          title: 'Activity Recognition Permission',
          message:
            'This app needs activity recognition permission to read calorie data from Google Fit.',
          buttonNeutral: 'Ask Me Later',
          buttonNegative: 'Cancel',
          buttonPositive: 'OK',
        },
      );

      if (granted === PermissionsAndroid.RESULTS.GRANTED) {
        addDebugInfo('ACTIVITY_RECOGNITION permission granted');
        return true;
      } else {
        addDebugInfo('ACTIVITY_RECOGNITION permission denied');
        return false;
      }
    } catch (error) {
      addDebugInfo(
        `Error requesting ACTIVITY_RECOGNITION permission: ${error}`,
      );
      return false;
    }
  };

  const requestPermissions = async () => {
    try {
      setIsLoading(true);
      addDebugInfo('Requesting Google Fit permissions...');

      const activityPermissionGranted =
        await requestActivityRecognitionPermission();
      if (!activityPermissionGranted) {
        Alert.alert(
          'Permission Required',
          'Activity recognition permission is required for calorie data.',
        );
        return;
      }

      const options = {
        scopes: [
          Scopes.FITNESS_ACTIVITY_READ,
          Scopes.FITNESS_BODY_READ,
          Scopes.FITNESS_HEART_RATE_READ,
          Scopes.FITNESS_LOCATION_READ,
        ],
      };

      addDebugInfo('Calling GoogleFit.authorize...');
      const result = await GoogleFit.authorize(options);
      addDebugInfo(`Authorization result: ${JSON.stringify(result)}`);

      if (result && result.success) {
        setIsAuthorized(true);
        Alert.alert('Success', 'Google Fit permissions granted!');
        addDebugInfo('Google Fit authorization successful');
      } else {
        setIsAuthorized(false);
        Alert.alert('Permission Denied', 'Google Fit permissions were denied.');
        addDebugInfo('Google Fit authorization failed');
      }
    } catch (error) {
      addDebugInfo(`Error requesting permissions: ${error}`);
      console.error('Google Fit authorization error:', error);
      Alert.alert('Error', `Failed to request permissions: ${error}`);
    } finally {
      setIsLoading(false);
    }
  };

  const getDailyCalories = async () => {
    try {
      setIsLoading(true);
      addDebugInfo('Getting daily calories...');

      // Try different date ranges
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const now = new Date();

      // Also try yesterday to see if we can get any data
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      yesterday.setHours(0, 0, 0, 0);

      console.log('🔍 Daily Calories - Today start:', today.toISOString());
      console.log('🔍 Daily Calories - Today end:', now.toISOString());
      console.log(
        '🔍 Daily Calories - Yesterday start:',
        yesterday.toISOString(),
      );

      let dailyCalories = 0;
      let allMethods = [];

      // Method 1: Basic getDailyCalorieSamples
      try {
        console.log(
          '🔍 Daily Calories - Method 1: Basic getDailyCalorieSamples...',
        );
        const caloriesData = await GoogleFit.getDailyCalorieSamples({
          startDate: today.toISOString(),
          endDate: now.toISOString(),
        });
        console.log('🔍 Daily Calories - Method 1 result:', caloriesData);

        if (Array.isArray(caloriesData) && caloriesData.length > 0) {
          let total = 0;
          caloriesData.forEach((item, index) => {
            console.log(`🔍 Daily Calories - Item ${index}:`, item);
            const calories =
              item.calorie || item.calories || item.value || item.total || 0;
            console.log(
              `🔍 Daily Calories - Item ${index} calories:`,
              calories,
            );
            total += calories;
          });

          console.log('🔍 Daily Calories - Method 1 total:', total);
          // Only use positive calories or 0
          const positiveTotal = total > 0 ? total : 0;
          dailyCalories = Math.max(dailyCalories, positiveTotal);

          allMethods.push({
            method: 'Basic getDailyCalorieSamples',
            calories: total,
            data: caloriesData,
          });
        }
      } catch (error) {
        console.log('🔍 Daily Calories - Method 1 error:', error);
      }

      // Method 2: With BMR (basalCalculation: true)
      try {
        console.log('🔍 Daily Calories - Method 2: With BMR...');
        const caloriesWithBMR = await GoogleFit.getDailyCalorieSamples({
          startDate: today.toISOString(),
          endDate: now.toISOString(),
          basalCalculation: true,
        });
        console.log(
          '🔍 Daily Calories - Method 2 result (with BMR):',
          caloriesWithBMR,
        );

        if (Array.isArray(caloriesWithBMR) && caloriesWithBMR.length > 0) {
          let total = 0;
          caloriesWithBMR.forEach((item, index) => {
            console.log(`🔍 Daily Calories - Item ${index} (with BMR):`, item);
            const calories =
              item.calorie || item.calories || item.value || item.total || 0;
            console.log(
              `🔍 Daily Calories - Item ${index} calories (with BMR):`,
              calories,
            );
            total += calories;
          });

          console.log('🔍 Daily Calories - Method 2 total (with BMR):', total);
          // Only use positive calories or 0
          const positiveTotal = total > 0 ? total : 0;
          dailyCalories = Math.max(dailyCalories, positiveTotal);

          allMethods.push({
            method: 'With BMR (basalCalculation: true)',
            calories: total,
            data: caloriesWithBMR,
          });
        }
      } catch (error) {
        console.log('🔍 Daily Calories - Method 2 error:', error);
      }

      // Method 3: Without BMR (basalCalculation: false)
      try {
        console.log('🔍 Daily Calories - Method 3: Without BMR...');
        const caloriesWithoutBMR = await GoogleFit.getDailyCalorieSamples({
          startDate: today.toISOString(),
          endDate: now.toISOString(),
          basalCalculation: false,
        });
        console.log(
          '🔍 Daily Calories - Method 3 result (without BMR):',
          caloriesWithoutBMR,
        );

        if (
          Array.isArray(caloriesWithoutBMR) &&
          caloriesWithoutBMR.length > 0
        ) {
          let total = 0;
          caloriesWithoutBMR.forEach((item, index) => {
            console.log(
              `🔍 Daily Calories - Item ${index} (without BMR):`,
              item,
            );
            const calories =
              item.calorie || item.calories || item.value || item.total || 0;
            console.log(
              `🔍 Daily Calories - Item ${index} calories (without BMR):`,
              calories,
            );
            total += calories;
          });

          console.log(
            '🔍 Daily Calories - Method 3 total (without BMR):',
            total,
          );

          // Clear console output for Method 3 (without BMR)
          console.log('🔥🔥🔥 METHOD 3 - WITHOUT BMR CALORIES: 🔥🔥🔥');
          console.log('🔥🔥🔥', total, '🔥🔥🔥');
          console.log('🔥🔥🔥 END METHOD 3 🔥🔥🔥');

          allMethods.push({
            method: 'Without BMR (basalCalculation: false)',
            calories: total,
            data: caloriesWithoutBMR,
          });

          // Use Method 3 (without BMR) as the primary result since it's positive
          dailyCalories = Math.max(dailyCalories, total);
        }
      } catch (error) {
        console.log('🔍 Daily Calories - Method 3 error:', error);
      }

      // Method 4: Activity Samples
      try {
        console.log('🔍 Daily Calories - Method 4: Activity Samples...');
        const activityData = await GoogleFit.getActivitySamples({
          startDate: today.toISOString(),
          endDate: now.toISOString(),
        });
        console.log(
          '🔍 Daily Calories - Method 4 result (activity):',
          activityData,
        );

        if (Array.isArray(activityData) && activityData.length > 0) {
          let total = 0;
          activityData.forEach((item, index) => {
            console.log(`🔍 Daily Calories - Activity ${index}:`, item);
            const calories = item.calories || item.calorie || item.value || 0;
            console.log(
              `🔍 Daily Calories - Activity ${index} calories:`,
              calories,
            );
            total += calories;
          });

          console.log('🔍 Daily Calories - Method 4 total (activity):', total);
          dailyCalories = Math.max(dailyCalories, total);

          allMethods.push({
            method: 'Activity Samples',
            calories: total,
            data: activityData,
          });
        }
      } catch (error) {
        console.log('🔍 Daily Calories - Method 4 error:', error);
      }

      // Method 5: Try yesterday's data to see if we can get any calories
      try {
        console.log("🔍 Daily Calories - Method 5: Yesterday's data...");
        const yesterdayEnd = new Date(yesterday);
        yesterdayEnd.setHours(23, 59, 59, 999);

        const yesterdayCalories = await GoogleFit.getDailyCalorieSamples({
          startDate: yesterday.toISOString(),
          endDate: yesterdayEnd.toISOString(),
        });
        console.log(
          '🔍 Daily Calories - Method 5 result (yesterday):',
          yesterdayCalories,
        );

        if (Array.isArray(yesterdayCalories) && yesterdayCalories.length > 0) {
          let total = 0;
          yesterdayCalories.forEach((item, index) => {
            console.log(`🔍 Daily Calories - Yesterday Item ${index}:`, item);
            const calories =
              item.calorie || item.calories || item.value || item.total || 0;
            console.log(
              `🔍 Daily Calories - Yesterday Item ${index} calories:`,
              calories,
            );
            total += calories;
          });

          console.log('🔍 Daily Calories - Method 5 total (yesterday):', total);

          allMethods.push({
            method: "Yesterday's Calories (for comparison)",
            calories: total,
            data: yesterdayCalories,
          });
        }
      } catch (error) {
        console.log('🔍 Daily Calories - Method 5 error:', error);
      }

      console.log('🔍 Daily Calories - Final Results:');
      console.log('🔍 Daily Calories - All methods:', allMethods);
      console.log('🔍 Daily Calories - Best calories found:', dailyCalories);

      // Clear console output for total calories
      console.log('🔥🔥🔥 TOTAL DAILY CALORIES WITHOUT BMR: 🔥🔥🔥');
      console.log('🔥🔥🔥', dailyCalories, '🔥🔥🔥');
      console.log('🔥🔥🔥 END TOTAL CALORIES 🔥🔥🔥');

      setCaloriesData({
        total: dailyCalories,
        methods: allMethods,
        timestamp: new Date().toISOString(),
      });

      // Show styled modal instead of alert
      showModal(
        'Daily Calories Results',
        {
          totalCalories: dailyCalories,
          methods: allMethods,
          timestamp: new Date().toISOString(),
          date: 'Today',
        },
        'calories',
      );
      addDebugInfo(`Daily calories found: ${dailyCalories}`);
    } catch (error) {
      addDebugInfo(`Error getting daily calories: ${error}`);
      console.log('🔍 Daily Calories - Main error:', error);
      Alert.alert('Error', `Failed to get daily calories: ${error}`);
    } finally {
      setIsLoading(false);
    }
  };

  const getAugust7Calories = async () => {
    try {
      setIsLoading(true);
      addDebugInfo('Getting August 7th, 2025 calories...');

      const targetDate = new Date('2025-08-07T00:00:00.000Z');
      const startOfDay = new Date(targetDate);
      startOfDay.setHours(0, 0, 0, 0);

      const endOfDay = new Date(targetDate);
      endOfDay.setHours(23, 59, 59, 999);

      console.log('🔍 August 7 - Target date:', targetDate.toISOString());
      console.log('🔍 August 7 - Start of day:', startOfDay.toISOString());
      console.log('🔍 August 7 - End of day:', endOfDay.toISOString());

      let august7Calories = 0;
      let allMethods = [];

      // Method 1: With BMR
      try {
        console.log('🔍 August 7 - Method 1: With BMR...');
        const caloriesWithBMR = await GoogleFit.getDailyCalorieSamples({
          startDate: startOfDay.toISOString(),
          endDate: endOfDay.toISOString(),
          basalCalculation: true,
        });
        console.log(
          '🔍 August 7 - Method 1 result (with BMR):',
          caloriesWithBMR,
        );

        if (Array.isArray(caloriesWithBMR) && caloriesWithBMR.length > 0) {
          let total = 0;
          caloriesWithBMR.forEach((item, index) => {
            console.log(`🔍 August 7 - Item ${index} (with BMR):`, item);
            const calories =
              item.calorie || item.calories || item.value || item.total || 0;
            console.log(
              `🔍 August 7 - Item ${index} calories (with BMR):`,
              calories,
            );
            total += calories;
          });

          console.log('🔍 August 7 - Method 1 total (with BMR):', total);
          august7Calories = Math.max(august7Calories, total);

          allMethods.push({
            method: 'With BMR (basalCalculation: true)',
            calories: total,
            data: caloriesWithBMR,
          });
        }
      } catch (error) {
        console.log('🔍 August 7 - Method 1 error:', error);
      }

      // Method 2: Without BMR
      try {
        console.log('🔍 August 7 - Method 2: Without BMR...');
        const caloriesWithoutBMR = await GoogleFit.getDailyCalorieSamples({
          startDate: startOfDay.toISOString(),
          endDate: endOfDay.toISOString(),
          basalCalculation: false,
        });
        console.log(
          '🔍 August 7 - Method 2 result (without BMR):',
          caloriesWithoutBMR,
        );

        if (
          Array.isArray(caloriesWithoutBMR) &&
          caloriesWithoutBMR.length > 0
        ) {
          let total = 0;
          caloriesWithoutBMR.forEach((item, index) => {
            console.log(`🔍 August 7 - Item ${index} (without BMR):`, item);
            const calories =
              item.calorie || item.calories || item.value || item.total || 0;
            console.log(
              `🔍 August 7 - Item ${index} calories (without BMR):`,
              calories,
            );
            total += calories;
          });

          console.log('🔍 August 7 - Method 2 total (without BMR):', total);

          allMethods.push({
            method: 'Without BMR (basalCalculation: false)',
            calories: total,
            data: caloriesWithoutBMR,
          });
        }
      } catch (error) {
        console.log('🔍 August 7 - Method 2 error:', error);
      }

      // Method 3: Default (no basalCalculation specified)
      try {
        console.log('🔍 August 7 - Method 3: Default...');
        const caloriesDefault = await GoogleFit.getDailyCalorieSamples({
          startDate: startOfDay.toISOString(),
          endDate: endOfDay.toISOString(),
        });
        console.log(
          '🔍 August 7 - Method 3 result (default):',
          caloriesDefault,
        );

        if (Array.isArray(caloriesDefault) && caloriesDefault.length > 0) {
          let total = 0;
          caloriesDefault.forEach((item, index) => {
            console.log(`🔍 August 7 - Item ${index} (default):`, item);
            const calories =
              item.calorie || item.calories || item.value || item.total || 0;
            console.log(
              `🔍 August 7 - Item ${index} calories (default):`,
              calories,
            );
            total += calories;
          });

          console.log('🔍 August 7 - Method 3 total (default):', total);
          august7Calories = Math.max(august7Calories, total);

          allMethods.push({
            method: 'Default (no basalCalculation)',
            calories: total,
            data: caloriesDefault,
          });
        }
      } catch (error) {
        console.log('🔍 August 7 - Method 3 error:', error);
      }

      console.log('🔍 August 7 - Final Results:');
      console.log('🔍 August 7 - All methods:', allMethods);
      console.log('🔍 August 7 - Best calories found:', august7Calories);

      setCaloriesData({
        total: august7Calories,
        methods: allMethods,
        timestamp: new Date().toISOString(),
        date: '2025-08-07',
      });

      // Show styled modal instead of alert
      showModal(
        'August 7th Calories Results',
        {
          totalCalories: august7Calories,
          methods: allMethods,
          timestamp: new Date().toISOString(),
          date: 'August 7th, 2025',
        },
        'calories',
      );
      addDebugInfo(`August 7th calories found: ${august7Calories}`);
    } catch (error) {
      addDebugInfo(`Error getting August 7th calories: ${error}`);
      console.log('🔍 August 7 - Main error:', error);
      Alert.alert('Error', `Failed to get August 7th calories: ${error}`);
    } finally {
      setIsLoading(false);
    }
  };

  const showModal = (
    title: string,
    data: any,
    type: 'calories' | 'general' = 'calories',
  ) => {
    setModalTitle(title);
    setModalData(data);
    setModalType(type);
    setModalVisible(true);
  };

  const clearData = () => {
    setCaloriesData(null);
    setDebugInfo([]);
    addDebugInfo('Data cleared');
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={onBack}>
          <Text style={styles.backButtonText}>← Back to Main</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Calories Practice Screen</Text>
      </View>

      <ScrollView style={styles.content}>
        <View style={styles.statusContainer}>
          <Text style={styles.sectionTitle}>Authorization Status</Text>
          <View style={styles.statusBadge}>
            <Text
              style={[
                styles.statusText,
                { color: isAuthorized ? '#4CAF50' : '#F44336' },
              ]}
            >
              {isAuthorized ? 'AUTHORIZED' : 'NOT AUTHORIZED'}
            </Text>
          </View>
        </View>

        <View style={styles.actionsContainer}>
          <Text style={styles.sectionTitle}>Calories Actions</Text>

          {!isAuthorized ? (
            <TouchableOpacity
              style={styles.actionButton}
              onPress={requestPermissions}
              disabled={isLoading}
            >
              <Text style={styles.actionButtonText}>
                {isLoading ? 'Requesting...' : 'Request Google Fit Permissions'}
              </Text>
            </TouchableOpacity>
          ) : (
            <>
              <TouchableOpacity
                style={styles.actionButton}
                onPress={getDailyCalories}
                disabled={isLoading}
              >
                <Text style={styles.actionButtonText}>
                  {isLoading ? 'Loading...' : "Get Today's Calories"}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.actionButton, { backgroundColor: '#9C27B0' }]}
                onPress={async () => {
                  try {
                    addDebugInfo('Testing Google Fit connection...');
                    const isAuthorized = await GoogleFit.isAuthorized;
                    addDebugInfo(`Google Fit authorized: ${isAuthorized}`);

                    // Try to get basic steps data
                    const steps = await GoogleFit.getDailySteps({
                      startDate: new Date().toISOString(),
                      endDate: new Date().toISOString(),
                    });
                    addDebugInfo(`Steps data: ${JSON.stringify(steps)}`);

                    Alert.alert(
                      'Test Results',
                      `Authorized: ${isAuthorized}\nSteps: ${JSON.stringify(
                        steps,
                      )}`,
                    );
                  } catch (error) {
                    addDebugInfo(`Test error: ${error}`);
                    Alert.alert('Test Error', `Error: ${error}`);
                  }
                }}
                disabled={isLoading}
              >
                <Text style={styles.actionButtonText}>
                  Test Google Fit Connection
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.actionButton, { backgroundColor: '#4CAF50' }]}
                onPress={getAugust7Calories}
                disabled={isLoading}
              >
                <Text style={styles.actionButtonText}>
                  {isLoading
                    ? 'Loading...'
                    : 'Get August 7th Calories'}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.actionButton, { backgroundColor: '#FF9800' }]}
                onPress={clearData}
                disabled={isLoading}
              >
                <Text style={styles.actionButtonText}>Clear Data</Text>
              </TouchableOpacity>
            </>
          )}
        </View>

        {caloriesData && (
          <View style={styles.dataContainer}>
            <Text style={styles.sectionTitle}>Calories Data</Text>
            <Text style={styles.dataText}>
              Total Calories: {caloriesData.total}
            </Text>
            {caloriesData.date && (
              <Text style={styles.dataText}>Date: {caloriesData.date}</Text>
            )}
            <Text style={styles.dataText}>
              Timestamp: {new Date(caloriesData.timestamp).toLocaleString()}
            </Text>

            <Text style={styles.subsectionTitle}>Methods Results:</Text>
            {caloriesData.methods.map((method: any, index: number) => (
              <View key={index} style={styles.methodItem}>
                <Text style={styles.methodName}>{method.method}</Text>
                <Text style={styles.methodCalories}>
                  {method.calories} calories
                </Text>
              </View>
            ))}
          </View>
        )}

        <View style={styles.debugContainer}>
          <Text style={styles.sectionTitle}>Debug Information</Text>
          <ScrollView style={styles.debugScroll}>
            {debugInfo.map((info, index) => (
              <Text key={index} style={styles.debugText}>
                {info}
              </Text>
            ))}
          </ScrollView>
        </View>
      </ScrollView>

      {isLoading && (
        <View style={styles.loadingOverlay}>
          <ActivityIndicator size="large" color="#007AFF" />
          <Text style={styles.loadingText}>Loading...</Text>
        </View>
      )}

      <StyledModal
        visible={modalVisible}
        onClose={() => setModalVisible(false)}
        title={modalTitle}
        data={modalData}
        type={modalType}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  header: {
    backgroundColor: '#007AFF',
    paddingVertical: 15,
    paddingHorizontal: 20,
    flexDirection: 'row',
    alignItems: 'center',
  },
  backButton: {
    marginRight: 15,
  },
  backButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  headerTitle: {
    color: 'white',
    fontSize: 18,
    fontWeight: 'bold',
  },
  content: {
    flex: 1,
    padding: 20,
  },
  statusContainer: {
    backgroundColor: 'white',
    padding: 15,
    borderRadius: 8,
    marginBottom: 20,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 10,
    color: '#333',
  },
  statusBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    backgroundColor: '#f0f0f0',
  },
  statusText: {
    fontSize: 14,
    fontWeight: 'bold',
  },
  actionsContainer: {
    backgroundColor: 'white',
    padding: 15,
    borderRadius: 8,
    marginBottom: 20,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  actionButton: {
    backgroundColor: '#007AFF',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 6,
    marginBottom: 10,
    alignItems: 'center',
  },
  actionButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  dataContainer: {
    backgroundColor: 'white',
    padding: 15,
    borderRadius: 8,
    marginBottom: 20,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  dataText: {
    fontSize: 14,
    color: '#666',
    marginBottom: 5,
  },
  subsectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    marginTop: 15,
    marginBottom: 10,
    color: '#333',
  },
  methodItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 12,
    backgroundColor: '#f8f8f8',
    borderRadius: 6,
    marginBottom: 8,
  },
  methodName: {
    fontSize: 12,
    color: '#666',
    flex: 1,
  },
  methodCalories: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#007AFF',
  },
  debugContainer: {
    backgroundColor: 'white',
    padding: 15,
    borderRadius: 8,
    marginBottom: 20,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  debugScroll: {
    maxHeight: 200,
    backgroundColor: '#f8f8f8',
    padding: 10,
    borderRadius: 6,
  },
  debugText: {
    fontSize: 12,
    color: '#666',
    marginBottom: 2,
  },
  loadingOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    color: 'white',
    fontSize: 16,
    marginTop: 10,
  },
});

export default CaloriesScreen;
