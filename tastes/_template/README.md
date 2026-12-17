# Making a taste

You don't need to copy this folder. Just run:

    node bin/tdk.mjs taste new <your-name> --types landing,app,deck --author "Your name"
    node bin/tdk.mjs taste round <your-name>

`taste new` writes `tastes/<your-name>/taste.json` (it follows `schemas/taste.schema.json`). Each round adds
`rounds/rN.spec.json`, which holds the pairs, and `rounds/rN.json`, which holds your picks and notes. `taste pack`
writes everything else.

If you want to share yours, CONTRIBUTING.md explains how. Your notes get published along with the taste, so read
through `rounds/` first and take out anything you'd rather keep to yourself.
