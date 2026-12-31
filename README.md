# Family Tree

An interactive family tree for phone and computer. Each person is a box with a photo or avatar, full name, and year and place of birth. The selected person sits in the middle, with parents above, spouse beside and kids below. Tap anyone to move to them.

![Family Tree with a made-up family](docs/screenshot.png)

## What it does

- Add, edit and delete people, with Undo after a delete
- Link parents, spouses and kids, including people already in the tree
- Photos, cropped to a square and shrunk on your device
- Search by name
- Backup file to save, restore or move the tree to another device
- Installs to an Android home screen and works offline

## Your data

There is no server and no login. The tree is stored in your browser on your device, and nothing is uploaded. Devices do not sync, and clearing the browser's site data deletes the tree, so save a backup file from the menu now and then.

## Run it

Needs Node.js 22 or later.

```
npm install
npm run dev            # development server
npm test               # unit tests
npm run build          # installable web app in dist/
npm run build:single   # one HTML file in dist-single/ that opens with a double-click
```

## Put it on your phone

1. Make the repository public. On GitHub's free plan, Pages needs that.
2. In Settings > Pages, set Source to "GitHub Actions".
3. In the Actions tab, run "Test and publish".
4. Open the published address in Chrome on Android and choose "Add to Home screen".

## How the code is laid out

- `src/tree.ts`: people, links, search and backup format. No browser code.
- `src/storage.ts`: saving and loading. A server could replace this file later.
- `src/App.tsx`, `src/FamilyView.tsx` and the rest: the screens.

Built with React, TypeScript and Vite.
