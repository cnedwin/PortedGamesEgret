import { observeDisplay } from '@egret/engine/display';

// Rotation can retire a pad without delivering a pointer-up. A transfer
// between parents on the same stage keeps the original strike alive.
export function watchPad(node, held, app, hand) {
  const release = () => {
    held.clear();
    app.hud.padsDown[hand] = 0;
    if (app.run?.lastBig?.hand === hand) app.run.lastBig = null;
  };
  release();
  observeDisplay(node, { removedFromStage: release });
}
