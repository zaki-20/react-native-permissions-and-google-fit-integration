import React from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Dimensions,
} from 'react-native';

interface StyledModalProps {
  visible: boolean;
  onClose: () => void;
  title: string;
  data: any;
  type?: 'calories' | 'steps' | 'distance' | 'heartRate' | 'general';
}

const StyledModal: React.FC<StyledModalProps> = ({
  visible,
  onClose,
  title,
  data,
  type = 'general',
}) => {
  const getIcon = () => {
    switch (type) {
      case 'calories':
        return '🔥';
      case 'steps':
        return '👟';
      case 'distance':
        return '📏';
      case 'heartRate':
        return '❤️';
      default:
        return '📊';
    }
  };

  const getBackgroundColor = () => {
    switch (type) {
      case 'calories':
        return '#FF6B6B';
      case 'steps':
        return '#4ECDC4';
      case 'distance':
        return '#45B7D1';
      case 'heartRate':
        return '#FF8A80';
      default:
        return '#6C5CE7';
    }
  };

  const renderDataContent = () => {
    if (!data) return null;

    console.log('🔍 StyledModal - Data:', data);
    // For calories data, show simplified view
    if (type === 'calories' && typeof data === 'object') {
      const totalCalories = data.totalCalories || data.total || 0;
      const date = data.date || 'Today';
      const timestamp = data.timestamp
        ? new Date(data.timestamp).toLocaleString()
        : '';

      return (
        <View style={styles.dataSection}>
          <View style={styles.caloriesMainItem}>
            <Text style={styles.caloriesLabel}>Total Calories</Text>
            <Text style={styles.caloriesValue}>
              {totalCalories.toLocaleString()}
            </Text>
          </View>

          <View style={styles.caloriesDetails}>
            <View style={styles.caloriesDetailItem}>
              <Text style={styles.caloriesDetailLabel}>Date</Text>
              <Text style={styles.caloriesDetailValue}>{date}</Text>
            </View>

            {timestamp && (
              <View style={styles.caloriesDetailItem}>
                <Text style={styles.caloriesDetailLabel}>Time</Text>
                <Text style={styles.caloriesDetailValue}>{timestamp}</Text>
              </View>
            )}
          </View>

          {/* Show methods summary if available */}
          {data.methods &&
            Array.isArray(data.methods) &&
            data.methods.length > 0 && (
              <View style={styles.methodsSection}>
                <Text style={styles.methodsTitle}>Methods Used</Text>
                {data.methods.slice(0, 3).map((method: any, index: number) => (
                  <View key={index} style={styles.methodItem}>
                    <Text style={styles.methodName}>{method.method}</Text>
                    <Text style={styles.methodCalories}>
                      {method.calories} cal
                    </Text>
                  </View>
                ))}
                {data.methods.length > 3 && (
                  <Text style={styles.methodsNote}>
                    +{data.methods.length - 3} more methods
                  </Text>
                )}
              </View>
            )}
        </View>
      );
    }

    // For other data types, show simplified view
    if (typeof data === 'string') {
      return (
        <View style={styles.dataItem}>
          <Text style={styles.dataLabel}>Data</Text>
          <Text style={styles.dataValue}>{data}</Text>
        </View>
      );
    }

    if (typeof data === 'number') {
      return (
        <View style={styles.dataItem}>
          <Text style={styles.dataLabel}>Value</Text>
          <Text style={styles.dataValue}>{data.toLocaleString()}</Text>
        </View>
      );
    }

    if (Array.isArray(data)) {
      return (
        <View style={styles.dataSection}>
          <Text style={styles.sectionTitle}>Items ({data.length})</Text>
          {data.slice(0, 3).map((item, index) => (
            <View key={index} style={styles.arrayItem}>
              <Text style={styles.arrayIndex}>Item {index + 1}</Text>
              <Text style={styles.arrayValue}>
                {typeof item === 'object'
                  ? JSON.stringify(item, null, 2)
                  : String(item)}
              </Text>
            </View>
          ))}
          {data.length > 3 && (
            <Text style={styles.methodsNote}>
              +{data.length - 3} more items
            </Text>
          )}
        </View>
      );
    }

    if (typeof data === 'object') {
      // Show only key metrics for objects
      const keyMetrics = [
        'total',
        'value',
        'calories',
        'steps',
        'distance',
        'date',
        'time',
      ];
      const entries = Object.entries(data).filter(([key]) =>
        keyMetrics.some(metric => key.toLowerCase().includes(metric)),
      );

      return (
        <View style={styles.dataSection}>
          {entries.slice(0, 5).map(([key, value]) => (
            <View key={key} style={styles.dataItem}>
              <Text style={styles.dataLabel}>
                {key
                  .replace(/([A-Z])/g, ' $1')
                  .replace(/^./, str => str.toUpperCase())}
              </Text>
              <Text style={styles.dataValue}>
                {typeof value === 'number'
                  ? value.toLocaleString()
                  : String(value)}
              </Text>
            </View>
          ))}
          {Object.keys(data).length > 5 && (
            <Text style={styles.methodsNote}>
              +{Object.keys(data).length - 5} more fields
            </Text>
          )}
        </View>
      );
    }

    return (
      <View style={styles.dataItem}>
        <Text style={styles.dataLabel}>Data</Text>
        <Text style={styles.dataValue}>{String(data)}</Text>
      </View>
    );
  };

  return (
    <Modal
      visible={visible}
      transparent={true}
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <View
          style={[
            styles.modalContainer,
            { borderTopColor: getBackgroundColor() },
          ]}
        >
          <View
            style={[styles.header, { backgroundColor: getBackgroundColor() }]}
          >
            <Text style={styles.headerIcon}>{getIcon()}</Text>
            <Text style={styles.headerTitle}>{title}</Text>
            <TouchableOpacity style={styles.closeButton} onPress={onClose}>
              <Text style={styles.closeButtonText}>✕</Text>
            </TouchableOpacity>
          </View>

          <ScrollView
            style={styles.content}
            showsVerticalScrollIndicator={false}
          >
            {renderDataContent()}
          </ScrollView>

          <View style={styles.footer}>
            <TouchableOpacity
              style={[
                styles.closeModalButton,
                { backgroundColor: getBackgroundColor() },
              ]}
              onPress={onClose}
            >
              <Text style={styles.closeModalButtonText}>Close</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const { width, height } = Dimensions.get('window');

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  modalContainer: {
    width: '100%',
    backgroundColor: 'white',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    elevation: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    maxHeight: '95%',
    minHeight: '60%',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
    backgroundColor: '#f8f9fa',
  },
  headerIcon: {
    fontSize: 24,
    marginRight: 10,
  },
  headerTitle: {
    flex: 1,
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
  },
  closeButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#e0e0e0',
    justifyContent: 'center',
    alignItems: 'center',
  },
  closeButtonText: {
    fontSize: 16,
    color: '#666',
    fontWeight: '600',
  },
  content: {
    flex: 1,
    padding: 20,
  },
  dataSection: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#2c3e50',
    marginBottom: 16,
    paddingBottom: 8,
    borderBottomWidth: 2,
    borderBottomColor: '#ecf0f1',
  },
  dataItem: {
    marginBottom: 16,
    padding: 16,
    backgroundColor: '#f8f9fa',
    borderRadius: 12,
    borderLeftWidth: 4,
    borderLeftColor: '#3498db',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  dataLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#7f8c8d',
    marginBottom: 6,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  dataValue: {
    fontSize: 16,
    color: '#2c3e50',
    lineHeight: 24,
    fontWeight: '500',
  },
  arrayItem: {
    marginBottom: 12,
    padding: 16,
    backgroundColor: '#f1f3f4',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#e1e8ed',
  },
  arrayIndex: {
    fontSize: 13,
    fontWeight: '700',
    color: '#3498db',
    marginBottom: 6,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  arrayValue: {
    fontSize: 14,
    color: '#34495e',
    lineHeight: 20,
    fontFamily: 'monospace',
  },
  footer: {
    padding: 20,
    borderTopWidth: 1,
    borderTopColor: '#e0e0e0',
    backgroundColor: '#f8f9fa',
  },
  closeModalButton: {
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 8,
    alignItems: 'center',
    backgroundColor: '#007AFF',
  },
  closeModalButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  // Calories-specific styles
  caloriesMainItem: {
    marginBottom: 16,
    padding: 16,
    backgroundColor: '#fff5f5',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#ff6b6b',
    alignItems: 'center',
  },
  caloriesLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#ff6b6b',
    marginBottom: 6,
    textTransform: 'uppercase',
  },
  caloriesValue: {
    fontSize: 28,
    fontWeight: '700',
    color: '#ff6b6b',
  },
  caloriesDetails: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  caloriesDetailItem: {
    flex: 1,
    marginHorizontal: 6,
    padding: 10,
    backgroundColor: '#f8f9fa',
    borderRadius: 8,
    alignItems: 'center',
  },
  caloriesDetailLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: '#7f8c8d',
    marginBottom: 3,
    textTransform: 'uppercase',
  },
  caloriesDetailValue: {
    fontSize: 13,
    fontWeight: '600',
    color: '#2c3e50',
  },
  methodsSection: {
    marginTop: 12,
  },
  methodsTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#2c3e50',
    marginBottom: 10,
    paddingBottom: 4,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  methodItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 10,
    backgroundColor: '#f8f9fa',
    borderRadius: 6,
    marginBottom: 6,
  },
  methodName: {
    fontSize: 12,
    color: '#7f8c8d',
    flex: 1,
    fontWeight: '500',
  },
  methodCalories: {
    fontSize: 13,
    fontWeight: '600',
    color: '#ff6b6b',
  },
  methodsNote: {
    fontSize: 11,
    color: '#95a5a6',
    fontStyle: 'italic',
    textAlign: 'center',
    marginTop: 6,
  },
});

export default StyledModal;
