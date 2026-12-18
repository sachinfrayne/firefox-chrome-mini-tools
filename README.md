# firefox-chrome-mini-tools

Small, single-purpose browser extensions that work in both Chrome and Firefox from one folder, with no build step.

Everything lives in one extension, **Mini Tools**, with two tools today:

- **AI Translate (Gemini)**: translates text right on the page, transcribes voice messages, and helps you write replies in another language, using Google Gemini and your own API key.
- **Screenshot**: saves the visible area, a scrolling area (an iframe or a scrolling box), or the full length of a page as a PNG or JPEG file on your computer. No account, no upload, no API key.

The toolbar popup has a section for each tool, and the right-click menu lists both.

## Screenshot

### What it does

- **Visible area**: toolbar button, then **Screenshot > Visible** (or right-click the page, "Screenshot visible area"). Captures what is on screen.
- **Scrolling area**: for pages whose content sits in an iframe or a scrolling box (many web apps and embedded documents). It scrolls that area and saves its full content, without the page around it. The button is greyed out in the popup when the page has no such area. With one area it is captured right away. With several, hover the page and click the one you want (Up/Down arrows switch between the area around it and the area inside it, Esc cancels). The preview says when the area was a frame.
- **Frames from another site**: the browser does not let the extension into a frame from a different site until you allow it. When that is what stopped a scrolling area shot, the preview shows **Allow &lt;site&gt; and retake**. Clicking it asks the browser for access to that site (and the page's own site), goes back to the page and takes the shot again. The access stays granted; you can remove it in the extension's details page (Chrome) or under Permissions in the add-on manager (Firefox).
- **Full page**: toolbar button, then **Screenshot > Full page** (or right-click, "Screenshot full page"). The page scrolls itself one screen at a time while it is captured, then goes back to where you were. Bars that stay on screen while you scroll (sticky headers, chat buttons, cookie bars) are shown once, at the top, instead of on every screen. It always scrolls the page itself, never an iframe or box.
- The result opens in a new tab with a preview (click it to switch between fit and actual size). **Save PNG** or **Save JPEG** saves it through the browser's normal download, so it goes to your downloads folder, or asks where to save if your browser is set to ask. **Show in folder** opens it afterwards. Files are named like `screenshot_example.com_2026-12-18_113000.png`.
- All three are in the right-click menu. None has a default shortcut (Chrome only allows four, and translation uses them), but you can assign one (see Set up).

### What it does not do

- It never uploads anything. Screens are captured by the browser and put together in the extension's own page; the extension has no permission to contact any host other than Gemini, which screenshots do not use.
- Full page does not scroll iframes or boxes. Use Scrolling area for those.
- Scrolling area captures only the one area, not the page around it, and does not follow frames inside frames.
- Content that loads more as you scroll inside an iframe or box (infinite lists) is captured only as far as it was loaded when the shot started.
- It captures at most 30,000 px of page length (and width). Longer pages, including infinite-scroll feeds, are cut, and the preview says so. Very large captures are scaled down to stay within the browser's image size limit.
- It does not wait for everything to load. Images that load lazily as you scroll usually appear, but slow ones may be blank.
- Keep the tab in front while a full-page shot runs (it takes about half a second per screen). Switching tabs stops it.
- It cannot capture browser-internal pages (`chrome://`, `about:`, the extension stores).
- Sticky elements further down the page (for example a sticky table header or sidebar) are hidden after the first screen, so they may be missing below it.

## AI Translate (Gemini)

### What it does

- **Pick a block**: press `Alt+B` (or use the toolbar button or right-click menu), hover until the block you want is outlined, and click it. The translation appears right next to the block. Up/Down arrows grow or shrink the outlined block, and Esc cancels. Good for chat messages and other text that is awkward to select.
- **Write a reply**: press `Alt+R` (or click **Reply** on a translation). Type what you want to say in your own language, pick a tone (Casual, Neutral, Formal), and press Enter. Gemini rewrites it the way a native speaker would say it in a chat, not word for word, and shows a literal back-translation under it so you can check the meaning. **Insert** types it into the page's message box (it never sends it for you), **Try again** gives another wording. If you just translated a message, it is used as context so the reply matches its regional variety and vocabulary. The reply language (default Spanish) and default tone are on the settings page.
- **Transcribe a voice message** (tested on WhatsApp Web only, see below): press `Alt+V` (or use the toolbar button or right-click menu), then press play on the voice message. The extension reads the audio the page starts playing, pauses it, and shows the translation with the original transcript under it. **Reply** opens the reply writer with the transcript as context, and **Another** waits for the next message. The audio is sent to Gemini; recordings over about 14 MB are refused.
- **Translate selection**: select text, then right-click and choose "Translate selection with Gemini", or press `Alt+T`. The translation appears in a small panel at the top right of the page, with a Copy button.
- **Translate page**: right-click the page and choose "Translate this page with Gemini", or use the toolbar button. (Chrome allows an extension four default shortcuts, so this one has none; you can assign one yourself.) Text is replaced in place, starting with what is on screen. Run it again to translate content that loaded later.
- **Show original**: restores the page text.

### What it does not do

- **Voice transcription has only been confirmed on WhatsApp Web.** It works by catching the audio the page starts playing, so it depends on how each site plays its voice messages.
- **Voice transcription does not work on Facebook (Messenger).** With transcription armed, pressing play on a voice recording in Facebook did not play it, so nothing was captured or transcribed. This is a known issue and is not fixed yet. Other chat sites are untested.
- It does not send anything for you. **Insert** puts a reply into the message box, and you press send yourself.
- It does not translate automatically. Nothing happens until you use a shortcut, the toolbar button or the right-click menu, and page translation does not follow new content as it loads (run it again).
- It does not translate embedded iframes, code blocks, form fields or editable areas, or browser-internal pages (`chrome://`, `about:`, the extension stores).
- It does not transcribe recordings over about 14 MB, and it stops waiting for a voice message after two minutes.
- It does not work offline or with any provider other than Google Gemini, and it needs your own Gemini API key.
- It does not install permanently in regular Firefox without being signed by Mozilla (see Install).

## Install

### Chrome (also Edge, Brave)

1. Open `chrome://extensions`.
2. Turn on **Developer mode** (top right).
3. Click **Load unpacked** and choose this folder.

### Firefox

1. Open `about:debugging#/runtime/this-firefox`.
2. Click **Load Temporary Add-on** and choose `manifest.json` in this folder.

Firefox removes temporary add-ons when it restarts. Your saved key and settings survive because the extension has a fixed ID. A permanent install needs the extension signed by Mozilla (free, unlisted, through addons.mozilla.org), or Firefox Developer Edition with `xpinstall.signatures.required` set to `false`.

## Set up

Screenshots need no setup. For translation, the settings page opens on first install (later: toolbar button, then **Settings**).

1. Paste your Gemini API key (get one at https://aistudio.google.com/apikey).
2. Click **Test key and load models** to confirm it works and pick a model. The default is `gemini-flash-latest`.
3. Choose the language to translate into, then **Save**.

Shortcuts can be changed at `chrome://extensions/shortcuts` in Chrome, or in Firefox under Add-ons, gear icon, **Manage Extension Shortcuts**.

## Where your API key goes

- It is saved in the browser's local extension storage (`storage.local`), not synced storage, so it stays in this browser profile on this device.
- It is read only by the background script, which sends it as the `x-goog-api-key` header to `generativelanguage.googleapis.com`. That is required for Gemini to accept the request. It is never put in a URL.
- The manifest grants network access to that one host only, and the extension pages' content security policy limits connections to it as well.
- The script that runs inside web pages never receives the key. It only passes text to the background script and gets translations back.
- Like all extension data, the key sits unencrypted in your browser profile on disk. **Remove key** on the settings page deletes it.

The text you translate, the replies you draft and the voice messages you transcribe are sent to Google's Gemini API. Nothing is sent until you trigger one of those actions, and the extension only touches a tab after you invoke it there.

## Translation limits

- Browser-internal pages (`chrome://`, `about:`, the extension stores) cannot be translated.
- Page translation covers the top frame, not embedded iframes.
- Text inside code blocks, form fields and editable areas is left alone.
- Very long pages use many API requests. On a free-tier key you may hit rate limits, in which case the extension retries a few times and then reports the error.

## Files

| File | Purpose |
| --- | --- |
| `manifest.json` | Manifest V3, shared by Chrome and Firefox |
| `background.js` | Gemini API client, screenshot capture, context menus, shortcuts |
| `content.js` | On-page panel and in-place page translation |
| `popup.html`, `popup.js` | Toolbar popup |
| `screenshot.html`, `screenshot.js` | Puts a screenshot together, previews and saves it |
| `options.html`, `options.js` | Settings page and API key storage |

## License

Copyright 2026 Sachin Frayne. Licensed under the [Apache License, Version 2.0](LICENSE).
