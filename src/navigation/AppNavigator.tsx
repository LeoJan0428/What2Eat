import { NavigationContainer, type LinkingOptions } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import React from 'react';
import { Platform } from 'react-native';
import {
  DecisionScreen,
  FavoriteStampScreen,
  GroupRoomScreen,
  HomeScreen,
  RecommendScreen,
  ResultScreen,
} from '../screens';
import type { RootStackParamList } from './types';

const Stack = createNativeStackNavigator<RootStackParamList>();

function buildLinkingPrefixes(): string[] {
  const prefixes = ['what2eat://', 'https://what2eat.vercel.app', 'https://what2eat.app'];
  if (Platform.OS === 'web') {
    const loc = (globalThis as { location?: { origin?: string } }).location;
    if (loc?.origin && !prefixes.includes(loc.origin)) {
      prefixes.unshift(loc.origin);
    }
  }
  return prefixes;
}

const linking: LinkingOptions<RootStackParamList> = {
  prefixes: buildLinkingPrefixes(),
  config: {
    screens: {
      Home: '',
      Recommend: 'recommend',
      Decision: 'decision',
      Result: 'result',
      FavoriteStamp: 'stamps',
      GroupRoom: 'room/:code',
    },
  },
};

export function AppNavigator(): React.ReactElement {
  return (
    <NavigationContainer linking={linking}>
      <Stack.Navigator
        initialRouteName="Home"
        screenOptions={{ headerShown: false }}
      >
        <Stack.Screen name="Home" component={HomeScreen} />
        <Stack.Screen name="Recommend" component={RecommendScreen} />
        <Stack.Screen name="Decision" component={DecisionScreen} />
        <Stack.Screen name="Result" component={ResultScreen} />
        <Stack.Screen name="FavoriteStamp" component={FavoriteStampScreen} />
        <Stack.Screen name="GroupRoom" component={GroupRoomScreen} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
