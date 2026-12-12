# Dustify

A browser-based falling-sand and cellular automata physics simulator with a built-in live element editor.

**<a href="https://wyattlatz-wq.github.io/dustify/" target="_blank" rel="noopener noreferrer">Play on GitHub Pages</a>** • **<a href="https://loadedtaco18.itch.io/dustify" target="_blank" rel="noopener noreferrer">Play on itch.io</a>**

![Dustify Gameplay](thumbnail.png)

# Features
* **Built-in Element Creator:** Design and code custom elements directly inside the browser using JSON—no external tools required.
* **Starter Templates:** Jump right in with one-click templates for **Powder**, **Liquid**, **Gas**, **Solid**, and **Explosive** elements, saved automatically in your browser.
* **Realistic Physics & Chemistry:** Simulate density sorting, heat transfer, phase changes (melting, boiling, freezing, sublimation), flammability, explosions, electricity conductivity, and chemical reactions.
* **Living Creatures:** Spawn **Ants**, **Worms**, **Termites**, **Spiders** (that spin sticky **Webs**), **Frogs**, **Fish**, and glowing **Fireflies** that interact with your sandbox ecosystem.
* **Custom Paint Tool:** Pick any color from the toolbar swatch and use the **Paint** tool to dye existing sand, liquids, and solids while keeping their physics intact.
* **Precision Building Tools:** Draw straight lines, hollow boxes, and filled rectangles using keyboard modifiers or the on-screen **Mode** button.
* **Desktop, Tablet & Mobile Ready:** Works smoothly with mouse, keyboard, Apple Pencil, or touchscreen controls.
* **Sandbox Controls:** Includes a **Heat View** mode, simulation speed controls, brush size & shape toggles, **Undo**, and **Save/Load** support.
* **Shareable Build Codes:** Click **Share** to copy a `DUSTIFY1:` code of your world (including custom paint colors) and **Import** to load builds shared by others.
* **Sandbox Controls:** Includes a **Heat View** mode, simulation speed controls, brush size & shape toggles, **Undo**, and local **Save/Load** support.
* **5 Preset Worlds:** Jump straight into **Classic Demo**, **Ant Farm**, **Spider Cave**, **Volcano**, or **Bomb Lab** from the **Worlds…** menu.
* **Air Pressure & Wind Physics:** Explosions, fires, **Fans**, and the **Wind** tool create real airflow and shockwaves—toggle **Pressure View (`P`)** to see pressure waves in real time.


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
* **`Z`:** Undo last stroke
* **`C`:** Clear canvas
* **`H`:** Toggle Heat View
* **`B`:** Toggle Brush Shape (Circle / Square)
* **`Esc`:** Close element editor
* **`P`:** Toggle Pressure View

## Creating & Sharing Custom Element Packs
1. Click **+ New element** in the top toolbar.
2. Pick a starter template (`Powder`, `Liquid`, `Gas`, `Solid`, or `Explosive`) or write your own JSON.
3. Click **Add element** to test it immediately in the sandbox.
4. Use **Export pack (.json)** to download all your custom elements as a `dustify-pack.json` file, **Import pack (.json)** to load someone else's pack, or **Delete** / **Delete all** to manage your custom list.
* Want a commented template to learn how packs work? Download [example-pack.json](example-pack.json) and load it with **Import pack (.json)**!

## Community Elements & Modding
Made a cool element using the **+ New element** editor? Submit it to be added to the official game!

1. Create your element in-game and click **Copy as code**.
2. Open the [Submit a Custom Element](../../issues/new?template=element-submission.yml) form and paste your element's JSON code.
3. Or, fork the repo, add your element to `elements.js`, and open a **Pull Request**!

Favorite community submissions get added directly to Dustify's base element list.

## Running Locally
Clone or download this repository and open `index.html` in any modern web browser.

Favorite community submissions get added directly to Dustify's base element list.

## Running Locally
Clone or download this repository and open `index.html` in any modern web browser.
