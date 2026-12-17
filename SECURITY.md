# Security

`tdk` works offline and never uploads your answers, pages or tastes anywhere.

It also never runs scripts from someone else's skill. A taste pack is just files: text, JSON, CSS, a few small JS
demos, and a check script that only reads the files you point it at. Before you install a pack someone else made,
have a look at its `checks/check.mjs` and its `patterns/` code. They're kept small so that's quick to do.

The local server that shows the round page only listens on `127.0.0.1` and only answers pages it served itself.

`tdk scan` runs on every push and blocks secrets, personal file paths and oversized files.

If you find a security problem, please report it privately with GitHub's "Report a vulnerability" button on this
repository instead of opening an issue.
