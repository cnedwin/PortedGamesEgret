// Opt in to a local GPU for the real race. Viewport and input emulation are unchanged.
import {chromium as real} from 'playwright';

if(process.env.RALLY_HARDWARE!=='1'||!process.env.CHROMIUM_PATH)
  throw Error('Explicit RALLY_HARDWARE=1 and CHROMIUM_PATH required');

const backend = {darwin: 'metal', win32: 'd3d11'}[process.platform];
export const chromium = {
  launch(options = {}) {
    const args = (options.args ?? []).filter(arg => !arg.startsWith('--use-angle=') && arg !== '--enable-unsafe-swiftshader');
    if (backend) args.push('--use-angle=' + backend);
    return real.launch({
      ...options,
      executablePath: process.env.CHROMIUM_PATH,
      headless: true,
      args: [...args, '--enable-gpu', '--ignore-gpu-blocklist', '--disable-software-rasterizer']
    });
  }
};
