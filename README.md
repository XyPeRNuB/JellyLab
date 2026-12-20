# JellyLab

A dark, cinematic theme for the Jellyfin web client: near-black with crimson light, a 3D spotlight carousel on the home page and a Top 10 row.

![JellyLab home page](docs/home.png)

## What it does

- **Spotlight carousel.** A wide hero card with the title's background art, logo, rating, genres and summary, with **Watch now**, **Favorite** and **More info** buttons. The neighbouring titles tilt away in 3D on both sides. It plays by itself, pauses on hover, and you can swipe it, click the side cards, or use the arrow keys.
- **Top 10 row.** The best-rated titles in your library, with big outlined numbers.
- **New top bar.** Logo and name on the left, the menu next to it (a red dot marks the page you're on), and a real search box on the right.
- **Everything else matches.** Rounded cards with a red glow on hover, wide cards with the title on the picture, red progress bars, buttons, dialogs, the video player, and the Skip Intro button.
- Plugin pop-ups from Jellyfin Enhanced, Intro Skipper, the in-player episode list and Sleep timer are styled to match.
- A proper empty screen when Favorites has nothing in it yet.
- **One accent colour.** Change `--hlc-rgb` to recolour everything (crimson by default).
- Works on phones: the carousel shrinks and the search box becomes an icon.

<p align="center"><img src="docs/library.png" width="68%" alt="Library"> <img src="docs/phone.png" width="22%" alt="Phone"></p>

Built for the Jellyfin 10.11 / 12 web client (the new top bar). It replaces the home banner of the *Featured* and *Media Bar* plugins while it's loaded.

## Install

JellyLab is a stylesheet plus a small script. Jellyfin's *Custom CSS* box can only load the stylesheet, so the script is added by your web server.

### nginx (recommended)

1. Copy `theme/` to the server: `sudo mkdir -p /var/www/jellylab && sudo cp theme/* /var/www/jellylab/`
2. Add the blocks from [`nginx/jellylab.conf`](nginx/jellylab.conf) to your nginx site. Set the name shown next to the logo with `data-brand="..."`.
3. `sudo nginx -t && sudo systemctl reload nginx`, then reload Jellyfin in the browser (Ctrl+F5).

The example assumes Jellyfin's Base URL is `/jellyfin` (Dashboard → Networking). Remove any other theme from Dashboard → General → Custom CSS so they don't fight.

### Stylesheet only

To get just the look without the carousel and Top 10 row, paste this into Dashboard → General → Custom CSS:

```css
@import url("https://cdn.jsdelivr.net/gh/XyPeRNuB/JellyLab@v1.0.0/theme/jellylab.css");
```

### JavaScript Injector plugin (no web server changes)

Install **JavaScript Injector** (n00bcodr's plugin repository), put the stylesheet line above in Custom CSS, and add this script in Dashboard → JS Injector:

```js
(function () {
  var s = document.createElement('script');
  s.src = 'https://cdn.jsdelivr.net/gh/XyPeRNuB/JellyLab@v1.0.0/theme/jellylab.js';
  s.dataset.brand = 'JELLYLAB'; // the name next to the logo
  document.head.appendChild(s);
})();
```

[Home Lab](https://github.com/XyPeRNuB/HomeLab) sets all of this up for you: pick **JellyLab** as the theme when installing Jellyfin from its App Store.

### Other colours

Add this after the `@import` line to change the accent (red, green, blue):

```css
:root { --hlc-rgb: 59, 130, 246; --hlc-red-2: #60a5fa; }
```

## Notes

- Only the web client (browsers and apps that show the web client) picks up the theme. The Android TV, Swiftfin and other native apps draw their own screens.
- The carousel picks 8 random titles once per browser session, so they don't change every time you go back to Home.

## License

MIT
