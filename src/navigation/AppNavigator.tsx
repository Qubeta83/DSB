import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Text } from 'react-native';
import { COLORS } from '../constants';

import HomeScreen from '../screens/HomeScreen';
import PlayersScreen from '../screens/PlayersScreen';
import GameSetupScreen from '../screens/GameSetupScreen';
import ScoreboardScreen from '../screens/ScoreboardScreen';
import CricketScoreboardScreen from '../screens/CricketScoreboardScreen';
import TournamentScreen from '../screens/TournamentScreen';
import TrainingScreen from '../screens/TrainingScreen';

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

// ── Home stack (regular games) ─────────────────────────────────────────────────
function HomeStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="Home" component={HomeScreen} />
      <Stack.Screen name="GameSetup" component={GameSetupScreen} />
      <Stack.Screen name="Scoreboard" component={ScoreboardScreen} />
      <Stack.Screen name="CricketScoreboard" component={CricketScoreboardScreen} />
    </Stack.Navigator>
  );
}

// ── Tournament stack (has its own Scoreboard so goBack() returns to bracket) ───
function TournamentStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="TournamentMain" component={TournamentScreen} />
      <Stack.Screen name="Scoreboard" component={ScoreboardScreen} />
      <Stack.Screen name="CricketScoreboard" component={CricketScoreboardScreen} />
    </Stack.Navigator>
  );
}

// ── Root tab navigator ─────────────────────────────────────────────────────────
export default function AppNavigator() {
  return (
    <NavigationContainer>
      <Tab.Navigator
        screenOptions={{
          headerShown: false,
          tabBarActiveTintColor: COLORS.orange,
          tabBarInactiveTintColor: COLORS.muted,
          tabBarStyle: { borderTopColor: COLORS.border },
        }}
      >
        <Tab.Screen
          name="HomeTab"
          component={HomeStack}
          options={{
            title: 'Home',
            tabBarIcon: ({ color }) => <Text style={{ fontSize: 20, color }}>🏠</Text>,
          }}
        />
        <Tab.Screen
          name="Players"
          component={PlayersScreen}
          options={{
            title: 'Players',
            tabBarIcon: ({ color }) => <Text style={{ fontSize: 20, color }}>👥</Text>,
          }}
        />
        <Tab.Screen
          name="Tournament"
          component={TournamentStack}
          options={{
            title: 'Tournament',
            tabBarIcon: ({ color }) => <Text style={{ fontSize: 20, color }}>🏆</Text>,
          }}
        />
        <Tab.Screen
          name="Training"
          component={TrainingScreen}
          options={{
            title: 'Training',
            tabBarIcon: ({ color }) => <Text style={{ fontSize: 20, color }}>🎯</Text>,
          }}
        />
      </Tab.Navigator>
    </NavigationContainer>
  );
}
