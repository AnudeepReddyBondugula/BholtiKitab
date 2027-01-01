// The same shapes as .claude/skills/write-script/script.schema.json.
export type Box = { id: string; label: string; row: number };
export type Arrow = { from: string; to: string; label?: string; style: "arrow" | "line" };
export type TitleScreen = { heading: string; subheading?: string };
export type PointsScreen = { heading: string; points: string[] };
export type CodeScreen = {
  heading: string;
  language: string;
  code: string;
  highlights: { lines: number[]; note: string }[];
};
export type DiagramScreen = { heading: string; boxes: Box[]; arrows: Arrow[] };

// Added by render.mjs from audio/timings.json. It is not part of script.json.
export type SceneAudio = { file: string; seconds: number; sentences: { start: number; text: string }[] };

type Base = { id: string; narration: string; sourcePages: number[]; added: string[] };
export type Scene = Base & { audio?: SceneAudio } &
  (
    | { type: "title"; screen: TitleScreen }
    | { type: "key-points" | "recap"; screen: PointsScreen }
    | { type: "code-walkthrough"; screen: CodeScreen }
    | { type: "diagram"; screen: DiagramScreen }
  );
export type Script = { version: 1; document: string; topic: string; title: string; scenes: Scene[] };
