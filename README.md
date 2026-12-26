# `@draguta/keepcase`

Interactive 3D game cases and discs for React, Svelte, Astro, and plain JavaScript.

![A game case being spun, opened, and its disc taken out and flipped](https://raw.githubusercontent.com/vasiledraguta/keepcase/main/.github/demo.webp)

## Install

```bash
npm install @draguta/keepcase
```

## Usage

### React, Svelte, and Astro

```tsx
import "@draguta/keepcase/styles.css";
import { GameCase } from "@draguta/keepcase/react";

const game = { id: "tekken-3", title: "Tekken 3", cover: "/tekken-3.webp" };

export const Game = () => <GameCase item={game} />;
```

In Svelte and Astro, use the same `<GameCase item={game} />` and import it from `@draguta/keepcase/svelte` or `@draguta/keepcase/astro`.

### Plain JavaScript

```html
<div id="case" style="position: relative; aspect-ratio: 1"></div>
```

```js
import "@draguta/keepcase/styles.css";
import { createCaseViewer } from "@draguta/keepcase";

const viewer = createCaseViewer(document.querySelector("#case"));
viewer.show({ id: "tekken-3", title: "Tekken 3", cover: "/tekken-3.webp" });
```
