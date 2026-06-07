import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, SafeAreaView, ScrollView, TouchableOpacity, Image, RefreshControl } from 'react-native';
import { Colors } from '../../constants/colors';
import { Ionicons } from '@expo/vector-icons';
import api from '../../scripts/api';
import { useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';

export default function DashboardScreen() {
  const [activeTab, setActiveTab] = useState('saya');
  const [stats, setStats] = useState({ total: 0, pending: 0, diproses: 0, selesai: 0 });
  const [reports, setReports] = useState([]);
  const [refreshing, setRefreshing] = useState(false);
  const [user, setUser] = useState(null);
  const router = useRouter();

  const fetchUser = async () => {
    try {
      const userData = await AsyncStorage.getItem('user');
      if (userData) setUser(JSON.parse(userData));
    } catch (error) {
      console.log('Failed to fetch user', error);
    }
  };

  const fetchDashboardData = async () => {
    try {
      const endpoint = activeTab === 'saya' ? '/complaints/my' : '/complaints/public';
      const reportsRes = await api.get(endpoint);
      const data = Array.isArray(reportsRes.data)
        ? reportsRes.data
        : reportsRes.data.data || reportsRes.data.complaints || [];
      setReports(data);
      setStats({
        total: data.length,
        pending: data.filter(r => r.status === 'pending').length,
        diproses: data.filter(r => r.status === 'in_progress' || r.status === 'approved').length,
        selesai: data.filter(r => r.status === 'selesai').length,
      });
    } catch (error) {
      console.log('Failed to fetch dashboard data', error);
      setReports([]);
    }
  };

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    Promise.all([fetchUser(), fetchDashboardData()]).finally(() => setRefreshing(false));
  }, [activeTab]);

  useEffect(() => {
    fetchUser();
    fetchDashboardData();
  }, [activeTab]);

  const getStatusColor = (status) => {
    switch (status) {
      case 'selesai': return '#3b82f6';
      case 'in_progress': return '#8b5cf6';
      case 'approved': return '#10b981';
      case 'pending': return '#f59e0b';
      case 'rejected': return '#ef4444';
      default: return Colors.text.muted;
    }
  };

  const getStatusBg = (status) => {
    switch (status) {
      case 'selesai': return '#eff6ff';
      case 'in_progress': return '#f5f3ff';
      case 'approved': return '#ecfdf5';
      case 'pending': return '#fffbeb';
      case 'rejected': return '#fef2f2';
      default: return Colors.inputBackground;
    }
  };

  const getStatusLabel = (status) => {
    switch (status) {
      case 'pending': return 'Pending';
      case 'approved': return 'Disetujui';
      case 'in_progress': return 'Diproses';
      case 'selesai': return 'Selesai';
      case 'rejected': return 'Ditolak';
      default: return status;
    }
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return '';
    const d = new Date(dateStr);
    return d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
  };

  const renderStatCard = (icon, iconColor, iconBg, count, label) => (
    <View style={styles.statCard}>
      <View style={[styles.statIconContainer, { backgroundColor: iconBg }]}>
        <Ionicons name={icon} size={20} color={iconColor} />
      </View>
      <Text style={styles.statCount}>{count}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );

  const renderReportCard = (item) => (
    <TouchableOpacity
      key={item.id}
      style={styles.reportCard}
      onPress={() => router.push(`/(report)/${item.id}`)}
    >
      <View style={styles.reportHeader}>
        <View style={[styles.categoryBadge, { backgroundColor: '#fdf2f8' }]}>
          <Text style={[styles.categoryText, { color: Colors.primary }]}>
            {item.category_name || item.category || 'Kategori'}
          </Text>
        </View>
        <View style={[styles.statusBadge, { backgroundColor: getStatusBg(item.status) }]}>
          <Text style={[styles.statusText, { color: getStatusColor(item.status) }]}>
            {getStatusLabel(item.status)}
          </Text>
        </View>
      </View>
      <Text style={styles.reportTitle}>{item.title}</Text>
      <View style={styles.reportDateContainer}>
        <Ionicons name="calendar-outline" size={14} color={Colors.text.muted} />
        <Text style={styles.reportDate}>{formatDate(item.created_at)}</Text>
      </View>
      {item.thumbnail && (
        <Image
          source={{ uri: `${api.defaults.baseURL.replace('/api', '')}${item.thumbnail}` }}
          style={styles.reportImage}
        />
      )}
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            {user?.photo ? (
              <Image source={{ uri: user.photo }} style={styles.avatar} />
            ) : (
              <View style={[styles.avatar, styles.avatarPlaceholder]}>
                <Ionicons name="person" size={20} color={Colors.primary} />
              </View>
            )}
            <Text style={styles.greeting}>Halo, {user?.name || 'Pengguna'}</Text>
          </View>
          <TouchableOpacity onPress={() => router.push('/(tabs)/notifications')}>
            <Ionicons name="notifications-outline" size={24} color={Colors.primary} />
            <View style={styles.notificationDot} />
          </TouchableOpacity>
        </View>

        <View style={styles.statsGrid}>
          {renderStatCard('list', Colors.primary, '#fdf2f8', stats.total, 'Total Laporan')}
          {renderStatCard('time-outline', '#f59e0b', '#fffbeb', stats.pending, 'Pending')}
          {renderStatCard('sync', '#8b5cf6', '#f5f3ff', stats.diproses, 'Diproses')}
          {renderStatCard('checkmark-circle-outline', '#3b82f6', '#eff6ff', stats.selesai, 'Selesai')}
        </View>

        <View style={styles.tabContainer}>
          <TouchableOpacity
            style={[styles.tab, activeTab === 'saya' && styles.tabActive]}
            onPress={() => setActiveTab('saya')}
          >
            <Text style={[styles.tabText, activeTab === 'saya' && styles.tabTextActive]}>Laporan Saya</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.tab, activeTab === 'publik' && styles.tabActive]}
            onPress={() => setActiveTab('publik')}
          >
            <Text style={[styles.tabText, activeTab === 'publik' && styles.tabTextActive]}>Laporan Publik</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.reportList}>
          {reports.length === 0 ? (
            <View style={styles.emptyState}>
              <Ionicons name="document-outline" size={48} color={Colors.text.muted} />
              <Text style={styles.emptyText}>Belum ada laporan</Text>
            </View>
          ) : (
            reports.map(renderReportCard)
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  scrollContent: { padding: 20 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 },
  headerLeft: { flexDirection: 'row', alignItems: 'center' },
  avatar: { width: 40, height: 40, borderRadius: 20, marginRight: 12 },
  avatarPlaceholder: { backgroundColor: '#fdf2f8', justifyContent: 'center', alignItems: 'center' },
  greeting: { fontFamily: 'PlayfairDisplay_400Regular', fontSize: 18, color: Colors.text.primary },
  notificationDot: { position: 'absolute', top: 2, right: 2, width: 8, height: 8, borderRadius: 4, backgroundColor: Colors.error.main },
  statsGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', marginBottom: 24 },
  statCard: { width: '48%', backgroundColor: Colors.surface, borderRadius: 16, padding: 16, marginBottom: 16, elevation: 2 },
  statIconContainer: { width: 40, height: 40, borderRadius: 20, justifyContent: 'center', alignItems: 'center', marginBottom: 12 },
  statCount: { fontFamily: 'PlayfairDisplay_700Bold', fontSize: 24, color: Colors.text.primary, marginBottom: 4 },
  statLabel: { fontSize: 14, color: Colors.text.muted },
  tabContainer: { flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: Colors.border, marginBottom: 20 },
  tab: { flex: 1, paddingVertical: 12, alignItems: 'center' },
  tabActive: { borderBottomWidth: 2, borderBottomColor: Colors.primary },
  tabText: { fontSize: 16, color: Colors.text.muted, fontWeight: '500' },
  tabTextActive: { color: Colors.primary },
  reportList: { paddingBottom: 20 },
  reportCard: { backgroundColor: Colors.surface, borderRadius: 16, padding: 16, marginBottom: 16, elevation: 2 },
  reportHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 12 },
  categoryBadge: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20 },
  categoryText: { fontSize: 12, fontWeight: '600' },
  statusBadge: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20 },
  statusText: { fontSize: 12, fontWeight: '600' },
  reportTitle: { fontFamily: 'PlayfairDisplay_700Bold', fontSize: 18, color: Colors.text.primary, marginBottom: 8 },
  reportDateContainer: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
  reportDate: { fontSize: 12, color: Colors.text.muted, marginLeft: 6 },
  reportImage: { width: '100%', height: 180, borderRadius: 12, marginTop: 8 },
  emptyState: { alignItems: 'center', paddingVertical: 40 },
  emptyText: { fontSize: 16, color: Colors.text.muted, marginTop: 12 },
});