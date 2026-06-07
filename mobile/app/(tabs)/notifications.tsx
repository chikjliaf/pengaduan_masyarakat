import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, SafeAreaView, ScrollView, TouchableOpacity, RefreshControl } from 'react-native';
import { Colors } from '../../constants/colors';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import api from '../../scripts/api';

export default function NotificationsScreen() {
  const [notifications, setNotifications] = useState([]);
  const [refreshing, setRefreshing] = useState(false);
  const router = useRouter();

  const fetchNotifications = async () => {
    try {
      const res = await api.get('/notifications');
      const data = Array.isArray(res.data)
        ? res.data
        : res.data.data || res.data.notifications || [];
      setNotifications(data);
    } catch (error) {
      console.log('Failed to fetch notifications:', error.response?.data || error.message);
    }
  };

  const markAllAsRead = async () => {
    try {
      await api.put('/notifications/read-all');
      setNotifications(prev => prev.map(n => ({ ...n, is_read: true })));
    } catch (error) {
      console.log('Failed to mark all read:', error.response?.data || error.message);
      setNotifications(prev => prev.map(n => ({ ...n, is_read: true })));
    }
  };

  const handlePress = async (item) => {
    try {
      await api.put(`/notifications/${item.id}/read`);
    } catch (e) {}
    setNotifications(prev => prev.map(n => n.id === item.id ? { ...n, is_read: true } : n));
    if (item.complaint_id) {
      router.push(`/(report)/${item.complaint_id}`);
    }
  };

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    fetchNotifications().finally(() => setRefreshing(false));
  }, []);

  useEffect(() => {
    fetchNotifications();
    const interval = setInterval(fetchNotifications, 30000);
    return () => clearInterval(interval);
  }, []);

  const formatTime = (dateStr) => {
    if (!dateStr) return '';
    const now = new Date();
    const date = new Date(dateStr);
    const diffMs = now - date;
    const diffMin = Math.floor(diffMs / 60000);
    const diffHour = Math.floor(diffMin / 60);
    const diffDay = Math.floor(diffHour / 24);
    if (diffMin < 1) return 'Baru saja';
    if (diffMin < 60) return `${diffMin}m`;
    if (diffHour < 24) return `${diffHour}j`;
    if (diffDay < 7) return `${diffDay}h`;
    return date.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' });
  };

  const getIconConfig = (message) => {
    if (!message) return { name: 'notifications-outline', bg: '#f1f5f9', color: Colors.text.primary };
    const msg = message.toLowerCase();
    if (msg.includes('disetujui') || msg.includes('approved')) return { name: 'checkmark-circle', bg: '#ecfdf5', color: '#10b981' };
    if (msg.includes('ditolak') || msg.includes('rejected')) return { name: 'close-circle', bg: '#fef2f2', color: '#ef4444' };
    if (msg.includes('selesai') || msg.includes('resolved')) return { name: 'checkmark-done-circle', bg: '#eff6ff', color: '#3b82f6' };
    if (msg.includes('petugas') || msg.includes('assigned') || msg.includes('dikerjakan')) return { name: 'person-circle', bg: '#f5f3ff', color: '#8b5cf6' };
    if (msg.includes('komentar') || msg.includes('comment') || msg.includes('membalas')) return { name: 'chatbubble-ellipses', bg: '#fdf2f8', color: Colors.primary };
    if (msg.includes('progress') || msg.includes('update')) return { name: 'sync-circle', bg: '#fffbeb', color: '#f59e0b' };
    return { name: 'notifications', bg: '#fdf2f8', color: Colors.primary };
  };

  const unreadCount = notifications.filter(n => !n.is_read).length;

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>Notifikasi</Text>
          {unreadCount > 0 && (
            <Text style={styles.unreadCount}>{unreadCount} belum dibaca</Text>
          )}
        </View>
        <TouchableOpacity onPress={markAllAsRead}>
          <Text style={styles.markReadText}>Tandai semua dibaca</Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        {notifications.length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons name="notifications-off-outline" size={48} color={Colors.text.muted} />
            <Text style={styles.emptyText}>Belum ada notifikasi</Text>
          </View>
        ) : (
          notifications.map((item) => {
            const iconConfig = getIconConfig(item.message);
            return (
              <TouchableOpacity
                key={item.id}
                style={[styles.notificationItem, !item.is_read && styles.unreadItem]}
                onPress={() => handlePress(item)}
              >
                {!item.is_read && <View style={styles.unreadBar} />}
                <View style={[styles.iconContainer, { backgroundColor: iconConfig.bg }]}>
                  <Ionicons name={iconConfig.name} size={20} color={iconConfig.color} />
                </View>
                <View style={styles.contentContainer}>
                  <View style={styles.titleRow}>
                    <Text style={[styles.notificationTitle, !item.is_read && styles.unreadText]} numberOfLines={2}>
                      {item.message}
                    </Text>
                    <Text style={[styles.timeText, !item.is_read && { color: Colors.primary }]}>
                      {formatTime(item.created_at)}
                    </Text>
                  </View>
                </View>
              </TouchableOpacity>
            );
          })
        )}

        {notifications.length > 0 && (
          <View style={styles.footer}>
            <Ionicons name="checkmark-done" size={24} color={Colors.text.muted} />
            <Text style={styles.footerText}>Anda telah melihat semua notifikasi</Text>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 24, paddingTop: 20, paddingBottom: 16, backgroundColor: Colors.background },
  title: { fontFamily: 'PlayfairDisplay_700Bold', fontSize: 24, color: Colors.text.primary },
  unreadCount: { fontSize: 12, color: Colors.primary, marginTop: 2 },
  markReadText: { fontSize: 14, color: Colors.primary, fontWeight: '600' },
  scrollContent: { paddingBottom: 40 },
  emptyState: { alignItems: 'center', paddingVertical: 80 },
  emptyText: { fontSize: 16, color: Colors.text.muted, marginTop: 12 },
  notificationItem: { flexDirection: 'row', padding: 20, borderBottomWidth: 1, borderBottomColor: Colors.border, position: 'relative' },
  unreadItem: { backgroundColor: '#fff0f6' },
  unreadBar: { position: 'absolute', left: 0, top: 0, bottom: 0, width: 4, backgroundColor: Colors.primary, borderRadius: 2 },
  iconContainer: { width: 44, height: 44, borderRadius: 22, justifyContent: 'center', alignItems: 'center', marginRight: 16 },
  contentContainer: { flex: 1 },
  titleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  notificationTitle: { flex: 1, fontSize: 14, color: Colors.text.primary, lineHeight: 20, marginRight: 8 },
  unreadText: { fontWeight: '700', color: Colors.text.primary },
  timeText: { fontSize: 12, color: Colors.text.muted },
  footer: { alignItems: 'center', paddingVertical: 40 },
  footerText: { marginTop: 8, fontSize: 14, color: Colors.text.muted },
});