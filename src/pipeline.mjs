import { layoutOptions } from "./plantuml/layout.mjs";

// One retained layout and scene per caller; exports never invalidate either.
export function createPipeline({ layout, scene, exportScene }) {
  let layoutKey, layoutSvg, sceneKey, currentScene;
  let tail = Promise.resolve();
  return {
    prepare(input) {
      const task = tail.then(async () => {
        const key = JSON.stringify([input.source, layoutOptions(input.style)]);
        const reused = key === layoutKey;
        if (!reused) {
          layoutSvg = await layout(input.source, input.style);
          layoutKey = key;
        }
        const nextSceneKey = JSON.stringify([key, input.style]);
        if (sceneKey !== nextSceneKey) {
          currentScene = await scene(layoutSvg, input);
          sceneKey = nextSceneKey;
        }
        return { scene: currentScene, reused };
      });
      tail = task.catch(() => {});
      return task;
    },
    export: exportScene,
  };
}
