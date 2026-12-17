# Interaction patterns

This is how things behave when you use them, written down so an AI can rebuild them the same way. Each folder has a
`pattern.json` (the definition, checked against `schemas/pattern.schema.json`), a `pattern.css`, a `pattern.js` if
it needs script, and a `demo.html` you can try. Every demo works with the keyboard and with reduced motion.

| Pattern | Dial | In one line |
|---|---|---|
| `linked-depth` | depth_interaction = linked | A menu and its visual move together in depth, both ways |
| `fade-others` | motion_interface = fade | The item you point at stays and the rest fade back |
| `lift` | motion_interface = lift | Rises about 3 px and gets a shadow. It doesn't grow |
| `idle-tilt` | depth_layers = layered | A window floats at an angle while idle and faces you flat in use |
| `ambient-preview` | motion_pictures = ambient | The preview plays while nobody points |
| `steady-bold` | (rule) | Real bold on the active item without the width jumping |
| `springy` | motion_interface = playful | A small overshoot, for playful tastes |

The timing comes from CSS variables that a taste pack's tokens fill in: `--tdk-dur-fade`, `--tdk-dur-move`,
`--tdk-dur-spring`, `--tdk-ease-out`, `--tdk-ease-spring`, `--tdk-shadow-rest` and `--tdk-shadow-lifted`.

To try a demo, run `tdk serve patterns` and open it from there. Opening the file straight from disk won't work,
because the demos load their script as a module.
