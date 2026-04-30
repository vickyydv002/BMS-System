import React from 'react';
import {StyleSheet, Text, View} from 'react-native';

const BmsResultCard = ({percentage, status, error, protocol}) => (
  <View style={styles.wrapper}>
    <Text style={styles.title}>Result</Text>
    {error ? (
      <Text style={styles.errorText}>{error}</Text>
    ) : (
      <>
        <View style={styles.row}>
          <Text style={styles.label}>Estimated Charge:</Text>
          <Text style={[styles.value, {color: status.color}]}>{percentage}%</Text>
        </View>
        <View style={styles.row}>
          <Text style={styles.label}>Battery Status:</Text>
          <Text style={[styles.value, {color: status.color}]}>{status.label}</Text>
        </View>
        <View style={styles.row}>
          <Text style={styles.label}>Protocol:</Text>
          <Text style={styles.valueSecondary}>{protocol || '--'}</Text>
        </View>
      </>
    )}
  </View>
);

const styles = StyleSheet.create({
  wrapper: {
    backgroundColor: '#0b1218',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#1d2b24',
    gap: 10,
  },
  title: {
    color: '#e5f6e8',
    fontSize: 17,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#071015',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#294038',
    paddingVertical: 11,
    paddingHorizontal: 12,
  },
  label: {
    color: '#99bf9e',
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 0.5,
  },
  value: {
    fontSize: 18,
    fontWeight: '800',
  },
  valueSecondary: {
    color: '#d2f4d7',
    fontSize: 15,
    fontWeight: '700',
  },
  errorText: {
    color: '#ffafaf',
    fontSize: 14,
    lineHeight: 20,
    backgroundColor: '#241116',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#5f2c39',
    paddingVertical: 10,
    paddingHorizontal: 12,
  },
});

export default BmsResultCard;
