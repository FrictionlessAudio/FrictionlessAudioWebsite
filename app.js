(() => {
  const $ = id => document.getElementById(id);
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let framePending = false;
  function updateAmbientLogo() {
    const scroll = Math.min(window.scrollY, 1800);
    document.documentElement.style.setProperty("--ambient-scale", String(1 + scroll * 0.000035));
    document.documentElement.style.setProperty("--turn", (scroll * 0.004) + "deg");
    framePending = false;
  }
  window.addEventListener("scroll", () => {
    if (!reducedMotion.matches && !framePending) {
      framePending = true;
      window.requestAnimationFrame(updateAmbientLogo);
    }
  }, {passive:true});
  updateAmbientLogo();
  let config = {...window.SITE_CONFIG};
  const safeLink = value => {
    if (!value || typeof value !== "string") return "";
    try {
      const u = new URL(value, location.href);
      return ["https:", "http:", "file:"].includes(u.protocol) && !value.trim().startsWith("//") ? value : "";
    } catch { return ""; }
  };
  const discordInvite = value => {
    try {
      const u = new URL(value);
      const validHost = u.hostname === "discord.gg" && /^\/[a-z0-9-]+\/?$/i.test(u.pathname) ||
        ["discord.com", "www.discord.com", "discordapp.com"].includes(u.hostname) && /^\/invite\/[a-z0-9-]+\/?$/i.test(u.pathname);
      return u.protocol === "https:" && validHost ? u.href : "";
    } catch { return ""; }
  };
  const youtubeId = value => {
    try {
      const u = new URL(value);
      const host = u.hostname.replace(/^www\./, "");
      let id = "";
      if (host === "youtu.be") id = u.pathname.split("/")[1];
      if (["youtube.com", "m.youtube.com"].includes(host)) {
        id = u.searchParams.get("v") || (/^\/(?:shorts|embed)\//.test(u.pathname) ? u.pathname.split("/")[2] : "");
      }
      return /^[\w-]{11}$/.test(id || "") ? id : "";
    } catch { return ""; }
  };
  function render() {
    $("brandName").textContent = $("footerName").textContent = config.name;
    $("tagline").textContent = config.tagline;
    $("description").textContent = config.description;
    $("version").textContent = config.version || "Beta";
    document.title = config.name + " — Digital Audio Workstation";
    const shot = safeLink(config.screenshotUrl);
    $("dawPreview").hidden = !!shot;
    $("screenshotFrame").hidden = !shot;
    if (shot) {
      $("dawScreenshot").src = shot;
      $("screenshotLink").href = shot;
    }
    else $("dawScreenshot").removeAttribute("src");
    const dl = safeLink(config.downloadUrl);
    if (dl) {
      $("downloadBtn").href = dl;
      $("downloadBtn").textContent = "↓ Windows x64 ZIP";
      $("downloadBtn").removeAttribute("aria-disabled");
    } else {
      $("downloadBtn").removeAttribute("href");
      $("downloadBtn").textContent = "↓ Download beta";
      $("downloadBtn").setAttribute("aria-disabled", "true");
    }
    const mac = safeLink(config.macDownloadUrl);
    $("macDownloadBtn").hidden = !mac;
    if (mac) $("macDownloadBtn").href = mac;
    const release = safeLink(config.releaseUrl);
    $("releaseLink").hidden = !release;
    if (release) $("releaseLink").href = release;
    $("downloadNote").textContent = dl ? "Choose your platform to download the beta." : "The beta download will be available here when the release is published.";
    $("heroDownload").href = "#download";
    const channel = safeLink(config.youtubeUrl);
    $("channel").hidden = !channel;
    if (channel) $("channel").href = channel;
    $("footerYoutube").hidden = !channel;
    if (channel) $("footerYoutube").href = channel;
    const invite = discordInvite(config.discordUrl);
    const discord = $("discordLink");
    if (invite) {
      discord.href = invite;
      discord.removeAttribute("aria-disabled");
    } else {
      discord.removeAttribute("href");
      discord.setAttribute("aria-disabled", "true");
    }
    $("discordLabel").textContent = invite ? "Join our Discord" : "Discord invite coming soon";
    const grid = $("videoGrid");
    grid.replaceChildren();
    for (const video of config.videos || []) {
      const id = youtubeId(video.url);
      if (!id) continue;
      const card = document.createElement("article");
      card.className = "video-card";
      const watchUrl = "https://www.youtube.com/watch?v=" + id;
      const titleText = video.title || "Frictionless Audio video";
      const preview = document.createElement("a");
      preview.className = "video-preview";
      preview.href = watchUrl;
      preview.setAttribute("aria-label", "Play " + titleText);
      const thumbnail = document.createElement("img");
      thumbnail.src = "https://i.ytimg.com/vi/" + id + "/maxresdefault.jpg";
      thumbnail.alt = "";
      thumbnail.loading = "lazy";
      thumbnail.onerror = () => {
        thumbnail.onerror = null;
        thumbnail.src = "https://i.ytimg.com/vi/" + id + "/hqdefault.jpg";
      };
      const play = document.createElement("span");
      play.className = "video-play";
      play.setAttribute("aria-hidden", "true");
      play.textContent = "▶";
      preview.append(thumbnail, play);
      if (location.protocol === "file:") {
        preview.target = "_blank";
        preview.rel = "noopener noreferrer";
      } else {
        preview.addEventListener("click", event => {
          if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
          event.preventDefault();
          const frame = document.createElement("iframe");
          frame.referrerPolicy = "strict-origin-when-cross-origin";
          frame.src = "https://www.youtube-nocookie.com/embed/" + id + "?autoplay=1";
          frame.title = titleText;
          frame.allow = "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share";
          frame.allowFullscreen = true;
          preview.replaceWith(frame);
          frame.focus();
        });
      }
      card.append(preview);
      const title = document.createElement("h3");
      title.textContent = titleText;
      const watch = document.createElement("a");
      watch.className = "watch-link";
      watch.href = watchUrl;
      watch.target = "_blank";
      watch.rel = "noopener noreferrer";
      watch.textContent = "Open on YouTube ↗";
      card.append(title, watch);
      grid.append(card);
    }
    if (!grid.children.length) {
      const empty = document.createElement("div");
      empty.className = "empty";
      empty.textContent = "Studio videos and updates are coming soon.";
      grid.append(empty);
    }
  }
  $("dawScreenshot").onerror = () => { $("screenshotFrame").hidden = true; $("dawPreview").hidden = false; };
  const dialog = $("editor"), form = $("editForm");
  $("editOpen").onclick = () => {
    for (const key of ["name","tagline","description","version","downloadUrl","macDownloadUrl","releaseUrl","youtubeUrl","screenshotUrl","discordUrl"]) form.elements[key].value = config[key] || "";
    form.elements.videos.value = (config.videos || []).map(v => v.title + " | " + v.url).join("\n");
    $("editorStatus").textContent = "";
    dialog.showModal();
  };
  $("closeEditor").onclick = () => dialog.close();
  function readForm() {
    if (!form.reportValidity()) return null;
    const f = new FormData(form), next = {};
    for (const key of ["name","tagline","description","version","downloadUrl","macDownloadUrl","releaseUrl","youtubeUrl","screenshotUrl","discordUrl"]) next[key] = String(f.get(key) || "").trim();
    if ((next.macDownloadUrl && !safeLink(next.macDownloadUrl)) || (next.releaseUrl && !safeLink(next.releaseUrl))) {
      $("editorStatus").textContent = "Enter valid macOS download and release URLs.";
      return null;
    }
    if (next.discordUrl && !discordInvite(next.discordUrl)) {
      $("editorStatus").textContent = "Enter a valid HTTPS Discord invite link.";
      return null;
    }
    if ((next.screenshotUrl && !safeLink(next.screenshotUrl)) || (next.downloadUrl && !safeLink(next.downloadUrl)) || (next.youtubeUrl && !/^https?:\/\/(www\.)?youtube\.com\//i.test(next.youtubeUrl))) {
      $("editorStatus").textContent = "Please enter a valid download or YouTube channel URL.";
      return null;
    }
    next.videos = [];
    for (const line of String(f.get("videos") || "").split("\n").filter(s => s.trim())) {
      const [title, url] = line.split("|").map(s => s.trim());
      if (!title || !youtubeId(url)) {
        $("editorStatus").textContent = "Each video needs a title and a valid YouTube URL.";
        return null;
      }
      next.videos.push({title, url});
    }
    return next;
  }
  form.onsubmit = e => {
    e.preventDefault();
    const next = readForm();
    if (next) { config = next; render(); dialog.close(); }
  };
  $("exportConfig").onclick = () => {
    const next = readForm();
    if (!next) return;
    config = next;
    render();
    const blob = new Blob(["window.SITE_CONFIG = " + JSON.stringify(next, null, 2) + ";\n"], {type:"text/javascript"});
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = "site-config.js"; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    $("editorStatus").textContent = "Settings exported. Replace site-config.js on your website to publish.";
  };
  render();
})();
