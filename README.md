# GEO Tool Stack reels

Renders the short vertical videos for [geotoolstack.com](https://geotoolstack.com).

One script (`reels/scripts/*.json`) goes in and one 1080×1920 MP4 comes out: voice (Chatterbox), word timings
(whisper.cpp), music bed, render (Remotion), loudness and format checks. The `reels-render` workflow does all of it
and is started by hand.

Kai, the presenter, is AI-generated (face and voice) and is labelled that way in every video.

The code is public so it can run on GitHub's public runners. No licence is granted for the code, the pictures or the
scripts. Third-party packages keep their own licences.
