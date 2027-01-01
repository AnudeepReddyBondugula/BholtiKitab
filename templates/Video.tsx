import React from "react";
import { Html5Audio, Series, staticFile } from "remotion";
import { Fonts } from "./Fonts";
import { LayoutCheck } from "./LayoutCheck";
import { CodeScene } from "./scenes/CodeScene";
import { DiagramScene } from "./scenes/DiagramScene";
import { KeyPointsScene } from "./scenes/KeyPointsScene";
import { RecapScene } from "./scenes/RecapScene";
import { TitleScene } from "./scenes/TitleScene";
import { revealFrames, sceneFrames, type Reveal } from "./timing";
import type { Scene, Script } from "./types";

const Template: React.FC<{ scene: Scene }> = ({ scene }) => {
  const reveal: Reveal = (items, options) => revealFrames(scene, items, options);
  switch (scene.type) {
    case "title":
      return <TitleScene screen={scene.screen} />;
    case "key-points":
      return <KeyPointsScene screen={scene.screen} reveal={reveal} />;
    case "code-walkthrough":
      return <CodeScene screen={scene.screen} reveal={reveal} />;
    case "diagram":
      return <DiagramScene screen={scene.screen} reveal={reveal} />;
    case "recap":
      return <RecapScene screen={scene.screen} reveal={reveal} />;
  }
};

// One scene. Used by the full video, and alone for stills and timing.
export const OneScene: React.FC<{ scene: Scene }> = ({ scene }) => {
  const length = sceneFrames(scene);
  return (
    <Fonts text={JSON.stringify(scene.screen)}>
      <LayoutCheck id={scene.id} length={length}>
        <Template scene={scene} />
      </LayoutCheck>
      {scene.audio && <Html5Audio src={staticFile(scene.audio.file)} />}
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
