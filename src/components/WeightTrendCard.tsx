import React, { useMemo } from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import Svg, { Path, Defs, LinearGradient, Stop } from 'react-native-svg';
import * as d3Shape from 'd3-shape';
import { useVibeStore } from '@/src/store/useVibeStore';

interface WeightLog {
    date: string;
    weight: number;
}

interface Props {
    onPressAdd: () => void;
}

export default function WeightTrendCard({ onPressAdd }: Props) {
    const weightLogs = useVibeStore((s) => s.weightLogs);

    // UI Layout dimensions
    const width = 300; // Abstract width used for d3 scales
    const height = 50; // Compressed height

    const latestWeight = weightLogs.length > 0
        ? weightLogs[weightLogs.length - 1].weight.toFixed(1)
        : '--';

    const pathData = useMemo(() => {
        if (weightLogs.length < 2) return null;

        // Find min and max for scaling
        const weights = weightLogs.map((l) => l.weight);
        const minW = Math.min(...weights);
        const maxW = Math.max(...weights);
        const rangeW = maxW - minW === 0 ? 1 : maxW - minW;

        // Pad min and max so the chart doesn't touch the very top/bottom
        const paddedMin = minW - (rangeW * 0.2);
        const paddedMax = maxW + (rangeW * 0.2);
        const finalRange = paddedMax - paddedMin;

        // Create mapping functions from data space to pixel space
        const xScale = (index: number) => (index / (weightLogs.length - 1)) * width;
        const yScale = (val: number) => height - ((val - paddedMin) / finalRange) * height;

        // Generate the smooth curve
        const lineGenerator = d3Shape
            .line<WeightLog>()
            .x((_: any, i: number) => xScale(i))
            .y((d: WeightLog) => yScale(d.weight))
            .curve(d3Shape.curveMonotoneX); // Smooth bezier

        const pathStr = lineGenerator(weightLogs);
        if (!pathStr) return null;

        // Generate the fill area underneath the curve (closing it down to y=height)
        const areaGenerator = d3Shape
            .area<WeightLog>()
            .x((_: any, i: number) => xScale(i))
            .y0(height) // Bottom base
            .y1((d: WeightLog) => yScale(d.weight))
            .curve(d3Shape.curveMonotoneX);

        const areaStr = areaGenerator(weightLogs);

        return { line: pathStr, area: areaStr };
    }, [weightLogs]);

    return (
        <View style={styles.card}>
            {/* Value Overlay */}
            <View style={styles.valueOverlay}>
                <Pressable style={styles.weightActionRow} onPress={onPressAdd} hitSlop={15}>
                    <Text style={styles.latestWeight}>{latestWeight} <Text style={styles.unit}>kg</Text></Text>
                </Pressable>
            </View>

            {/* Chart Area */}
            <View style={styles.chartContainer}>
                {pathData ? (
                    <Svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none">
                        <Defs>
                            <LinearGradient id="glowGradient" x1="0" y1="0" x2="0" y2="1">
                                <Stop offset="0" stopColor="#34D399" stopOpacity="0.4" />
                                <Stop offset="1" stopColor="#34D399" stopOpacity="0.0" />
                            </LinearGradient>
                        </Defs>

                        {/* Area Fill */}
                        <Path
                            d={pathData.area || ''}
                            fill="url(#glowGradient)"
                        />

                        {/* Line Stroke */}
                        <Path
                            d={pathData.line}
                            fill="none"
                            stroke="#34D399"
                            strokeWidth={4}
                            strokeLinecap="round"
                            strokeLinejoin="round"
                        />
                    </Svg>
                ) : (
                    <View style={styles.emptyContainer}>
                        <Text style={styles.emptyText}>记录两次以生成柔和趋势</Text>
                    </View>
                )}
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    card: {
        backgroundColor: '#FFFFFF',
        borderRadius: 24,
        paddingHorizontal: 16,
        paddingTop: 6,
        paddingBottom: 2,
        width: '100%',
        flex: 1,
        position: 'relative',
        borderWidth: 1,
        borderColor: '#F1F5F9',
    },
    valueOverlay: {
        position: 'absolute',
        top: 10,
        right: 16,
        zIndex: 10,
    },
    weightActionRow: {
        flexDirection: 'row',
        alignItems: 'baseline',
    },
    latestWeight: {
        fontSize: 16,
        fontWeight: '800',
        color: '#1E293B',
    },
    unit: {
        fontSize: 12,
        fontWeight: '600',
        color: '#94A3B8',
        marginLeft: 2,
    },
    chartContainer: {
        flex: 1,
        width: '100%',
        marginTop: 10,
        overflow: 'hidden',
        borderBottomLeftRadius: 16,
        borderBottomRightRadius: 16,
    },
    emptyContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    emptyText: {
        color: '#94A3B8',
        fontSize: 12,
    },
});
