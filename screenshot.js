// Puts the captured screens together into one image and saves it with the
// downloads API. Nothing here talks to the network.

const api = globalThis.browser ?? globalThis.chrome;

// Canvas limits: about 32767 px a side in Chrome and Firefox, and 268 million
// pixels in Chrome. Very large pages are scaled down to fit.
const MAX_SIDE = 32000;
const MAX_AREA = 250e6;

const id = new URLSearchParams(location.search).get("id");
const statusEl = document.getElementById("status");
const titleEl = document.getElementById("title");
const preview = document.getElementById("preview");
const savePng = document.getElementById("save-png");
const saveJpg = document.getElementById("save-jpg");
const showBtn = document.getElementById("show");
const allowBtn = document.getElementById("allow");

let canvas, pngBlob, baseName, info, downloadId;

function setStatus(text, kind = "") {
  statusEl.textContent = text;
  statusEl.className = `status ${kind}`;
}

async function send(msg) {
  const res = await api.runtime.sendMessage(msg);
  if (!res?.ok) throw new Error(res?.error ?? "Something went wrong.");
  return res;
}

function loadImage(src) {
  const img = new Image();
  img.src = src;
  return img.decode().then(() => img);
}

const toBlob = (type, quality) =>
  new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("The image is too large to encode."))), type, quality)
  );

