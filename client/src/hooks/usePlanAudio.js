import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { synthesizeSpeech } from '../services/api.js';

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
  const objectUrlRef = useRef(null);
  const requestControllerRef = useRef(null);

  const releaseAudio = useCallback(() => {
    requestControllerRef.current?.abort();
    requestControllerRef.current = null;
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.removeAttribute('src');
      audioRef.current.load();
      audioRef.current = null;
    }
    if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current);
    objectUrlRef.current = null;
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

  const togglePlayback = useCallback(async () => {
    if (status === 'loading') return;
    setError('');

    if (audioRef.current) {
      if (!audioRef.current.paused) {
        audioRef.current.pause();
        setStatus('paused');
      } else {
        await playAudio(audioRef.current);
      }
      return;
    }

    const controller = new AbortController();
    requestControllerRef.current = controller;
    setStatus('loading');
    try {
      const audioBlob = await synthesizeSpeech(
        { text: speechText, languageCode },
        { signal: controller.signal },
      );
      if (controller.signal.aborted) return;

      const objectUrl = URL.createObjectURL(audioBlob);
      const audio = new Audio(objectUrl);
      audio.preload = 'auto';
      audio.addEventListener('ended', () => setStatus('ended'));
      audio.addEventListener('error', () => {
        setStatus('error');
        setError('Audio could not be played. Please select Listen to try again.');
      });
      objectUrlRef.current = objectUrl;
      audioRef.current = audio;
      setAudioReady(true);
      requestControllerRef.current = null;
      await playAudio(audio);
    } catch (requestError) {
      if (requestError?.name === 'AbortError') return;
      setStatus('error');
      setError(requestError?.message || 'Could not generate audio for this plan.');
    } finally {
      if (requestControllerRef.current === controller) requestControllerRef.current = null;
    }
  }, [languageCode, playAudio, speechText, status]);

  const stop = useCallback(() => {
    if (!audioRef.current) return;
    audioRef.current.pause();
    audioRef.current.currentTime = 0;
    setStatus('stopped');
  }, []);

  const replay = useCallback(() => {
    const audio = audioRef.current;
    if (audio) {
      audio.currentTime = 0;
      void playAudio(audio);
    }
  }, [playAudio]);

  return { status, error, audioReady, togglePlayback, stop, replay };
}
