import React from 'react';
import {Pressable, StyleSheet, Text, View} from 'react-native';

const TopBar = ({title, actionLabel, onAction, centered = false}) => {
  if (centered) {
    return (
      <View style={styles.centerWrap}>
        <Text style={styles.title}>{title}</Text>
      </View>
    );
  }

  return (
    <View style={styles.row}>
      <Text style={styles.title}>{title}</Text>
      {actionLabel ? (
        <Pressable onPress={onAction}>
          <Text style={styles.action}>{actionLabel}</Text>
        </Pressable>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  row: {
    paddingHorizontal: 4,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  centerWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 6,
  },
  title: {
    fontSize: 34,
    fontWeight: '800',
    color: '#93FF73',
  },
  action: {
    fontSize: 17,
    fontWeight: '700',
    color: '#63C887',
  },
});

export default TopBar;
