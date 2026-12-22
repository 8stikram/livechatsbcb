import { createContext, useContext, useEffect, useRef, type RefObject } from "react";

// What the media of the games follow: the volume chosen in the settings (0 to 1), and whether someone is on the page.
export const GameSound = createContext({ volume: 1, active: true });

// Follows the volume, and is silent and still while another tab is in front.
export const useGameSound = <T extends HTMLMediaElement>(own = 1, startsAlone = false): RefObject<T | null> => {
  const element = useRef<T>(null);
  const { volume, active } = useContext(GameSound);
  const resume = useRef(startsAlone);
  useEffect(() => {
    if (element.current) element.current.volume = Math.min(1, volume * own);
  }, [volume, own]);
  useEffect(() => {
    const media = element.current;
    if (!media) return;
    if (active) {
      if (resume.current) void media.play().catch(() => {});
      resume.current = false;
    } else if (!media.paused) {
      resume.current = true;
      media.pause();
    }
  }, [active]);
  return element;
};
