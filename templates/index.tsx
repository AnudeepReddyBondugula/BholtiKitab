import React from "react";
import { Composition, registerRoot } from "remotion";
import { theme } from "./theme";
import { sceneFrames } from "./timing";
import type { Script } from "./types";
import { OneScene, Video } from "./Video";

const size = { width: theme.width, height: theme.height, fps: theme.fps, durationInFrames: 1 };
const noScript = { script: null as unknown as Script };

// Both need a script, which render.mjs passes in. `Scene` shows one scene of it.
const Root: React.FC = () => (
  <>
    <Composition
      id="Video"
      component={Video}
      {...size}
      defaultProps={noScript}
      calculateMetadata={({ props }) => (props.script ? { durationInFrames: props.script.scenes.reduce((sum, s) => sum + sceneFrames(s), 0) } : {})}
    />
    <Composition
      id="Scene"
      component={({ script, index }: { script: Script; index: number }) => <OneScene scene={script.scenes[index]} />}
      {...size}
      defaultProps={{ ...noScript, index: 0 }}
      calculateMetadata={({ props }) => (props.script ? { durationInFrames: sceneFrames(props.script.scenes[props.index]) } : {})}
    />
  </>
);
registerRoot(Root);
