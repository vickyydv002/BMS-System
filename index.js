/**
 * @format
 */

import React from 'react';
import {AppRegistry} from 'react-native';
import {SafeAreaProvider} from 'react-native-safe-area-context';
import App from './App';
import {name as appName} from './app.json';

const appInstanceKey = __DEV__ ? `app-${Date.now()}` : 'app';

const Root = () => (
  <SafeAreaProvider>
    <App key={appInstanceKey} />
  </SafeAreaProvider>
);

AppRegistry.registerComponent(appName, () => Root);
