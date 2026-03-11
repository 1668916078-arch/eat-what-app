import { create } from 'zustand';
import { persist, createJSONStorage, type StateStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';

const storage: StateStorage = {
    getItem: async (name: string): Promise<string | null> => {
        return (await AsyncStorage.getItem(name)) ?? null;
    },
    setItem: async (name: string, value: string): Promise<void> => {
        await AsyncStorage.setItem(name, value);
    },
    removeItem: async (name: string): Promise<void> => {
        await AsyncStorage.removeItem(name);
    },
};

// ---------------------------------------------------------------------------
// State Shape
// ---------------------------------------------------------------------------

export interface VibeLog {
    id: string;
    icon: string;
    desc: string;
    cal: number;
}

export interface UserProfile {
    gender: 'male' | 'female';
    age: number;
    height: number; // cm
    weight: number; // kg
    activityLevel: number; // multiplier, e.g. 1.2
}

interface VibeState {
    /** User physical profile for TDEE calculation */
    userProfile: UserProfile;
    /** Total Daily Energy Expenditure (kcal) */
    tdee: number;
    /** Today's total calorie intake (food) */
    intakeCalories: number;
    /** Today's active calorie burn (exercise) */
    burnCalories: number;
    /** Current calorie deficit for today (kcal). Will initialize to TDEE */
    currentDeficit: number;
    /** Total active minutes for today */
    activeMinutes: number;
    /** Number of glasses of water drunk today (max 8) */
    waterIntake: number;
    /** Historical weight logs */
    weightLogs: { date: string; weight: number }[];
    /** Today's general nutrition status/vibe */
    nutritionStatus: string;
    /** Current macros tracking (grams) */
    macros: { protein: number; carbs: number; fat: number };
    /** Motivational / status message shown in the header */
    vibeMessage: string;
    /** Recent mini logs (max 3) */
    recentLogs: VibeLog[];
    /** The last date the user was active, used for daily resets */
    lastActiveDate: string;
    /** Current consecutive days of logging */
    streakDays: number;

    // Actions
    updateProfile: (profile: Partial<UserProfile>) => void;
    updateCalories: (change: number) => void;
    updateDashboard: (activeMins: number, status: string) => void;
    updateMacros: (newMacros: { protein: number; carbs: number; fat: number }) => void;
    setVibeMessage: (msg: string) => void;
    addLog: (log: VibeLog) => void;
    addWater: () => void;
    logWeight: (weight: number) => void;
    checkAndResetDaily: () => void;
    clearAllData: () => void;
}

// ---------------------------------------------------------------------------
// Zustand Store
// ---------------------------------------------------------------------------

export const useVibeStore = create<VibeState>()(
    persist(
        (set) => ({
            userProfile: {
                gender: 'male',
                age: 25,
                height: 175,
                weight: 70,
                activityLevel: 1.2,
            },
            tdee: 2000,
            intakeCalories: 0,
            burnCalories: 0,
            currentDeficit: 2000,
            activeMinutes: 0,
            waterIntake: 0,
            weightLogs: [],
            nutritionStatus: '未记录',
            macros: { protein: 0, carbs: 0, fat: 0 },
            vibeMessage: '准备好开始今天的记录了吗？',
            recentLogs: [],
            lastActiveDate: new Date().toDateString(),
            streakDays: 0,

            updateProfile: (profileUpdates) => set((state) => {
                const newProfile = { ...state.userProfile, ...profileUpdates };

                // Calculate BMR using Mifflin-St Jeor Equation
                let bmr = (10 * newProfile.weight) + (6.25 * newProfile.height) - (5 * newProfile.age);
                bmr += newProfile.gender === 'male' ? 5 : -161;

                const newTdee = Math.round(bmr * newProfile.activityLevel);

                // Re-adjust current deficit based on new TDEE but keeping today's consumption logic
                const newDeficit = newTdee - state.intakeCalories + state.burnCalories;

                return {
                    userProfile: newProfile,
                    tdee: newTdee,
                    currentDeficit: newDeficit
                };
            }),

            updateCalories: (change) => set((state) => {
                const newIntake = change > 0 ? state.intakeCalories + change : state.intakeCalories;
                const newBurn = change < 0 ? state.burnCalories + Math.abs(change) : state.burnCalories;
                const newDeficit = state.tdee - newIntake + newBurn;
                return {
                    intakeCalories: newIntake,
                    burnCalories: newBurn,
                    currentDeficit: newDeficit
                };
            }),
            updateDashboard: (activeMins, status) => set((state) => ({
                activeMinutes: state.activeMinutes + activeMins,
                nutritionStatus: status !== '未记录' ? status : state.nutritionStatus
            })),
            updateMacros: (newMacros) => set((state) => ({
                macros: {
                    protein: state.macros.protein + (newMacros.protein || 0),
                    carbs: state.macros.carbs + (newMacros.carbs || 0),
                    fat: state.macros.fat + (newMacros.fat || 0),
                }
            })),
            setVibeMessage: (msg) => set({ vibeMessage: msg }),
            addLog: (log) => set((state) => ({
                // 每次推入头部，最多保留 3 条
                recentLogs: [log, ...state.recentLogs].slice(0, 3)
            })),
            addWater: () => set((state) => ({
                waterIntake: Math.min(state.waterIntake + 1, 8)
            })),
            logWeight: (weight) => set((state) => {
                const todayStr = new Date().toISOString().split('T')[0];
                // Filter out any existing log for today, then add the new one, finally sort
                const updatedLogs = state.weightLogs
                    .filter((log) => log.date !== todayStr)
                    .concat({ date: todayStr, weight });

                updatedLogs.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
                return { weightLogs: updatedLogs };
            }),
            checkAndResetDaily: () => set((state) => {
                const todayStr = new Date().toDateString();
                if (state.lastActiveDate === todayStr) {
                    return {}; // 同一天，无操作
                }

                const today = new Date(todayStr); // 剥离具体时间，只保留日期
                const lastDate = new Date(state.lastActiveDate);
                const diffTime = Math.abs(today.getTime() - lastDate.getTime());
                const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

                let newStreak = state.streakDays;
                if (diffDays === 1) {
                    newStreak += 1; // 连续打卡
                } else if (diffDays > 1) {
                    newStreak = 0; // 断签了
                }

                return {
                    currentDeficit: state.tdee,
                    intakeCalories: 0,
                    burnCalories: 0,
                    activeMinutes: 0,
                    waterIntake: 0,
                    nutritionStatus: '未记录',
                    macros: { protein: 0, carbs: 0, fat: 0 },
                    recentLogs: [],
                    vibeMessage: '新的一天，准备好倾听你的声音啦！',
                    lastActiveDate: todayStr,
                    streakDays: newStreak,
                };
            }),
            clearAllData: () => set((state) => ({
                intakeCalories: 0,
                burnCalories: 0,
                currentDeficit: state.tdee,
                activeMinutes: 0,
                waterIntake: 0,
                weightLogs: [],
                recentLogs: [],
                macros: { protein: 0, carbs: 0, fat: 0 },
                nutritionStatus: '未记录',
                vibeMessage: '数据已清空，准备好重新开始吧！',
                streakDays: 0,
            })),
        }),
        {
            name: 'how-much-to-eat-storage',
            storage: createJSONStorage(() => storage),
        },
    ),
);
