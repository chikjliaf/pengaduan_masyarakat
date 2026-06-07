import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, SafeAreaView, ScrollView, TouchableOpacity, Image, TextInput, KeyboardAvoidingView, Platform, ActivityIndicator, Dimensions } from 'react-native';
import { Colors } from '../../constants/colors';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import api from '../../scripts/api';

const { width } = Dimensions.get('window');

export default function ReportDetailScreen() {
  const { id } = useLocalSearchParams();
  const router = useRouter();

  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activePhotoIndex, setActivePhotoIndex] = useState(0);
  const [comment, setComment] = useState('');
  const [commentsList, setCommentsList] = useState([]);

  useEffect(() => {
    fetchReport();
  }, [id]);

  const fetchReport = async () => {
    try {
      const res = await api.get(`/complaints/${id}`);
      const data = res.data.data;
      setReport(data);
      setCommentsList(data.comments || []);
    } catch (error) {
      console.log('Failed to fetch report:', error.response?.data || error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleSendComment = async () => {
    if (!comment.trim()) return;
    try {
      await api.post(`/complaints/${id}/comment`, { comment });
      fetchReport();
      setComment('');
    } catch (error) {
      console.log('Failed to send comment:', error.response?.data || error.message);
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'selesai': return '#3b82f6';
      case 'in_progress': return '#8b5cf6';
      case 'pending': return '#f59e0b';
      case 'approved': return '#10b981';
      case 'rejected': return '#ef4444';
      default: return Colors.text.muted;
    }
  };

  const getStatusBg = (status) => {
    switch (status) {
      case 'selesai': return '#eff6ff';
      case 'in_progress': return '#f5f3ff';
      case 'pending': return '#fffbeb';
      case 'approved': return '#ecfdf5';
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

  const renderTimeline = () => {
    if (!report?.status_logs?.length) return null;
    return (
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Status Pengerjaan</Text>
        <View style={styles.timelineContainer}>
          {report.status_logs.map((log, index) => {
            const isLast = index === report.status_logs.length - 1;
            return (
              <View key={log.id} style={styles.timelineItem}>
                {!isLast && <View style={[styles.timelineLine, styles.timelineLineCompleted]} />}
                <View style={[styles.timelineCircle, styles.timelineCircleCompleted]}>
                  <Ionicons name="checkmark" size={14} color={Colors.surface} />
                </View>
                <View style={styles.timelineContent}>
                  <Text style={styles.timelineTitle}>{getStatusLabel(log.status)}</Text>
                  <Text style={styles.timelineTime}>{log.note}</Text>
                  <Text style={styles.timelineTime}>{formatDate(log.created_at)}</Text>
                </View>
              </View>
            );
          })}
        </View>
      </View>
    );
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
          <ActivityIndicator size="large" color={Colors.primary} />
        </View>
      </SafeAreaView>
    );
  }

  if (!report) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
          <Text style={{ color: Colors.text.muted }}>Laporan tidak ditemukan</Text>
        </View>
      </SafeAreaView>
    );
  }

  const photos = report.images?.filter(img => img.type === 'before') || [];
  const afterPhotos = report.images?.filter(img => img.type === 'after') || [];

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color={Colors.primary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Detail Laporan</Text>
        <View style={[styles.statusBadge, { backgroundColor: getStatusBg(report.status) }]}>
          <Text style={[styles.statusBadgeText, { color: getStatusColor(report.status) }]}>
            {getStatusLabel(report.status)}
          </Text>
        </View>
      </View>

      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.scrollContent}>

          {photos.length > 0 ? (
            <View style={styles.carouselContainer}>
              <ScrollView
                horizontal pagingEnabled showsHorizontalScrollIndicator={false}
                onMomentumScrollEnd={(e) => {
                  const index = Math.round(e.nativeEvent.contentOffset.x / e.nativeEvent.layoutMeasurement.width);
                  setActivePhotoIndex(index);
                }}
              >
                {photos.map((photo, idx) => (
                  <Image key={idx} source={{ uri: `${api.defaults.baseURL.replace('/api', '')}${photo.image_url}` }} style={styles.carouselImage} />
                ))}
              </ScrollView>
              <View style={styles.carouselIndicators}>
                {photos.map((_, idx) => (
                  <View key={idx} style={[styles.indicator, activePhotoIndex === idx && styles.indicatorActive]} />
                ))}
              </View>
            </View>
          ) : (
            <View style={[styles.carouselContainer, { backgroundColor: Colors.inputBackground, justifyContent: 'center', alignItems: 'center' }]}>
              <Ionicons name="image-outline" size={48} color={Colors.text.muted} />
              <Text style={{ color: Colors.text.muted, marginTop: 8 }}>Tidak ada foto</Text>
            </View>
          )}

          <View style={[styles.card, { marginTop: -20, zIndex: 10 }]}>
            <Text style={styles.reportMainTitle}>{report.title}</Text>
            <View style={styles.dateRow}>
              <Ionicons name="calendar-outline" size={14} color={Colors.text.muted} />
              <Text style={styles.dateText}>Dibuat pada {formatDate(report.created_at)}</Text>
            </View>
            <Text style={styles.descriptionText}>{report.description}</Text>
          </View>

          <View style={styles.card}>
            <View style={styles.locationHeader}>
              <View style={styles.locationIcon}>
                <Ionicons name="location" size={20} color={Colors.primary} />
              </View>
              <View>
                <Text style={styles.cardTitle}>Lokasi Kejadian</Text>
                <Text style={styles.locationText}>{report.address || 'Lokasi tidak tersedia'}</Text>
              </View>
            </View>
          </View>

          {report.status === 'rejected' && report.reject_reason && (
            <View style={[styles.card, { borderLeftWidth: 4, borderLeftColor: '#ef4444' }]}>
              <Text style={[styles.cardTitle, { color: '#ef4444' }]}>Alasan Penolakan</Text>
              <Text style={styles.descriptionText}>{report.reject_reason}</Text>
            </View>
          )}

          {renderTimeline()}

          {report.assigned_to && (
            <View style={styles.card}>
              <Text style={styles.cardSubtitle}>PETUGAS TERKAIT</Text>
              <View style={styles.officerRow}>
                <View style={[styles.officerAvatar, { backgroundColor: '#fdf2f8', justifyContent: 'center', alignItems: 'center' }]}>
                  <Ionicons name="person" size={24} color={Colors.primary} />
                </View>
                <View style={styles.officerInfo}>
                  <Text style={styles.officerName}>{report.assigned_to}</Text>
                  <Text style={styles.officerRole}>Petugas Lapangan</Text>
                </View>
              </View>
              {report.estimated_arrival && (
                <View style={styles.officerStatusBox}>
                  <Ionicons name="time-outline" size={18} color="#10b981" />
                  <Text style={styles.officerStatusText}>Estimasi: {report.estimated_arrival}</Text>
                </View>
              )}
            </View>
          )}

          {afterPhotos.length > 0 && (
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Foto Sesudah</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                {afterPhotos.map((photo, idx) => (
                  <Image
                    key={idx}
                    source={{ uri: `${api.defaults.baseURL.replace('/api', '')}${photo.image_url}` }}
                    style={{ width: 150, height: 150, borderRadius: 12, marginRight: 12 }}
                  />
                ))}
              </ScrollView>
            </View>
          )}

          <View style={styles.card}>
            <Text style={styles.cardTitle}>Diskusi</Text>
            <View style={styles.chatContainer}>
              {commentsList.length === 0 ? (
                <Text style={{ color: Colors.text.muted, textAlign: 'center', paddingVertical: 16 }}>Belum ada komentar</Text>
              ) : (
                commentsList.map((c) => (
                  <View key={c.id} style={[styles.chatBubbleContainer, c.user_id === report.user_id ? styles.chatBubbleUser : styles.chatBubbleAdmin]}>
                    <View style={[styles.chatBubble, c.user_id === report.user_id ? styles.chatBgUser : styles.chatBgAdmin]}>
                      <Text style={[styles.chatText, c.user_id === report.user_id ? styles.chatTextUser : styles.chatTextAdmin]}>{c.comment}</Text>
                    </View>
                    <Text style={styles.chatTime}>{c.name} • {formatDate(c.created_at)}</Text>
                  </View>
                ))
              )}
            </View>
            <View style={styles.commentInputContainer}>
              <TextInput
                style={styles.commentInput}
                placeholder="Tulis komentar..."
                placeholderTextColor={Colors.text.muted}
                value={comment}
                onChangeText={setComment}
              />
              <TouchableOpacity style={styles.sendButton} onPress={handleSendComment}>
                <Ionicons name="send" size={16} color={Colors.surface} />
              </TouchableOpacity>
            </View>
          </View>

        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, paddingTop: 16, paddingBottom: 16, backgroundColor: Colors.background, zIndex: 20 },
  backBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: Colors.surface, justifyContent: 'center', alignItems: 'center', elevation: 2 },
  headerTitle: { fontFamily: 'PlayfairDisplay_700Bold', fontSize: 18, color: Colors.text.primary },
  statusBadge: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20 },
  statusBadgeText: { fontSize: 12, fontWeight: 'bold' },
  scrollContent: { paddingBottom: 40 },
  carouselContainer: { width: width, height: 250, position: 'relative' },
  carouselImage: { width: width, height: 250 },
  carouselIndicators: { position: 'absolute', bottom: 30, flexDirection: 'row', width: '100%', justifyContent: 'center' },
  indicator: { width: 8, height: 8, borderRadius: 4, backgroundColor: 'rgba(255,255,255,0.5)', marginHorizontal: 4 },
  indicatorActive: { backgroundColor: '#fff', width: 24 },
  card: { backgroundColor: Colors.surface, borderRadius: 24, padding: 24, marginHorizontal: 20, marginBottom: 20, elevation: 3 },
  reportMainTitle: { fontFamily: 'PlayfairDisplay_700Bold', fontSize: 22, color: Colors.text.primary, marginBottom: 8 },
  dateRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 16 },
  dateText: { fontSize: 12, color: Colors.text.muted, marginLeft: 6 },
  descriptionText: { fontSize: 14, color: Colors.text.primary, lineHeight: 22 },
  cardTitle: { fontFamily: 'PlayfairDisplay_700Bold', fontSize: 18, color: Colors.text.primary, marginBottom: 16 },
  locationHeader: { flexDirection: 'row', alignItems: 'center' },
  locationIcon: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#fdf2f8', justifyContent: 'center', alignItems: 'center', marginRight: 12 },
  locationText: { fontSize: 12, color: Colors.text.muted },
  timelineContainer: { paddingLeft: 10 },
  timelineItem: { flexDirection: 'row', marginBottom: 20, position: 'relative' },
  timelineLine: { position: 'absolute', left: 11, top: 24, bottom: -20, width: 2, backgroundColor: Colors.border },
  timelineLineCompleted: { backgroundColor: '#10b981' },
  timelineCircle: { width: 24, height: 24, borderRadius: 12, borderWidth: 2, borderColor: Colors.border, backgroundColor: Colors.surface, justifyContent: 'center', alignItems: 'center', marginRight: 16, zIndex: 2 },
  timelineCircleCompleted: { borderColor: '#10b981', backgroundColor: '#10b981' },
  timelineContent: { flex: 1 },
  timelineTitle: { fontSize: 14, fontWeight: 'bold', color: Colors.text.primary, marginBottom: 4 },
  timelineTime: { fontSize: 12, color: Colors.text.muted },
  cardSubtitle: { fontSize: 12, fontWeight: 'bold', color: Colors.primary, letterSpacing: 1, marginBottom: 16 },
  officerRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 16 },
  officerAvatar: { width: 48, height: 48, borderRadius: 24, marginRight: 12 },
  officerInfo: { flex: 1 },
  officerName: { fontFamily: 'PlayfairDisplay_700Bold', fontSize: 16, color: Colors.text.primary },
  officerRole: { fontSize: 12, color: Colors.text.muted },
  officerStatusBox: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#ecfdf5', padding: 12, borderRadius: 12 },
  officerStatusText: { marginLeft: 8, fontSize: 12, fontWeight: '600', color: '#10b981' },
  chatContainer: { marginBottom: 16 },
  chatBubbleContainer: { marginBottom: 16, maxWidth: '85%' },
  chatBubbleUser: { alignSelf: 'flex-end' },
  chatBubbleAdmin: { alignSelf: 'flex-start' },
  chatBubble: { padding: 16, borderRadius: 16 },
  chatBgUser: { backgroundColor: Colors.primary, borderBottomRightRadius: 4 },
  chatBgAdmin: { backgroundColor: '#f1f5f9', borderBottomLeftRadius: 4 },
  chatText: { fontSize: 14, lineHeight: 20 },
  chatTextUser: { color: Colors.text.inverse },
  chatTextAdmin: { color: Colors.text.primary },
  chatTime: { fontSize: 10, color: Colors.text.muted, marginTop: 4 },
  commentInputContainer: { flexDirection: 'row', alignItems: 'center', backgroundColor: Colors.inputBackground, borderRadius: 25, paddingHorizontal: 16, paddingVertical: 8, borderWidth: 1, borderColor: Colors.inputBorder },
  commentInput: { flex: 1, fontSize: 14, height: 40, color: Colors.text.primary },
  sendButton: { width: 36, height: 36, borderRadius: 18, backgroundColor: Colors.primary, justifyContent: 'center', alignItems: 'center', marginLeft: 8 },
});