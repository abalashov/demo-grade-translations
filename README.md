# demo-grade-translations

A small, local-only web app for rating two candidate translations of the same
source passage on a sliding scale from **-2** (Variant 1 is much better) to
**+2** (Variant 2 is much better). You upload an Excel spreadsheet of tasks,
rate each one, and export the results as a new Excel file.

Everything runs in your browser — there is no backend, no database, and no
data ever leaves your computer.

## Table of contents

1. [What you'll need](#what-youll-need)
2. [Do I need WSL2?](#do-i-need-wsl2)
3. [Installing Node.js on Windows](#installing-nodejs-on-windows)
4. [Installing Git on Windows](#installing-git-on-windows)
5. [Getting the code](#getting-the-code)
6. [Running the app](#running-the-app)
7. [Using the app](#using-the-app)
8. [Input spreadsheet format](#input-spreadsheet-format)
9. [Output spreadsheet format](#output-spreadsheet-format)
10. [Project layout](#project-layout)
11. [Developing further](#developing-further)
12. [Troubleshooting](#troubleshooting)

---

## What you'll need

- **Node.js 18 or newer** (20 LTS or 22 LTS recommended). This brings `npm`
  along with it.
- **Git** to clone this repository.
- A modern browser — Chrome, Edge, Firefox, or Safari.

That's it. No Python, no C/C++ toolchain, no Docker, no database.

## Do I need WSL2?

**No.** This project runs natively on Windows. All dependencies are pure
JavaScript or have official pre-built binaries for Windows (`esbuild`, used
internally by Vite, publishes a Windows binary on npm).

You can still use WSL2 if you prefer a Linux development environment — the
instructions in that case are the same as any Linux setup — but nothing in
this project pushes you toward it. The rest of this README assumes native
Windows (PowerShell or Windows Terminal).

If you ever *want* to try WSL2 in the future:

```powershell
# Open PowerShell as Administrator, then:
wsl --install
```

Reboot, choose Ubuntu when prompted, and then install Node.js inside Ubuntu
the Linux way. But again: not needed for this project.

## Installing Node.js on Windows

The easiest route for a first-time user:

1. Go to <https://nodejs.org/>.
2. Download the **LTS** installer (the big green button on the left).
3. Run the installer. Keep the defaults; it will put `node` and `npm` on
   your `PATH` automatically.
4. Open a new **Windows Terminal** or **PowerShell** window (importantly, a
   *new* one, so it picks up the updated `PATH`) and confirm:

   ```powershell
   node --version
   npm --version
   ```

   Both should print a version number. Node should be 18+ (ideally 20 or 22).

Alternative, if you already use `winget`:

```powershell
winget install OpenJS.NodeJS.LTS
```

Alternative, if you want to switch Node versions easily later, install
[`fnm`](https://github.com/Schniz/fnm) (Fast Node Manager) and use it to
install Node LTS. This is optional and only matters if you work on multiple
projects that need different Node versions.

## Installing Git on Windows

If `git --version` prints nothing in a new terminal, install Git for Windows
from <https://git-scm.com/download/win>. Keep the defaults during the
installer; you may want to switch the default editor from Vim to something
friendlier (VS Code or Notepad) when it asks.

## Getting the code

Pick a folder for your projects (for example, `C:\Users\<you>\repos`) and in
a terminal there run:

```powershell
git clone https://github.com/abalashov/demo-grade-translations.git
cd demo-grade-translations
```

## Running the app

From inside the `demo-grade-translations` folder:

```powershell
npm install
npm run dev
```

The first `npm install` downloads the project's dependencies into a
`node_modules` folder. This takes a minute the first time; afterwards it's
nearly instant.

`npm run dev` starts the Vite development server. You will see output like:

```
  VITE v5.x  ready in 154 ms
  ➜  Local:   http://localhost:5173/
```

Open <http://localhost:5173/> in your browser. You should see the empty
"Drop an XLSX file below to begin" placeholder and a dashed drop area.

To stop the dev server, press **Ctrl+C** in the terminal that is running it.

### Hot reload

Leave the dev server running while you work. Any time you edit a file under
`src/` and save it, the browser updates almost instantly — usually without
losing the current state of the page. This is called **HMR** (Hot Module
Replacement) and it is the main reason to develop with Vite.

### Production build (optional)

To produce a minified, deployable bundle in a `dist/` folder:

```powershell
npm run build
```

To preview that production build locally:

```powershell
npm run preview
```

You do not need either of these for day-to-day development.

## Using the app

1. Prepare an `.xlsx` file in the format described below.
2. Drag the file onto the dashed drop area at the bottom of the main pane,
   or click the drop area and pick the file.
3. The sidebar on the left fills with one row per task. The first task is
   selected and shown in the main pane.
4. Move the slider under the two variant columns to indicate your rating
   (snaps to -2, -1, 0, +1, +2). The slider's current position is shown as a
   "Pending" chip.
5. Click **Submit rating** to commit. The sidebar shows a green check next
   to the rated item, and the selection jumps to the next unrated task.
6. You can click any item in the sidebar at any time to go back to it and
   revise its rating.
7. When you're done (or whenever you want a snapshot), click **Export** at
   the bottom of the sidebar. A new `.xlsx` is downloaded immediately. Its
   filename is a random UUID like `3f2a9b74-....xlsx`.

Ratings live only in the current browser tab. If you refresh the page, they
are lost. Export before closing if you want to keep them.

## Input spreadsheet format

The first row is treated as a **header row and skipped**. Rows 2 and below
are data, with this column layout:

| Column | Content           |
|--------|-------------------|
| A      | Numeric chunk ID  |
| B      | Input passage     |
| C      | Variant 1         |
| D      | Variant 2         |

Only the first sheet in the workbook is read. Empty rows are skipped.

## Output spreadsheet format

The exported file has this layout (the Rating column is deliberately near
the left so you don't have to scroll to see it):

| Column | Content           |
|--------|-------------------|
| A      | ID                |
| B      | Rating            |
| C      | Input             |
| D      | Variant 1         |
| E      | Variant 2         |

Unrated rows carry an empty value in the Rating column.

## Project layout

```
demo-grade-translations/
├─ index.html              # HTML entry; Vite injects the script tag
├─ package.json            # Dependencies and npm scripts
├─ vite.config.ts          # Vite config (port, React plugin)
├─ tailwind.config.js      # Tailwind content paths
├─ postcss.config.js       # PostCSS pipeline (Tailwind + autoprefixer)
├─ tsconfig.json           # TypeScript compiler options
└─ src/
   ├─ main.tsx             # React entry point; mounts <App/>
   ├─ App.tsx              # Entire UI: sidebar, rating panel, drop zone
   ├─ types.ts             # QueueItem and Rating types
   ├─ parseXlsx.ts         # Reads an uploaded .xlsx into QueueItem[]
   ├─ exportXlsx.ts        # Writes current ratings to a downloaded .xlsx
   └─ index.css            # Tailwind layer declarations + global styles
```

## Developing further

Some common edits, as a starting point:

- **Change the slider range or step**: `src/App.tsx`, the `<input type="range">`
  element inside `RatingPanel`, and the `Rating` type in `src/types.ts`.
- **Change colors or spacing**: anywhere you see a `className="..."` with
  Tailwind utility classes (for example `bg-indigo-50`, `p-4`, `gap-4`).
  Tailwind's reference is at <https://tailwindcss.com/docs>.
- **Change which XLSX columns are read**: `src/parseXlsx.ts`. Row cells
  come back as `row[0]`, `row[1]`, ... matching columns A, B, ...
- **Change what the exported file looks like**: `src/exportXlsx.ts`. The
  `header` array and the `rows.map(...)` row builder define the sheet.
- **Add a new piece of UI**: create a new component in `src/` and import it
  into `App.tsx`. Keep components in one file until the file becomes
  genuinely hard to read.

The project uses:

- **React** for UI (<https://react.dev/>)
- **Vite** as the build tool and dev server (<https://vitejs.dev/>)
- **TypeScript** for types (<https://www.typescriptlang.org/>)
- **Tailwind CSS** for styling (<https://tailwindcss.com/>)
- **SheetJS (`xlsx`)** for reading and writing Excel files
  (<https://sheetjs.com/>)

## Troubleshooting

**"'node' is not recognized..."** — You opened the terminal before installing
Node.js, or before the installer finished. Close the terminal window and
open a fresh one.

**"'npm' is not recognized..."** — Same as above; `npm` ships with Node.

**Port 5173 is already in use** — Another dev server is running. Either stop
the other one, or edit `vite.config.ts` and change `port: 5173` to something
else (for example `5174`).

**`npm install` fails on an `esbuild` postinstall script** — Some npm setups
block install scripts by default. Approve `esbuild` once:

```powershell
npm install-scripts approve esbuild
npm install
```

**The browser page is blank** — Open the browser's DevTools (F12), check
the Console tab for errors, and check the terminal running `npm run dev`
for TypeScript or Vite errors.

**Changes aren't appearing in the browser** — HMR occasionally gets stuck,
usually after a syntax error that has since been fixed. Do a hard refresh
(Ctrl+Shift+R) to force a full reload. If that doesn't help, stop the dev
server with Ctrl+C and run `npm run dev` again.