function fileBase(meta) {
  let host = "page";
  try {
    host = new URL(meta.url).hostname.replace(/^www\./, "") || host;
  } catch (_) {}
  const d = new Date();
  const pad = (n) => String(n).padStart(2, "0");
  const stamp = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}_${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}`;
  return `screenshot_${host.replace(/[^a-z0-9.-]/gi, "_")}_${stamp}`;
}

// Draws each screen where it belongs. Each capture shows the whole tab; only
// the scrolling area (the page, or a box or frame in it) is cut out of it.
// Where screens overlap (the last row or column usually does), the earlier
// screen wins, so bars that were visible on the first screen are kept and
// later screens only fill in what is missing.
function compose(meta, tiles) {
  if (!meta.width) {
    const img = tiles[0].img;
    canvas = Object.assign(document.createElement("canvas"), { width: img.naturalWidth, height: img.naturalHeight });
    canvas.getContext("2d").drawImage(img, 0, 0);
    return;
  }
  const first = tiles[0].img;
  const ratio = first.naturalWidth / meta.frameW; // device pixels per CSS pixel
  const scale = Math.min(
    ratio,
    MAX_SIDE / meta.width,
    MAX_SIDE / meta.height,
    Math.sqrt(MAX_AREA / (meta.width * meta.height))
  );
  canvas = Object.assign(document.createElement("canvas"), {
    width: Math.round(meta.width * scale),
    height: Math.round(meta.height * scale),
  });
  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingQuality = "high";

  const xs = [...new Set(tiles.map((t) => t.x))].sort((a, b) => a - b);
  const ys = [...new Set(tiles.map((t) => t.y))].sort((a, b) => a - b);
  const start = (list, v, view) => {
    const i = list.indexOf(v);
    return i === 0 ? v : Math.max(v, list[i - 1] + view);
  };
  for (const { x, y, img } of tiles) {
    const left = start(xs, x, meta.viewW);
    const top = start(ys, y, meta.viewH);
    const w = x + meta.viewW - left;
    const h = y + meta.viewH - top;
    if (w <= 0 || h <= 0) continue;
    const rx = img.naturalWidth / meta.frameW;
    const ry = img.naturalHeight / meta.frameH;
    const sx = (meta.cropX + left - x) * rx;
    const sy = (meta.cropY + top - y) * ry;
    ctx.drawImage(img, sx, sy, w * rx, h * ry, left * scale, top * scale, w * scale, h * scale);
  }
}

async function save(blob, ext) {
  savePng.disabled = saveJpg.disabled = true;
  showBtn.hidden = true;
  setStatus("Saving…");
  try {
    const url = URL.createObjectURL(blob);
    downloadId = await api.downloads.download({ url, filename: `${baseName}.${ext}` });
  } catch (e) {
    setStatus(`Could not save: ${e?.message ?? e}`, "err");
    savePng.disabled = saveJpg.disabled = false;
  }
}

api.downloads.onChanged.addListener(async (delta) => {
  if (delta.id !== downloadId || !delta.state) return;
  savePng.disabled = saveJpg.disabled = false;
  if (delta.state.current === "complete") {
    const [item] = await api.downloads.search({ id: downloadId });
    const name = item?.filename?.split(/[\\/]/).pop() ?? "";
    setStatus(`Saved${name ? ` as ${name}` : ""}.`, "ok");
    showBtn.hidden = false;
  } else if (delta.state.current === "interrupted") {
    setStatus(info, ""); // usually the save dialog was cancelled
  }
});

// The page's content is in a frame from another site, which the browser does
// not let the extension scroll until you allow that site.
function offerAccess(meta) {
  const host = new URL(meta.blockedOrigin).host;
  const origins = [`${meta.blockedOrigin}/*`];
  try {
    const page = new URL(meta.url);
    if (/^https?:$/.test(page.protocol)) origins.push(`${page.origin}/*`);
  } catch (_) {}
  setStatus(
    `Only the visible area was captured. The area you picked is a frame from ${host}, ` +
      `which the extension needs your permission to scroll.`,
    "err"
  );
  allowBtn.textContent = `Allow ${host} and retake`;
  allowBtn.hidden = false;
  allowBtn.onclick = async () => {
    // permissions.request must be the first thing a click handler does.
    const granted = await api.permissions.request({ origins });
    if (!granted) return setStatus("Not allowed, so only the visible area was captured.", "err");
    setStatus("Taking the screenshot again…");
    send({ type: "retake-shot", tabId: meta.tabId, mode: "area" }).catch((e) => setStatus(e.message, "err"));
  };
}

savePng.addEventListener("click", () => save(pngBlob, "png"));
saveJpg.addEventListener("click", async () => {
  try {
    save(await toBlob("image/jpeg", 0.92), "jpg");
  } catch (e) {
    setStatus(e.message, "err");
  }
});
showBtn.addEventListener("click", () => api.downloads.show(downloadId));
preview.addEventListener("click", () => preview.classList.toggle("actual"));

(async () => {
  try {
    if (!id) throw new Error("No screenshot to show.");
    const { meta } = await send({ type: "get-shot", id });
    titleEl.textContent = meta.title || meta.url || "Screenshot";
    document.title = `Screenshot: ${titleEl.textContent}`;
    const tiles = [];
    for (let index = 0; index < meta.count; index++) {
      const { tile } = await send({ type: "get-shot-tile", id, index });
      tiles.push({ ...tile, img: await loadImage(tile.data) });
    }
    send({ type: "drop-shot", id }).catch(() => {});

    compose(meta, tiles);
    pngBlob = await toBlob("image/png");
    preview.src = URL.createObjectURL(pngBlob);
    baseName = fileBase(meta);

    const mb = (pngBlob.size / 1024 / 1024).toFixed(1);
    const label = { visible: "Visible area", area: "Scrolling area", full: "Full page" }[meta.mode] ?? "Visible area";
    info = `${label}, ${canvas.width} × ${canvas.height} px, ${mb} MB as PNG.`;
    if (meta.mode === "area" && meta.scroller === "frame") info += " The page scrolls inside a frame, so this is the frame's full content.";
    if (meta.mode === "area" && meta.scroller === "box") info += " The page scrolls inside a box, so this is that box's full content.";
    if (meta.cut) info += " It is longer than 30,000 px, so only the start was captured.";
    setStatus(info, meta.cut ? "err" : "");
    if (meta.blockedOrigin) offerAccess(meta);
    savePng.disabled = saveJpg.disabled = false;
    savePng.focus();
  } catch (e) {
    setStatus(e?.message ?? String(e), "err");
  }
})();
