const DEFAULT_CONFIG = {
  title: "Access Restricted",
  message: "Your device does not meet the access policy requirements. Please open this application in Cloudflare's Isolated Browser.",
  logoUrl: "",
  primaryColor: "#f48120",
  secondaryColor: "#ffffff",
  rbiGatewayUrl: "",
  redirectDelay: 5,
};

async function getConfig(env) {
  const stored = await env.CONFIG_KV.get("config", { type: "json" });
  return { ...DEFAULT_CONFIG, ...(stored || {}) };
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function renderPage(title, body, config) {
  const primary = escapeHtml(config.primaryColor);
  const secondary = escapeHtml(config.secondaryColor);
  const logo = config.logoUrl
    ? `<img src="${escapeHtml(config.logoUrl)}" alt="Logo" class="logo">`
    : "";

  return new Response(
    `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${escapeHtml(title)}</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      background: ${secondary};
      color: #1a1a1a;
      display: flex;
      align-items: center;
      justify-content: center;
      min-height: 100vh;
      padding: 24px;
    }
    .card {
      background: #fff;
      border-radius: 12px;
      box-shadow: 0 4px 24px rgba(0,0,0,0.08);
      max-width: 480px;
      width: 100%;
      padding: 40px;
      text-align: center;
    }
    .logo { max-width: 120px; max-height: 60px; margin-bottom: 24px; object-fit: contain; }
    h1 { font-size: 1.5rem; margin-bottom: 12px; }
    p { font-size: 1rem; color: #555; line-height: 1.5; margin-bottom: 32px; }
    .buttons { display: flex; gap: 12px; flex-wrap: wrap; justify-content: center; }
    button {
      border: none;
      border-radius: 8px;
      padding: 12px 24px;
      font-size: 1rem;
      cursor: pointer;
      transition: opacity 0.2s;
    }
    button:hover { opacity: 0.9; }
    .btn-primary { background: ${primary}; color: #fff; }
    .btn-secondary { background: #e5e5e5; color: #333; }
    label { display: block; text-align: left; font-size: 0.875rem; font-weight: 600; margin: 16px 0 6px; }
    input, textarea {
      width: 100%;
      padding: 10px 12px;
      border: 1px solid #ccc;
      border-radius: 6px;
      font-size: 1rem;
      font-family: inherit;
    }
    textarea { resize: vertical; min-height: 80px; }
    .saved { color: green; font-size: 0.875rem; margin-top: 8px; display: none; }
    a { color: ${primary}; text-decoration: none; }
    a:hover { text-decoration: underline; }
  </style>
</head>
<body>
  <div class="card">
    ${logo}
    ${body}
  </div>
</body>
</html>`,
    { headers: { "Content-Type": "text/html; charset=utf-8" } }
  );
}

function renderMainPage(config, targetUrl, kid) {
  const title = escapeHtml(config.title);
  const message = escapeHtml(config.message);
  const delay = Number(config.redirectDelay ?? 5);

  let rbiUrl = "";
  if (config.rbiGatewayUrl && targetUrl) {
    const gateway = config.rbiGatewayUrl.endsWith("/")
      ? config.rbiGatewayUrl
      : config.rbiGatewayUrl + "/";
    rbiUrl = `${gateway}${targetUrl}`;
    if (kid) {
      rbiUrl += (rbiUrl.includes("?") ? "&" : "?") + `kid=${encodeURIComponent(kid)}`;
    }
  }

  if (rbiUrl && delay === 0) {
    return new Response(
      `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta http-equiv="refresh" content="0; url=${escapeHtml(rbiUrl)}">
  <title>Redirecting...</title>
</head>
<body>
  <p>Redirecting to <a href="${escapeHtml(rbiUrl)}">isolated browser</a>...</p>
</body>
</html>`,
      { headers: { "Content-Type": "text/html; charset=utf-8" } }
    );
  }

  const timerHtml = rbiUrl && delay > 0
    ? `<p id="timer" style="font-size:0.9rem;color:#777;margin-top:16px">Redirecting in <span id="countdown">${delay}</span> second${delay !== 1 ? "s" : ""}...</p>`
    : "";

  const script = rbiUrl && delay > 0
    ? `<script>
      let remaining = ${delay};
      const countdown = document.getElementById('countdown');
      const timer = setInterval(() => {
        remaining--;
        if (countdown) countdown.textContent = remaining;
        if (remaining <= 0) {
          clearInterval(timer);
          window.location.href = '${escapeHtml(rbiUrl)}';
        }
      }, 1000);
    </script>`
    : "";

  const body = `
    <h1>${title}</h1>
    <p>${message}</p>
    <div class="buttons">
      <button class="btn-secondary" onclick="window.close()">Close Tab</button>
      ${rbiUrl
        ? `<button class="btn-primary" onclick="window.location.href='${escapeHtml(rbiUrl)}'">Open in Isolated Browser</button>`
        : `<button class="btn-primary" disabled style="opacity:0.5">Open in Isolated Browser</button>`}
    </div>
    ${timerHtml}
    ${!rbiUrl ? `<p style="font-size:0.8rem;color:#999;margin-top:16px">RBI gateway not configured.</p>` : ""}
    ${script}
  `;

  return renderPage(config.title, body, config);
}

function renderAdminPage(config) {
  const body = `
    <h1>Admin</h1>
    <p>Customize the redirect page appearance and behavior.</p>
    <form id="form">
      <label for="title">Page Title</label>
      <input type="text" id="title" name="title" value="${escapeHtml(config.title)}">

      <label for="message">Message</label>
      <textarea id="message" name="message">${escapeHtml(config.message)}</textarea>

      <label for="logoUrl">Logo URL</label>
      <input type="url" id="logoUrl" name="logoUrl" value="${escapeHtml(config.logoUrl)}">

      <label for="primaryColor">Primary Color</label>
      <input type="color" id="primaryColor" name="primaryColor" value="${escapeHtml(config.primaryColor)}">

      <label for="secondaryColor">Background Color</label>
      <input type="color" id="secondaryColor" name="secondaryColor" value="${escapeHtml(config.secondaryColor)}">

      <label for="rbiGatewayUrl">RBI Gateway Base URL</label>
      <input type="url" id="rbiGatewayUrl" name="rbiGatewayUrl" value="${escapeHtml(config.rbiGatewayUrl)}" placeholder="https://rbi-gateway.your-company.com">

      <label for="redirectDelay">Auto-Redirect Delay (seconds, 0 = immediate)</label>
      <input type="number" id="redirectDelay" name="redirectDelay" value="${escapeHtml(String(config.redirectDelay ?? 5))}" min="0" step="1">

      <div class="buttons" style="margin-top:24px">
        <button type="submit" class="btn-primary">Save Changes</button>
      </div>
      <p class="saved" id="saved">Saved successfully.</p>
    </form>
    <script>
      const form = document.getElementById('form');
      const saved = document.getElementById('saved');
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const data = Object.fromEntries(new FormData(form));
        const res = await fetch('/api/config', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(data)
        });
        if (res.ok) {
          saved.style.display = 'block';
          setTimeout(() => saved.style.display = 'none', 3000);
        } else {
          alert('Failed to save config.');
        }
      });
    </script>
  `;

  return renderPage("Admin", body, config);
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);

    if (url.pathname === "/api/config") {
      if (request.method === "GET") {
        const config = await getConfig(env);
        return new Response(JSON.stringify(config), {
          headers: { "Content-Type": "application/json" },
        });
      }

      if (request.method === "POST") {
        try {
          const body = await request.json();
          const config = await getConfig(env);
          const updated = {
            title: String(body.title ?? config.title),
            message: String(body.message ?? config.message),
            logoUrl: String(body.logoUrl ?? config.logoUrl),
            primaryColor: String(body.primaryColor ?? config.primaryColor),
            secondaryColor: String(body.secondaryColor ?? config.secondaryColor),
            rbiGatewayUrl: String(body.rbiGatewayUrl ?? config.rbiGatewayUrl),
            redirectDelay: Number(body.redirectDelay ?? config.redirectDelay ?? 5),
          };
          await env.CONFIG_KV.put("config", JSON.stringify(updated));
          return new Response(JSON.stringify(updated), {
            headers: { "Content-Type": "application/json" },
          });
        } catch (e) {
          return new Response(JSON.stringify({ error: "Invalid JSON" }), {
            status: 400,
            headers: { "Content-Type": "application/json" },
          });
        }
      }

      return new Response("Method Not Allowed", { status: 405 });
    }

    if (url.pathname === "/admin") {
      const config = await getConfig(env);
      return renderAdminPage(config);
    }

    const targetUrl = url.searchParams.get("original_url") || url.searchParams.get("target") || "";
    const kid = url.searchParams.get("kid") || "";
    const config = await getConfig(env);
    return renderMainPage(config, targetUrl, kid);
  },
};
