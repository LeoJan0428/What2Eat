import { NavigationContainer, type LinkingOptions } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import React from 'react';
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

const linking: LinkingOptions<RootStackParamList> = {
  prefixes: ['what2eat://', 'https://what2eat.app'],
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
