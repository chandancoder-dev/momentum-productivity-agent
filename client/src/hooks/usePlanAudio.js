import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { synthesizeSpeech } from '../services/api.js';
import { splitSpeechText } from '../utils/splitSpeechText.js';

function buildPlanSpeechText(plan) {
  return [
    plan?.planTitle,
    plan?.goalSummary,
    ...(Array.isArray(plan?.tasks)
      ? plan.tasks.flatMap((task) => [task?.title, task?.description])
      : []),
    plan?.nextAction,
    plan?.encouragement,
  ]
    .filter((part) => typeof part === 'string' && part.trim())
    .join('. ');
}

export function usePlanAudio(plan, languageCode) {
  const speechText = useMemo(() => buildPlanSpeechText(plan), [plan]);
  const [status, setStatus] = useState('idle');
  const [error, setError] = useState('');
  const [audioReady, setAudioReady] = useState(false);
  const audioRef = useRef(null);
  const objectUrlRef = useRef([]);
  const requestControllerRef = useRef(null);

  const releaseAudio = useCallback(() => {
    requestControllerRef.current?.abort();
    requestControllerRef.current = null;
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.onended = null;
      audioRef.current.onerror = null;
      audioRef.current.removeAttribute('src');
      audioRef.current.load();
      audioRef.current = null;
    }
    objectUrlRef.current.forEach((url) => URL.revokeObjectURL(url));
    objectUrlRef.current = [];
  }, []);

  useEffect(() => {
    setStatus('idle');
    setError('');
    setAudioReady(false);
    return releaseAudio;
  }, [languageCode, releaseAudio, speechText]);

  const playAudio = useCallback(async (audio) => {
    if (audio.ended || audio.currentTime >= (audio.duration || Infinity)) {
      audio.currentTime = 0;
    }
    try {
      await audio.play();
      setError('');
      setStatus('playing');
    } catch {
      setStatus('ready');
      setError('Your browser could not start audio. Select Listen to try again.');
    }
  }, []);

  const playChunk = useCallback(async (index) => {
    const url = objectUrlRef.current[index];
    if (!url) {
      setStatus('ended');
      return;
    }
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.onended = null;
      audioRef.current.onerror = null;
      audioRef.current.removeAttribute('src');
      audioRef.current.load();
    }
    const audio = new Audio(url);
    audio.preload = 'auto';
    audioRef.current = audio;
    audio.onended = () => {
      if (index + 1 < objectUrlRef.current.length) {
        void playChunk(index + 1);
      } else {
        setStatus('ended');
      }
    };
    audio.onerror = () => {
      setStatus('error');
      setError('Audio could not be played. Please select Listen to try again.');
    };
    await playAudio(audio);
  }, [playAudio]);

  const togglePlayback = useCallback(async () => {
    if (status === 'loading') return;
    setError('');

    if (audioRef.current && status !== 'ended' && status !== 'stopped' && status !== 'error') {
      if (!audioRef.current.paused) {
        audioRef.current.pause();
        setStatus('paused');
      } else {
        await playAudio(audioRef.current);
      }
      return;
    }

    if (audioReady && objectUrlRef.current.length) {
      await playChunk(0);
      return;
    }

    const controller = new AbortController();
    requestControllerRef.current = controller;
    setStatus('loading');
    const urls = [];
    try {
      const chunks = splitSpeechText(speechText);
      if (!chunks.length) throw new Error('This plan does not contain text to read aloud.');
      for (const text of chunks) {
        if (controller.signal.aborted) return;
        const audioBlob = await synthesizeSpeech(
          { text, languageCode },
          { signal: controller.signal },
        );
        if (controller.signal.aborted) return;
        urls.push(URL.createObjectURL(audioBlob));
        objectUrlRef.current = [...urls];
      }
      setAudioReady(true);
      requestControllerRef.current = null;
      await playChunk(0);
    } catch (requestError) {
      if (requestError?.name === 'AbortError') return;
      objectUrlRef.current.forEach((url) => URL.revokeObjectURL(url));
      objectUrlRef.current = [];
      setStatus('error');
      setError(requestError?.message || 'Could not generate audio for this plan.');
    } finally {
      if (requestControllerRef.current === controller) requestControllerRef.current = null;
    }
  }, [audioReady, languageCode, playAudio, playChunk, speechText, status]);

  const stop = useCallback(() => {
    if (!audioRef.current) return;
    audioRef.current.pause();
    audioRef.current.currentTime = 0;
    setStatus('stopped');
  }, []);

  const replay = useCallback(() => {
    const audio = audioRef.current;
    if (audio || objectUrlRef.current.length) void playChunk(0);
  }, [playChunk]);

  return { status, error, audioReady, togglePlayback, stop, replay };
}
