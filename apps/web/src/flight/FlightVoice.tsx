import { useEffect } from 'react';
import { useSettings } from '../db';
import { speak, stopSpeaking } from '../media';
import { SpeakBtn } from '../ui';

export function FlightVoice({ lines, id }: { lines: string[]; id: string }) {
  const auto = useSettings()?.readAloud;
  useEffect(() => {
    if (auto) void speak(lines, id);
    return () => stopSpeaking();
  }, [auto, id]);
  return <SpeakBtn className="small" lines={lines} k={id} />;
}
