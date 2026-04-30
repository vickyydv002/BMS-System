import React from 'react';
import {Pressable, StyleSheet, Text, View} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';

if (typeof Ionicons.loadFont === 'function') {
  Ionicons.loadFont();
}

const TAB_ICONS = {
  Bluetooth: 'bluetooth',
  Data: 'stats-chart',
  Voltage: 'flash',
  About: 'information-circle',
};

const BottomTabBar = ({tabs, activeTab, onTabPress}) => (
  <View style={styles.tabBar}>
    {tabs.map(tab => {
      const active = tab === activeTab;
      const iconName = TAB_ICONS[tab] ?? 'ellipse';
      return (
        <Pressable key={tab} onPress={() => onTabPress(tab)} style={styles.tabItem}>
          <View style={[styles.tabIcon, active && styles.tabIconActive]}>
            <Ionicons
              name={iconName}
              size={18}
              color={active ? '#06100C' : '#6FB68D'}
              style={styles.tabIconGlyph}
            />
          </View>
          <Text style={[styles.tabLabel, active && styles.tabLabelActive]}>{tab}</Text>
        </Pressable>
      );
    })}
  </View>
);

const styles = StyleSheet.create({
  tabBar: {
    height: 86,
    borderTopWidth: 1,
    borderTopColor: '#1B3A2F',
    backgroundColor: '#07110E',
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingTop: 8,
    position: 'relative',
    overflow: 'hidden',
  },
  tabItem: {
    alignItems: 'center',
    width: '24%',
  },
  tabIcon: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#10211B',
    borderWidth: 1,
    borderColor: '#214436',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 3,
  },
  tabIconActive: {
    backgroundColor: '#7BFF5B',
    borderColor: '#7BFF5B',
  },
  tabIconGlyph: {
    lineHeight: 18,
  },
  tabLabel: {
    fontSize: 13,
    color: '#6FAE8B',
    fontWeight: '600',
  },
  tabLabelActive: {
    color: '#A3FF84',
    fontWeight: '800',
  },
});

export default BottomTabBar;
