import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, Pressable, ScrollView, Platform } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useVibeStore, UserProfile } from '@/src/store/useVibeStore';
import * as Haptics from 'expo-haptics';
import { Alert } from 'react-native';

const ACTIVITY_LEVELS = [
    { label: '久坐', value: 1.2 },
    { label: '轻度', value: 1.375 },
    { label: '中度', value: 1.55 },
    { label: '重度', value: 1.725 },
];

export default function SettingsScreen() {
    const router = useRouter();
    const userProfile = useVibeStore((s) => s.userProfile);
    const tdee = useVibeStore((s) => s.tdee);
    const updateProfile = useVibeStore((s) => s.updateProfile);
    const clearAllData = useVibeStore((s) => s.clearAllData);

    // Local form state initialized from global store
    const [gender, setGender] = useState<'male' | 'female'>(userProfile.gender);
    const [age, setAge] = useState(userProfile.age.toString());
    const [height, setHeight] = useState(userProfile.height.toString());
    const [weight, setWeight] = useState(userProfile.weight.toString());
    const [activityLevel, setActivityLevel] = useState(userProfile.activityLevel);

    const handleSave = () => {
        // Validate and save
        const ageNum = parseInt(age, 10);
        const heightNum = parseFloat(height);
        const weightNum = parseFloat(weight);

        if (!isNaN(ageNum) && !isNaN(heightNum) && !isNaN(weightNum)) {
            updateProfile({
                gender,
                age: ageNum,
                height: heightNum,
                weight: weightNum,
                activityLevel,
            });
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
            router.back();
        } else {
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
        }
    };

    const handleClearData = () => {
        Alert.alert(
            "确认清除所有数据？",
            "这将清空你所有的饮食、运动和体重记录，且无法恢复。",
            [
                { text: "取消", style: "cancel" },
                {
                    text: "确认清除",
                    style: "destructive",
                    onPress: () => {
                        clearAllData();
                        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
                        router.back();
                    }
                }
            ]
        );
    };

    return (
        <View style={styles.container}>
            {/* Header */}
            <View style={styles.header}>
                <Pressable onPress={() => router.back()} style={styles.backButton} hitSlop={15}>
                    <Ionicons name="chevron-back" size={28} color="#1E293B" />
                </Pressable>
                <Text style={styles.headerTitle}>⚙️ 核心参数校准</Text>
                <View style={{ width: 28 }} /> {/* Spacer to balance header */}
            </View>

            <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
                {/* 1. Body Profile Bento Card */}
                <View style={styles.card}>
                    <Text style={styles.sectionTitle}>基础身体数据</Text>

                    {/* Gender Segmented Control */}
                    <View style={styles.formRow}>
                        <Text style={styles.label}>性别</Text>
                        <View style={styles.segmentedControl}>
                            <Pressable
                                style={[styles.segmentBtn, gender === 'male' && styles.segmentBtnActive]}
                                onPress={() => setGender('male')}
                            >
                                <Text style={[styles.segmentText, gender === 'male' && styles.segmentTextActive]}>男生</Text>
                            </Pressable>
                            <Pressable
                                style={[styles.segmentBtn, gender === 'female' && styles.segmentBtnActive]}
                                onPress={() => setGender('female')}
                            >
                                <Text style={[styles.segmentText, gender === 'female' && styles.segmentTextActive]}>女生</Text>
                            </Pressable>
                        </View>
                    </View>

                    {/* Numeric Inputs */}
                    <View style={styles.inputGroup}>
                        <View style={styles.inputCol}>
                            <Text style={styles.label}>年龄 (岁)</Text>
                            <TextInput
                                style={styles.input}
                                value={age}
                                onChangeText={setAge}
                                keyboardType="number-pad"
                                placeholderTextColor="#94A3B8"
                            />
                        </View>
                        <View style={styles.inputCol}>
                            <Text style={styles.label}>身高 (cm)</Text>
                            <TextInput
                                style={styles.input}
                                value={height}
                                onChangeText={setHeight}
                                keyboardType="decimal-pad"
                                placeholderTextColor="#94A3B8"
                            />
                        </View>
                        <View style={styles.inputCol}>
                            <Text style={styles.label}>体重 (kg)</Text>
                            <TextInput
                                style={styles.input}
                                value={weight}
                                onChangeText={setWeight}
                                keyboardType="decimal-pad"
                                placeholderTextColor="#94A3B8"
                            />
                        </View>
                    </View>
                </View>

                {/* 2. Activity Level Bento Card */}
                <View style={styles.card}>
                    <Text style={styles.sectionTitle}>日常活动度</Text>
                    <View style={styles.activityGrid}>
                        {ACTIVITY_LEVELS.map((item) => {
                            const isActive = activityLevel === item.value;
                            return (
                                <Pressable
                                    key={item.value}
                                    style={[styles.activityBtn, isActive && styles.activityBtnActive]}
                                    onPress={() => setActivityLevel(item.value)}
                                >
                                    <Text style={[styles.activityText, isActive && styles.activityTextActive]}>
                                        {item.label}
                                    </Text>
                                    <Text style={[styles.activitySubText, isActive && styles.activitySubTextActive]}>
                                        x{item.value}
                                    </Text>
                                </Pressable>
                            );
                        })}
                    </View>
                </View>

                {/* Info Text */}
                <Text style={styles.infoText}>
                    * TDEE (总能量消耗) 是基于 Mifflin-St Jeor 公式为您独家定制的热量预算。设置这些参数能帮助大模型更好地分析您的饮食结构哦。
                </Text>

                {/* Clear Data Button */}
                <Pressable
                    style={({ pressed }) => [styles.clearBtn, pressed && styles.clearBtnPressed]}
                    onPress={handleClearData}
                >
                    <Ionicons name="trash-outline" size={20} color="#EF4444" />
                    <Text style={styles.clearBtnText}>清除所有记录</Text>
                </Pressable>

                <View style={{ height: 40 }} />
            </ScrollView>

            {/* Bottom Floating Action Area */}
            <View style={styles.bottomBar}>
                <View style={styles.tdeeBox}>
                    <Text style={styles.tdeeLabel}>当前 TDEE 预期</Text>
                    <Text style={styles.tdeeValue}>{tdee} <Text style={styles.tdeeUnit}>kcal</Text></Text>
                </View>
                <Pressable style={styles.saveBtn} onPress={handleSave}>
                    <Text style={styles.saveBtnText}>保存并返回</Text>
                </Pressable>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#F8FAFC',
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 20,
        paddingTop: Platform.OS === 'ios' ? 60 : 40,
        paddingBottom: 20,
        backgroundColor: '#F8FAFC',
    },
    backButton: {
        padding: 4,
    },
    headerTitle: {
        fontSize: 18,
        fontWeight: '700',
        color: '#1E293B',
    },
    scrollContent: {
        paddingHorizontal: 24,
        paddingBottom: 160,
    },
    card: {
        backgroundColor: '#FFFFFF',
        borderRadius: 24,
        padding: 24,
        marginBottom: 16,
        shadowColor: '#94A3B8',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.1,
        shadowRadius: 12,
        elevation: 2,
    },
    sectionTitle: {
        fontSize: 16,
        fontWeight: '700',
        color: '#1E293B',
        marginBottom: 20,
    },
    formRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 24,
    },
    label: {
        fontSize: 14,
        fontWeight: '600',
        color: '#64748B',
        marginBottom: 8,
    },
    segmentedControl: {
        flexDirection: 'row',
        backgroundColor: '#F1F5F9',
        borderRadius: 16,
        padding: 4,
    },
    segmentBtn: {
        paddingVertical: 8,
        paddingHorizontal: 20,
        borderRadius: 12,
    },
    segmentBtnActive: {
        backgroundColor: '#34D399',
    },
    segmentText: {
        fontSize: 14,
        fontWeight: '600',
        color: '#64748B',
    },
    segmentTextActive: {
        color: '#FFFFFF',
    },
    inputGroup: {
        flexDirection: 'row',
        gap: 12,
    },
    inputCol: {
        flex: 1,
    },
    input: {
        backgroundColor: '#F1F5F9',
        borderRadius: 16,
        paddingHorizontal: 16,
        paddingVertical: 14,
        fontSize: 18,
        fontWeight: '700',
        color: '#1E293B',
        textAlign: 'center',
    },
    activityGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 12,
    },
    activityBtn: {
        flex: 1,
        minWidth: '45%',
        backgroundColor: '#F1F5F9',
        borderRadius: 16,
        paddingVertical: 16,
        alignItems: 'center',
    },
    activityBtnActive: {
        backgroundColor: '#34D399',
    },
    activityText: {
        fontSize: 15,
        fontWeight: '700',
        color: '#64748B',
        marginBottom: 4,
    },
    activityTextActive: {
        color: '#FFFFFF',
    },
    activitySubText: {
        fontSize: 12,
        fontWeight: '500',
        color: '#94A3B8',
    },
    activitySubTextActive: {
        color: 'rgba(255,255,255,0.8)',
    },
    infoText: {
        fontSize: 13,
        color: '#94A3B8',
        lineHeight: 20,
        textAlign: 'center',
        marginTop: 16,
        paddingHorizontal: 10,
    },
    bottomBar: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        backgroundColor: '#FFFFFF',
        paddingHorizontal: 24,
        paddingTop: 16,
        paddingBottom: Platform.OS === 'ios' ? 34 : 24,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: -10 },
        shadowOpacity: 0.05,
        shadowRadius: 20,
        elevation: 10,
    },
    tdeeBox: {
        flex: 1,
    },
    tdeeLabel: {
        fontSize: 12,
        fontWeight: '600',
        color: '#64748B',
        marginBottom: 4,
    },
    tdeeValue: {
        fontSize: 24,
        fontWeight: '800',
        color: '#1E293B',
    },
    tdeeUnit: {
        fontSize: 14,
        fontWeight: '600',
        color: '#94A3B8',
    },
    saveBtn: {
        backgroundColor: '#34D399',
        paddingVertical: 16,
        paddingHorizontal: 28,
        borderRadius: 100,
        shadowColor: '#34D399',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.4,
        shadowRadius: 12,
        elevation: 8,
    },
    saveBtnText: {
        fontSize: 16,
        fontWeight: '700',
        color: '#FFFFFF',
    },
    clearBtn: {
        marginTop: 32,
        backgroundColor: '#FEE2E2',
        borderRadius: 16,
        paddingVertical: 16,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
    },
    clearBtnPressed: {
        opacity: 0.7,
    },
    clearBtnText: {
        fontSize: 16,
        fontWeight: '700',
        color: '#EF4444',
    },
});
