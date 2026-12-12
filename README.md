# Dustify

A browser-based falling-sand and cellular automata physics simulator with a built-in live element editor.

**[Play on GitHub Pages](https://wyattlatz-wq.github.io/dustify/)** • **[Play on itch.io](https://kitkatzgalore.itch.io/dustify)**
![Dustify Gameplay](thumbnail.png)

## Features
* **Built-in Element Creator:** Design and code custom elements directly inside the browser using JSON—no external tools required.
* **Starter Templates:** Jump right in with one-click templates for **Powder**, **Liquid**, **Gas**, **Solid**, and **Explosive** elements, saved automatically in your browser.
* **Realistic Physics & Chemistry:** Simulate density sorting, heat transfer, phase changes (melting, boiling, freezing), flammability, explosions, electricity conductivity, and custom particle reactions.
* **Sandbox Tools:** Includes a **Heat View** mode, simulation speed controls, brush size & shape toggles, **Undo**, and **Save/Load** support.
* **Easy Sharing:** Use the **Copy as code** button to share your custom element definitions with friends.

## Creating Custom Elements
1. Click **+ New element** in the top toolbar.
2. Pick a starter template (`Powder`, `Liquid`, `Gas`, `Solid`, or `Explosive`) or write your own JSON.
3. Customize properties like `density`, `temp`, `heat`, `burn`, `explode`, `conducts`, and `react` rules.
4. Click **Add element** to test it immediately in the sandbox.

## Running Locally
Clone or download this repository and open `index.html` in any modern web browser.

## Community Elements & Modding
Made a cool element using the **+ New element** editor? Submit it to be added to the official game!

1. Create your element in-game and click **Copy as code**.
2. Open a [New Issue](https://github.com/wyattlatz-wq/dustify/issues/new?template=element-submission.yml) on this repository and paste your element's JSON code (plus a short description of what it does).
3. Or, fork the repo, add your element to `elements.js`, and open a **Pull Request**!

Favorite community submissions get added directly to Dustify's base element list.
