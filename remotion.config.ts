import fs from 'fs';
import { Config } from '@remotion/cli/config';

Config.setVideoImageFormat('jpeg');
Config.setOverwriteOutput(true);
const winChrome = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
if (process.platform === 'win32' && fs.existsSync(winChrome)) {
  Config.setBrowserExecutable(winChrome);
}
Config.setChromeMode('chrome-for-testing');
