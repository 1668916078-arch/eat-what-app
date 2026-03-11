import React, { useRef, useEffect, useState, useCallback } from 'react';
import {
    View,
    Text,
    Pressable,
    StyleSheet,
    Animated,
    Dimensions,
    ActivityIndicator,
    AppState,
    Alert,
    Modal,
    TextInput,
    Keyboard,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useVibeStore } from '@/src/store/useVibeStore';
import { useVoiceRecord } from '@/src/hooks/useVoiceRecord';
import { transcribeAudio, parseVibeLog } from '@/src/services/llmService';
import DashboardRing from '@/src/components/DashboardRing';
import HydrationCard from '@/src/components/HydrationCard';
import WeightTrendCard from '@/src/components/WeightTrendCard';
import MacrosCard from '@/src/components/MacrosCard';
import * as Haptics from 'expo-haptics';
import Reanimated, { FadeInUp } from 'react-native-reanimated';

export default function HomeScreen() {
    const vibeMessage = useVibeStore((s) => s.vibeMessage);
    const tdee = useVibeStore((s) => s.tdee);
    const currentDeficit = useVibeStore((s) => s.currentDeficit);
    const intakeCalories = useVibeStore((s) => s.intakeCalories);
    const burnCalories = useVibeStore((s) => s.burnCalories);
    const activeMinutes = useVibeStore((s) => s.activeMinutes);
    const nutritionStatus = useVibeStore((s) => s.nutritionStatus);

    const updateCalories = useVibeStore((s) => s.updateCalories);
    const updateDashboard = useVibeStore((s) => s.updateDashboard);
    const updateMacros = useVibeStore((s) => s.updateMacros);
    const setVibeMessage = useVibeStore((s) => s.setVibeMessage);
    const addLog = useVibeStore((s) => s.addLog);
    const checkAndResetDaily = useVibeStore((s) => s.checkAndResetDaily);
    const streakDays = useVibeStore((s) => s.streakDays);
    const logWeight = useVibeStore((s) => s.logWeight);
    const recentLogs = useVibeStore((s) => s.recentLogs);

    const router = useRouter();
    const { isRecording, startRecording, stopRecording } = useVoiceRecord();
    const [isProcessing, setIsProcessing] = useState(false);
    const [inputText, setInputText] = useState('');

    const [isWeightModalVisible, setWeightModalVisible] = useState(false);
    const [weightInput, setWeightInput] = useState('');

    const fabScale = useRef(new Animated.Value(1)).current;
    const pulseAnim = useRef(new Animated.Value(1)).current;
    const spinAnim = useRef(new Animated.Value(0)).current;

    useEffect(() => {
        checkAndResetDaily();
        const subscription = AppState.addEventListener('change', (nextAppState) => {
            if (nextAppState === 'active') {
                checkAndResetDaily();
            }
        });
        return () => subscription.remove();
    }, [checkAndResetDaily]);

    useEffect(() => {
        if (isRecording) {
            const loop = Animated.loop(
                Animated.sequence([
                    Animated.timing(pulseAnim, { toValue: 1.35, duration: 800, useNativeDriver: true }),
                    Animated.timing(pulseAnim, { toValue: 1, duration: 800, useNativeDriver: true }),
                ]),
            );
            loop.start();
            return () => loop.stop();
        } else {
            pulseAnim.setValue(1);
        }
    }, [isRecording, pulseAnim]);

    useEffect(() => {
        if (isProcessing) {
            const loop = Animated.loop(
                Animated.timing(spinAnim, { toValue: 1, duration: 1000, useNativeDriver: true }),
            );
            loop.start();
            return () => loop.stop();
        } else {
            spinAnim.setValue(0);
        }
    }, [isProcessing, spinAnim]);

    const processText = async (text: string) => {
        if (!text.trim() || isProcessing) return;
        Keyboard.dismiss();
        setIsProcessing(true);
        setVibeMessage('正在努力分析中...');
        try {
            const result = await parseVibeLog(text);
            updateCalories(result.total_calories_change);
            updateDashboard(result.exercise_minutes || 0, result.nutrition_status || '未记录');
            if (result.macros_grams) { updateMacros(result.macros_grams); }
            setVibeMessage(result.vibe_message);
            if (result.log_item) { addLog({ id: Date.now().toString(), ...result.log_item }); }
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
            setInputText('');
        } catch (error) {
            console.error('[VibeSensor] Pipeline error:', error);
            setVibeMessage('刚才信号飘到了外太空，能再试试吗？');
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
        } finally {
            setIsProcessing(false);
        }
    };

    const processRecording = useCallback(
        async (uri: string) => {
            setIsProcessing(true);
            setVibeMessage('正在努力听懂中...');
            try {
                const transcription = await transcribeAudio(uri);
                const result = await parseVibeLog(transcription);
                updateCalories(result.total_calories_change);
                updateDashboard(result.exercise_minutes || 0, result.nutrition_status || '未记录');
                if (result.macros_grams) { updateMacros(result.macros_grams); }
                setVibeMessage(result.vibe_message);
                if (result.log_item) { addLog({ id: Date.now().toString(), ...result.log_item }); }
                Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
            } catch (error) {
                console.error('[VibeSensor] Pipeline error:', error);
                setVibeMessage('刚才信号飘到了外太空，能再说一次吗？');
                Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
            } finally {
                setIsProcessing(false);
            }
        },
        [updateCalories, updateDashboard, updateMacros, setVibeMessage, addLog],
    );

    const onFabPressIn = () => {
        if (isProcessing || inputText.trim().length > 0) return;
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        Animated.spring(fabScale, { toValue: 0.88, useNativeDriver: true }).start();
        startRecording();
    };

    const onFabPressOut = async () => {
        if (isProcessing || inputText.trim().length > 0) return;
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
        Animated.spring(fabScale, { toValue: 1, friction: 3, tension: 120, useNativeDriver: true }).start();
        const uri = await stopRecording();
        if (uri) { processRecording(uri); }
    };

    const handleWeightAdd = () => { setWeightInput(''); setWeightModalVisible(true); };

    const submitWeight = () => {
        const w = parseFloat(weightInput);
        if (!isNaN(w) && w > 0 && w < 300) {
            logWeight(w);
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
            setWeightModalVisible(false);
        } else {
            Alert.alert("无效", "请输入正确的体重数值");
        }
    };

    // ════════════════════════════════════════════════════════
    // ██  OXYGEN LAYOUT  ██
    // ════════════════════════════════════════════════════════
    return (
        <View style={S.shell}>
            <View style={S.page}>

                {/* ── Header ── */}
                <View style={S.header}>
                    {/* Left ── Text Msg */}
                    <View style={S.headerLeft}>
                        {streakDays > 0 ? (
                            <View style={S.streakPill}>
                                <Text style={S.streakTxt}>{'🔥 连续 '}{streakDays}{' 天'}</Text>
                            </View>
                        ) : null}
                        <Text style={S.vibeMsg} numberOfLines={2}>{vibeMessage}</Text>
                    </View>

                    {/* Right ── Icons */}
                    <View style={S.headerActions}>
                        <Pressable style={S.iconBtn} onPress={() => router.push('/history')} hitSlop={12}>
                            <Ionicons name="calendar-outline" size={20} color="#94A3B8" />
                        </Pressable>
                        <Pressable style={S.iconBtn} onPress={() => router.push('/settings')} hitSlop={12}>
                            <Ionicons name="settings-outline" size={20} color="#94A3B8" />
                        </Pressable>
                    </View>
                </View>

                {/* ── Grid ── */}
                <View style={S.grid}>

                    {/* ROW 1 ─ Deficit Card */}
                    <View style={[S.card, S.deficitCard]}>
                        <DashboardRing
                            value={currentDeficit}
                            max={tdee}
                            label="剩余"
                            color={currentDeficit >= 0 ? '#34D399' : '#FB923C'}
                            size={110}
                        />
                        <View style={S.deficitRight}>
                            <Text style={S.deficitNum}>
                                {String(currentDeficit)}
                                <Text style={S.deficitUnit}>{' kcal'}</Text>
                            </Text>
                            <View style={S.deficitMeta}>
                                <Text style={S.metaItem}>{'+ 摄入 '}{String(intakeCalories)}</Text>
                                <Text style={S.metaItem}>{'- 运动 '}{String(burnCalories)}</Text>
                            </View>
                        </View>
                    </View>

                    {/* ROW 2 ─ Matrix */}
                    <View style={S.matrixRow}>
                        {/* Left 55% – Macros */}
                        <View style={S.matrixLeft}>
                            <MacrosCard />
                        </View>
                        {/* Right 42% – Status Stack */}
                        <View style={S.matrixRight}>
                            <View style={[S.card, S.statusTile]}>
                                <Text style={S.tileNum}>{String(activeMinutes)}</Text>
                                <Text style={S.tileLbl}>{'运动/分'}</Text>
                            </View>
                            <View style={[S.card, S.statusTile]}>
                                <Text style={S.tileNum} numberOfLines={1}>
                                    {nutritionStatus === '未记录' ? '--' : String(nutritionStatus)}
                                </Text>
                                <Text style={S.tileLbl}>{'饮食状态'}</Text>
                            </View>
                        </View>
                    </View>

                    {/* ROW 3 ─ Slim bars */}
                    <View style={S.slimWrap}>
                        <HydrationCard />
                    </View>
                    <View style={S.slimWrap}>
                        <WeightTrendCard onPressAdd={handleWeightAdd} />
                    </View>

                </View>

                {/* Bottom spacer so FAB never overlaps content */}
                <View style={S.fabSpacer} />
            </View>

            {/* ── Floating Mini Log ── */}
            {recentLogs && recentLogs.length > 0 && (
                <View style={S.miniLogContainer}>
                    {recentLogs.slice(0, 2).map((log) => {
                        const isPositive = log.cal > 0;
                        const sign = isPositive ? '+' : '';
                        return (
                            <Reanimated.View
                                key={log.id}
                                entering={FadeInUp.duration(400).springify()}
                                style={S.miniLogRow}
                            >
                                <Text style={S.miniLogDesc}>{log.icon} {log.desc}</Text>
                                <Text style={[S.miniLogCal, isPositive ? S.miniLogSurplus : S.miniLogDeficit]}>
                                    {sign}{log.cal} kcal
                                </Text>
                            </Reanimated.View>
                        );
                    })}
                </View>
            )}

            {/* ── Unified Input Pill ── */}
            <View style={S.pillContainer}>
                <View style={S.pill}>
                    <TextInput
                        style={S.pillInput}
                        placeholder="记录一顿饭或一次运动..."
                        placeholderTextColor="#94A3B8"
                        value={inputText}
                        onChangeText={setInputText}
                        onSubmitEditing={() => {
                            if (inputText.trim().length > 0) {
                                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                                processText(inputText);
                            }
                        }}
                        returnKeyType="send"
                        editable={!isProcessing}
                    />
                    <View style={S.pillRight}>
                        {isProcessing ? (
                            <View style={[S.pillBtn, { backgroundColor: '#A78BFA' }]}>
                                <ActivityIndicator size="small" color="#fff" />
                            </View>
                        ) : inputText.trim().length > 0 ? (
                            <Pressable
                                style={S.pillBtn}
                                onPress={() => {
                                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                                    processText(inputText);
                                }}
                            >
                                <Ionicons name="arrow-up" size={20} color="#FFFFFF" />
                            </Pressable>
                        ) : (
                            <Pressable
                                onPressIn={onFabPressIn}
                                onPressOut={onFabPressOut}
                            >
                                <View style={{ justifyContent: 'center', alignItems: 'center' }}>
                                    {isRecording ? (
                                        <Animated.View style={[S.pillPulse, {
                                            transform: [{ scale: pulseAnim }],
                                            opacity: pulseAnim.interpolate({ inputRange: [1, 1.35], outputRange: [0.5, 0] }),
                                        }]} />
                                    ) : null}
                                    <Animated.View style={[S.pillBtn, {
                                        backgroundColor: isRecording ? '#FF6B4A' : '#34D399',
                                        transform: [{ scale: fabScale }]
                                    }]}>
                                        <Ionicons name="mic" size={20} color="#FFFFFF" />
                                    </Animated.View>
                                </View>
                            </Pressable>
                        )}
                    </View>
                </View>
                {/* Voice Status Hint */}
                {isRecording && inputText.trim().length === 0 && (
                    <Text style={S.pillHint}>倾听中...</Text>
                )}
            </View>

            {/* ── Weight Modal ── */}
            <Modal visible={isWeightModalVisible} transparent animationType="fade" onRequestClose={() => setWeightModalVisible(false)}>
                <View style={S.modalBg}>
                    <View style={S.modalBox}>
                        <Text style={S.modalTitle}>{'记录体重'}</Text>
                        <Text style={S.modalSub}>{'今天的体重是多少 kg？'}</Text>
                        <TextInput
                            style={S.modalInput}
                            value={weightInput}
                            onChangeText={setWeightInput}
                            keyboardType="decimal-pad"
                            placeholder="例如: 65.5"
                            placeholderTextColor="#94A3B8"
                            autoFocus
                        />
                        <View style={S.modalBtns}>
                            <Pressable style={[S.mBtn, S.mBtnCancel]} onPress={() => setWeightModalVisible(false)}>
                                <Text style={S.mBtnCancelTxt}>{'取消'}</Text>
                            </Pressable>
                            <Pressable style={[S.mBtn, S.mBtnOk]} onPress={submitWeight}>
                                <Text style={S.mBtnOkTxt}>{'保存'}</Text>
                            </Pressable>
                        </View>
                    </View>
                </View>
            </Modal>
        </View>
    );
}

