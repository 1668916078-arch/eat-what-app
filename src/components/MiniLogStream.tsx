import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Animated, { FadeInDown, Layout } from 'react-native-reanimated';
import { useVibeStore } from '@/src/store/useVibeStore';

export default function MiniLogStream() {
    const recentLogs = useVibeStore((s) => s.recentLogs);

    if (!recentLogs || recentLogs.length === 0) {
        return null;
    }

    return (
        <View style={styles.container}>
            {recentLogs.map((log) => {
                const isPositive = log.cal > 0;
                const sign = isPositive ? '+' : '';

                return (
                    <Animated.View
                        key={log.id}
                        entering={FadeInDown.duration(400).springify()}
                        layout={Layout.springify().damping(15)}
                        style={styles.logRow}
                    >
                        <View style={styles.leftContent}>
                            <Text style={styles.icon}>{log.icon}</Text>
                            <Text style={styles.desc} numberOfLines={1}>
                                {log.desc}
                            </Text>
                        </View>
                        <Text style={[styles.cal, isPositive ? styles.calPos : styles.calNeg]}>
                            {sign}{log.cal}
                        </Text>
                    </Animated.View>
                );
            })}
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        width: '100%',
        paddingHorizontal: 40,
        marginTop: -20, // 拉近与上方圆环的距离
        marginBottom: 20, // 与下方录音按钮保持间距
        alignItems: 'center',
    },
    // 极其克制的 UI 设计：无背景，无实线边框
    logRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        width: '100%',
        paddingVertical: 10,
        backgroundColor: 'transparent',
    },
    leftContent: {
        flexDirection: 'row',
        alignItems: 'center',
        flex: 1,
    },
    icon: {
        fontSize: 18,
        marginRight: 12,
    },
    desc: {
        fontSize: 15,
        fontWeight: '500',
        color: '#64748B', // 使用浅灰蓝，适应白天模式
        flexShrink: 1,
    },
    cal: {
        fontSize: 16,
        fontWeight: '600',
        fontVariant: ['tabular-nums'],
    },
    // 食物摄入为正 (稍微警惕的颜色，但保持柔和)
    calPos: {
        color: '#FB923C', // 温暖橘
    },
    // 运动消耗为负 (健康的颜色)
    calNeg: {
        color: '#34D399', // 强调绿
    },
});
