import "@fontsource-variable/jetbrains-mono/index.css";
import "@fontsource-variable/lexend/index.css";
import React, { useEffect, useState } from "react";
import { cancelRender, continueRender, delayRender } from "remotion";
import { theme } from "./theme";

// Waits for the fonts before drawing anything. `text` is all the text on screen:
// a font file is split by alphabet, and only the needed parts are loaded.
export const Fonts: React.FC<{ text: string; children: React.ReactNode }> = ({ text, children }) => {
  const [ready, setReady] = useState(false);
  const [handle] = useState(() => delayRender("Loading fonts"));
  useEffect(() => {
    const fonts = [
      `${theme.weights.normal} 50px ${theme.fonts.main}`,
      `${theme.weights.bold} 50px ${theme.fonts.main}`,
      `${theme.weights.normal} 50px ${theme.fonts.code}`,
    ];
    Promise.all(fonts.map((font) => document.fonts.load(font, `A${text}`)))
      .then((loaded) => {
        if (loaded.some((faces) => faces.length === 0)) throw new Error("A font did not load. Run npm install.");
        setReady(true);
        continueRender(handle);
      })
      .catch(cancelRender);
  }, [handle, text]);
  return ready ? <>{children}</> : null;
};
