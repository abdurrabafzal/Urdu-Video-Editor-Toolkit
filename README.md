# Urdu Video Editor Toolkit · UrduCut

Turn an Urdu subtitle file into a reviewed SRT, a Roman Urdu draft, YouTube chapters and timed clips. The editor runs on your device without an account, server, API key or paid subscription.

[Roman Urdu guide](Roman-Urdu.md) · [Example captions](lahore.srt) · [Contribute](CONTRIBUTING.md) · [MIT license](LICENSE)

[Download the offline editor](https://github.com/abdurrabafzal/Urdu-Video-Editor-Toolkit/releases/latest/download/UrduCut.html) · [Download the project ZIP](https://github.com/abdurrabafzal/Urdu-Video-Editor-Toolkit/archive/refs/heads/main.zip)

![UrduCut with the Lahore sample, Urdu and Roman Urdu captions, chapter flags and clip controls](preview.png)

## Start with the Lahore sample

Download **UrduCut.html** from the release and open it in a recent browser. If you download the source ZIP, extract it and open **index.html** instead. The editor opens with an original 72-second Lahore sample. The Lahore skyline is a sample backdrop. Add a local video to see your footage.

1. Select **Open SRT** or **Paste text**. Use UTF-8 SRT or simple WebVTT. The editor sorts captions, repairs overlapping times, cleans spacing and records changes under **View changes**.
2. Select a timestamp to seek. Choose **Add video** to compare the words with speech. With the page focused, use Space to play or pause and the left and right arrows to move between captions.
3. Open **Review**. Use the pencil to correct the original, the Roman spelling and the start or end time. Saving marks the line as reviewed. **Shift timing** moves all captions by a number of milliseconds.
4. Flag the first line of each topic. **Chapters** lets you rename each topic and copy the list. **Shorts** shows the cut ranges and a separate, zero-based SRT for each clip.
5. Choose **Export**. Save the editable JSON project before closing the browser. Use **Open SRT** to reopen that project. Reattach the source video if needed. JSON includes the transcript and your edits, so keep it private.

## What to export

| File | Use |
| --- | --- |
| Clean SRT or VTT | Captions in the source language with repaired timing |
| Roman SRT | Editable, Latin-script Urdu subtitles |
| Chapters TXT | Timestamps and headings for a YouTube description |
| Cuts CSV | Millisecond start, end and duration values for an editing plan |
| Guide SRT | One visible title per cut, for a separate caption track in Premiere |
| Clip SRT | Captions timed relative to the start of one clip |
| Project JSON | Reviewed captions, custom chapter names, flags and clip limit |

### Editing in Premiere

Import the chosen SRT into the Project panel, then drag it onto the sequence at the **start of the matching footage**. If the video starts at sequence time 01:00:00:00, put the SRT there too. Use the short's own SRT with an extracted clip. The guide uses a separate caption track, so disable that track before final export if you only want the subtitles. It does not create native markers. See [Adobe's caption import guide](https://helpx.adobe.com/uk/premiere/desktop/add-text-images/insert-captions/import-caption-file-from-third-party-service.html).

### Chapter and clip rules

- Use a flag, an all-caps English title, a heading like `# CHAI BREAK`, or `باب: بازار`. Heading cues remain in exported captions. Without explicit headings, suggestions use gaps and elapsed time. Rename them to match the story.
- YouTube lists start at 00:00. Check for at least three chapters, each at least 10 seconds long. Warnings use the end of the last subtitle as an estimate of video duration. [YouTube chapter guidance](https://support.google.com/youtube/answer/9884579).
- Each new chapter starts a new clip. Clips start at the first caption and end at the last spoken caption in that section, excluding any trailing silence. Long sections split near sentence ends or pauses within the selected cap. A single overlong cue can be split and repeated across clips.
- The Roman Urdu draft uses a local dictionary and letter rules. For example, **آج ہم لاہور میں ہیں۔** becomes **aaj hum Lahore mein hain.** Missing short vowels and context can change a word's spelling. Check dialect, names and ambiguous words even when the editor shows no unmatched words.
- The cleaner works on subtitle text and timings. It strips common styling tags, merges cues with identical starts and assigns up to two seconds to an invalid duration. Keep a copy of the original. Unusual WebVTT features, overlapping speakers and rich styling may require manual editing.

## Optional desktop exports

With Node.js 20 or later, run these commands from the project directory. No npm packages are required. Each command needs a **new output folder**.

```sh
node cli.js lahore.srt out --limit 60
node cli.js my-edit.urducut.json exports
```

To render actual MP4 clips, install FFmpeg with libx264 and AAC support. Supply a matching local video on your machine. The browser only previews media and exports text files.

```sh
node cli.js my-edit.urducut.json video-cuts --video "My footage.mp4"
```

The command re-encodes video at its existing aspect ratio and keeps the first audio stream if present. Captions remain separate. Check each cut before publishing. Use your own media and captions. Stop and verify the source if your video and transcript use different start times.

## Build and test

```sh
node build.js
node --test editor.test.js
```

Edit **app.js**, **core.js**, **project.js**, **roman.js**, **shell.html**, **style.css** or **scene.svg**. The build embeds the example, CSS, scripts and artwork in **index.html**. The tests cover timestamps, malformed input, Urdu punctuation, caption repairs, clip boundaries, JSON restore and command line exports. The repository includes a self-contained browser build. Node.js and FFmpeg are optional for browser editing.

## Privacy and license

The editor has no analytics or upload service. Files open in your browser and stay in memory until you close the page. Exports can contain personal information. Share only material you have permission to publish. The code, example and original illustration are distributed under the [MIT license](LICENSE).
