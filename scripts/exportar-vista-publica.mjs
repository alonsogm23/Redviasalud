import assert from "node:assert/strict"
import { createHash } from "node:crypto"
import { writeFile } from "node:fs/promises"
import { chromium } from "@playwright/test"

const origin = new URL(process.argv[2] ?? "http://127.0.0.1:3100").origin
assert(["127.0.0.1", "localhost"].includes(new URL(origin).hostname), "Usa una instancia local de Redvia Salud.")
const live = process.env.REDVIA_LIVE_APP_URL ? new URL(process.env.REDVIA_LIVE_APP_URL) : null
if (live) assert(live.protocol === "https:" && !live.username && !live.password && live.pathname === "/" && !live.search && !live.hash, "Configura el origen HTTPS de la aplicación.")
const output = new URL("../docs/index.html", import.meta.url)
const routes = new Map([
  ["/", "inicio"], ["/interes/centro", "interes-centro"], ["/interes/especialista", "interes-especialista"], ["/como-funciona", "como-funciona"], ["/centros-medicos", "centros-medicos"],
  ["/profesionales", "profesionales"], ["/especialidades", "especialidades"], ["/oportunidades", "oportunidades"],
  ["/nosotros", "nosotros"], ["/preguntas-frecuentes", "preguntas-frecuentes"], ["/contacto", "contacto"],
  ["/privacidad", "privacidad"], ["/terminos", "terminos"], ["/ingresar", "ingresar"], ["/registro", "registro"],
  ["/registro?tipo=centro", "registro-centro"], ["/registro?tipo=profesional", "registro-profesional"], ["/recuperar", "recuperar"],
])
const advanced = process.env.REDVIA_ADVANCED_PORTAL === "true"
if (!advanced) {
  for (const route of routes.keys()) {
    if (/^\/(oportunidades|ingresar|registro|recuperar)/.test(route)) routes.delete(route)
  }
}
const paths = Object.fromEntries([...routes].map(([path, slug]) => [path, "sitio/" + slug]))
if (advanced) paths["/portal/oportunidades"] = "sitio/ingresar"

const wordmark = "/marca/principal.webp"
const images = new Set([wordmark])
const sheets = new Set()
const views = new Map()

const escape = (value) => value.replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char]))

async function localResource(path) {
  const url = new URL(path, origin)
  assert.equal(url.origin, origin, "La vista solo integra recursos locales.")
  const response = await fetch(url, { redirect: "error" })
  assert(response.ok, "Recurso no disponible: " + url.pathname)
  return response
}

async function dataUri(path) {
  const response = await localResource(path)
  const mime = response.headers.get("content-type").split(";")[0]
  return `data:${mime};base64,${Buffer.from(await response.arrayBuffer()).toString("base64")}`
}

async function snapshot(page, path) {
  const response = await page.goto(origin + path, { waitUntil: "domcontentloaded" })
  assert(response?.ok() && page.url() === origin + path, "Pantalla no disponible: " + path)
  const screen = await page.evaluate(({ paths, current, liveOrigin, currentPath }) => {
    const view = document.createElement("div")
    view.append(document.querySelector(".skip-link").cloneNode(true), document.querySelector(".public-site").cloneNode(true))
    view.querySelectorAll('script,link,meta,template,iframe,input[type="hidden"]').forEach((el) => el.remove())
    view.querySelector('[aria-controls="navegacion-movil"]').dataset.previewMenu = ""

    for (const anchor of view.querySelectorAll("a[href]")) {
      const raw = anchor.getAttribute("href")
      if (raw === "#contenido") {
        anchor.dataset.reviewSkip = ""
        continue
      }
      const target = new URL(raw, location.origin)
      if (target.origin === location.origin) {
        const key = raw.startsWith("#") ? current : (paths[target.pathname + target.search] ?? paths[target.pathname])
        const query = new URLSearchParams(["/oportunidades", "/interes/centro"].includes(target.pathname) ? target.search : "")
        if (target.hash) query.set("seccion", target.hash.slice(1))
        if (liveOrigin && /^\/(contacto$|interes\/|ingresar$|registro$|recuperar$|portal(?:\/|$))/.test(target.pathname)) anchor.href = liveOrigin + target.pathname + target.search
        else if (key) anchor.href = `#${key}${query.size ? `?${query}` : ""}`
        else anchor.removeAttribute("href")
      } else if (target.protocol === "https:") {
        anchor.target = "_blank"
        anchor.rel = "noopener noreferrer"
      } else anchor.removeAttribute("href")
    }

    for (const form of view.querySelectorAll("form")) {
      if (form.getAttribute("action") === "/oportunidades") form.dataset.previewFilter = ""
      if (!form.hasAttribute("data-preview-filter")) {
        for (const control of form.querySelectorAll("input,textarea,select,button")) control.disabled = true
        form.querySelector("[data-service-notice]")?.remove()
        const note = document.createElement("p")
        note.className = "review-note"
        note.textContent = liveOrigin ? "Para enviar tus datos, abre el formulario seguro." : "Vista de revisión. El envío de datos requiere la aplicación conectada."
        if (liveOrigin) {
          const link = document.createElement("a")
          link.href = liveOrigin + currentPath
          link.textContent = " Abrir la aplicación"
          link.className = "underline font-bold"
          note.append(link)
        }
        form.prepend(note)
      }
      form.removeAttribute("action")
      form.removeAttribute("method")
      form.autocomplete = "off"
    }
    view.querySelectorAll("[formaction]").forEach((el) => el.removeAttribute("formaction"))
    for (const field of view.querySelectorAll("input")) {
      if (field.type === "password") field.disabled = true
      field.autocomplete = "off"
    }

    const assets = []
    for (const image of view.querySelectorAll("img[src]")) {
      const url = new URL(image.getAttribute("src"), location.origin)
      const path = url.searchParams.get("url") ?? url.pathname
      assets.push(path)
      image.dataset.previewImg = path
      for (const attribute of ["src", "srcset", "sizes", "loading"]) image.removeAttribute(attribute)
    }
    return {
      title: view.querySelector("main h1").textContent.trim(),
      markup: view.innerHTML, assets,
      css: Array.from(document.querySelectorAll('link[rel="stylesheet"]'), (link) => link.href),
    }
  }, { paths, current: paths[path], liveOrigin: live?.origin ?? null, currentPath: path })
  assert(screen.title && screen.css.length, path)
  screen.assets.forEach((asset) => images.add(asset))
  screen.css.forEach((sheet) => sheets.add(sheet))
  views.set(paths[path], screen)
}

