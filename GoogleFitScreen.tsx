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

interface GoogleFitScreenProps {
  onBack: () => void;
}

const GoogleFitScreen: React.FC<GoogleFitScreenProps> = ({ onBack }) => {
  const [isAuthorized, setIsAuthorized] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [fitData, setFitData] = useState<any>(null);
  const [debugInfo, setDebugInfo] = useState<string[]>([]);
  const [modalVisible, setModalVisible] = useState(false);
  const [modalData, setModalData] = useState<any>(null);
  const [modalTitle, setModalTitle] = useState('');
  const [modalType, setModalType] = useState<
    'calories' | 'steps' | 'distance' | 'heartRate' | 'general'
  >('general');

  const addDebugInfo = (info: string) => {
    setDebugInfo(prev => [
      ...prev,
      `${new Date().toLocaleTimeString()}: ${info}`,
    ]);
  };

  const showModal = (
    title: string,
    data: any,
    type:
      | 'calories'
      | 'steps'
      | 'distance'
      | 'heartRate'
      | 'general' = 'general',
  ) => {
    setModalTitle(title);
    setModalData(data);
    setModalType(type);
    setModalVisible(true);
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
            'This app needs activity recognition permission to read step data from Google Fit.',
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

      // First request activity recognition permission
      const activityPermissionGranted =
        await requestActivityRecognitionPermission();
      if (!activityPermissionGranted) {
        Alert.alert(
          'Permission Required',
          'Activity recognition permission is required for step counting.',
        );
        return;
      }

      // Then request Google Fit permissions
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

  const readStepsData = async () => {
    try {
      setIsLoading(true);
      addDebugInfo('Reading steps data...');

      // Check activity recognition permission first
      const hasPermission = await PermissionsAndroid.check(
        PermissionsAndroid.PERMISSIONS.ACTIVITY_RECOGNITION,
      );

      if (!hasPermission) {
        const granted = await requestActivityRecognitionPermission();
        if (!granted) {
          Alert.alert(
            'Permission Required',
            'Activity recognition permission is required for step counting.',
          );
          return;
        }
      }

      // Use today's date range instead of last 24 hours
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const now = new Date();

      addDebugInfo(
        `Date range: ${today.toISOString()} to ${now.toISOString()}`,
      );

      const stepsData = await GoogleFit.getDailySteps({
        startDate: today.toISOString(),
        endDate: now.toISOString(),
      });
      addDebugInfo(`Steps data received: ${JSON.stringify(stepsData)}`);
      console.log('Steps data received: ', stepsData);

      // Handle the multi-source data structure
      let stepsCount = 0;
      let dataSource = '';

      if (Array.isArray(stepsData)) {
        addDebugInfo(`Steps data is array with ${stepsData.length} sources`);

        // Look for the source with actual step data
        for (let i = 0; i < stepsData.length; i++) {
          const source = stepsData[i];
          addDebugInfo(
            `Source ${i}: ${source.source}, steps: ${
              source.steps?.length || 0
            }, rawSteps: ${source.rawSteps?.length || 0}`,
          );

          if (source.steps && source.steps.length > 0) {
            // Found a source with step data
            dataSource = source.source;
            const sourceSteps = source.steps.reduce((total, step) => {
              // Handle the specific format: {date: '2025-08-06', value: 13}
              const stepCount = step.value || step.steps || 0;
              addDebugInfo(
                `Step data: ${JSON.stringify(step)}, count: ${stepCount}`,
              );
              return total + stepCount;
            }, 0);
            stepsCount = sourceSteps;
            addDebugInfo(
              `Using data from source: ${dataSource}, total steps: ${stepsCount}`,
            );
            break;
          }
        }
      } else if (typeof stepsData === 'number') {
        addDebugInfo(`Steps data is number: ${stepsData}`);
        stepsCount = stepsData;
        dataSource = 'direct_number';
      } else if (stepsData && typeof stepsData === 'object') {
        addDebugInfo(`Steps data is object: ${JSON.stringify(stepsData)}`);
        stepsCount = stepsData.steps || stepsData.value || 0;
        dataSource = 'object';
      }

      addDebugInfo(
        `Final steps count: ${stepsCount} from source: ${dataSource}`,
      );

      setFitData((prev: any) => ({
        ...prev,
        steps: stepsCount,
        stepsSource: dataSource,
      }));

      showModal(
        'Steps Data',
        {
          steps: stepsCount,
          source: dataSource,
          date: 'Today',
          timestamp: new Date().toISOString(),
        },
        'steps',
      );
    } catch (error) {
      addDebugInfo(`Error reading steps: ${error}`);
      Alert.alert('Error', `Failed to read steps: ${error}`);
    } finally {
      setIsLoading(false);
    }
  };

  const readStepsDataToday = async () => {
    try {
      setIsLoading(true);
      addDebugInfo('Reading steps data for today...');

      // Check activity recognition permission first
      const hasPermission = await PermissionsAndroid.check(
        PermissionsAndroid.PERMISSIONS.ACTIVITY_RECOGNITION,
      );

      if (!hasPermission) {
        const granted = await requestActivityRecognitionPermission();
        if (!granted) {
          Alert.alert(
            'Permission Required',
            'Activity recognition permission is required for step counting.',
          );
          return;
        }
      }

      // Try today's data only
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const now = new Date();

      addDebugInfo(
        `Today's date range: ${today.toISOString()} to ${now.toISOString()}`,
      );

      const stepsData = await GoogleFit.getDailySteps(today, now);
      addDebugInfo(`Today's steps data received: ${JSON.stringify(stepsData)}`);
      console.log("Today's steps data received: ", stepsData);

      // Handle different data formats
      let stepsCount = 0;
      if (Array.isArray(stepsData)) {
        addDebugInfo(
          `Today's steps data is array with ${stepsData.length} items`,
        );
        stepsCount = stepsData.reduce((total, day) => {
          const daySteps = day.steps || day.value || 0;
          addDebugInfo(
            `Today's day: ${JSON.stringify(day)}, Steps: ${daySteps}`,
          );
          return total + daySteps;
        }, 0);
      } else if (typeof stepsData === 'number') {
        addDebugInfo(`Today's steps data is number: ${stepsData}`);
        stepsCount = stepsData;
      } else if (stepsData && typeof stepsData === 'object') {
        addDebugInfo(
          `Today's steps data is object: ${JSON.stringify(stepsData)}`,
        );
        stepsCount = stepsData.steps || stepsData.value || 0;
      }

      addDebugInfo(`Final today's steps count: ${stepsCount}`);

      setFitData((prev: any) => ({
        ...prev,
        stepsToday: stepsCount,
      }));

      Alert.alert("Today's Steps Data", `Steps today: ${stepsCount}`);
    } catch (error) {
      addDebugInfo(`Error reading today's steps: ${error}`);
      Alert.alert('Error', `Failed to read today's steps: ${error}`);
    } finally {
      setIsLoading(false);
    }
  };

  const readHeartRateData = async () => {
    try {
      setIsLoading(true);
      addDebugInfo('Reading heart rate data...');

      const endDate = new Date();
      const startDate = new Date();
      startDate.setDate(startDate.getDate() - 1); // Last 24 hours

      const heartRateData = await GoogleFit.getHeartRateSamples({
        startDate: startDate.toISOString(),
        endDate: endDate.toISOString(),
      });
      addDebugInfo(
        `Heart rate data received: ${JSON.stringify(heartRateData)}`,
      );

      setFitData((prev: any) => ({
        ...prev,
        heartRate: heartRateData,
      }));

      showModal(
        'Heart Rate Data',
        {
          samples: heartRateData ? heartRateData.length : 0,
          data: heartRateData,
          timestamp: new Date().toISOString(),
        },
        'heartRate',
      );
    } catch (error) {
      addDebugInfo(`Error reading heart rate: ${error}`);
      Alert.alert('Error', `Failed to read heart rate: ${error}`);
    } finally {
      setIsLoading(false);
    }
  };

  const readDistanceData = async () => {
    try {
      setIsLoading(true);
      addDebugInfo('Reading distance data...');

      const endDate = new Date();
      const startDate = new Date();
      startDate.setDate(startDate.getDate() - 7); // Last 7 days

      const distanceData = await GoogleFit.getDailyDistanceSamples(
        startDate,
        endDate,
      );
      addDebugInfo(`Distance data received: ${JSON.stringify(distanceData)}`);
      console.log('Distance data received: ', distanceData);

      // Handle distance data format
      let distanceInMeters = 0;
      let distanceInKm = 0;

      if (typeof distanceData === 'number') {
        distanceInMeters = distanceData;
        distanceInKm = distanceData / 1000;
      } else if (distanceData && typeof distanceData === 'object') {
        if (distanceData.distance) {
          distanceInMeters = distanceData.distance;
          distanceInKm = distanceData.distance / 1000;
        } else if (Array.isArray(distanceData)) {
          distanceInMeters = distanceData.reduce((total, item) => {
            return total + (item.distance || item.value || 0);
          }, 0);
          distanceInKm = distanceInMeters / 1000;
        }
      }

      setFitData((prev: any) => ({
        ...prev,
        distance: {
          meters: distanceInMeters,
          kilometers: distanceInKm,
        },
      }));

      showModal(
        'Distance Data',
        {
          meters: distanceInMeters.toFixed(2),
          kilometers: distanceInKm.toFixed(3),
          timestamp: new Date().toISOString(),
        },
        'distance',
      );
    } catch (error) {
      addDebugInfo(`Error reading distance: ${error}`);
      Alert.alert('Error', `Failed to read distance: ${error}`);
    } finally {
      setIsLoading(false);
    }
  };

  const checkGoogleFitMethods = () => {
    console.log('🔍 GoogleFit Methods Check:');
    console.log('GoogleFit object:', GoogleFit);
    console.log('Available methods:', Object.getOwnPropertyNames(GoogleFit));
    console.log('getDailySteps exists:', typeof GoogleFit.getDailySteps);
    console.log(
      'getActivitySamples exists:',
      typeof GoogleFit.getActivitySamples,
    );
    console.log(
      'getHeartRateSamples exists:',
      typeof GoogleFit.getHeartRateSamples,
    );
    console.log(
      'getDailyDistanceSamples exists:',
      typeof GoogleFit.getDailyDistanceSamples,
    );

    // Test basic authorization
    try {
      const isAuth = GoogleFit.isAuthorized;
      console.log('🔍 Current authorization status:', isAuth);
      addDebugInfo(`Current authorization status: ${isAuth}`);
    } catch (error) {
      console.log('🔍 Error checking authorization:', error);
      addDebugInfo(`Error checking authorization: ${error}`);
    }
  };

  const readCaloriesData = async () => {
    try {
      setIsLoading(true);
      addDebugInfo('Reading calories data...');

      // Use today's date range
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const now = new Date();

      // Set start date and end date for the query
      const startDate = today.toISOString(); // required ISO8601Timestamp
      const endDate = now.toISOString(); // required ISO8601Timestamp

      const opt = {
        startDate, // required ISO8601Timestamp
        endDate, // required ISO8601Timestamp
        bucketUnit: 'DAY', // Optional: 'DAY', 'HOUR', 'MINUTE'
        bucketInterval: 1, // Optional: interval for bucketUnit
      };

      // Try to get calories using the correct method: getDailyCalorieSamples
      try {
        const caloriesData = await GoogleFit.getDailyCalorieSamples(opt);
        addDebugInfo(`Calories data received: ${JSON.stringify(caloriesData)}`);
        console.log('🔍 Calories Debug - Raw Calories Data:', caloriesData);

        let caloriesCount = 0;
        let dataSource = '';

        if (Array.isArray(caloriesData)) {
          addDebugInfo(
            `Calories data is array with ${caloriesData.length} items`,
          );
          console.log('🔍 Calories Debug - Processing Calories Array Data:');
          caloriesCount = caloriesData.reduce((total, item, index) => {
            // Use 'calorie' (singular) instead of 'calories' (plural)
            const itemCalories =
              item.calorie || item.calories || item.value || 0;
            console.log(`🔍 Calories Debug - Calories Item ${index}:`, item);
            console.log(
              `🔍 Calories Debug - Calories Item ${index} calories:`,
              itemCalories,
            );
            addDebugInfo(
              `Calories item: ${JSON.stringify(
                item,
              )}, calories: ${itemCalories}`,
            );
            return total + itemCalories;
          }, 0);
          dataSource = 'calories_array';
          console.log(
            '🔍 Calories Debug - Total calories from array:',
            caloriesCount,
          );
        } else if (typeof caloriesData === 'number') {
          addDebugInfo(`Calories data is number: ${caloriesData}`);
          console.log('🔍 Calories Debug - Data is number:', caloriesData);
          caloriesCount = caloriesData;
          dataSource = 'direct_number';
        } else if (caloriesData && typeof caloriesData === 'object') {
          addDebugInfo(
            `Calories data is object: ${JSON.stringify(caloriesData)}`,
          );
          console.log('🔍 Calories Debug - Data is object:', caloriesData);
          caloriesCount =
            caloriesData.calorie ||
            caloriesData.calories ||
            caloriesData.value ||
            0;
          dataSource = 'object';
        } else {
          console.log(
            '🔍 Calories Debug - Data is null/undefined or unexpected type',
          );
          addDebugInfo(
            `Calories data is null/undefined or unexpected type: ${typeof caloriesData}`,
          );
        }

        addDebugInfo(
          `Final calories count: ${caloriesCount} from source: ${dataSource}`,
        );
        console.log('🔍 Calories Debug - Final Result:', {
          caloriesCount,
          dataSource,
        });

        setFitData((prev: any) => ({
          ...prev,
          calories: caloriesCount,
          caloriesSource: dataSource,
        }));

        Alert.alert(
          'Calories Data',
          `Calories burned: ${caloriesCount}\nSource: ${dataSource}`,
        );
      } catch (caloriesError) {
        console.log(
          '🔍 Calories Debug - Error reading calories:',
          caloriesError,
        );
        addDebugInfo(`Error reading calories: ${caloriesError}`);

        // Fallback: try to get calories from steps data (estimate)
        try {
          addDebugInfo('Fallback: Estimating calories from steps data...');
          console.log('🔍 Calories Debug - Trying steps data fallback...');
          const stepsData = await GoogleFit.getDailySteps(today, now);
          addDebugInfo(`Steps data received: ${JSON.stringify(stepsData)}`);
          console.log(
            '🔍 Calories Debug - Steps Data for calories estimate:',
            stepsData,
          );

          let stepsCount = 0;
          if (Array.isArray(stepsData)) {
            console.log('🔍 Calories Debug - Processing Steps Array Data:');
            for (let i = 0; i < stepsData.length; i++) {
              const source = stepsData[i];
              console.log(`🔍 Calories Debug - Steps Source ${i}:`, source);
              if (source.steps && source.steps.length > 0) {
                const sourceSteps = source.steps.reduce((total, step) => {
                  const stepCount = step.value || step.steps || 0;
                  return total + stepCount;
                }, 0);
                stepsCount = sourceSteps;
                console.log(
                  `🔍 Calories Debug - Using steps from source ${i}:`,
                  stepsCount,
                );
                break;
              }
            }
          }

          // Rough estimate: 0.04 calories per step
          const estimatedCalories = Math.round(stepsCount * 0.04);
          console.log(
            '🔍 Calories Debug - Estimated calories from steps:',
            estimatedCalories,
          );

          setFitData((prev: any) => ({
            ...prev,
            calories: estimatedCalories,
            caloriesSource: 'steps_estimate',
          }));

          Alert.alert(
            'Calories Data',
            `Estimated calories burned: ${estimatedCalories}\nSource: steps_estimate (${stepsCount} steps)`,
          );
        } catch (stepsError) {
          console.log('🔍 Calories Debug - Steps data error:', stepsError);
          addDebugInfo(`Steps data error: ${stepsError}`);
          Alert.alert(
            'Calories Data',
            'Could not read calories data from Google Fit',
          );
        }
      }
    } catch (error) {
      addDebugInfo(`Error reading calories: ${error}`);
      console.log('🔍 Calories Debug - Main error:', error);
      Alert.alert('Error', `Failed to read calories: ${error}`);
    } finally {
      setIsLoading(false);
    }
  };

  const readCaloriesDataWithDifferentRanges = async () => {
    try {
      setIsLoading(true);
      addDebugInfo('Trying different date ranges for calories...');

      const now = new Date();
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      // Try different date ranges
      const ranges = [
        { name: 'Today only', start: today, end: now },
        {
          name: 'Last 24 hours',
          start: new Date(now.getTime() - 24 * 60 * 60 * 1000),
          end: now,
        },
        {
          name: 'Last 7 days',
          start: new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000),
          end: now,
        },
        {
          name: 'This week',
          start: new Date(now.getTime() - now.getDay() * 24 * 60 * 60 * 1000),
          end: now,
        },
      ];

      for (const range of ranges) {
        try {
          console.log(`🔍 Calories Debug - Trying range: ${range.name}`);
          console.log(
            `🔍 Calories Debug - Start: ${range.start.toISOString()}, End: ${range.end.toISOString()}`,
          );

          const caloriesData = await GoogleFit.getDailyCalorieSamples(
            range.start,
          );
          console.log(`🔍 Calories Debug - ${range.name} data:`, caloriesData);

          if (Array.isArray(caloriesData) && caloriesData.length > 0) {
            let totalCalories = 0;
            caloriesData.forEach((item, index) => {
              const itemCalories =
                item.calorie || item.calories || item.value || 0;
              console.log(
                `🔍 Calories Debug - ${range.name} item ${index}:`,
                item,
              );
              console.log(
                `🔍 Calories Debug - ${range.name} item ${index} calories:`,
                itemCalories,
              );
              totalCalories += itemCalories;
            });

            console.log(
              `🔍 Calories Debug - ${range.name} total:`,
              totalCalories,
            );

            if (totalCalories > 0) {
              setFitData((prev: any) => ({
                ...prev,
                calories: totalCalories,
                caloriesSource: `${range.name}_calories`,
              }));
              Alert.alert(
                'Calories Data',
                `Calories burned: ${totalCalories}\nSource: ${range.name}`,
              );
              return;
            }
          }
        } catch (error) {
          console.log(`🔍 Calories Debug - Error with ${range.name}:`, error);
        }
      }

      Alert.alert('Calories Data', 'No calories found in any date range');
    } catch (error) {
      console.log('🔍 Calories Debug - Main error:', error);
      Alert.alert('Error', `Failed to read calories: ${error}`);
    } finally {
      setIsLoading(false);
    }
  };

  const readAllCaloriesData = async () => {
    try {
      setIsLoading(true);
      addDebugInfo('Reading ALL calories data...');

      const now = new Date();
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      console.log(
        '🔍 All Calories Debug - Starting comprehensive calories read...',
      );

      // Try multiple approaches to get ALL calories
      let allCaloriesData = [];
      let totalCalories = 0;

      // Approach 1: Try different date ranges
      const dateRanges = [
        { name: 'Today', start: today, end: now },
        {
          name: 'Last 24 hours',
          start: new Date(now.getTime() - 24 * 60 * 60 * 1000),
          end: now,
        },
        {
          name: 'Last 7 days',
          start: new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000),
          end: now,
        },
        {
          name: 'Last 30 days',
          start: new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000),
          end: now,
        },
        {
          name: 'This month',
          start: new Date(now.getFullYear(), now.getMonth(), 1),
          end: now,
        },
      ];

      for (const range of dateRanges) {
        try {
          console.log(`🔍 All Calories Debug - Trying ${range.name}...`);
          const caloriesData = await GoogleFit.getDailyCalorieSamples(
            range.start,
          );
          console.log(
            `🔍 All Calories Debug - ${range.name} data:`,
            caloriesData,
          );

          if (Array.isArray(caloriesData) && caloriesData.length > 0) {
            let rangeTotal = 0;
            caloriesData.forEach((item, index) => {
              const itemCalories =
                item.calorie || item.calories || item.value || 0;
              console.log(
                `🔍 All Calories Debug - ${range.name} item ${index}:`,
                item,
              );
              console.log(
                `🔍 All Calories Debug - ${range.name} item ${index} calories:`,
                itemCalories,
              );
              rangeTotal += itemCalories;
            });

            console.log(
              `🔍 All Calories Debug - ${range.name} total:`,
              rangeTotal,
            );
            totalCalories += rangeTotal;

            allCaloriesData.push({
              range: range.name,
              data: caloriesData,
              total: rangeTotal,
            });
          }
        } catch (error) {
          console.log(
            `🔍 All Calories Debug - Error with ${range.name}:`,
            error,
          );
        }
      }

      // Approach 2: Try to get calories from activity data
      try {
        console.log('🔍 All Calories Debug - Trying activity data...');
        const activityData = await GoogleFit.getActivitySamples(today, now);
        console.log('🔍 All Calories Debug - Activity data:', activityData);

        if (Array.isArray(activityData) && activityData.length > 0) {
          let activityCalories = 0;
          activityData.forEach((activity, index) => {
            const calories = activity.calories || activity.value || 0;
            console.log(`🔍 All Calories Debug - Activity ${index}:`, activity);
            console.log(
              `🔍 All Calories Debug - Activity ${index} calories:`,
              calories,
            );
            activityCalories += calories;
          });

          console.log(
            '🔍 All Calories Debug - Activity calories total:',
            activityCalories,
          );
          totalCalories += activityCalories;

          allCaloriesData.push({
            range: 'Activity Data',
            data: activityData,
            total: activityCalories,
          });
        }
      } catch (error) {
        console.log('🔍 All Calories Debug - Activity data error:', error);
      }

      // Approach 3: Try to get calories from nutrition data
      try {
        console.log('🔍 All Calories Debug - Trying nutrition data...');
        const nutritionData = await GoogleFit.getDailyNutritionSamples(today);
        console.log('🔍 All Calories Debug - Nutrition data:', nutritionData);

        if (Array.isArray(nutritionData) && nutritionData.length > 0) {
          let nutritionCalories = 0;
          nutritionData.forEach((item, index) => {
            const calories = item.calories || item.value || 0;
            console.log(`🔍 All Calories Debug - Nutrition ${index}:`, item);
            console.log(
              `🔍 All Calories Debug - Nutrition ${index} calories:`,
              calories,
            );
            nutritionCalories += calories;
          });

          console.log(
            '🔍 All Calories Debug - Nutrition calories total:',
            nutritionCalories,
          );
          totalCalories += nutritionCalories;

          allCaloriesData.push({
            range: 'Nutrition Data',
            data: nutritionData,
            total: nutritionCalories,
          });
        }
      } catch (error) {
        console.log('🔍 All Calories Debug - Nutrition data error:', error);
      }

      console.log('🔍 All Calories Debug - Final Results:');
      console.log('🔍 All Calories Debug - All data sources:', allCaloriesData);
      console.log(
        '🔍 All Calories Debug - Total calories found:',
        totalCalories,
      );

      setFitData((prev: any) => ({
        ...prev,
        calories: totalCalories,
        caloriesSource: 'all_sources',
      }));

      // Show detailed alert with all sources
      let alertMessage = `Total Calories: ${totalCalories}\n\nSources:\n`;
      allCaloriesData.forEach(source => {
        alertMessage += `${source.range}: ${source.total}\n`;
      });

      Alert.alert('All Calories Data', alertMessage);
      addDebugInfo(`Total calories from all sources: ${totalCalories}`);
    } catch (error) {
      addDebugInfo(`Error reading all calories: ${error}`);
      console.log('🔍 All Calories Debug - Main error:', error);
      Alert.alert('Error', `Failed to read all calories: ${error}`);
    } finally {
      setIsLoading(false);
    }
  };

  const readPositiveCaloriesData = async () => {
    try {
      setIsLoading(true);
      addDebugInfo('Reading positive calories (calories consumed)...');

      const now = new Date();
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      console.log(
        '🔍 Positive Calories Debug - Looking for calories consumed...',
      );

      let totalPositiveCalories = 0;
      let allCaloriesData = [];

      // Try to get calories from nutrition data (this should be positive - calories consumed)
      try {
        console.log(
          '🔍 Positive Calories Debug - Trying nutrition data (calories consumed)...',
        );
        const nutritionData = await GoogleFit.getDailyNutritionSamples(today);
        console.log(
          '🔍 Positive Calories Debug - Nutrition data:',
          nutritionData,
        );

        if (Array.isArray(nutritionData) && nutritionData.length > 0) {
          let nutritionCalories = 0;
          nutritionData.forEach((item, index) => {
            const calories = item.calories || item.value || 0;
            console.log(
              `🔍 Positive Calories Debug - Nutrition ${index}:`,
              item,
            );
            console.log(
              `🔍 Positive Calories Debug - Nutrition ${index} calories:`,
              calories,
            );
            if (calories > 0) {
              nutritionCalories += calories;
            }
          });

          console.log(
            '🔍 Positive Calories Debug - Nutrition calories total:',
            nutritionCalories,
          );
          totalPositiveCalories += nutritionCalories;

          allCaloriesData.push({
            source: 'Nutrition (Consumed)',
            calories: nutritionCalories,
          });
        }
      } catch (error) {
        console.log(
          '🔍 Positive Calories Debug - Nutrition data error:',
          error,
        );
      }

      // Try to get calories from different date ranges, looking for positive values
      const dateRanges = [
        { name: 'Today', start: today, end: now },
        {
          name: 'Last 24 hours',
          start: new Date(now.getTime() - 24 * 60 * 60 * 1000),
          end: now,
        },
        {
          name: 'Last 7 days',
          start: new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000),
          end: now,
        },
      ];

      for (const range of dateRanges) {
        try {
          console.log(`🔍 Positive Calories Debug - Trying ${range.name}...`);
          const caloriesData = await GoogleFit.getDailyCalorieSamples({
            startDate: range.start.toISOString(),
            endDate: range.end.toISOString(),
            bucketUnit: 'DAY',
            bucketInterval: 1,
          });
          console.log(
            `🔍 Positive Calories Debug - ${range.name} data:`,
            caloriesData,
          );

          if (Array.isArray(caloriesData) && caloriesData.length > 0) {
            let positiveCalories = 0;
            let negativeCalories = 0;

            caloriesData.forEach((item, index) => {
              const itemCalories =
                item.calorie || item.calories || item.value || 0;
              console.log(
                `🔍 Positive Calories Debug - ${range.name} item ${index}:`,
                item,
              );
              console.log(
                `🔍 Positive Calories Debug - ${range.name} item ${index} calories:`,
                itemCalories,
              );

              if (itemCalories > 0) {
                positiveCalories += itemCalories;
              } else if (itemCalories < 0) {
                negativeCalories += Math.abs(itemCalories);
              }
            });

            console.log(
              `🔍 Positive Calories Debug - ${range.name} positive calories:`,
              positiveCalories,
            );
            console.log(
              `🔍 Positive Calories Debug - ${range.name} negative calories (burned):`,
              negativeCalories,
            );

            totalPositiveCalories += positiveCalories;

            allCaloriesData.push({
              source: `${range.name} (Consumed)`,
              calories: positiveCalories,
            });

            allCaloriesData.push({
              source: `${range.name} (Burned)`,
              calories: negativeCalories,
            });
          }
        } catch (error) {
          console.log(
            `🔍 Positive Calories Debug - Error with ${range.name}:`,
            error,
          );
        }
      }

      // Try to get total daily calories (this might be what Google Fit app shows)
      try {
        console.log(
          '🔍 Positive Calories Debug - Trying to get total daily calories...',
        );
        const totalDailyData = await GoogleFit.getDailyCalorieSamples(today);
        console.log(
          '🔍 Positive Calories Debug - Total daily data:',
          totalDailyData,
        );

        if (Array.isArray(totalDailyData) && totalDailyData.length > 0) {
          let consumed = 0;
          let burned = 0;

          totalDailyData.forEach((item, index) => {
            const calories = item.calorie || item.calories || item.value || 0;
            if (calories > 0) {
              consumed += calories;
            } else if (calories < 0) {
              burned += Math.abs(calories);
            }
          });

          const netCalories = consumed - burned;
          console.log(
            '🔍 Positive Calories Debug - Net calories (consumed - burned):',
            netCalories,
          );

          allCaloriesData.push({
            source: 'Net Daily Calories',
            calories: netCalories,
          });

          totalPositiveCalories = Math.max(totalPositiveCalories, netCalories);
        }
      } catch (error) {
        console.log('🔍 Positive Calories Debug - Total daily error:', error);
      }

      console.log('🔍 Positive Calories Debug - Final Results:');
      console.log(
        '🔍 Positive Calories Debug - All data sources:',
        allCaloriesData,
      );
      console.log(
        '🔍 Positive Calories Debug - Total positive calories found:',
        totalPositiveCalories,
      );

      setFitData((prev: any) => ({
        ...prev,
        calories: totalPositiveCalories,
        caloriesSource: 'positive_calories',
      }));

      // Show detailed alert with all sources
      let alertMessage = `Total Calories: ${totalPositiveCalories}\n\nBreakdown:\n`;
      allCaloriesData.forEach(source => {
        alertMessage += `${source.source}: ${source.calories}\n`;
      });

      Alert.alert('Positive Calories Data', alertMessage);
      addDebugInfo(`Total positive calories found: ${totalPositiveCalories}`);
    } catch (error) {
      addDebugInfo(`Error reading positive calories: ${error}`);
      console.log('🔍 Positive Calories Debug - Main error:', error);
      Alert.alert('Error', `Failed to read positive calories: ${error}`);
    } finally {
      setIsLoading(false);
    }
  };

  const getGoogleFitAppCalories = async () => {
    try {
      setIsLoading(true);
      addDebugInfo('Trying to get Google Fit app style calories...');

      const now = new Date();
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      console.log('🔍 App Calories Debug - Looking for app-style calories...');

      let appCalories = 0;
      let allAttempts = [];

      // Attempt 1: Try to get total daily calories (what the app shows)
      try {
        console.log(
          '🔍 App Calories Debug - Attempt 1: Total daily calories...',
        );
        const totalCalories = await GoogleFit.getDailyCalorieSamples({
          startDate: today.toISOString(),
          endDate: now.toISOString(),
          bucketUnit: 'DAY',
          bucketInterval: 1,
        });
        console.log(
          '🔍 App Calories Debug - Total daily calories:',
          totalCalories,
        );

        if (Array.isArray(totalCalories) && totalCalories.length > 0) {
          let total = 0;
          totalCalories.forEach((item, index) => {
            console.log(`🔍 App Calories Debug - Total item ${index}:`, item);
            const calories = item.calorie || item.calories || item.value || 0;
            total += calories;
          });

          console.log('🔍 App Calories Debug - Total calories sum:', total);
          appCalories = Math.max(appCalories, total);

          allAttempts.push({
            method: 'Total Daily Calories',
            calories: total,
            data: totalCalories,
          });
        }
      } catch (error) {
        console.log('🔍 App Calories Debug - Total daily error:', error);
      }

      // Attempt 2: Try to get calories from nutrition data (food logging)
      try {
        console.log('🔍 App Calories Debug - Attempt 2: Nutrition data...');
        const nutritionData = await GoogleFit.getDailyNutritionSamples(today);
        console.log('🔍 App Calories Debug - Nutrition data:', nutritionData);

        if (Array.isArray(nutritionData) && nutritionData.length > 0) {
          let nutritionTotal = 0;
          nutritionData.forEach((item, index) => {
            console.log(
              `🔍 App Calories Debug - Nutrition item ${index}:`,
              item,
            );
            const calories = item.calories || item.calorie || item.value || 0;
            nutritionTotal += calories;
          });

          console.log(
            '🔍 App Calories Debug - Nutrition total:',
            nutritionTotal,
          );
          appCalories = Math.max(appCalories, nutritionTotal);

          allAttempts.push({
            method: 'Nutrition Data',
            calories: nutritionTotal,
            data: nutritionData,
          });
        }
      } catch (error) {
        console.log('🔍 App Calories Debug - Nutrition error:', error);
      }

      // Attempt 3: Try different time periods
      const timePeriods = [
        { name: 'Today', start: today, end: now },
        {
          name: 'Yesterday',
          start: new Date(today.getTime() - 24 * 60 * 60 * 1000),
          end: today,
        },
        {
          name: 'Last 7 days',
          start: new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000),
          end: now,
        },
        {
          name: 'This week',
          start: new Date(now.getTime() - now.getDay() * 24 * 60 * 60 * 1000),
          end: now,
        },
      ];

      for (const period of timePeriods) {
        try {
          console.log(`🔍 App Calories Debug - Attempt 3: ${period.name}...`);
          const periodCalories = await GoogleFit.getDailyCalorieSamples({
            startDate: period.start.toISOString(),
            endDate: period.end.toISOString(),
            bucketUnit: 'DAY',
            bucketInterval: 1,
          });
          console.log(
            `🔍 App Calories Debug - ${period.name} calories:`,
            periodCalories,
          );

          if (Array.isArray(periodCalories) && periodCalories.length > 0) {
            let periodTotal = 0;
            let positiveTotal = 0;
            let negativeTotal = 0;

            periodCalories.forEach((item, index) => {
              console.log(
                `🔍 App Calories Debug - ${period.name} item ${index}:`,
                item,
              );
              const calories = item.calorie || item.calories || item.value || 0;

              periodTotal += calories;
              if (calories > 0) {
                positiveTotal += calories;
              } else if (calories < 0) {
                negativeTotal += Math.abs(calories);
              }
            });

            console.log(`🔍 App Calories Debug - ${period.name} summary:`, {
              total: periodTotal,
              positive: positiveTotal,
              negative: negativeTotal,
            });

            // Use the positive calories (consumed) as this is likely what the app shows
            appCalories = Math.max(appCalories, positiveTotal);

            allAttempts.push({
              method: `${period.name} (Positive)`,
              calories: positiveTotal,
              data: periodCalories,
            });
          }
        } catch (error) {
          console.log(`🔍 App Calories Debug - ${period.name} error:`, error);
        }
      }

      // Attempt 4: Try to estimate from steps (if no significant calories found)
      if (appCalories < 100) {
        try {
          console.log(
            '🔍 App Calories Debug - Attempt 4: Estimating from steps...',
          );
          const stepsData = await GoogleFit.getDailySteps(today, now);
          console.log('🔍 App Calories Debug - Steps data:', stepsData);

          let stepsCount = 0;
          if (Array.isArray(stepsData)) {
            for (let i = 0; i < stepsData.length; i++) {
              const source = stepsData[i];
              if (source.steps && source.steps.length > 0) {
                const sourceSteps = source.steps.reduce((total, step) => {
                  return total + (step.value || step.steps || 0);
                }, 0);
                stepsCount = sourceSteps;
                break;
              }
            }
          }

          // Estimate: 0.04 calories per step
          const estimatedCalories = Math.round(stepsCount * 0.04);
          console.log(
            '🔍 App Calories Debug - Estimated calories from steps:',
            estimatedCalories,
          );

          if (estimatedCalories > appCalories) {
            appCalories = estimatedCalories;
            allAttempts.push({
              method: 'Steps Estimate',
              calories: estimatedCalories,
              data: stepsData,
            });
          }
        } catch (error) {
          console.log('🔍 App Calories Debug - Steps estimation error:', error);
        }
      }

      console.log('🔍 App Calories Debug - Final Results:');
      console.log('🔍 App Calories Debug - All attempts:', allAttempts);
      console.log('🔍 App Calories Debug - Best calories found:', appCalories);

      setFitData((prev: any) => ({
        ...prev,
        calories: appCalories,
        caloriesSource: 'google_fit_app_style',
      }));

      // Show detailed alert
      let alertMessage = `Google Fit App Calories: ${appCalories}\n\nAttempts:\n`;
      allAttempts.forEach(attempt => {
        alertMessage += `${attempt.method}: ${attempt.calories}\n`;
      });

      Alert.alert('Google Fit App Calories', alertMessage);
      addDebugInfo(`App-style calories found: ${appCalories}`);
    } catch (error) {
      addDebugInfo(`Error getting app calories: ${error}`);
      console.log('🔍 App Calories Debug - Main error:', error);
      Alert.alert('Error', `Failed to get app calories: ${error}`);
    } finally {
      setIsLoading(false);
    }
  };

  const getWeeklyCalories = async () => {
    try {
      setIsLoading(true);
      addDebugInfo('Getting weekly calories...');

      const now = new Date();
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      // Simple week calculation
      const startOfWeek = new Date(today);
      const dayOfWeek = today.getDay();
      const daysToMonday = dayOfWeek === 0 ? 6 : dayOfWeek - 1;
      startOfWeek.setDate(today.getDate() - daysToMonday);
      startOfWeek.setHours(0, 0, 0, 0);

      console.log('🔍 Weekly Calories Debug - Getting weekly calories...');
      console.log(
        '🔍 Weekly Calories Debug - Start of week:',
        startOfWeek.toISOString(),
      );
      console.log('🔍 Weekly Calories Debug - End of week:', now.toISOString());

      let weeklyCalories = 0;
      let allWeeklyData = [];

      // Get calories for the week
      try {
        console.log('🔍 Weekly Calories Debug - Getting week calories...');
        const weekCalories = await GoogleFit.getDailyCalorieSamples({
          startDate: startOfWeek.toISOString(),
          endDate: now.toISOString(),
          bucketUnit: 'DAY',
          bucketInterval: 1,
        });
        console.log('🔍 Weekly Calories Debug - Week calories:', weekCalories);

        if (Array.isArray(weekCalories) && weekCalories.length > 0) {
          let weekTotal = 0;
          let weekPositive = 0;
          let weekNegative = 0;

          weekCalories.forEach((item, index) => {
            console.log(`🔍 Weekly Calories Debug - Week item ${index}:`, item);
            const calories = item.calorie || item.calories || item.value || 0;

            weekTotal += calories;
            if (calories > 0) {
              weekPositive += calories;
            } else if (calories < 0) {
              weekNegative += Math.abs(calories);
            }
          });

          console.log('🔍 Weekly Calories Debug - Week summary:', {
            total: weekTotal,
            positive: weekPositive,
            negative: weekNegative,
          });

          weeklyCalories = weekPositive;

          allWeeklyData.push({
            period: 'Current Week',
            total: weekTotal,
            positive: weekPositive,
            negative: weekNegative,
          });
        }
      } catch (error) {
        console.log('🔍 Weekly Calories Debug - Week calories error:', error);
      }

      // Try nutrition data
      try {
        console.log('🔍 Weekly Calories Debug - Getting week nutrition...');
        const weekNutrition = await GoogleFit.getDailyNutritionSamples(
          startOfWeek,
        );
        console.log(
          '🔍 Weekly Calories Debug - Week nutrition:',
          weekNutrition,
        );

        if (Array.isArray(weekNutrition) && weekNutrition.length > 0) {
          let nutritionTotal = 0;
          weekNutrition.forEach((item, index) => {
            console.log(
              `🔍 Weekly Calories Debug - Nutrition item ${index}:`,
              item,
            );
            const calories = item.calories || item.calorie || item.value || 0;
            nutritionTotal += calories;
          });

          console.log(
            '🔍 Weekly Calories Debug - Week nutrition total:',
            nutritionTotal,
          );

          if (nutritionTotal > weeklyCalories) {
            weeklyCalories = nutritionTotal;
          }

          allWeeklyData.push({
            period: 'Week Nutrition',
            total: nutritionTotal,
            positive: nutritionTotal,
            negative: 0,
          });
        }
      } catch (error) {
        console.log('🔍 Weekly Calories Debug - Week nutrition error:', error);
      }

      console.log('🔍 Weekly Calories Debug - Final Results:');
      console.log('🔍 Weekly Calories Debug - All weekly data:', allWeeklyData);
      console.log(
        '🔍 Weekly Calories Debug - Best weekly calories:',
        weeklyCalories,
      );

      setFitData((prev: any) => ({
        ...prev,
        calories: weeklyCalories,
        caloriesSource: 'weekly_calories',
      }));

      // Show detailed alert
      let alertMessage = `Weekly Calories: ${weeklyCalories}\n\nBreakdown:\n`;
      allWeeklyData.forEach(data => {
        alertMessage += `${data.period}:\n`;
        alertMessage += `  Total: ${data.total}\n`;
        alertMessage += `  Consumed: ${data.positive}\n`;
        alertMessage += `  Burned: ${data.negative}\n\n`;
      });

      Alert.alert('Weekly Calories', alertMessage);
      addDebugInfo(`Weekly calories found: ${weeklyCalories}`);
    } catch (error) {
      addDebugInfo(`Error getting weekly calories: ${error}`);
      console.log('🔍 Weekly Calories Debug - Main error:', error);
      Alert.alert('Error', `Failed to get weekly calories: ${error}`);
    } finally {
      setIsLoading(false);
    }
  };

  const getDailyCalories = async () => {
    try {
      setIsLoading(true);
      addDebugInfo('Getting daily calories...');

      // Simple date calculation - today
      const now = new Date();
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      const endOfToday = new Date();
      endOfToday.setHours(23, 59, 59, 999);

      console.log('🔍 Daily Calories Debug - Getting daily calories...');
      console.log(
        '🔍 Daily Calories Debug - Today start:',
        today.toISOString(),
      );
      console.log(
        '🔍 Daily Calories Debug - Today end:',
        endOfToday.toISOString(),
      );

      let dailyCalories = 0;
      let allDailyData = [];

      // Get calories for today
      try {
        console.log('🔍 Daily Calories Debug - Getting today calories...');
        const todayCalories = await GoogleFit.getDailyCalorieSamples({
          startDate: today.toISOString(),
          endDate: endOfToday.toISOString(),
          bucketUnit: 'DAY',
          bucketInterval: 1,
        });
        console.log('🔍 Daily Calories Debug - Today calories:', todayCalories);

        if (Array.isArray(todayCalories) && todayCalories.length > 0) {
          let dayTotal = 0;
          let dayPositive = 0;
          let dayNegative = 0;

          todayCalories.forEach((item, index) => {
            console.log(`🔍 Daily Calories Debug - Today item ${index}:`, item);
            const calories = item.calorie || item.calories || item.value || 0;

            dayTotal += calories;
            if (calories > 0) {
              dayPositive += calories;
            } else if (calories < 0) {
              dayNegative += Math.abs(calories);
            }
          });

          console.log('🔍 Daily Calories Debug - Today summary:', {
            total: dayTotal,
            positive: dayPositive,
            negative: dayNegative,
          });

          dailyCalories = dayPositive;

          allDailyData.push({
            period: 'Today',
            total: dayTotal,
            positive: dayPositive,
            negative: dayNegative,
          });
        }
      } catch (error) {
        console.log('🔍 Daily Calories Debug - Today calories error:', error);
      }

      // Try nutrition data
      try {
        console.log('🔍 Daily Calories Debug - Getting today nutrition...');
        const todayNutrition = await GoogleFit.getDailyNutritionSamples(today);
        console.log(
          '🔍 Daily Calories Debug - Today nutrition:',
          todayNutrition,
        );

        if (Array.isArray(todayNutrition) && todayNutrition.length > 0) {
          let nutritionTotal = 0;
          todayNutrition.forEach((item, index) => {
            console.log(
              `🔍 Daily Calories Debug - Nutrition item ${index}:`,
              item,
            );
            const calories = item.calories || item.calorie || item.value || 0;
            nutritionTotal += calories;
          });

          console.log(
            '🔍 Daily Calories Debug - Today nutrition total:',
            nutritionTotal,
          );

          if (nutritionTotal > dailyCalories) {
            dailyCalories = nutritionTotal;
          }

          allDailyData.push({
            period: 'Today Nutrition',
            total: nutritionTotal,
            positive: nutritionTotal,
            negative: 0,
          });
        }
      } catch (error) {
        console.log('🔍 Daily Calories Debug - Today nutrition error:', error);
      }

      console.log('🔍 Daily Calories Debug - Final Results:');
      console.log('🔍 Daily Calories Debug - All daily data:', allDailyData);
      console.log(
        '🔍 Daily Calories Debug - Best daily calories:',
        dailyCalories,
      );

      setFitData((prev: any) => ({
        ...prev,
        calories: dailyCalories,
        caloriesSource: 'daily_calories',
      }));

      // Show detailed alert
      let alertMessage = `Daily Calories: ${dailyCalories}\n\nBreakdown:\n`;
      allDailyData.forEach(data => {
        alertMessage += `${data.period}:\n`;
        alertMessage += `  Total: ${data.total}\n`;
        alertMessage += `  Consumed: ${data.positive}\n`;
        alertMessage += `  Burned: ${data.negative}\n\n`;
      });

      Alert.alert('Daily Calories', alertMessage);
      addDebugInfo(`Daily calories found: ${dailyCalories}`);
    } catch (error) {
      addDebugInfo(`Error getting daily calories: ${error}`);
      console.log('🔍 Daily Calories Debug - Main error:', error);
      Alert.alert('Error', `Failed to get daily calories: ${error}`);
    } finally {
      setIsLoading(false);
    }
  };

  const getCaloriesWithBMR = async () => {
    try {
      setIsLoading(true);
      addDebugInfo('Getting calories WITH BMR (total calories)...');

      // Set up date range for August 7, 2025
      const targetDate = new Date('2025-08-07T00:00:00.000Z');
      const startOfDay = new Date(targetDate);
      startOfDay.setHours(0, 0, 0, 0);

      const endOfDay = new Date(targetDate);
      endOfDay.setHours(23, 59, 59, 999);

      console.log('🔍 BMR Debug - Target date:', targetDate.toISOString());
      console.log('🔍 BMR Debug - Start of day:', startOfDay.toISOString());
      console.log('🔍 BMR Debug - End of day:', endOfDay.toISOString());

      let totalCalories = 0;
      let allResults = [];

      // Method 1: Try getDailyCalorieSamples WITH basalCalculation: true
      try {
        console.log(
          '🔍 BMR Debug - Method 1: getDailyCalorieSamples with BMR...',
        );
        const caloriesWithBMR = await GoogleFit.getDailyCalorieSamples({
          startDate: startOfDay.toISOString(),
          endDate: endOfDay.toISOString(),
          basalCalculation: true, // This should include BMR
        });
        console.log(
          '🔍 BMR Debug - Method 1 result (with BMR):',
          caloriesWithBMR,
        );

        if (Array.isArray(caloriesWithBMR) && caloriesWithBMR.length > 0) {
          let totalWithBMR = 0;
          caloriesWithBMR.forEach((item, index) => {
            console.log(`🔍 BMR Debug - Item ${index} (with BMR):`, item);
            const calories =
              item.calorie || item.calories || item.value || item.total || 0;
            console.log(
              `🔍 BMR Debug - Item ${index} calories (with BMR):`,
              calories,
            );
            totalWithBMR += calories;
          });

          console.log(
            '🔍 BMR Debug - Method 1 total (with BMR):',
            totalWithBMR,
          );
          totalCalories = Math.max(totalCalories, totalWithBMR);

          allResults.push({
            method: 'getDailyCalorieSamples (WITH BMR)',
            calories: totalWithBMR,
            data: caloriesWithBMR,
          });
        }
      } catch (error) {
        console.log('🔍 BMR Debug - Method 1 error:', error);
      }

      // Method 2: Try getDailyCalorieSamples WITHOUT basalCalculation (default)
      try {
        console.log(
          '🔍 BMR Debug - Method 2: getDailyCalorieSamples without BMR...',
        );
        const caloriesWithoutBMR = await GoogleFit.getDailyCalorieSamples({
          startDate: startOfDay.toISOString(),
          endDate: endOfDay.toISOString(),
          basalCalculation: false, // This should exclude BMR
        });
        console.log(
          '🔍 BMR Debug - Method 2 result (without BMR):',
          caloriesWithoutBMR,
        );

        if (
          Array.isArray(caloriesWithoutBMR) &&
          caloriesWithoutBMR.length > 0
        ) {
          let totalWithoutBMR = 0;
          caloriesWithoutBMR.forEach((item, index) => {
            console.log(`🔍 BMR Debug - Item ${index} (without BMR):`, item);
            const calories =
              item.calorie || item.calories || item.value || item.total || 0;
            console.log(
              `🔍 BMR Debug - Item ${index} calories (without BMR):`,
              calories,
            );
            totalWithoutBMR += calories;
          });

          console.log(
            '🔍 BMR Debug - Method 2 total (without BMR):',
            totalWithoutBMR,
          );

          allResults.push({
            method: 'getDailyCalorieSamples (WITHOUT BMR)',
            calories: totalWithoutBMR,
            data: caloriesWithoutBMR,
          });
        }
      } catch (error) {
        console.log('🔍 BMR Debug - Method 2 error:', error);
      }

      // Method 3: Try getDailyCalorieSamples without specifying basalCalculation
      try {
        console.log(
          '🔍 BMR Debug - Method 3: getDailyCalorieSamples (default)...',
        );
        const caloriesDefault = await GoogleFit.getDailyCalorieSamples({
          startDate: startOfDay.toISOString(),
          endDate: endOfDay.toISOString(),
        });
        console.log(
          '🔍 BMR Debug - Method 3 result (default):',
          caloriesDefault,
        );

        if (Array.isArray(caloriesDefault) && caloriesDefault.length > 0) {
          let totalDefault = 0;
          caloriesDefault.forEach((item, index) => {
            console.log(`🔍 BMR Debug - Item ${index} (default):`, item);
            const calories =
              item.calorie || item.calories || item.value || item.total || 0;
            console.log(
              `🔍 BMR Debug - Item ${index} calories (default):`,
              calories,
            );
            totalDefault += calories;
          });

          console.log('🔍 BMR Debug - Method 3 total (default):', totalDefault);
          totalCalories = Math.max(totalCalories, totalDefault);

          allResults.push({
            method: 'getDailyCalorieSamples (DEFAULT)',
            calories: totalDefault,
            data: caloriesDefault,
          });
        }
      } catch (error) {
        console.log('🔍 BMR Debug - Method 3 error:', error);
      }

      // Method 4: Try to get BMR separately and add it
      try {
        console.log('🔍 BMR Debug - Method 4: Estimating BMR...');
        // Rough BMR estimation (this varies by person, age, weight, etc.)
        // For an average person, BMR is roughly 1500-2000 calories per day
        const estimatedBMR = 1800; // This is just an estimate

        // Get activity calories (without BMR)
        const activityCalories = await GoogleFit.getDailyCalorieSamples({
          startDate: startOfDay.toISOString(),
          endDate: endOfDay.toISOString(),
          basalCalculation: false,
        });

        let activityTotal = 0;
        if (Array.isArray(activityCalories) && activityCalories.length > 0) {
          activityCalories.forEach((item, index) => {
            const calories =
              item.calorie || item.calories || item.value || item.total || 0;
            activityTotal += calories;
          });
        }

        const totalWithEstimatedBMR = activityTotal + estimatedBMR;
        console.log('🔍 BMR Debug - Activity calories:', activityTotal);
        console.log('🔍 BMR Debug - Estimated BMR:', estimatedBMR);
        console.log(
          '🔍 BMR Debug - Total with estimated BMR:',
          totalWithEstimatedBMR,
        );

        allResults.push({
          method: 'Activity + Estimated BMR',
          calories: totalWithEstimatedBMR,
          activity: activityTotal,
          bmr: estimatedBMR,
        });
      } catch (error) {
        console.log('🔍 BMR Debug - Method 4 error:', error);
      }

      console.log('🔍 BMR Debug - Final Results:');
      console.log('🔍 BMR Debug - All methods:', allResults);
      console.log('🔍 BMR Debug - Best total calories found:', totalCalories);

      setFitData((prev: any) => ({
        ...prev,
        calories: totalCalories,
        caloriesSource: 'calories_with_bmr',
      }));

      // Show detailed alert
      let alertMessage = `August 7th, 2025 Calories (with BMR): ${totalCalories}\n\nMethods tried:\n`;
      allResults.forEach(result => {
        if (result.bmr) {
          alertMessage += `${result.method}:\n`;
          alertMessage += `  Activity: ${result.activity} cal\n`;
          alertMessage += `  BMR: ${result.bmr} cal\n`;
          alertMessage += `  Total: ${result.calories} cal\n\n`;
        } else {
          alertMessage += `${result.method}: ${result.calories} cal\n`;
        }
      });

      Alert.alert('Calories WITH BMR', alertMessage);
      addDebugInfo(`Calories with BMR found: ${totalCalories} for Aug 7, 2025`);
    } catch (error) {
      addDebugInfo(`Error getting calories with BMR: ${error}`);
      console.log('🔍 BMR Debug - Main error:', error);
      Alert.alert('Error', `Failed to get calories with BMR: ${error}`);
    } finally {
      setIsLoading(false);
    }
  };

  const getAugust7Calories = async () => {
    try {
      setIsLoading(true);
      addDebugInfo('Getting August 7th, 2025 calories...');

      // Set up date range for August 7, 2025 (Thursday)
      const targetDate = new Date('2025-08-07T00:00:00.000Z');
      const startOfDay = new Date(targetDate);
      startOfDay.setHours(0, 0, 0, 0);

      const endOfDay = new Date(targetDate);
      endOfDay.setHours(23, 59, 59, 999);

      console.log('🔍 August 7 Debug - Target date:', targetDate.toISOString());
      console.log(
        '🔍 August 7 Debug - Start of day:',
        startOfDay.toISOString(),
      );
      console.log('🔍 August 7 Debug - End of day:', endOfDay.toISOString());

      let august7Calories = 0;
      let allMethods = [];

      // Method 1: Try getDailyCalorieSamples
      try {
        console.log('🔍 August 7 Debug - Method 1: getDailyCalorieSamples...');
        const caloriesData = await GoogleFit.getDailyCalorieSamples({
          startDate: startOfDay.toISOString(),
          endDate: endOfDay.toISOString(),
        });
        console.log('🔍 August 7 Debug - Method 1 result:', caloriesData);

        if (Array.isArray(caloriesData) && caloriesData.length > 0) {
          let totalCalories = 0;
          caloriesData.forEach((item, index) => {
            console.log(`🔍 August 7 Debug - Item ${index}:`, item);
            // Try different possible calorie fields
            const calories =
              item.calorie || item.calories || item.value || item.total || 0;
            console.log(
              `🔍 August 7 Debug - Item ${index} calories:`,
              calories,
            );
            totalCalories += calories;
          });

          console.log('🔍 August 7 Debug - Method 1 total:', totalCalories);
          august7Calories = Math.max(august7Calories, totalCalories);

          allMethods.push({
            method: 'getDailyCalorieSamples',
            calories: totalCalories,
            data: caloriesData,
          });
        }
      } catch (error) {
        console.log('🔍 August 7 Debug - Method 1 error:', error);
      }

      // Method 2: Try getActivitySamples
      try {
        console.log('🔍 August 7 Debug - Method 2: getActivitySamples...');
        const activityData = await GoogleFit.getActivitySamples({
          startDate: startOfDay.toISOString(),
          endDate: endOfDay.toISOString(),
        });
        console.log('🔍 August 7 Debug - Method 2 result:', activityData);

        if (Array.isArray(activityData) && activityData.length > 0) {
          let totalCalories = 0;
          activityData.forEach((item, index) => {
            console.log(`🔍 August 7 Debug - Activity ${index}:`, item);
            const calories = item.calories || item.calorie || item.value || 0;
            console.log(
              `🔍 August 7 Debug - Activity ${index} calories:`,
              calories,
            );
            totalCalories += calories;
          });

          console.log('🔍 August 7 Debug - Method 2 total:', totalCalories);
          august7Calories = Math.max(august7Calories, totalCalories);

          allMethods.push({
            method: 'getActivitySamples',
            calories: totalCalories,
            data: activityData,
          });
        }
      } catch (error) {
        console.log('🔍 August 7 Debug - Method 2 error:', error);
      }

      // Method 3: Try getDailyNutritionSamples
      try {
        console.log(
          '🔍 August 7 Debug - Method 3: getDailyNutritionSamples...',
        );
        const nutritionData = await GoogleFit.getDailyNutritionSamples({
          startDate: startOfDay.toISOString(),
          endDate: endOfDay.toISOString(),
        });
        console.log('🔍 August 7 Debug - Method 3 result:', nutritionData);

        if (Array.isArray(nutritionData) && nutritionData.length > 0) {
          let totalCalories = 0;
          nutritionData.forEach((item, index) => {
            console.log(`🔍 August 7 Debug - Nutrition ${index}:`, item);
            const calories = item.calories || item.calorie || item.value || 0;
            console.log(
              `🔍 August 7 Debug - Nutrition ${index} calories:`,
              calories,
            );
            totalCalories += calories;
          });

          console.log('🔍 August 7 Debug - Method 3 total:', totalCalories);
          august7Calories = Math.max(august7Calories, totalCalories);

          allMethods.push({
            method: 'getDailyNutritionSamples',
            calories: totalCalories,
            data: nutritionData,
          });
        }
      } catch (error) {
        console.log('🔍 August 7 Debug - Method 3 error:', error);
      }

      console.log('🔍 August 7 Debug - Final Results:');
      console.log('🔍 August 7 Debug - All methods:', allMethods);
      console.log('🔍 August 7 Debug - Best calories found:', august7Calories);

      setFitData((prev: any) => ({
        ...prev,
        calories: august7Calories,
        caloriesSource: 'august_7_calories',
      }));

      // Show detailed alert
      let alertMessage = `August 7th, 2025 Calories: ${august7Calories}\n\nMethods tried:\n`;
      allMethods.forEach(method => {
        alertMessage += `${method.method}: ${method.calories} calories\n`;
      });

      Alert.alert('August 7th Calories', alertMessage);
      addDebugInfo(`August 7th calories found: ${august7Calories}`);
    } catch (error) {
      addDebugInfo(`Error getting August 7th calories: ${error}`);
      console.log('🔍 August 7 Debug - Main error:', error);
      Alert.alert('Error', `Failed to get August 7th calories: ${error}`);
    } finally {
      setIsLoading(false);
    }
  };

  const getDailyCaloriesStatic = async () => {
    try {
      setIsLoading(true);
      addDebugInfo('Getting daily calories with static date...');

      // Simple static date
      const staticDate = new Date('2025-08-07T00:00:00.000Z');
      const startOfDay = new Date(staticDate);
      startOfDay.setHours(0, 0, 0, 0);

      const endOfDay = new Date(staticDate);
      endOfDay.setHours(23, 59, 59, 999);

      console.log(
        '🔍 Static Debug - Using static date:',
        staticDate.toISOString(),
      );
      console.log('🔍 Static Debug - Start of day:', startOfDay.toISOString());
      console.log('🔍 Static Debug - End of day:', endOfDay.toISOString());

      let dailyCalories = 0;
      let allDailyData = [];

      // Get calories for the static date
      try {
        console.log('🔍 Static Debug - Getting calories for static date...');
        const staticCalories = await GoogleFit.getDailyCalorieSamples({
          startDate: startOfDay.toISOString(),
          endDate: endOfDay.toISOString(),
          bucketUnit: 'DAY',
          bucketInterval: 1,
        });
        console.log('🔍 Static Debug - Static calories:', staticCalories);

        if (Array.isArray(staticCalories) && staticCalories.length > 0) {
          let dayTotal = 0;
          let dayPositive = 0;
          let dayNegative = 0;

          staticCalories.forEach((item, index) => {
            console.log(`🔍 Static Debug - Static item ${index}:`, item);
            const calories = item.calorie || item.calories || item.value || 0;

            dayTotal += calories;
            if (calories > 0) {
              dayPositive += calories;
            } else if (calories < 0) {
              dayNegative += Math.abs(calories);
            }
          });

          console.log('🔍 Static Debug - Static summary:', {
            total: dayTotal,
            positive: dayPositive,
            negative: dayNegative,
          });

          dailyCalories = dayPositive;

          allDailyData.push({
            period: 'Static Date (Aug 7, 2025)',
            total: dayTotal,
            positive: dayPositive,
            negative: dayNegative,
          });
        }
      } catch (error) {
        console.log('🔍 Static Debug - Static calories error:', error);
      }

      // Try nutrition data
      try {
        console.log('🔍 Static Debug - Getting nutrition for static date...');
        const staticNutrition = await GoogleFit.getDailyNutritionSamples(
          startOfDay,
        );
        console.log('🔍 Static Debug - Static nutrition:', staticNutrition);

        if (Array.isArray(staticNutrition) && staticNutrition.length > 0) {
          let nutritionTotal = 0;
          staticNutrition.forEach((item, index) => {
            console.log(`🔍 Static Debug - Nutrition item ${index}:`, item);
            const calories = item.calories || item.calorie || item.value || 0;
            nutritionTotal += calories;
          });

          console.log(
            '🔍 Static Debug - Static nutrition total:',
            nutritionTotal,
          );

          if (nutritionTotal > dailyCalories) {
            dailyCalories = nutritionTotal;
          }

          allDailyData.push({
            period: 'Static Nutrition',
            total: nutritionTotal,
            positive: nutritionTotal,
            negative: 0,
          });
        }
      } catch (error) {
        console.log('🔍 Static Debug - Static nutrition error:', error);
      }

      console.log('🔍 Static Debug - Final Results:');
      console.log('🔍 Static Debug - All static data:', allDailyData);
      console.log('🔍 Static Debug - Best static calories:', dailyCalories);

      setFitData((prev: any) => ({
        ...prev,
        calories: dailyCalories,
        caloriesSource: 'static_daily_calories',
      }));

      // Show detailed alert
      let alertMessage = `Static Daily Calories: ${dailyCalories}\n\nDate: August 7, 2025\n\nBreakdown:\n`;
      allDailyData.forEach(data => {
        alertMessage += `${data.period}:\n`;
        alertMessage += `  Total: ${data.total}\n`;
        alertMessage += `  Consumed: ${data.positive}\n`;
        alertMessage += `  Burned: ${data.negative}\n\n`;
      });

      Alert.alert('Static Daily Calories', alertMessage);
      addDebugInfo(
        `Static daily calories found: ${dailyCalories} for Aug 7, 2025`,
      );
    } catch (error) {
      addDebugInfo(`Error getting static daily calories: ${error}`);
      console.log('🔍 Static Debug - Main error:', error);
      Alert.alert('Error', `Failed to get static daily calories: ${error}`);
    } finally {
      setIsLoading(false);
    }
  };

  const examineCalorieSamplesInDetail = async () => {
    try {
      setIsLoading(true);
      addDebugInfo('Examining Daily Calorie Samples in detail...');

      const now = new Date();
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      console.log('🔍 Calorie Detail Debug - Examining calorie samples...');

      // Get the daily calorie samples
      const calorieSamples = await GoogleFit.getDailyCalorieSamples({
        startDate: today.toISOString(),
        endDate: now.toISOString(),
        bucketUnit: 'DAY',
        bucketInterval: 1,
      });
      console.log(
        '🔍 Calorie Detail Debug - Raw calorie samples:',
        calorieSamples,
      );

      if (Array.isArray(calorieSamples) && calorieSamples.length > 0) {
        console.log(
          '🔍 Calorie Detail Debug - Found',
          calorieSamples.length,
          'calorie samples',
        );

        calorieSamples.forEach((sample, index) => {
          console.log(`🔍 Calorie Detail Debug - Sample ${index}:`, sample);
          console.log(
            `🔍 Calorie Detail Debug - Sample ${index} type:`,
            typeof sample,
          );
          console.log(
            `🔍 Calorie Detail Debug - Sample ${index} keys:`,
            Object.keys(sample),
          );

          // Examine every property of the sample
          Object.keys(sample).forEach(key => {
            const value = sample[key];
            console.log(
              `🔍 Calorie Detail Debug - Sample ${index} ${key}:`,
              value,
              `(type: ${typeof value})`,
            );

            // If it's a number and looks like calories
            if (
              typeof value === 'number' &&
              (key.includes('calorie') ||
                key.includes('value') ||
                key.includes('total'))
            ) {
              console.log(
                `🔍 Calorie Detail Debug - Found potential calorie value: ${key} = ${value}`,
              );
            }
          });
        });

        // Try to extract the total calories
        let totalCalories = 0;
        let positiveCalories = 0;
        let negativeCalories = 0;

        calorieSamples.forEach((sample, index) => {
          // Look for calorie values in different properties
          const calorieValue =
            sample.calorie ||
            sample.calories ||
            sample.value ||
            sample.total ||
            0;
          console.log(
            `🔍 Calorie Detail Debug - Sample ${index} calorie value:`,
            calorieValue,
          );

          totalCalories += calorieValue;
          if (calorieValue > 0) {
            positiveCalories += calorieValue;
          } else if (calorieValue < 0) {
            negativeCalories += Math.abs(calorieValue);
          }
        });

        console.log('🔍 Calorie Detail Debug - Summary:');
        console.log('🔍 Calorie Detail Debug - Total calories:', totalCalories);
        console.log(
          '🔍 Calorie Detail Debug - Positive calories (consumed):',
          positiveCalories,
        );
        console.log(
          '🔍 Calorie Detail Debug - Negative calories (burned):',
          negativeCalories,
        );

        // Also try to get calories from different time periods
        const timePeriods = [
          { name: 'Today', start: today },
          {
            name: 'Yesterday',
            start: new Date(today.getTime() - 24 * 60 * 60 * 1000),
          },
          {
            name: 'Last 7 days',
            start: new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000),
          },
        ];

        for (const period of timePeriods) {
          try {
            console.log(`🔍 Calorie Detail Debug - Trying ${period.name}...`);
            const periodCalories = await GoogleFit.getDailyCalorieSamples({
              startDate: period.start.toISOString(),
              endDate: now.toISOString(),
              bucketUnit: 'DAY',
              bucketInterval: 1,
            });
            console.log(
              `🔍 Calorie Detail Debug - ${period.name} calories:`,
              periodCalories,
            );

            if (Array.isArray(periodCalories) && periodCalories.length > 0) {
              let periodTotal = 0;
              periodCalories.forEach((item, index) => {
                const calories =
                  item.calorie || item.calories || item.value || 0;
                console.log(
                  `🔍 Calorie Detail Debug - ${period.name} item ${index}:`,
                  item,
                );
                console.log(
                  `🔍 Calorie Detail Debug - ${period.name} item ${index} calories:`,
                  calories,
                );
                periodTotal += calories;
              });

              console.log(
                `🔍 Calorie Detail Debug - ${period.name} total:`,
                periodTotal,
              );

              if (periodTotal > 0) {
                totalCalories = Math.max(totalCalories, periodTotal);
              }
            }
          } catch (error) {
            console.log(
              `🔍 Calorie Detail Debug - Error with ${period.name}:`,
              error,
            );
          }
        }

        setFitData((prev: any) => ({
          ...prev,
          calories: totalCalories,
          caloriesSource: 'detailed_calorie_samples',
        }));

        Alert.alert(
          'Calorie Samples Detail',
          `Total Calories: ${totalCalories}\n` +
            `Positive (Consumed): ${positiveCalories}\n` +
            `Negative (Burned): ${negativeCalories}\n\n` +
            `Found ${calorieSamples.length} calorie samples`,
        );

        addDebugInfo(
          `Detailed calorie analysis: ${totalCalories} total, ${positiveCalories} consumed, ${negativeCalories} burned`,
        );
      } else {
        console.log('🔍 Calorie Detail Debug - No calorie samples found');
        Alert.alert(
          'Calorie Samples Detail',
          'No calorie samples found for today',
        );
      }
    } catch (error) {
      addDebugInfo(`Error examining calorie samples: ${error}`);
      console.log('🔍 Calorie Detail Debug - Error:', error);
      Alert.alert('Error', `Failed to examine calorie samples: ${error}`);
    } finally {
      setIsLoading(false);
    }
  };

  const disconnectGoogleFit = async () => {
    try {
      addDebugInfo('Disconnecting Google Fit...');
      await GoogleFit.disconnect();
      setIsAuthorized(false);
      setFitData(null);
      addDebugInfo('Google Fit disconnected');
      Alert.alert('Disconnected', 'Google Fit has been disconnected.');
    } catch (error) {
      addDebugInfo(`Error disconnecting: ${error}`);
      Alert.alert('Error', `Failed to disconnect: ${error}`);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={onBack}>
          <Text style={styles.backButtonText}>← Back to Main</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Google Fit Integration</Text>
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
          <Text style={styles.sectionTitle}>Actions</Text>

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
                onPress={readStepsData}
                disabled={isLoading}
              >
                <Text style={styles.actionButtonText}>
                  {isLoading ? 'Reading...' : 'Read Steps Data'}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.actionButton}
                onPress={readStepsDataToday}
                disabled={isLoading}
              >
                <Text style={styles.actionButtonText}>
                  {isLoading ? 'Reading...' : "Read Today's Steps Data"}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.actionButton}
                onPress={readHeartRateData}
                disabled={isLoading}
              >
                <Text style={styles.actionButtonText}>
                  {isLoading ? 'Reading...' : 'Read Heart Rate Data'}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.actionButton}
                onPress={readDistanceData}
                disabled={isLoading}
              >
                <Text style={styles.actionButtonText}>
                  {isLoading ? 'Reading...' : 'Read Distance Data'}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.actionButton}
                onPress={readCaloriesData}
                disabled={isLoading}
              >
                <Text style={styles.actionButtonText}>
                  {isLoading ? 'Reading...' : 'Read Calories Data'}
                </Text>
              </TouchableOpacity>

              {/* <TouchableOpacity
                style={styles.actionButton}
                onPress={readCaloriesDataWithDifferentRanges}
                disabled={isLoading}
              >
                <Text style={styles.actionButtonText}>
                  Try Different Calories Ranges
                </Text>
              </TouchableOpacity> */}

              {/* <TouchableOpacity
                style={styles.actionButton}
                onPress={readAllCaloriesData}
                disabled={isLoading}
              >
                <Text style={styles.actionButtonText}>
                  Read ALL Calories Data
                </Text>
              </TouchableOpacity> */}

              {/* <TouchableOpacity
                style={styles.actionButton}
                onPress={readPositiveCaloriesData}
                disabled={isLoading}
              >
                <Text style={styles.actionButtonText}>
                  Read Positive Calories Data
                </Text>
              </TouchableOpacity> */}
              {/* 
              <TouchableOpacity
                style={styles.actionButton}
                onPress={getGoogleFitAppCalories}
                disabled={isLoading}
              >
                <Text style={styles.actionButtonText}>
                  Read Google Fit App Calories
                </Text>
              </TouchableOpacity> */}

              <TouchableOpacity
                style={styles.actionButton}
                onPress={getWeeklyCalories}
                disabled={isLoading}
              >
                <Text style={styles.actionButtonText}>
                  Read Weekly Calories
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.actionButton}
                onPress={getDailyCalories}
                disabled={isLoading}
              >
                <Text style={styles.actionButtonText}>Read Daily Calories</Text>
              </TouchableOpacity>

              {/* <TouchableOpacity
                style={styles.actionButton}
                onPress={checkGoogleFitMethods}
                disabled={isLoading}
              >
                <Text style={styles.actionButtonText}>
                  Check Available Methods
                </Text>
              </TouchableOpacity> */}

              <TouchableOpacity
                style={styles.actionButton}
                onPress={examineCalorieSamplesInDetail}
                disabled={isLoading}
              >
                <Text style={styles.actionButtonText}>
                  Examine Calorie Samples
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.actionButton, styles.disconnectButton]}
                onPress={disconnectGoogleFit}
                disabled={isLoading}
              >
                <Text style={styles.actionButtonText}>
                  Disconnect Google Fit
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.actionButton}
                onPress={getDailyCaloriesStatic}
                disabled={isLoading}
              >
                <Text style={styles.actionButtonText}>
                  Read Static Daily Calories
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.actionButton, { backgroundColor: '#4CAF50' }]}
                onPress={getAugust7Calories}
                disabled={isLoading}
              >
                <Text style={styles.actionButtonText}>
                  Get August 7th Calories 
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.actionButton, { backgroundColor: '#FF5722' }]}
                onPress={getCaloriesWithBMR}
                disabled={isLoading}
              >
                <Text style={styles.actionButtonText}>
                  Get Calories WITH BMR (Total)
                </Text>
              </TouchableOpacity>
            </>
          )}
        </View>

        {fitData && (
          <View style={styles.dataContainer}>
            <Text style={styles.sectionTitle}>Fitness Data</Text>
            <Text style={styles.dataText}>
              Steps: {fitData.steps ? fitData.steps : 'Not loaded'}
              {fitData.stepsSource && ` (Source: ${fitData.stepsSource})`}
            </Text>
            <Text style={styles.dataText}>
              Heart Rate Samples:{' '}
              {fitData.heartRate ? fitData.heartRate.length : 0}
            </Text>
            <Text style={styles.dataText}>
              Distance:{' '}
              {fitData.distance
                ? `${fitData.distance.meters?.toFixed(2) || 0} meters (${
                    fitData.distance.kilometers?.toFixed(3) || 0
                  } km)`
                : 'Not loaded'}
            </Text>
            <Text style={styles.dataText}>
              Calories Burned:{' '}
              {fitData.calories ? Math.round(fitData.calories) : 0}
            </Text>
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
  disconnectButton: {
    backgroundColor: '#F44336',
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

export default GoogleFitScreen;
