# Terminal simulator

A pretend Linux terminal for ninjas to practise on. It is plain TypeScript with **no imports from the
site**, so it can move to its own repository later.

## Rules

- It never touches the real computer, the network or `eval`. Files live in a JSON object.
- Output is plain text, never HTML.
- Limits: 300 files and folders, 20,000 characters per file, 500 characters per line, 500 lines of output, 200 history lines.
- The state (`TerminalState`) is plain JSON, so it can be saved later for signed-in members.

## Use

```ts
import { createTerminal } from './index.ts';

const terminal = createTerminal();
const result = terminal.run('ls -l');
// result.lines, result.clear, result.status, result.prompt
terminal.complete('cat no'); // { line: 'cat notes.txt', options: [] }
```

## Files

| File            | What it does                                               |
| --------------- | ---------------------------------------------------------- |
| `filesystem.ts` | The pretend files, paths and the starter files             |
| `parser.ts`     | Quotes, `$HOME`, `*`, pipes, `>`, `>>`, `&&`, `;`          |
| `engine.ts`     | Runs a line, history (`!!`), Tab completion, `--help`      |
| `commands/*.ts` | One file per group of commands (`admin.ts`: `sudo`, `apt`) |
| `types.ts`      | The shared types                                           |

## Programs, `sudo` and `nano`

- `sudo COMMAND` runs the command as the administrator. Only `apt` cares: it needs `sudo` to install or remove.
- `apt` has a small pretend list of packages (`PACKAGES` in `commands/admin.ts`). Nothing is downloaded.
  Installing one switches on its command. The installed list is `state.installed`, and `reset` puts it back.
- A command with `package: 'name'` is "not found, but can be installed with `sudo apt install name`" until that package is installed.
- `nano` does not draw anything. It returns `edit` (the file and its text), and the screen shows its editor and saves
  through `terminal.saveFile(path, content)`. `nano` must be the last command on a line.

## Add a command

Add a `Command` (name, summary, usage, `run`) to a file in `commands/` and list it in
`commands/index.ts`. `--help` and `help` are made from `summary`, `usage` and `options`. Use the real
Linux wording for errors, so ninjas learn what the real ones look like.
