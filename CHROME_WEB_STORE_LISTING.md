# Chrome Web Store Listing Copy (Ready to Paste)

## Title (<= 45 chars)
PULSE Audio Meter & Prompt Helper

## Short Summary (<= 132 chars)
Free local MP3/WAV loudness & BPM meter, Suno/Udio 1-click PULSE bridge button, prompt builder, live Top 5 chart & 1v1 blind battles.

## Category
Productivity (or Entertainment -> Music)

## Full Description
Built for independent musicians, Suno AI and Udio creators, beatmakers, and SoundCloud/BandLab producers who want faster audio checks without leaving their browser.

KEY FEATURES:
1. Direct Suno.com & Udio.com Bridge Button (v1.1.0):
   Adds a clean, minimizable floating PULSE button directly inside suno.com and udio.com (isolated Shadow DOM, zero page interference). In 1 click, jump from any generated track straight to the free zero-upload LUFS loudness checker (-14 Spotify / -16 Apple / -8 Club), Blind Master A vs Master B tester, 5-Second Hit-Score Card, BPM/Key finder, or live 1v1 Blind Music Battles.

2. Local Audio Meter (100% Private):
   Drop any MP3 or WAV directly into the popup to measure RMS loudness, peak crest punch, hook velocity, energy, BPM estimate, and a quick Hit Score. Your audio file never leaves your computer.

3. Suno & Udio Prompt Helper:
   Mix genre, mood, vocal style, BPM, and custom mix cues in seconds. Copy prompts in one click and save your best templates locally in browser storage.

4. Live Music Discovery & 1v1 Battles:
   Track the live Weekly Top 5 chart and jump straight into free 1v1 blind audio battles, the 50/50 Blind A/B Mix Tester, the 5-Second AI Hit-Score Card (https://pulse.deepsyq.app/rate), and the 2027 Sound Receipt Generator.

## Privacy & Permission Justifications
- `storage`: Used only to save the user's own favorite Suno/Udio prompt templates and button minimized state locally on their device.
- `host_permissions` (`https://pulse.deepsyq.app/*`): Used only to display the public live Top 5 chart inside the PULSE Live tab.
- `content_scripts` (`https://suno.com/*`, `https://udio.com/*`): Renders a lightweight, minimizable Shadow DOM quick-launch button for PULSE audio tools directly on Suno and Udio pages. Never reads credentials, never modifies audio playback, and never sends user data to any server.
- Audio files dropped into the Audio Meter are decoded locally via the Web Audio API and are NEVER uploaded or sent to any server.
- Zero tracking, zero ads, zero account login required.

## Support & Homepage URLs
- Homepage: https://pulse.deepsyq.app/chrome-extension
- Support Email: official@deepsyq.app
