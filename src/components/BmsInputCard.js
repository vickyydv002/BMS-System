import React from 'react';
import {StyleSheet, Text, TextInput, View} from 'react-native';

const fields = [
  {key: 'voltage', label: 'Current Voltage (V)', placeholder: 'Ex: 52.4'},
  {key: 'minVoltage', label: 'Minimum Voltage (V)', placeholder: 'Ex: 42'},
  {key: 'maxVoltage', label: 'Maximum Voltage (V)', placeholder: 'Ex: 58.8'},
];

const BmsInputCard = ({values, onChange}) => (
  <View style={styles.wrapper}>
    <Text style={styles.title}>BMS Inputs</Text>
    <Text style={styles.subtitle}>
      Enter your pack voltage range to calculate accurate battery percentage.
    </Text>

    {fields.map(field => (
      <View key={field.key} style={styles.fieldWrapper}>
        <Text style={styles.label}>{field.label}</Text>
        <TextInput
          value={values[field.key]}
          onChangeText={value => onChange(field.key, value)}
          placeholder={field.placeholder}
          placeholderTextColor="#7f91b8"
          keyboardType="decimal-pad"
          style={styles.input}
        />
      </View>
    ))}
  </View>
);

const styles = StyleSheet.create({
  wrapper: {
    backgroundColor: '#0b1218',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#1d2b24',
    gap: 12,
  },
  title: {
    color: '#e5f6e8',
    fontSize: 17,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  subtitle: {
    color: '#86a792',
    fontSize: 12,
    lineHeight: 17,
  },
  fieldWrapper: {
    gap: 8,
  },
  label: {
    color: '#9ec8aa',
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.6,
  },
  input: {
    height: 46,
    borderRadius: 12,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: '#294038',
    backgroundColor: '#071015',
    color: '#e4f9ea',
    fontSize: 15,
  },
});

export default BmsInputCard;