const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH })
try {
  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } })
  await context.route(/^https?:/, (route) => new URL(route.request().url()).origin === origin ? route.continue() : route.abort())
  const page = await context.newPage()
  for (const path of routes.keys()) await snapshot(page, path)
} finally {
  await browser.close()
}

const css = await Promise.all([...sheets].map(async (sheet) => {
  let style = await (await localResource(sheet)).text()
  for (const match of style.matchAll(/\burl\(\s*(?:"([^"]+)"|'([^']+)'|([^\s)]+))\s*\)/g)) {
    const url = match[1] ?? match[2] ?? match[3]
    if (!/^(data:|#)/.test(url)) style = style.replace(match[0], `url("${await dataUri(new URL(url, sheet))}")`)
  }
  return style
}))
const embeddedImages = Object.fromEntries(await Promise.all([...images].map(async (path) => [path, await dataUri(path)])))

const viewer = `
const images = ${JSON.stringify(embeddedImages)};
const host = document.querySelector("#redvia-preview-app");
const tabs = document.querySelectorAll(".review-nav a");
const views = new Map(Array.from(document.querySelectorAll("template[data-view]"), (view) => [view.dataset.view, view]));
const start = "sitio/inicio";

function closeMenu() {
  const button = host.querySelector("[data-preview-menu]");
  if (!button) return;
  host.querySelector("#navegacion-movil").hidden = true;
  button.setAttribute("aria-expanded", "false");
  button.setAttribute("aria-label", "Abrir menú");
}

function show(moveFocus) {
  const [route, args] = location.hash.slice(1).split("?", 2);
  const key = views.has(route) ? route : start;
  const view = views.get(key);
  if (host.dataset.view !== key || key === "sitio/oportunidades") {
    host.replaceChildren(view.content.cloneNode(true));
    host.dataset.view = key;
    for (const image of host.querySelectorAll("[data-preview-img]")) image.src = images[image.dataset.previewImg];
  }
  closeMenu();
  document.title = key === start ? "Redvia Salud | Vista HTML" : view.dataset.title + " | Redvia Salud";
  const query = new URLSearchParams(args);
  if (key === "sitio/interes-centro") {
    host.querySelector('select[name="specialties"]').value = query.get("especialidad") || "";
  }
  if (key === "sitio/oportunidades") {
    const form = host.querySelector("[data-preview-filter]");
    for (const control of form.elements) {
      if (control.name) control.value = (query.get(control.name) || "").slice(0, 100);
    }
    if (["buscar", "especialidad", "region"].some((filter) => query.get(filter))) {
      const clear = document.createElement("a");
      clear.href = "#sitio/oportunidades";
      clear.className = "opportunity-clear";
      clear.textContent = "Limpiar filtros";
      form.after(clear);
    }
  }
  for (const tab of tabs) {
    if (tab.dataset.group === key.split("/")[0]) tab.setAttribute("aria-current", "page");
    else tab.removeAttribute("aria-current");
  }
  const section = query.get("seccion");
  const target = section && document.getElementById(section);
  if (target && host.contains(target)) {
    const stage = target.closest("details");
    if (stage) stage.open = true;
    target.scrollIntoView();
    if (moveFocus) focusContent(target);
  } else if (moveFocus) {
    window.scrollTo(0, 0);
    focusContent(host.querySelector("main"));
  }
}

function focusContent(element) {
  if (!element) return;
  element.tabIndex = -1;
  element.focus({ preventScroll: true });
}

window.addEventListener("hashchange", () => show(true));
host.addEventListener("click", (event) => {
  const button = event.target.closest("[data-preview-menu]");
  if (button) {
    const menu = host.querySelector("#navegacion-movil");
    if (menu.hidden) {
      menu.hidden = false;
      button.setAttribute("aria-expanded", "true");
      button.setAttribute("aria-label", "Cerrar menú");
    } else closeMenu();
  }
  if (event.target.closest("#navegacion-movil a")) closeMenu();
  if (event.target.closest("[data-review-skip]")) {
    event.preventDefault();
    const main = host.querySelector("main");
    main?.scrollIntoView();
    focusContent(main);
  }
});
host.addEventListener("keydown", (event) => {
  const button = host.querySelector('[data-preview-menu][aria-expanded="true"]');
  if (event.key === "Escape" && button) {
    closeMenu();
    button.focus();
  }
});
host.addEventListener("submit", (event) => {
  event.preventDefault();
  const form = event.target;
  if (form.matches("[data-preview-filter]")) {
    const query = new URLSearchParams(new FormData(form));
    location.hash = "sitio/oportunidades?" + query;
    return;
  }
  let notice = form.querySelector(".review-note");
  if (!notice) {
    notice = document.createElement("p");
    notice.className = "review-note";
    notice.setAttribute("role", "status");
    form.append(notice);
  }
  notice.textContent = "Para enviar o guardar datos, abre la aplicación conectada.";
});
show(false);`

const hash = createHash("sha256").update(viewer).digest("base64")
const policy = `default-src 'none'; script-src 'sha256-${hash}'; style-src 'unsafe-inline'; img-src data:; font-src data:; form-action 'none'; base-uri 'none'`
const favicon = await dataUri("/favicon.ico")
const toolbar = `
.review-toolbar{background:#faf9f6;color:#143144;border-bottom:1px solid #dedbd2;padding:.45rem 0}
.review-toolbar .shell{display:flex;align-items:center;justify-content:space-between;gap:.4rem 1rem;flex-wrap:wrap}
#redvia-preview-app main:focus{outline:none}
.review-legend{display:flex;align-items:center;gap:.55rem;font-size:.81rem}
.review-legend strong{font-weight:800}.review-legend small{color:#48645f;border-left:1px solid #abc8bd;padding-left:.55rem;font-size:.76rem}
.review-nav{display:flex;flex-wrap:wrap;gap:.18rem}
.review-nav a{border:1px solid transparent;border-radius:.45rem;color:#315660;font-size:.81rem;font-weight:700;padding:.32rem .62rem;text-decoration:none}
.review-nav a:hover,.review-nav a[aria-current]{background:white;border-color:#bdd9ce;color:#076f63}
.review-note{background:#e9f5ef;color:#07584e;font-size:.88rem;margin:.75rem 0 0;padding:.6rem .8rem;border-radius:.5rem}
@media(max-width:640px){.review-nav{width:100%}.review-nav a{padding:.32rem .44rem}}
`

const html = `<!doctype html>
<html lang="es-CL">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex,nofollow">
<meta http-equiv="Content-Security-Policy" content="${escape(policy)}">
<title>Redvia Salud | Vista HTML</title>
<link rel="icon" href="${favicon}">
<style>${css.join("\n")}${toolbar}</style>
</head>
<body>
${live ? "" : `<div class="review-toolbar"><div class="shell">
<div class="review-legend"><strong>Vista HTML</strong><small>Solo lectura</small></div>
</div></div>`}
<div id="redvia-preview-app"></div>
<noscript>Activa JavaScript para navegar por la vista HTML.</noscript>
${[...views].map(([key, { title, markup }]) => `<template data-view="${escape(key)}" data-title="${escape(title)}">\n${markup}\n</template>`).join("\n")}
<script>${viewer}</script>
</body>
</html>
`
assert(!html.includes("$ACTION_") && !html.includes("vista-redvia-"))
await writeFile(output, html)
console.log(`${routes.size} vistas públicas en docs/index.html (${Buffer.byteLength(html)} bytes).`)
