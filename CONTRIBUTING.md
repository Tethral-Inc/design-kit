# Contributing

Thanks for wanting to help. These are the things that make the biggest difference:

1. **Your taste.** Run the rounds (`tdk taste new`), then open a pull request with your `tastes/<name>/` folder.
   `tdk taste check <name>` needs to pass. Tastes are shared under CC BY 4.0 with your name on them.
2. **A design type we're missing.** Add it to `catalog/design-types.json` with the dials that apply to it, a
   specimen layout, and the tools people use to make it. Specimens have to work offline, so no remote fonts or
   images. Use the fonts in `fonts/`.
5. **A font.** It has to be under the SIL Open Font License. Add the woff2 to `fonts/`, its licence to
   `fonts/licences/`, and an entry in `catalog/fonts.json` with its real source link. If the licence reserves the
   font's name, ship the original file, only compressed to woff2. Don't cut it down.
3. **An interaction pattern.** Make a folder in `patterns/<id>/` with a `pattern.json` that passes the schema, a
   `demo.html`, and keyboard and reduced-motion versions. `spec/taste-pack.md` has the details.
4. **A tool for the catalogue.** One entry in `catalog/tools.json` with its real upstream link and licence.

Before you open a pull request, run `npm test` and `node bin/tdk.mjs scan`.

A few house rules. Keep the words simple. Don't make up facts or numbers. Nothing should need the internet to run.
If you change how something looks, include a screenshot.
