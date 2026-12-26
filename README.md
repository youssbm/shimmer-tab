<div align="center">

<img src="previews/icon.png" width="112" alt="Shimmer Tab icon">

# Shimmer Tab BEN

A new tab page for the [Helium](https://helium.computer) browser that searches your open tabs, bookmarks and history.

BEN's personal fork of [Shimmer Tab](https://github.com/dmitthedazed/shimmer-tab) by Dmytrii Savin.

[![License: GPL-3.0](https://img.shields.io/badge/license-GPL--3.0-lightgrey?style=flat-square)](LICENSE)

<img src="previews/fork/home.png" alt="The new tab page: clock, weather and city above a search bar, with open tabs, bookmarks and recently closed tabs listed under it">

</div>

## What this fork changes

It starts from Shimmer Tab 1.4.1. The original has moved on since, and its newer releases are not merged here.

- **Command panel.** Open tabs, bookmarks and recently closed tabs sit under the search bar on a flat page. Typing also searches your history, and picking an open tab switches to it.
- **Start in the search bar.** A new tab puts the cursor in the page, not in the address bar. Text you type or paste while the page is still loading is kept.
- **Keys as in the address bar.** Arrows write the highlighted result into the bar, and Ctrl+Enter adds `www.` and `.com`.
- **Redesigned settings.** New switches, dropdowns, sliders and tabs, built on [Bits UI](https://bits-ui.com), and the selected temperature unit is easy to see.
- **Automatic weather location.** Choose **Auto** instead of typing a city. The city's name shows next to the temperature.
- **Removed.** Focus mode, the "While you type" settings (bangs and quick answers stay on) and the check for new releases.

## Search

| Key | What it does |
| --- | --- |
| <kbd>↑</kbd> <kbd>↓</kbd> | Move through the results |
| <kbd>Enter</kbd> | Open the result, switch to the tab, or search |
| <kbd>Ctrl</kbd> + <kbd>Enter</kbd> | Go to `www.<word>.com`, for a single word |
| <kbd>Esc</kbd> | Clear |

Bangs search one site (`!yt lofi`, `cats !w`), and simple math and unit conversions are answered as you type. Suggestions from your search engine are off until you turn them on.

<img src="previews/fork/search.png" alt="Typing two letters lists matching bookmarks, and the highlighted address is written into the search bar">

## Settings

<img src="previews/fork/settings.png" alt="The Clock and weather settings with the location set to Auto">

**Start in the search bar** is under **Search**, and **Command panel** is under **Appearance**. Turn the command panel off to get the original layout back, with its logo, greeting, shortcuts and folders.

The rest of the original is still here: wallpapers (stars, a live weather sky or your own pictures), browser colors, effects and animation speed, and settings export and import.

### Weather on Auto

The page uses your device's location. If the device gives none, it estimates the city from your internet address, which can be wrong with a VPN. If that fails too, it uses the last known place, then your time zone's main city. Settings shows which one is in use.

## Install

This fork is not in the Chrome Web Store. You add it to the browser yourself, from a folder on your computer.

### 1. Make the folder

You need git and Node.js 22.12 or newer.

```sh
git clone https://github.com/youssbm/shimmer-tab.git
cd shimmer-tab/helium-newtab
npx -y pnpm@12 install --frozen-lockfile
npx -y pnpm@12 build
```

The folder to install is `shimmer-tab/helium-newtab/dist`.

### 2. Drop it into the browser

1. Open `helium://extensions`.
2. Turn on **Developer mode**, at the top right.
3. Drag the `dist` folder from your file manager and drop it on that page.

If dropping does nothing, click **Load unpacked** and pick the same folder.

Keep the folder where it is, because the browser runs the extension from it. If you also have the original Shimmer Tab installed, turn it off, since both replace the new tab page.

To update, run `git pull` and the last two commands again, then reload the extension.

Tested in Helium on Windows. It has not been tried on a Mac or Linux.

## Permissions and privacy

The browser warns that this extension can read your history. It needs that to search it.

| Permission | Why |
| --- | --- |
| Tabs, bookmarks, history, recently closed | To list and search them. This happens on your computer |
| Clipboard | To keep a <kbd>Ctrl</kbd> + <kbd>V</kbd> pressed before the new tab was ready |
| Location | Weather on Auto only |

No account, no analytics, no server of its own. The weather and search services it talks to are listed in the [privacy policy](PRIVACY.md).

## Development

| Command (in `helium-newtab/`) | |
| --- | --- |
| `npx -y pnpm@12 build` | Build the extension into `dist` |
| `npx -y pnpm@12 icons:refresh` | Update the vector logo list |
| `npx -y pnpm@12 bangs:refresh` | Update the bundled bang catalog |

Text is in [`helium-newtab/src/locales/en.json`](helium-newtab/src/locales/en.json). What this fork added is in English only.

## Credits

- [Shimmer Tab](https://github.com/dmitthedazed/shimmer-tab) by Dmytrii Savin, the project this is forked from
- [Helium Prism](https://github.com/imputnet/helium-prism) (GPL-3.0) for the UI components
- [Bits UI](https://github.com/huntabyte/bits-ui) (MIT) for the settings controls
- Starfield after [ErrorZeros' Helium New Tab](https://github.com/ErrorZeros/Helium-New-Tab-by-ErrorZeros)
- Bang resolver from [exsesx/helium-new-tab](https://github.com/exsesx/helium-new-tab) (MIT)
- Bang catalog by Kagi Search and imput (MIT)
- Logos via [svgl](https://svgl.app), trademarks of their owners
- Weather by [Open-Meteo](https://open-meteo.com), sky rendered with [Atmosphere](https://github.com/takustaqu/atmosphere) (MIT)

License texts for MIT parts copied into the project are in [`licenses/`](licenses).

Not affiliated with imput or the Helium project.

## License

GPL-3.0, like the original.
