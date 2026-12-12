# Dustify

A browser-based falling-sand and cellular automata physics simulator with a built-in live element editor.

**[Play on GitHub Pages](https://wyattlatz-wq.github.io/dustify/)** • **[Play on itch.io](https://loadedtaco18.itch.io/dustify)**

![Dustify Gameplay](thumbnail.png)

## Features
* **Built-in Element Creator:** Design and code custom elements directly inside the browser using JSON—no external tools required.
* **Custom Element Packs:** Export your creations into downloadable `.json` packs, import packs made by others, or try [example-pack.json](example-pack.json) to learn how custom elements work.
* **5 Preset Worlds:** Jump straight into **Classic Demo**, **Ant Farm**, **Spider Cave**, **Volcano**, or **Bomb Lab** from the **Worlds…** menu.
* **Air Pressure & Wind Physics:** Explosions, fires, **Fans**, and the **Wind** tool create real airflow and shockwaves—toggle **Pressure View (`P`)** to see pressure waves in real time.
* **Realistic Physics & Chemistry:** Simulate density sorting, heat transfer, phase changes (melting, boiling, freezing, sublimation), flammability, explosions, electricity conductivity, and chemical reactions.
* **Living Creatures:** Spawn **Ants**, **Worms**, **Termites**, **Spiders** (that spin sticky **Webs**), **Frogs**, **Fish**, and glowing **Fireflies** that interact with your sandbox ecosystem.
* **Custom Paint & Precision Building:** Dye elements any color with the **Paint** tool, or draw straight lines, hollow boxes, and filled rectangles using keyboard modifiers or the on-screen **Mode** button.
* **Shareable Build Codes:** Click **Share** to copy a `DUSTIFY1:` code of your world (including custom paint colors) and **Import** to load builds shared by others.
* **Desktop, Tablet & Mobile Ready:** Works smoothly with mouse, keyboard, Apple Pencil, or touchscreen controls, backed by **15-step Undo & Redo**.

## Controls & Shortcuts
* **Left Click / Touch Drag:** Draw selected element or tool
* **Right Click / Drag:** Erase particles
* **Middle Click:** Pick/sample element under the cursor
* **Shift + Drag:** Draw a straight line
* **Ctrl / Alt + Drag:** Draw a hollow rectangle (**+ Shift** for a filled box)
* **Scroll Wheel / `[` `]`:** Resize brush
* **Space:** Pause / Resume simulation
* **`.` (Period):** Step forward one frame
* **`E`:** Select Eraser
* **`M`:** Cycle Draw Mode (`Draw` / `Line` / `Box` / `Fill`)
* **`Z`:** Undo (up to 15 steps)
* **`Y`:** Redo
* **`C`:** Clear canvas
* **`H`:** Toggle Heat View
* **`P`:** Toggle Pressure View
* **`B`:** Toggle Brush Shape (Circle / Square)
* **`Esc`:** Close element editor

## Creating & Sharing Custom Element Packs
1. Click **+ New element** in the top toolbar.
2. Pick a starter template (`Powder`, `Liquid`, `Gas`, `Solid`, or `Explosive`) or write your own JSON.
3. Click **Add element** to test it immediately in the sandbox.
4. Use **Export pack (.json)** to download all your custom elements as a `dustify-pack.json` file, **Import pack (.json)** to load someone else's pack, or **Delete** / **Delete all** to manage your custom list.
5. Want a commented template to learn how packs work? Download [example-pack.json](example-pack.json) and load it with **Import pack (.json)**!

## Community Elements & Modding
Made a cool element using the **+ New element** editor? Submit it to be added to the official game!

1. Create your element in-game and click **Copy as code**.
2. Open the [Submit a Custom Element](../../issues/new?template=element-submission.yml) form and paste your element's JSON code.
3. Or, fork the repo, add your element to `elements.js`, and open a **Pull Request**!

Favorite community submissions get added directly to Dustify's base element list.

## Running Locally
Clone or download this repository and open `index.html` in any modern web browser.
