import { Ionicons } from '@expo/vector-icons';
import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { useEffect, useState } from 'react';
import { Keyboard, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { TAB_BAR_CONTENT_HEIGHT } from '../constants/tabs';
import { getTabsCopy } from '../i18n/tabs';
import { getLanguageId } from '../services/userStore';
import type { ThemeColors } from '../theme/colors';
import { useColors, useThemedStyles } from '../theme/ThemeProvider';
import { fonts } from '../theme/typography';
import type { MainTabParamList } from '../types';

const ICONS: Record<
  keyof MainTabParamList,
  { active: keyof typeof Ionicons.glyphMap; idle: keyof typeof Ionicons.glyphMap }
> = {
  HomeTab: { active: 'home', idle: 'home-outline' },
  NewsTab: { active: 'newspaper', idle: 'newspaper-outline' },
  KnowledgeTab: { active: 'book', idle: 'book-outline' },
  ProfileTab: { active: 'person', idle: 'person-outline' },
};

export function AppTabBar({ state, descriptors, navigation }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const colors = useColors();
  const styles = useThemedStyles(makeStyles);
  const [languageId, setLanguageId] = useState('en');
  const [keyboardVisible, setKeyboardVisible] = useState(false);
  const copy = getTabsCopy(languageId);
  const hideOnKeyboard = state.routes.some(
    (route) => descriptors[route.key]?.options.tabBarHideOnKeyboard,
  );

  useEffect(() => {
    getLanguageId().then(setLanguageId);
  }, [state.index]);

  useEffect(() => {
    if (!hideOnKeyboard) {
      return;
    }
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const show = Keyboard.addListener(showEvent, () => setKeyboardVisible(true));
    const hide = Keyboard.addListener(hideEvent, () => setKeyboardVisible(false));
    return () => {
      show.remove();
      hide.remove();
    };
  }, [hideOnKeyboard]);

  const labels: Record<keyof MainTabParamList, string> = {
    HomeTab: copy.home,
    NewsTab: copy.news,
    KnowledgeTab: copy.knowledge,
    ProfileTab: copy.profile,
  };

  if (hideOnKeyboard && keyboardVisible) {
    return null;
  }

  return (
    <View style={[styles.bar, { paddingBottom: Math.max(insets.bottom, 8) }]}>
      {state.routes.map((route, index) => {
        const focused = state.index === index;
        const key = route.name as keyof MainTabParamList;
        const icons = ICONS[key];
        const label = labels[key] ?? descriptors[route.key]?.options.title ?? route.name;

        return (
          <Pressable
            key={route.key}
            accessibilityRole="button"
            accessibilityState={{ selected: focused }}
            accessibilityLabel={label}
            onPress={() => {
              const event = navigation.emit({
                type: 'tabPress',
                target: route.key,
                canPreventDefault: true,
              });
              if (!focused && !event.defaultPrevented) {
                navigation.navigate(route.name);
              }
            }}
            style={styles.item}
          >
            <Ionicons
              name={focused ? icons.active : icons.idle}
              size={22}
              color={focused ? colors.primary : colors.textMuted}
            />
            <Text style={[styles.label, focused && styles.labelActive]} numberOfLines={1}>
              {label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const makeStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    bar: {
      flexDirection: 'row',
      backgroundColor: colors.surface,
      borderTopWidth: 1,
      borderTopColor: colors.border,
      paddingTop: 8,
      minHeight: TAB_BAR_CONTENT_HEIGHT,
    },
    item: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      gap: 2,
      minHeight: 44,
    },
    label: {
      fontFamily: fonts.medium,
      fontSize: 11,
      color: colors.textMuted,
    },
    labelActive: {
      fontFamily: fonts.semibold,
      color: colors.primary,
    },
  });
