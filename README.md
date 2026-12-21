# JellyLab

**A Jellyfin theme that does what Netflix and Prime don't.**

Streaming apps are built to keep you scrolling. JellyLab is built for the person who owns the library: it tells you what fits the time you have, keeps spoilers out of your way, reminds you where you left off, and shows you your own numbers whenever you want them. All in a dark, cinematic look with light that follows the artwork.

![JellyLab home page](docs/home.png)

## What the big services don't do

| | Netflix / Prime | JellyLab |
|---|---|---|
| **"I've got an hour"** | Scroll and guess | **Tonight** shows what fits in 30 min, 1 hour, 2 hours or the whole evening: how many episodes, and the time you'll be done |
| **When will this end?** | Not shown | **Done-by times** on everything you're partway through ("18m left · done 10:42 PM") |
| **Spoilers** | The next 10 episode stills and summaries, right there | **Spoiler Shield** frosts episodes you haven't reached; one click shows them |
| **Coming back after a break** | You're on your own | **Previously…** recaps the last episode you watched, how long ago, and what's next |
| **How far into a show am I?** | Hidden | **Show progress** bars on every show card ("7 of 12") |
| **Your stats** | Once a year, if at all | **Lab Report** any day: hours, streaks, most-binged shows, your genres, night owl or early bird |
| **Keyboard** | Barely | **Quick jump** with Ctrl K (or /): search everything, Enter to open, Shift+Enter to play |
| **Your look** | Theirs | **Your accent colour** (per person) and switches for every feature |
| **Ambience** | Flat | **Ambient light**: the page glows in the colours of whatever's in the spotlight |
| **Ads, autoplay trailers with sound** | Yes | No. Never. |

<p align="center">
  <img src="docs/quick-jump.png" width="49%" alt="Quick jump">
  <img src="docs/lab-report.png" width="49%" alt="Lab Report">
</p>
<p align="center">
  <img src="docs/recap.png" width="49%" alt="Previously on">
  <img src="docs/spoiler-shield.png" width="49%" alt="Spoiler Shield">
</p>

## And the look

- **3D spotlight of what's new.** Your 12 newest additions: shows by when an episode last arrived ("New episodes · 2 days ago"), movies by when they were added. A wide hero card with the title's art, logo, rating, genres and summary, with **Watch now**, **Favorite**, **Previously** and **More info**. Drag it like a wheel with a finger or the mouse, and flick to spin past several. Trackpad side-swipes, Shift + wheel, arrow keys and the side cards work too. It turns by itself and pauses on hover.
- **Every row drags.** Grab any row with the mouse and throw it; phones swipe as usual.
- **Top 10 row** with big outlined numbers.
- **A real top bar:** logo, menu with a dot under the page you're on, search, and the JellyLab menu.
- **Everything matches:** cards with a glow on hover, red progress bars, buttons, dialogs, the sign-in page, the player and the Skip Intro button.
- **Works on phones.**

<p align="center"><img src="docs/settings.png" width="68%" alt="JellyLab menu"> <img src="docs/phone.png" width="22%" alt="Phone"></p>

## Install

JellyLab is a stylesheet plus a script. Built for the Jellyfin 10.11 / 12 web client.

### With Home Lab (easiest)

In [Home Lab](https://github.com/XyPeRNuB/HomeLab), install Jellyfin from the App Store and pick **JellyLab** under *Themes & plugins* (Crimson, Ocean, Emerald, Violet or Amber). Home Lab sets up everything below for you.

### JavaScript Injector plugin

1. Dashboard → General → Custom CSS:
   ```css
   @import url("https://cdn.jsdelivr.net/gh/XyPeRNuB/JellyLab@v2.1.0/theme/jellylab.css");
   ```
2. Install **JavaScript Injector** (n00bcodr's plugin repository: `https://raw.githubusercontent.com/n00bcodr/jellyfin-plugins/main/manifest.json`), then add this script in Dashboard → JS Injector:
   ```js
   (function () {
     var s = document.createElement('script');
     s.src = 'https://cdn.jsdelivr.net/gh/XyPeRNuB/JellyLab@v2.1.0/theme/jellylab.js';
     s.dataset.brand = 'JELLYLAB'; // the name next to the logo
     document.head.appendChild(s);
   })();
   ```
3. Reload Jellyfin in the browser (Ctrl+F5).

### nginx

If Jellyfin sits behind nginx, [`nginx/jellylab.conf`](nginx/jellylab.conf) adds both files to the page without any plugin.

### Other colours for everyone

Each person can pick an accent in the JellyLab menu. To change the default for everyone, add this after the `@import` line (red, green, blue):

```css
:root { --hlc-rgb: 59, 130, 246; --hlc-red-2: #60a5fa; }
```

## Good to know

- Settings (Spoiler Shield, ambient light, accent…) are saved per browser.
- Only the web client gets the theme, including apps that show it (Jellyfin Media Player, the Android app). Android TV, Swiftfin and other native apps draw their own screens.
- Skip Intro needs the [Intro Skipper](https://github.com/intro-skipper/intro-skipper) plugin; JellyLab styles its button.

## License

MIT
