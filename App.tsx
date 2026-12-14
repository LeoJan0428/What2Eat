import React from 'react';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { DecisionSessionProvider } from './src/context';
import { AppNavigator } from './src/navigation';

export default function App(): React.ReactElement {
  return (
    <SafeAreaProvider>
      <DecisionSessionProvider>
        <StatusBar style="auto" />
        <AppNavigator />
      </DecisionSessionProvider>
    </SafeAreaProvider>
  );
}
