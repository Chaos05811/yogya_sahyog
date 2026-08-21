import React, { useEffect, useRef, useState } from 'react';
import {
  Alert,
  Animated,
  BackHandler,
  Dimensions,
  Easing,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

import type { ThemeColors } from '../../theme/colors';
import { useColors, useThemedStyles } from '../../theme/ThemeProvider';
import { fonts } from '../../theme/typography';
import type { Conversation } from '../../types/chat';
import { getAskAiCopy } from '../../i18n/askAi';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const DRAWER_WIDTH = Math.round(SCREEN_WIDTH * 0.84);

type RecentChatsDrawerProps = {
  visible: boolean;
  onClose: () => void;
  conversations: Conversation[];
  activeConversationId: string;
  onSelectConversation: (conv: Conversation) => void;
  onDeleteConversation: (convId: string) => void;
  onNewConversation: () => void;
  languageId?: string;
};

export function RecentChatsDrawer({
  visible,
  onClose,
  conversations,
  activeConversationId,
  onSelectConversation,
  onDeleteConversation,
  onNewConversation,
  languageId = 'en',
}: RecentChatsDrawerProps) {
  const colors = useColors();
  const styles = useThemedStyles(makeStyles);
  const copy = getAskAiCopy(languageId);
  const insets = useSafeAreaInsets();
  const [renderModal, setRenderModal] = useState(visible);

  const translateX = useRef(new Animated.Value(DRAWER_WIDTH)).current;
  const backdropOpacity = useRef(new Animated.Value(0)).current;

  // Handle slide animations and modal visibility
  useEffect(() => {
    if (visible) {
      setRenderModal(true);
      Animated.parallel([
        Animated.timing(translateX, {
          toValue: 0,
          duration: 300,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(backdropOpacity, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      Animated.parallel([
        Animated.timing(translateX, {
          toValue: DRAWER_WIDTH,
          duration: 250,
          easing: Easing.in(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(backdropOpacity, {
          toValue: 0,
          duration: 250,
          useNativeDriver: true,
        }),
      ]).start(({ finished }) => {
        if (finished) {
          setRenderModal(false);
        }
      });
    }
  }, [visible, translateX, backdropOpacity]);

  // Handle hardware back button on Android when drawer is open
  useEffect(() => {
    if (!visible) return;

    const backHandler = BackHandler.addEventListener(
      'hardwareBackPress',
      () => {
        onClose();
        return true; // prevent navigating back screen
      }
    );

    return () => backHandler.remove();
  }, [visible, onClose]);

  // Sort conversations newest first using numerical timestamp
  const sortedConversations = [...conversations].sort(
    (a, b) => b.updatedAt - a.updatedAt
  );

  const formatTimeLabel = (timestamp: number): string => {
    const now = new Date();
    const date = new Date(timestamp);
    const diffDays = Math.floor((now.getTime() - timestamp) / 86400000);

    if (diffDays === 0) {
      let hours = date.getHours();
      const mins = date.getMinutes();
      const ampm = hours >= 12 ? 'PM' : 'AM';
      hours = hours % 12 || 12;
      const minsStr = mins < 10 ? `0${mins}` : `${mins}`;
      return `${copy.todayTime}, ${hours}:${minsStr} ${ampm}`;
    } else if (diffDays === 1) {
      return copy.yesterday;
    } else {
      const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      return `${date.getDate()} ${months[date.getMonth()]}`;
    }
  };

  const handleDeletePress = (conv: Conversation) => {
    Alert.alert(
      copy.deleteTitle,
      copy.deleteBody,
      [
        {
          text: copy.deleteCancel,
          style: 'cancel',
        },
        {
          text: copy.deleteConfirm,
          style: 'destructive',
          onPress: () => onDeleteConversation(conv.id),
        },
      ]
    );
  };

  if (!renderModal) {
    return null;
  }

  return (
    <Modal
      transparent
      visible={renderModal}
      animationType="none"
      onRequestClose={onClose}
    >
      <View style={styles.modalOverlay}>
        {/* Dark Dimmed Backdrop Overlay */}
        <Animated.View
          style={[
            styles.backdrop,
            {
              opacity: backdropOpacity.interpolate({
                inputRange: [0, 1],
                outputRange: [0, 0.45],
              }),
            },
          ]}
        >
          <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        </Animated.View>

        {/* Sliding Right Drawer */}
        <Animated.View
          style={[
            styles.drawerContainer,
            {
              width: DRAWER_WIDTH,
              paddingTop: Math.max(insets.top, 16),
              paddingBottom: Math.max(insets.bottom, 16),
              transform: [{ translateX }],
            },
          ]}
        >
          {/* ── 1. Compact Drawer Header ── */}
          <View style={styles.drawerHeader}>
            <View style={styles.headerTitleRow}>
              <View style={styles.headerIconBadge}>
                <Ionicons
                  name="time-outline"
                  size={20}
                  color={colors.primary}
                />
              </View>
              <View>
                <Text style={styles.drawerTitle}>{copy.drawerTitle}</Text>
                <Text style={styles.drawerSubtitle}>
                  {copy.drawerSubtitle}
                </Text>
              </View>
            </View>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Close recent chats"
              accessibilityHint="Closes the recent conversations drawer"
              onPress={onClose}
              style={({ pressed }) => [
                styles.closeButton,
                pressed && styles.closeButtonPressed,
              ]}
            >
              <Ionicons name="close" size={22} color={colors.primary} />
            </Pressable>
          </View>

          {/* ── 2. Smaller New Conversation Button ── */}
          <View style={styles.newConvWrapper}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Start a new conversation"
              accessibilityHint="Creates a new conversation and resets the chat"
              onPress={onNewConversation}
              style={({ pressed }) => [
                styles.newConvBtn,
                pressed && styles.newConvBtnPressed,
              ]}
            >
              <Ionicons
                name="add-circle-outline"
                size={20}
                color={colors.primary}
              />
              <Text style={styles.newConvText}>{copy.newConversation}</Text>
            </Pressable>
          </View>

          {/* ── 3. Compact Conversation List Rows ── */}
          <ScrollView
            style={styles.scroll}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
          >
            {sortedConversations.length === 0 ? (
              /* Empty State */
              <View style={styles.emptyStateContainer}>
                <View style={styles.emptyIconBadge}>
                  <Ionicons
                    name="chatbubble-ellipses-outline"
                    size={42}
                    color={colors.mutedSage}
                  />
                </View>
                <Text style={styles.emptyTitle}>{copy.emptyTitle}</Text>
                <Text style={styles.emptyText}>
                  {copy.emptyBody}
                </Text>
              </View>
            ) : (
              sortedConversations.map((conv) => {
                const isActive = conv.id === activeConversationId;
                return (
                  <Pressable
                    key={conv.id}
                    accessibilityRole="button"
                    accessibilityLabel={`Open conversation: ${conv.title}`}
                    accessibilityHint="Loads this conversation into the chat area"
                    onPress={() => onSelectConversation(conv)}
                    style={({ pressed }) => [
                      styles.row,
                      isActive && styles.activeRow,
                      pressed && styles.rowPressed,
                    ]}
                  >
                    {/* Active Left Indicator Bar (3-4px) */}
                    {isActive && <View style={styles.activeIndicator} />}

                    {/* Left Chat Icon */}
                    <View style={styles.rowIconBox}>
                      <Ionicons
                        name="chatbubble-ellipses-outline"
                        size={20}
                        color={isActive ? colors.primary : colors.textMuted}
                      />
                    </View>

                    {/* Middle Info Block: Title, 1-line preview, timestamp */}
                    <View style={styles.rowMiddle}>
                      <Text
                        style={[
                          styles.rowTitle,
                          isActive && styles.activeRowTitle,
                        ]}
                        numberOfLines={1}
                        ellipsizeMode="tail"
                      >
                        {conv.title}
                      </Text>

                      <Text
                        style={styles.rowPreview}
                        numberOfLines={1}
                        ellipsizeMode="tail"
                      >
                        {conv.preview}
                      </Text>

                      <View style={styles.rowMetaLine}>
                        <Text style={styles.rowTime}>
                          {formatTimeLabel(conv.updatedAt)}
                        </Text>
                        {isActive && (
                          <View style={styles.activeBadge}>
                            <Text style={styles.activeBadgeText}>{copy.active}</Text>
                          </View>
                        )}
                      </View>
                    </View>

                    {/* Right Delete Button (44x44px touch target) */}
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={`Delete conversation: ${conv.title}`}
                      accessibilityHint="Opens confirmation to delete this conversation"
                      onPress={(e) => {
                        e.stopPropagation();
                        handleDeletePress(conv);
                      }}
                      style={({ pressed }) => [
                        styles.deleteBtn,
                        pressed && styles.deleteBtnPressed,
                      ]}
                      hitSlop={6}
                    >
                      <Ionicons
                        name="trash-outline"
                        size={20}
                        color={colors.error}
                      />
                    </Pressable>
                  </Pressable>
                );
              })
            )}
          </ScrollView>
        </Animated.View>
      </View>
    </Modal>
  );
}

const makeStyles = (colors: ThemeColors) =>
  StyleSheet.create({
  modalOverlay: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: colors.overlay,
  },
  drawerContainer: {
    height: '100%',
    backgroundColor: colors.background, // Warm ivory
    borderLeftWidth: 1,
    borderLeftColor: colors.border,

    // Soft border, no heavy floating shadow
    shadowColor: colors.text,
    shadowOffset: { width: -2, height: 0 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 6,
  },

  // ── 1. Compact Header ──
  drawerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: colors.headerLine,
  },
  headerTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  headerIconBadge: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.paleSage,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  drawerTitle: {
    fontFamily: fonts.bold,
    fontSize: 22,
    color: colors.primary,
    lineHeight: 26,
  },
  drawerSubtitle: {
    fontFamily: fonts.body,
    fontSize: 13,
    color: colors.textMuted,
  },
  closeButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeButtonPressed: {
    backgroundColor: colors.paleSage,
  },

  // ── 2. Smaller New Conversation Button ──
  newConvWrapper: {
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  newConvBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: colors.paleSage,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 14,
    height: 52,
    minHeight: 50,
    paddingHorizontal: 16,
  },
  newConvBtnPressed: {
    backgroundColor: colors.lightGreen,
    borderColor: colors.primary,
  },
  newConvText: {
    fontFamily: fonts.semibold,
    fontSize: 16,
    color: colors.primary,
  },

  // ── 3. Compact List Rows ──
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 24,
    paddingTop: 4,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    minHeight: 88,
    maxHeight: 104,
    marginHorizontal: 16,
    marginBottom: 6,
    position: 'relative',
    overflow: 'hidden',
  },
  activeRow: {
    backgroundColor: colors.selectedCard,
    borderColor: colors.border,
  },
  rowPressed: {
    backgroundColor: colors.selectedCard,
  },
  activeIndicator: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: 4,
    backgroundColor: colors.primary,
  },
  rowIconBox: {
    marginRight: 10,
    justifyContent: 'center',
  },
  rowMiddle: {
    flex: 1,
    marginRight: 6,
    justifyContent: 'center',
  },
  rowTitle: {
    fontFamily: fonts.semibold,
    fontSize: 16,
    color: colors.text,
    marginBottom: 2,
  },
  activeRowTitle: {
    color: colors.primary,
    fontFamily: fonts.bold,
  },
  rowPreview: {
    fontFamily: fonts.body,
    fontSize: 13,
    color: colors.textMuted,
    marginBottom: 4,
  },
  rowMetaLine: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  rowTime: {
    fontFamily: fonts.body,
    fontSize: 12,
    color: colors.textMuted,
  },
  activeBadge: {
    backgroundColor: colors.primary,
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  activeBadgeText: {
    fontFamily: fonts.medium,
    fontSize: 11,
    color: colors.surface,
  },
  deleteBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  deleteBtnPressed: {
    backgroundColor: colors.dangerSoft,
  },

  // ── Empty State ──
  emptyStateContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 48,
    paddingHorizontal: 20,
  },
  emptyIconBadge: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: colors.paleSage,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  emptyTitle: {
    fontFamily: fonts.bold,
    fontSize: 17,
    color: colors.text,
    marginBottom: 6,
  },
  emptyText: {
    fontFamily: fonts.body,
    fontSize: 14,
    color: colors.textMuted,
    textAlign: 'center',
    lineHeight: 20,
  },
});
