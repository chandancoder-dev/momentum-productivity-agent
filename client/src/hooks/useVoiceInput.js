import { useCallback, useEffect, useRef, useState } from 'react';
import { transcribeAudio } from '../services/voiceService.js';

/**
 * Manages browser microphone capture and voice transcription UI states.
 * States: 'idle' | 'recording' | 'processing' | 'ready' | 'error'.
 */
export function useVoiceInput({ onTranscriptReady } = {}) {
  const [status, setStatus] = useState('idle');
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [errorMessage, setErrorMessage] = useState(null);
  const [lastAudioMeta, setLastAudioMeta] = useState(null);

  const mediaRecorderRef = useRef(null);
  const streamRef = useRef(null);
  const chunksRef = useRef([]);
  const timerRef = useRef(null);
  const elapsedRef = useRef(0);
  const cancelledRef = useRef(false);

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
    setLastAudioMeta(null);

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
      elapsedRef.current = 0;
      setElapsedSeconds(0);

      const recorder = new MediaRecorder(stream);
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          chunksRef.current.push(event.data);
        }
      };

      recorder.onstop = async () => {
        clearTimer();
        stopTracks();

        if (cancelledRef.current) {
          chunksRef.current = [];
          setStatus('idle');
          setElapsedSeconds(0);
          return;
        }

        const durationSeconds = elapsedRef.current;
        const mimeType = recorder.mimeType || 'audio/webm';
        const audioBlob = new Blob(chunksRef.current, { type: mimeType });
        chunksRef.current = [];

        setLastAudioMeta({
          durationSeconds,
          sizeBytes: audioBlob.size,
          mimeType,
        });

        setStatus('processing');

        try {
          const result = await transcribeAudio(audioBlob, { durationSeconds });
          const text = typeof result?.text === 'string' ? result.text.trim() : '';
          if (!text) {
            throw new Error('No speech was detected. Please try again.');
          }
          setStatus('ready');
          if (onTranscriptReady) {
            onTranscriptReady(text);
          }
        } catch (error) {
          setStatus('error');
          setErrorMessage(error?.message || 'Transcription failed. Please try again.');
        }
      };

      recorder.start();
      setStatus('recording');

      timerRef.current = setInterval(() => {
        elapsedRef.current += 1;
        setElapsedSeconds(elapsedRef.current);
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
  }, [clearTimer, onTranscriptReady, stopTracks]);

  const stopRecording = useCallback(() => {
    const recorder = mediaRecorderRef.current;
    if (recorder && recorder.state !== 'inactive') {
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
  }, []);

  const formattedDuration = `${String(Math.floor(elapsedSeconds / 60)).padStart(2, '0')}:${String(
    elapsedSeconds % 60,
  ).padStart(2, '0')}`;

  return {
    status,
    elapsedSeconds,
    formattedDuration,
    errorMessage,
    lastAudioMeta,
    startRecording,
    stopRecording,
    cancelRecording,
    resetVoiceState,
  };
}
