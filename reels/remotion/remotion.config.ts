import { Config } from '@remotion/cli/config';

// H.264 + AAC. Quality over speed: one reel a day.
Config.setVideoImageFormat('jpeg');
Config.setJpegQuality(92);
Config.setCodec('h264');
Config.setCrf(18);
Config.setPixelFormat('yuv420p');
Config.setOverwriteOutput(true);
