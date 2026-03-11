import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useVibeStore } from '@/src/store/useVibeStore';

export default function MacrosCard() {
    const macros = useVibeStore((s) => s.macros);

    // Goal amounts (example targets, could be dynamic later)
    const TARGET_PRO = 60;
    const TARGET_CARB = 150;
    const TARGET_FAT = 50;

    const proPct = Math.min((macros.protein / TARGET_PRO) * 100, 100) || 0;
    const carbPct = Math.min((macros.carbs / TARGET_CARB) * 100, 100) || 0;
    const fatPct = Math.min((macros.fat / TARGET_FAT) * 100, 100) || 0;

    return (
        <View style={styles.card}>
            <View style={styles.header}>
                <Text style={styles.title}>🥗 营养摄入</Text>
            </View>

            <View style={styles.macrosCol}>
                {/* Carbs */}
                <View style={styles.macroRow}>
                    <View style={styles.labelGroup}>
                        <Text style={styles.macroLabel}>碳水</Text>
                        <Text style={styles.macroValue}>{macros.carbs}g</Text>
                    </View>
                    <View style={styles.track}>
                        <View style={[styles.bar, { backgroundColor: '#FB923C', width: `${carbPct}%` }]} />
                    </View>
                </View>

                {/* Protein */}
                <View style={styles.macroRow}>
                    <View style={styles.labelGroup}>
                        <Text style={styles.macroLabel}>蛋白</Text>
                        <Text style={styles.macroValue}>{macros.protein}g</Text>
                    </View>
                    <View style={styles.track}>
                        <View style={[styles.bar, { backgroundColor: '#34D399', width: `${proPct}%` }]} />
                    </View>
                </View>

                {/* Fat */}
                <View style={styles.macroRow}>
                    <View style={styles.labelGroup}>
                        <Text style={styles.macroLabel}>脂肪</Text>
                        <Text style={styles.macroValue}>{macros.fat}g</Text>
                    </View>
                    <View style={styles.track}>
                        <View style={[styles.bar, { backgroundColor: '#38BDF8', width: `${fatPct}%` }]} />
                    </View>
                </View>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    card: {
        backgroundColor: '#FFFFFF',
        borderRadius: 24,
        padding: 14,
        width: '100%',
        flex: 1,
        borderWidth: 1,
        borderColor: '#F1F5F9',
    },
    header: {
        marginBottom: 12, // Tighter header
    },
    title: {
        fontSize: 13, // Smaller title
        fontWeight: '700',
        color: '#94A3B8', // Lighter color as requested
    },
    macrosCol: {
        flexDirection: 'column',
        justifyContent: 'space-between',
        flex: 1, // Spread evenly
        gap: 8,
    },
    macroRow: {
        flexDirection: 'column',
    },
    labelGroup: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'baseline',
        marginBottom: 4,
    },
    macroLabel: {
        fontSize: 12,
        fontWeight: '600',
        color: '#64748B',
    },
    macroValue: {
        fontSize: 14,
        fontWeight: '700',
        color: '#1E293B',
    },
    track: {
        width: '100%',
        height: 6,
        backgroundColor: '#F1F5F9',
        borderRadius: 3,
        overflow: 'hidden',
    },
    bar: {
        height: '100%',
        borderRadius: 3,
    },
});
