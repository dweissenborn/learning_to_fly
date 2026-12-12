import { useEffect } from 'react';
import { useSettings } from '../db';
import { speak, stopSpeaking } from '../media';
import { SpeakBtn } from '../ui';

export function FlightVoice({ lines, id, autoCount }: { lines: string[]; id: string; autoCount?:number }) {
  const auto = useSettings()?.readAloud;
  useEffect(() => {
    if (auto) void speak(lines.slice(0,autoCount), id);
    return () => stopSpeaking();
  }, [auto, id]);
  return <SpeakBtn className="small" lines={lines} k={id} />;
}
