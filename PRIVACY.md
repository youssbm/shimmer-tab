# Privacy policy

_Shimmer Tab BEN, a fork of Shimmer Tab for Helium. Last updated December 25, 2026_

Shimmer Tab replaces your browser's new tab page. It has no account, no analytics, no ads
and no server of its own. Nothing you do on the page is sent to the developer.

## What stays in your browser

- **Open tabs, bookmarks, history and recently closed tabs** are read from your browser to
  list and search them under the search bar. The matching happens on your computer, and they
  are never sent anywhere.
- **Your clipboard** is read only to keep a Ctrl+V you pressed before the new tab was ready.
- **Settings and shortcuts** are saved with `chrome.storage.sync`, so your browser can sync
  them between your own devices if you use browser sync. A copy is kept in local storage so
  the page draws correctly on its first frame.
- **Your wallpaper picture or GIF** is stored in this browser only (IndexedDB, plus a few brightness numbers measured from it in localStorage); it is never uploaded or synced.
- **Icon, weather and top sites caches** are kept in local storage on your device, as is the
  last location found with Location on Auto. It is never synced.
- **Most visited sites** (optional) are read from your browser with the `topSites` API and
  only shown on the page. They are never sent anywhere.
- **Exported settings** are saved as a file on your computer only when you click Export.

## What leaves your browser, and to whom

The page talks to third parties only to show what you asked for:

| When | Request goes to | What it sends |
|---|---|---|
| Weather is turned on, or the weather wallpaper is picked | [Open-Meteo](https://open-meteo.com) (geocoding and forecast APIs) | The city name you typed and its coordinates. With Location on Auto, the coordinates of your current location (to two decimals, about 1 km) |
| Location is set to Auto | [BigDataCloud](https://www.bigdatacloud.com) (client-side reverse geocoding), and [ipwho.is](https://ipwho.is) as a backup | The coordinates your device reports, to get the city's name. If the device gives none, a plain request, from which they estimate the city by your IP address |
| A shortcut's logo is shown | [svgl.app](https://svgl.app) | Which logo file to download (for example `github_dark.svg`) |
| "Icons for every site" is turned on | The websites in your shortcuts and most visited list | A normal request for the site's page, web app manifest and icon files, without cookies |
| You search | The search engine you chose in settings (your browser's default unless you pick another), or the site of a bang you used | Your search text, the same as searching from the address bar |
| "Suggestions" is turned on (off by default) | The suggestion service of the engine you chose | What you type in the search bar, after a short pause, without cookies |

These requests are made only from your browser, directly to those services. Their own
privacy policies apply to them.

## Permissions

- `storage`: save your settings and caches.
- `search`: send searches to your default search engine.
- `favicon`: show the browser's own small site icons.
- `tabs`, `bookmarks`, `history`, `sessions`: list and search open tabs, bookmarks, history and
  recently closed tabs.
- `clipboardRead`: paste what you asked to paste before the new tab was ready.
- `geolocation`: find the city for the weather. Used only with Location on Auto.
- Access to `svgl.app`: download vector logos for popular services.
- Optional, asked for when you turn the matching option on:
  - `topSites` for **Most visited**.
  - Access to websites (`http://*/*`, `https://*/*`) for **Icons for every site**.
  - Access to `file:///etc/chromium/policies/*` for **Browser colors**, to read the theme
    color your system set for the browser. Only that folder, and only on your computer.

You can turn these options off and remove the permissions from the extension's details
page at any time.

## Selling or sharing data

The extension does not collect, sell, rent or share personal data, and does not use data
for advertising, credit scoring or anything unrelated to drawing your new tab page.

## Contact

This is a personal fork: [github.com/youssbm/shimmer-tab](https://github.com/youssbm/shimmer-tab)
