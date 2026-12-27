import { useCallback, useEffect, useRef, useState } from 'react';
import { transcribeAudio } from '../services/voiceService.js';

/**
 * Manages browser microphone capture and voice transcription UI states.
 * States: 'idle' | 'recording' | 'stopped' | 'transcribing' | 'ready' | 'error'.
 */
const MAX_RECORDING_SECONDS = 30;

export function useVoiceInput({ onTranscriptReady } = {}) {
  const [status, setStatus] = useState('idle');
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [errorMessage, setErrorMessage] = useState(null);
  const [languageCode, setLanguageCode] = useState(null);
  const [recordingLimitReached, setRecordingLimitReached] = useState(false);

  const mediaRecorderRef = useRef(null);
  const streamRef = useRef(null);
  const chunksRef = useRef([]);
  const timerRef = useRef(null);
  const elapsedRef = useRef(0);
  const cancelledRef = useRef(false);
  const recordingFailedRef = useRef(false);
  const transcriptionInFlightRef = useRef(false);

  const clearTimer = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const stopTracks = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
  }, []);

  const transcribeBlob = useCallback(async (audioBlob, durationSeconds) => {
    if (!audioBlob || transcriptionInFlightRef.current) return;
    transcriptionInFlightRef.current = true;
    setStatus('transcribing');
    setErrorMessage(null);

    try {
      const result = await transcribeAudio(audioBlob, { durationSeconds });
      const text = typeof result?.text === 'string' ? result.text.trim() : '';
      if (!text) {
        throw new Error('The transcription service returned no text. Please try again.');
      }
      setLanguageCode(result.languageCode || null);
      setStatus('ready');
      onTranscriptReady?.(text, result.languageCode || null);
    } catch (error) {
      setStatus('error');
      setErrorMessage(error?.message || 'Transcription failed. Please try again.');
    } finally {
      transcriptionInFlightRef.current = false;
    }
  }, [onTranscriptReady]);

  useEffect(() => {
    return () => {
      clearTimer();
      cancelledRef.current = true;
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        mediaRecorderRef.current.stop();
      }
      stopTracks();
    };
  }, [clearTimer, stopTracks]);

  const startRecording = useCallback(async () => {
    setErrorMessage(null);
    setLanguageCode(null);
    setRecordingLimitReached(false);

    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices?.getUserMedia ||
      typeof MediaRecorder === 'undefined'
    ) {
      setStatus('error');
      setErrorMessage('Voice recording is not supported in this browser.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      chunksRef.current = [];
      cancelledRef.current = false;
      recordingFailedRef.current = false;
      elapsedRef.current = 0;
      setElapsedSeconds(0);

      const supportedTypes = [
        'audio/webm;codecs=opus',
        'audio/webm',
        'audio/ogg;codecs=opus',
        'audio/mp4',
      ];
      const mimeType = supportedTypes.find((type) => MediaRecorder.isTypeSupported?.(type));
      const recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          chunksRef.current.push(event.data);
        }
      };

      recorder.onerror = () => {
        recordingFailedRef.current = true;
        cancelledRef.current = true;
        clearTimer();
        stopTracks();
        chunksRef.current = [];
        setStatus('error');
        setErrorMessage('The microphone recording failed. Please try again.');
      };

      recorder.onstop = async () => {
        clearTimer();
        const trackStates = (streamRef.current?.getAudioTracks() || []).map((track) => ({
          enabled: track.enabled,
          muted: track.muted,
          readyState: track.readyState,
        }));
        stopTracks();

        if (cancelledRef.current) {
          chunksRef.current = [];
          if (recordingFailedRef.current) {
            setStatus('error');
          } else {
            setStatus('idle');
            setElapsedSeconds(0);
          }
          return;
        }

        const durationSeconds = elapsedRef.current;
        const recordedMimeType = recorder.mimeType || 'audio/webm';
        const audioBlob = new Blob(chunksRef.current, { type: recordedMimeType });
        chunksRef.current = [];

        if (import.meta.env.DEV) {
          console.info('[voice] recording captured', {
            durationSeconds,
            sizeBytes: audioBlob.size,
            mimeType: recordedMimeType,
            tracks: trackStates,
          });
        }

        setStatus('stopped');
        await new Promise((resolve) => setTimeout(resolve, 350));
        if (cancelledRef.current) return;
        await transcribeBlob(audioBlob, durationSeconds);
      };

      recorder.start();
      setStatus('recording');

      timerRef.current = setInterval(() => {
        const nextSeconds = Math.min(MAX_RECORDING_SECONDS, elapsedRef.current + 1);
        elapsedRef.current = nextSeconds;
        setElapsedSeconds(nextSeconds);
        if (nextSeconds >= MAX_RECORDING_SECONDS) {
          setRecordingLimitReached(true);
          setStatus('stopped');
          clearTimer();
          if (recorder.state !== 'inactive') recorder.stop();
        }
      }, 1000);
    } catch (error) {
      clearTimer();
      stopTracks();
      setStatus('error');
      if (error?.name === 'NotAllowedError' || error?.name === 'PermissionDeniedError') {
        setErrorMessage(
          'Microphone permission denied. Allow microphone access in your browser settings to record.',
        );
      } else if (error?.name === 'NotFoundError') {
        setErrorMessage('No microphone was found on this device.');
      } else {
        setErrorMessage(error?.message || 'Could not start microphone recording.');
      }
    }
  }, [clearTimer, stopTracks, transcribeBlob]);

  const stopRecording = useCallback(() => {
    const recorder = mediaRecorderRef.current;
    if (recorder && recorder.state !== 'inactive') {
      setStatus('stopped');
      recorder.stop();
    }
  }, []);

  const cancelRecording = useCallback(() => {
    cancelledRef.current = true;
    clearTimer();
    const recorder = mediaRecorderRef.current;
    if (recorder && recorder.state !== 'inactive') {
      recorder.stop();
    } else {
      stopTracks();
      setStatus('idle');
      setElapsedSeconds(0);
    }
  }, [clearTimer, stopTracks]);

  const resetVoiceState = useCallback(() => {
    setStatus('idle');
    setErrorMessage(null);
    setElapsedSeconds(0);
    setLanguageCode(null);
    setRecordingLimitReached(false);
  }, []);

  const formattedDuration = `${String(Math.floor(elapsedSeconds / 60)).padStart(2, '0')}:${String(
    elapsedSeconds % 60,
  ).padStart(2, '0')}`;

  return {
    status,
    elapsedSeconds,
    formattedDuration,
    errorMessage,
    languageCode,
    recordingLimitReached,
    startRecording,
    stopRecording,
    cancelRecording,
    resetVoiceState,
  };
}
