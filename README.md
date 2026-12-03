# Thursday Tales — audio

Podcast feed and episodes for the weekly short stories from the private
codex `elmoritz/base-fantasy-game-world` (`projects/thursday-tales/`).

Subscribe: <https://elmoritz.github.io/base-fantasy-audio/feed.xml>

Episodes are published as drafts when the story's pull request opens. Nothing
in them is canon.

## Making an episode

```sh
npm install kokoro-js @breezystack/lamejs   # once
node tools/narrate.mjs story.md episodes/NNN-slug.mp3 af_heart
# add the episode to episodes.json (bytes, seconds from narrate's output)
node tools/build-feed.mjs
```

Narration: [Kokoro-82M](https://huggingface.co/hexgrad/Kokoro-82M) via kokoro-js, running on CPU.
