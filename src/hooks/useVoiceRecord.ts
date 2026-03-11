import { useState, useRef, useCallback } from 'react';
import { Audio } from 'expo-av';

/**
 * Custom hook that encapsulates expo-av audio recording logic.
 *
 * Usage:
 *   const { isRecording, recordingUri, startRecording, stopRecording } = useVoiceRecord();
 *
 * - Call `startRecording()` on press-in (requests mic permission, sets audio mode, begins capture).
 * - Call `stopRecording()` on press-out (stops capture, returns URI, resets audio mode).
 */
export function useVoiceRecord() {
    const [isRecording, setIsRecording] = useState(false);
    const [recordingUri, setRecordingUri] = useState<string | null>(null);

    // Ref keeps the Recording instance alive across renders without causing re-renders.
    const recordingRef = useRef<Audio.Recording | null>(null);

    // ── Start Recording ──────────────────────────────────────────────────────
    const startRecording = useCallback(async () => {
        try {
            // 1. Request microphone permission
            const { status } = await Audio.requestPermissionsAsync();
            if (status !== 'granted') {
                console.warn('[VibeSensor] Microphone permission denied');
                return;
            }

            // 2. Configure audio mode (iOS silent-mode support)
            await Audio.setAudioModeAsync({
                allowsRecordingIOS: true,
                playsInSilentModeIOS: true,
            });

            // 3. Create and start recording with HIGH_QUALITY preset
            const recording = new Audio.Recording();
            await recording.prepareToRecordAsync(
                Audio.RecordingOptionsPresets.HIGH_QUALITY,
            );
            await recording.startAsync();

            recordingRef.current = recording;
            setIsRecording(true);
            setRecordingUri(null);
        } catch (error) {
            console.error('[VibeSensor] Failed to start recording:', error);
        }
    }, []);

    // ── Stop Recording ───────────────────────────────────────────────────────
    const stopRecording = useCallback(async () => {
        try {
            const recording = recordingRef.current;
            if (!recording) return;

            // 1. Stop and unload the recording instance
            await recording.stopAndUnloadAsync();

            // 2. Restore audio mode
            await Audio.setAudioModeAsync({
                allowsRecordingIOS: false,
            });

            // 3. Retrieve and store the audio file URI
            const uri = recording.getURI();
            recordingRef.current = null;
            setIsRecording(false);

            if (uri) {
                setRecordingUri(uri);
                console.log('[VibeSensor] Recording saved:', uri);
            }

            return uri;
        } catch (error) {
            console.error('[VibeSensor] Failed to stop recording:', error);
            setIsRecording(false);
            return null;
        }
    }, []);

    return { isRecording, recordingUri, startRecording, stopRecording };
}
