import { createBrowserAudio } from '@egret/engine/web/audio';
export function createSound(scope) {
  let mixer,
    gun,
    steel,
    enabled = false,
    requested = false;
  async function load(k) {
    const response = await fetch(new URL('../assets/' + k + '.m4a', import.meta.url));
    if (!response.ok) throw Error('Missing track ' + k);
    return mixer.decode(await response.arrayBuffer());
  }
  const report = (cause) => console.warn('Tidewake audio', cause);
  return {
    set(on) {
      enabled = on;
      if (!on) {
        mixer?.suspend();
        return;
      }
      if (requested) {
        mixer?.resume();
        return;
      }
      requested = true;
      try {
        mixer = scope.use(createBrowserAudio({ onError: report })).mixer;
        load('sail')
          .then((track) => mixer.playMusic(track, { volume: 0.32, fade: 0.8 }))
          .catch(report);
        load('steel')
          .then((track) => (steel = track))
          .catch(report);
        load('fire')
          .then((track) => (gun = track))
          .catch(report);
      } catch (error) {
        report(error);
      }
    },
    clang(parry) {
      if (enabled && steel) mixer.play(steel, { volume: parry ? 0.55 : 0.29, rate: parry ? 1.12 : 0.79 });
    },
    salvage() {
      if (enabled && steel) mixer.play(steel, { volume: 0.28, rate: 1.58 });
    },
    volley(enemy, ammo) {
      const rate = ammo === 'grape' ? 1.24 : ammo === 'heavy' ? 0.78 : 1;
      if (enabled && gun) mixer.play(gun, { volume: enemy ? 0.34 : 0.86, rate: enemy ? 0.94 : rate });
    },
  };
}
