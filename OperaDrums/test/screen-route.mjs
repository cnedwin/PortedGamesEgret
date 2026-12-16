// Native controls and the stage share a safe rectangle at every checkpoint.
export default async function checkOpera(player) {
  const page = player.page;
  const at = screen => page.waitForFunction(wanted => window.operaDrums?.screen === wanted, screen, { timeout: 12000 });
  const press = async label => {
    const rect = await page.evaluate(label => {
      const target = [...document.querySelectorAll('[aria-label]')].find(element =>
        element.ariaLabel.startsWith(label) && element.getBoundingClientRect().width > 0);
      if (!target) throw new Error('Missing control ' + label);
      const { x, y, width, height } = target.getBoundingClientRect();
      return [x + width / 2, y + height / 2];
    }, label);
    await page.mouse.click(...rect);
  };
  await at('title');
  const en = await page.evaluate(() => document.documentElement.lang === 'en');
  await player.checkpoint('programme');
  await press(en ? 'Settings' : '设置');
  await at('options');
  await player.checkpoint('settings');
  await player.key('Escape');
  await at('title');
  await press(en ? 'Take the stage' : '开锣');
  await at('play');
  await player.wait(.4);
  await player.checkpoint('stage');
  await press(en ? 'Pause' : '暂停');
  await at('menu');
  await player.checkpoint('pause');
  await player.key('Escape');
  await at('play');
}
