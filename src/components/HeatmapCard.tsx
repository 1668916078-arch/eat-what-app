import React, { useState } from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';

interface DayData {
    date: string;
    netCalories: number;
}

interface HeatmapCardProps {
    data: DayData[];
    totalCalories: number;
}

export default function HeatmapCard({ data, totalCalories }: HeatmapCardProps) {
    const [selectedDate, setSelectedDate] = useState<DayData | null>(null);

    // Determines color and opacity based on value
    const getBlockStyle = (calories: number) => {
        if (calories === 0) {
            return { backgroundColor: '#F1F5F9' }; // 极浅的冷灰色 (未记录或正好平衡)
        }
        if (calories < 0) {
            // 达成缺口 (Mint Green)
            // The more the deficit, the more opaque (darker) it gets, up to 1
            const intensity = Math.min(Math.abs(calories) / 1000, 1);
            // using hsla to just adjust opacity or we can use fixed hex. Let's use rgba
            // #34D399 = 52, 211, 153
            const opacity = Math.max(0.3, intensity); // at least 0.3 so it's visible
            return { backgroundColor: `rgba(52, 211, 153, ${opacity})` };
        } else {
            // 偶尔放纵 (Coral Pink)
            const intensity = Math.min(calories / 1000, 1);
            // #FB7185 = 251, 113, 133
            const opacity = Math.max(0.3, intensity);
            return { backgroundColor: `rgba(251, 113, 133, ${opacity})` };
        }
    };

    return (
        <View style={styles.card}>
            <View style={styles.header}>
                <Text style={styles.title}>🗓️ 30天能量热力图</Text>
                <Text style={styles.totalText}>
                    本月累计：
                    <Text style={[
                        styles.totalValue,
                        totalCalories < 0 ? styles.deficitColor : styles.surplusColor
                    ]}>
                        {totalCalories > 0 ? '+' : ''}{totalCalories} kcal
                    </Text>
                </Text>
            </View>

            <View style={styles.gridContainer}>
                {data.map((day, index) => (
                    <Pressable
                        key={index}
                        style={[styles.dayBlock, getBlockStyle(day.netCalories)]}
                        onPress={() => setSelectedDate(day)}
                    >
                        {/* Selected overlay border could go here if wanted */}
                    </Pressable>
                ))}
            </View>

            <View style={styles.legendContainer}>
                <View style={styles.legendItem}>
                    <View style={[styles.legendBox, { backgroundColor: '#F1F5F9' }]} />
                    <Text style={styles.legendText}>未记录</Text>
                </View>
                <View style={styles.legendItem}>
                    <View style={[styles.legendBox, { backgroundColor: '#34D399' }]} />
                    <Text style={styles.legendText}>达成缺口</Text>
                </View>
                <View style={styles.legendItem}>
                    <View style={[styles.legendBox, { backgroundColor: '#FB7185' }]} />
                    <Text style={styles.legendText}>偶尔放纵</Text>
                </View>
            </View>

            {selectedDate && (
                <View style={styles.selectedContainer}>
                    <Text style={styles.selectedDate}>{selectedDate.date}</Text>
                    <Text style={[
                        styles.selectedValue,
                        selectedDate.netCalories < 0 ? styles.deficitColor : (selectedDate.netCalories > 0 ? styles.surplusColor : styles.neutralColor)
                    ]}>
                        {selectedDate.netCalories > 0 ? '+' : ''}{selectedDate.netCalories} kcal
                    </Text>
                </View>
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    card: {
        backgroundColor: '#FFFFFF',
        borderRadius: 24,
        padding: 20,
        marginHorizontal: 20,
        marginTop: 20,
        marginBottom: 20,
        shadowColor: '#94A3B8',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.05, // 极其微弱的弥散阴影
        shadowRadius: 10,
        elevation: 2,
        borderWidth: 1,
        borderColor: '#F1F5F9', // Subtle border matching Bento style
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'baseline',
        marginBottom: 20,
    },
    title: {
        fontSize: 16,
        fontWeight: '700',
        color: '#1E293B',
    },
    totalText: {
        fontSize: 12,
        fontWeight: '600',
        color: '#64748B',
    },
    totalValue: {
        fontSize: 14,
        fontWeight: '800',
    },
    deficitColor: {
        color: '#34D399', // Mint green
    },
    surplusColor: {
        color: '#FB7185', // Coral pink
    },
    neutralColor: {
        color: '#94A3B8',
    },
    gridContainer: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 8,
        justifyContent: 'flex-start',
    },
    dayBlock: {
        width: 24,
        height: 24,
        borderRadius: 6,
    },
    legendContainer: {
        flexDirection: 'row',
        justifyContent: 'flex-end',
        alignItems: 'center',
        marginTop: 20,
        gap: 12,
    },
    legendItem: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
    },
    legendBox: {
        width: 10,
        height: 10,
        borderRadius: 3,
    },
    legendText: {
        fontSize: 12,
        color: '#94A3B8',
        fontWeight: '500',
    },
    selectedContainer: {
        marginTop: 16,
        paddingTop: 16,
        borderTopWidth: 1,
        borderTopColor: '#F1F5F9',
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    selectedDate: {
        fontSize: 14,
        color: '#64748B',
        fontWeight: '600',
    },
    selectedValue: {
        fontSize: 16,
        fontWeight: '800',
    },
});