// ════════════════════════════════════════════════════════
// ██  STYLES – OXYGEN  ██
// ════════════════════════════════════════════════════════

const S = StyleSheet.create({
    // ── Shell ──
    shell: { flex: 1, backgroundColor: '#F8FAFC' },
    page: {
        flex: 1,
        paddingHorizontal: 20,
        paddingTop: 60,
        paddingBottom: 160,
    },

    // ── Header ──
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        width: '100%',
        marginBottom: 16,
    },
    headerLeft: {
        flex: 1,
        paddingRight: 16,
        alignItems: 'flex-start',
    },
    headerActions: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 16,
    },
    iconBtn: { padding: 4 },
    streakPill: {
        backgroundColor: 'rgba(255,107,74,0.1)',
        paddingHorizontal: 10,
        paddingVertical: 2,
        borderRadius: 10,
        marginBottom: 4,
        alignSelf: 'flex-start',
    },
    streakTxt: { fontSize: 11, fontWeight: '600', color: '#FF8F73' },
    vibeMsg: {
        fontSize: 16,
        fontWeight: '600',
        color: '#1E293B',
        textAlign: 'left',
    },

    // ── Grid ──
    grid: { flex: 1, gap: 12 },

    // Shared card
    card: {
        backgroundColor: '#FFFFFF',
        borderRadius: 24,
        borderWidth: 1,
        borderColor: '#F1F5F9',
    },

    // ROW 1 – Deficit
    deficitCard: {
        height: 150,
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 20,
        gap: 16,
    },
    deficitRight: { flex: 1, gap: 8 },
    deficitNum: { fontSize: 30, fontWeight: '800', color: '#1E293B' },
    deficitUnit: { fontSize: 13, fontWeight: '600', color: '#94A3B8' },
    deficitMeta: { gap: 4 },
    metaItem: { fontSize: 13, fontWeight: '600', color: '#94A3B8' },

    // ROW 2 – Matrix
    matrixRow: { flexDirection: 'row', height: 180, gap: 12 },
    matrixLeft: { flex: 55 },
    matrixRight: { flex: 42, gap: 12 },
    statusTile: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        padding: 10,
    },
    tileNum: { fontSize: 24, fontWeight: '800', color: '#1E293B' },
    tileLbl: { fontSize: 12, fontWeight: '600', color: '#94A3B8', marginTop: 4 },

    // ROW 3 – Slim bars
    slimWrap: { height: 50 },

    // ── FAB spacer ──
    fabSpacer: { height: 40 },

    // ── Floating Mini Log ──
    miniLogContainer: {
        position: 'absolute',
        bottom: 100, // 悬浮在输入舱之上
        alignSelf: 'center',
        width: '100%',
        alignItems: 'center',
        paddingHorizontal: 40,
        gap: 6,
    },
    miniLogRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        opacity: 0.8,
        gap: 8,
    },
    miniLogDesc: {
        fontSize: 13,
        color: '#64748B',
    },
    miniLogCal: {
        fontSize: 13,
        fontWeight: 'bold',
    },
    miniLogSurplus: {
        color: '#FB923C',
    },
    miniLogDeficit: {
        color: '#34D399',
    },

    // ── Unified Input Pill ──
    pillContainer: {
        position: 'absolute',
        bottom: 30,
        alignSelf: 'center',
        width: '90%',
        alignItems: 'center',
    },
    pill: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#FFFFFF',
        borderRadius: 999,
        height: 56,
        paddingHorizontal: 6,
        paddingLeft: 20,
        shadowColor: '#94A3B8',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.15,
        shadowRadius: 20,
        elevation: 5,
        width: '100%',
    },
    pillInput: {
        flex: 1,
        fontSize: 15,
        color: '#1E293B',
        height: '100%',
    },
    pillRight: {
        marginLeft: 8,
    },
    pillBtn: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: '#34D399',
        justifyContent: 'center',
        alignItems: 'center',
    },
    pillPulse: {
        position: 'absolute',
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: '#FF6B4A',
    },
    pillHint: {
        fontSize: 11,
        color: '#94A3B8',
        marginTop: 6,
    },

    // ── Modal ──
    modalBg: { flex: 1, backgroundColor: 'rgba(15,23,42,0.4)', justifyContent: 'center', alignItems: 'center' },
    modalBox: {
        width: '80%',
        backgroundColor: '#FFF',
        borderRadius: 24,
        padding: 24,
        alignItems: 'center',
    },
    modalTitle: { fontSize: 18, fontWeight: '700', color: '#1E293B', marginBottom: 8 },
    modalSub: { fontSize: 14, color: '#64748B', marginBottom: 20 },
    modalInput: {
        width: '100%',
        backgroundColor: '#F8FAFC',
        borderRadius: 12,
        padding: 16,
        fontSize: 20,
        fontWeight: '600',
        color: '#1E293B',
        textAlign: 'center',
        marginBottom: 24,
        borderWidth: 1,
        borderColor: '#E2E8F0',
    },
    modalBtns: { flexDirection: 'row', gap: 12, width: '100%' },
    mBtn: { flex: 1, paddingVertical: 14, borderRadius: 12, alignItems: 'center' },
    mBtnCancel: { backgroundColor: '#F1F5F9' },
    mBtnCancelTxt: { fontSize: 16, fontWeight: '600', color: '#64748B' },
    mBtnOk: { backgroundColor: '#34D399' },
    mBtnOkTxt: { fontSize: 16, fontWeight: '600', color: '#FFF' },
});
