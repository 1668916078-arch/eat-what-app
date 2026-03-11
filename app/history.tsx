import React, { useMemo } from 'react';
import { View, Text, StyleSheet, FlatList, Pressable } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import HeatmapCard from '@/src/components/HeatmapCard';
import { useVibeStore } from '@/src/store/useVibeStore';

interface DayData {
    date: string;
    netCalories: number;
}

export default function HistoryScreen() {
    const router = useRouter();

    // In the future, we should build actual monthly data from the store logs.
    // For now, to stop the mock data from displaying, we return an empty array or
    // map actual daily logs if available. Since there's no long-term store logs yet,
    // we just use an empty array.
    const monthlyData = useMemo(() => [] as DayData[], []);

    const totalCalories = useMemo(() => {
        return monthlyData.reduce((sum, day) => sum + day.netCalories, 0);
    }, [monthlyData]);

    // Reverse list for the FlatList so newest is on top
    const flatListData = useMemo(() => [...monthlyData].reverse(), [monthlyData]);

    const renderItem = ({ item }: { item: DayData }) => {
        const isDeficit = item.netCalories < 0;
        const isNeutral = item.netCalories === 0;
        const isSurplus = item.netCalories > 0;

        return (
            <View style={styles.listItem}>
                <Text style={styles.listDate}>{item.date}</Text>
                <Text style={[
                    styles.listValue,
                    isDeficit ? styles.deficitColor : (isSurplus ? styles.surplusColor : styles.neutralColor)
                ]}>
                    {isSurplus ? '+' : ''}{item.netCalories} <Text style={styles.listUnit}>kcal</Text>
                </Text>
            </View>
        );
    };

    return (
        <View style={styles.container}>
            {/* Header */}
            <View style={styles.header}>
                <Pressable onPress={() => router.back()} style={styles.backButton} hitSlop={15}>
                    <Ionicons name="chevron-back" size={28} color="#1E293B" />
                </Pressable>
                <Text style={styles.headerTitle}>月度复盘</Text>
                <View style={{ width: 28 }} />
            </View>

            <FlatList
                data={flatListData}
                keyExtractor={(item) => item.date}
                ListHeaderComponent={<HeatmapCard data={monthlyData} totalCalories={totalCalories} />}
                renderItem={renderItem}
                contentContainerStyle={styles.listContent}
                showsVerticalScrollIndicator={false}
            />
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
        paddingTop: 60, // Assuming similar to index.tsx header padding (or use SafeArea)
        paddingBottom: 10,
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
    listContent: {
        paddingBottom: 40,
    },
    listItem: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: 16,
        paddingHorizontal: 24,
        borderBottomWidth: 1,
        borderBottomColor: '#F1F5F9', // Exceedingly clean border
    },
    listDate: {
        fontSize: 15,
        fontWeight: '600',
        color: '#64748B',
    },
    listValue: {
        fontSize: 16,
        fontWeight: '800',
    },
    listUnit: {
        fontSize: 12,
        fontWeight: '600',
        color: '#94A3B8',
    },
    deficitColor: {
        color: '#34D399',
    },
    surplusColor: {
        color: '#FB7185',
    },
    neutralColor: {
        color: '#94A3B8',
    },
});
