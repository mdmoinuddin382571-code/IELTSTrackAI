# Listening draft workflow

Run only on a trusted operator machine, outside the browser. Supply the existing `OPENROUTER_API_KEY` through the process environment. The command can make up to four paid model calls per ID.

```sh
deno run --allow-read=.cache/listening --allow-write=.cache/listening --allow-env=OPENROUTER_API_KEY --allow-net=openrouter.ai tools/listening-drafts.ts harbour-01 'Coastal communities' 7
```

Use one unique slug per set. Repeat the same command after interruption to validate and reuse existing files. Provider usage, when returned, is recorded in `usage.jsonl`. Invalid drafts stop the batch. Inspect the indicated part, correct it or move just that file aside before retrying. Archive the private `.cache/listening/<id>/` directory in protected storage before clearing caches. Never commit it or copy it into public assets.

A structure check is not approval. Review originality, speaker turns, instructions, accepted variants, explanations, evidence and level. Produce licensed audio and independently check it against the script. This tool does not synthesize speech, create visuals, or publish to the live bank. The River worksheet is specific to River 01; other drafts need their own group layouts and media manifest before release.
