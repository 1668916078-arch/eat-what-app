import React from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import Animated, {
    useSharedValue,
    useAnimatedStyle,
    withSpring,
} from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { useVibeStore } from '@/src/store/useVibeStore';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export default function HydrationCard() {
    const waterIntake = useVibeStore((s) => s.waterIntake);
    const addWater = useVibeStore((s) => s.addWater);
    const MAX_WATER = 8;

    const scale = useSharedValue(1);

    const animatedStyle = useAnimatedStyle(() => {
        return {
            transform: [{ scale: scale.value }],
        };
    });

    const handlePressIn = () => {
        scale.value = withSpring(0.96, {
            damping: 15,
            stiffness: 250,
            mass: 0.8,
        });
    };

    const handlePressOut = () => {
        scale.value = withSpring(1, {
            damping: 15,
            stiffness: 250,
            mass: 0.8,
        });

        // Ensure feedback matches action
        if (waterIntake < MAX_WATER) {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            addWater();
        } else {
            // Already full, give a slightly different warning feedback
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
        }
    };

    return (
        <AnimatedPressable
            onPressIn={handlePressIn}
            onPressOut={handlePressOut}
            style={[styles.card, animatedStyle]}
        >
            <View style={styles.leftSection}>
                <Text style={styles.title}>💧 <Text style={styles.progressText}>{waterIntake}/{MAX_WATER}</Text></Text>
            </View>

            <View style={styles.rightSection}>
                {Array.from({ length: MAX_WATER }).map((_, index) => {
                    const isFilled = index < waterIntake;
                    return (
                        <View
                            key={index}
                            style={[
                                styles.waterDrop,
                                isFilled ? styles.waterDropFilled : styles.waterDropEmpty,
                            ]}
                        />
                    );
                })}
            </View>
        </AnimatedPressable>
    );
}

const styles = StyleSheet.create({
    card: {
        flexDirection: 'row',
        backgroundColor: '#FFFFFF',
        borderRadius: 24,
        paddingHorizontal: 16,
        paddingVertical: 8,
        alignItems: 'center',
        justifyContent: 'space-between',
        width: '100%',
        flex: 1,
        borderWidth: 1,
        borderColor: '#F1F5F9',
    },
    leftSection: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    title: {
        fontSize: 13,
        fontWeight: '700',
        color: '#94A3B8', // Lighter color as requested
    },
    progressText: {
        fontSize: 13,
        fontWeight: '600',
        color: '#64748B',
    },
    rightSection: {
        flexDirection: 'row',
        gap: 6,
    },
    waterDrop: {
        width: 10,
        height: 10,
        borderRadius: 5,
    },
    waterDropFilled: {
        backgroundColor: '#38BDF8', // 青蓝 (Filled)
    },
    waterDropEmpty: {
        backgroundColor: '#F1F5F9', // 极浅冷灰 (Empty track)
    },
});
