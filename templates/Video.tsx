import React from "react";
import { Series } from "remotion";
import { Fonts } from "./Fonts";
import { LayoutCheck } from "./LayoutCheck";
import { CodeScene } from "./scenes/CodeScene";
import { DiagramScene } from "./scenes/DiagramScene";
import { KeyPointsScene } from "./scenes/KeyPointsScene";
import { RecapScene } from "./scenes/RecapScene";
import { TitleScene } from "./scenes/TitleScene";
import { sceneFrames } from "./timing";
import type { Scene, Script } from "./types";

const Template: React.FC<{ scene: Scene; length: number }> = ({ scene, length }) => {
  switch (scene.type) {
    case "title":
      return <TitleScene screen={scene.screen} />;
    case "key-points":
      return <KeyPointsScene screen={scene.screen} length={length} />;
    case "code-walkthrough":
      return <CodeScene screen={scene.screen} length={length} />;
    case "diagram":
      return <DiagramScene screen={scene.screen} length={length} />;
    case "recap":
      return <RecapScene screen={scene.screen} length={length} />;
  }
};

// One scene. Used by the full video, and alone for stills and timing.
export const OneScene: React.FC<{ scene: Scene }> = ({ scene }) => {
  const length = sceneFrames(scene);
  return (
    <Fonts text={JSON.stringify(scene.screen)}>
      <LayoutCheck id={scene.id} length={length}>
        <Template scene={scene} length={length} />
      </LayoutCheck>
    </Fonts>
  );
};

export const Video: React.FC<{ script: Script }> = ({ script }) => (
  <Series>
    {script.scenes.map((scene) => (
      <Series.Sequence key={scene.id} durationInFrames={sceneFrames(scene)}>
        <OneScene scene={scene} />
      </Series.Sequence>
    ))}
  </Series>
);
