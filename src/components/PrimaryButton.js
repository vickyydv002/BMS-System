import React from 'react';
import {Pressable, StyleSheet, Text} from 'react-native';
import TricolorGradient from './common/TricolorGradient';

const PrimaryButton = ({label, onPress, variant = 'primary', disabled = false}) => (
  <Pressable
    style={({pressed}) => [
      styles.base,
      variant === 'secondary' ? styles.secondary : styles.primary,
      disabled && styles.disabled,
      pressed && !disabled && styles.pressed,
    ]}
    onPress={onPress}
    disabled={disabled}>
    {variant === 'secondary' ? (
      <Text style={[styles.label, styles.secondaryLabel, disabled && styles.disabledLabel]}>{label}</Text>
    ) : (
      <TricolorGradient style={styles.primaryGradient}>
        <Text style={[styles.label, styles.primaryLabel, disabled && styles.disabledLabel]}>{label}</Text>
      </TricolorGradient>
    )}
  </Pressable>
);

const styles = StyleSheet.create({
  base: {
    flex: 1,
    height: 50,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    shadowColor: '#000000',
    shadowOffset: {width: 0, height: 6},
    shadowOpacity: 0.18,
    shadowRadius: 8,
    elevation: 4,
    overflow: 'hidden',
  },
  primary: {
    backgroundColor: 'transparent',
    borderColor: '#C7C7C7',
  },
  secondary: {
    backgroundColor: 'rgba(255,255,255,0.65)',
    borderColor: '#B5B5B5',
  },
  label: {
    fontSize: 15,
    fontWeight: '800',
    letterSpacing: 0.2,
  },
  primaryGradient: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  primaryLabel: {
    color: '#1A1A1A',
  },
  secondaryLabel: {
    color: '#2C2C2C',
  },
  pressed: {
    opacity: 0.88,
    transform: [{scale: 0.99}],
  },
  disabled: {
    opacity: 0.6,
  },
  disabledLabel: {
    color: '#8B8B8B',
  },
});

export default PrimaryButton;
