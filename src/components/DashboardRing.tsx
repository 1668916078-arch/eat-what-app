import React, { useEffect } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import Animated, {
    useSharedValue,
    useAnimatedProps,
    withSpring,
} from 'react-native-reanimated';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

interface DashboardRingProps {
    value: number;
    max: number;
    label: string;
    color: string;
    size?: number;
}

export default function DashboardRing({
    value,
    max,
    label,
    color,
    size = 120,
}: DashboardRingProps) {
    const strokeWidth = size / 10; // Changed from size * 0.08 to size / 10 as per instruction
    const radius = (size - strokeWidth) / 2;
    const circumference = radius * 2 * Math.PI;

    const animatedValue = useSharedValue(value);

    useEffect(() => {
        animatedValue.value = withSpring(value, {
            damping: 15,
            stiffness: 100,
            mass: 1,
        });
    }, [value]);

    const animatedProps = useAnimatedProps(() => {
        // Handle max=0 avoiding division by zero
        const safeMax = max === 0 ? 1 : max;
        // Normalize between 0 and 1. If value is negative, progress is 0 (empty ring)
        const normalizedProgress = Math.max(0, Math.min(animatedValue.value / safeMax, 1));
        const strokeDashoffset = circumference - normalizedProgress * circumference;

        return {
            strokeDashoffset,
        };
    });

    return (
        <View style={[styles.container, { width: size, height: size }]}>
            <View style={[styles.glowWrapper, { shadowColor: color }]}>
                <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
                    {/* Background Track */}
                    <Circle
                        cx={size / 2}
                        cy={size / 2}
                        r={radius}
                        stroke="#F1F5F9" // 极浅冷灰轨道
                        strokeWidth={strokeWidth}
                        fill="none"
                        strokeLinecap="round"
                    />
                    {/* Foreground Animated Progress */}
                    <AnimatedCircle
                        cx={size / 2}
                        cy={size / 2}
                        r={radius}
                        strokeWidth={strokeWidth}
                        fill="none"
                        stroke={color}
                        strokeLinecap="round"
                        strokeDasharray={circumference}
                        animatedProps={animatedProps}
                        transform={`rotate(-90 ${size / 2} ${size / 2})`}
                    />
                </Svg>
            </View>

            {/* Center Content */}
            <View style={styles.centerTextContainer}>
                <Text style={[styles.valueText, { fontSize: size * 0.28, color: value < 0 ? '#FB923C' : '#1E293B' }]}>
                    {value}
                </Text>
                <Text style={[styles.label, { fontSize: size * 0.1 }]} numberOfLines={1}>
                    {label}
                </Text>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        justifyContent: 'center',
        alignItems: 'center',
    },
    glowWrapper: {
        shadowColor: '#94A3B8',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.1,
        shadowRadius: 12,
        elevation: 2,
    },
    centerTextContainer: {
        position: 'absolute',
        justifyContent: 'center',
        alignItems: 'center',
        paddingHorizontal: 8,
    },
    valueText: {
        fontWeight: '800',
        color: '#1E293B', // 深炭灰
        letterSpacing: -0.5,
    },
    label: {
        fontWeight: '500',
        color: '#64748B', // 浅灰蓝
        marginTop: 2,
    },
});
