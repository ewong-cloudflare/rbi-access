# RBI Redirect Worker

A Cloudflare Worker that displays a friendly redirect page for users who fail a Cloudflare Access policy, prompting them to open the application via Clientless RBI.

## Disclaimer

```
THIS SOFTWARE IS PROVIDED "AS IS" AND ANY EXPRESS OR IMPLIED WARRANTIES,
INCLUDING, BUT NOT LIMITED TO, THE IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS FOR
A PARTICULAR PURPOSE ARE DISCLAIMED. IN NO EVENT SHALL CLOUDFLARE BE LIABLE FOR ANY DIRECT,
INDIRECT, INCIDENTAL, SPECIAL, EXEMPLARY, OR CONSEQUENTIAL DAMAGES  (INCLUDING, BUT NOT
LIMITED TO, PROCUREMENT OF SUBSTITUTE GOODS OR SERVICES; LOSS OF USE, DATA, OR PROFITS; OR
BUSINESS INTERRUPTION) HOWEVER CAUSED AND ON ANY THEORY OF LIABILITY, WHETHER IN CONTRACT,
STRICT LIABILITY, OR TORT (INCLUDING NEGLIGENCE OR OTHERWISE) ARISING IN ANY WAY OUT OF THE
USE OF THIS SOFTWARE, EVEN IF ADVISED OF THE POSSIBILITY OF SUCH DAMAGE.
```
## Features

- **Main page (`/`)** — Shows a customizable message with two actions:
  - **Close Tab** — Closes the browser tab.
  - **Open in Isolated Browser** — Redirects the user to the same app via Cloudflare Clientless RBI.
  - **Auto-Redirect Timer** — Counts down and automatically redirects the user (configurable delay, or immediate if set to 0).
- **Admin panel (`/admin`)** — Simple UI to customize theme, logo, message, RBI gateway URL, and auto-redirect delay. Settings persist in Cloudflare KV.

## Project Structure

```
rbi-redirect-worker/
├── src/
│   └── index.js          # Worker entry point (single file)
├── wrangler.toml         # Wrangler config
├── package.json
└── README.md
```

## Setup

1. **Create a KV namespace:**
   ```bash
   npx wrangler kv:namespace create "CONFIG_KV"
   ```
   Copy the `id` from the output into `wrangler.toml`:
   ```toml
   [[kv_namespaces]]
   binding = "CONFIG_KV"
   id = "<your-kv-namespace-id>"
   ```

2. **Deploy:**
   ```bash
   npm install
   npx wrangler deploy
   ```

3. **Configure in Cloudflare Access:**
   - Go to your Access application settings.
   - Set the **Custom Deny URL** (or redirect URL on policy failure) to:
     ```
     https://<your-worker-domain>/?original_url=<original-app-url>&kid=<kid>
     ```
     - `original_url` — The URL-encoded destination the user was trying to reach.
     - `kid` (optional) — A key identifier to append to the RBI gateway URL.
     Example:
     ```
     https://rbi-redirect-worker.your-subdomain.workers.dev/?original_url=https://app.company.com&kid=00928868bdadc5e4bbb0d29c903a78e9f2fba25d1d24561984af648de7b30931
     ```
     (Legacy `target` parameter is also supported for backwards compatibility.)

4. **Customize via Admin Panel:**
   - Visit `https://<your-worker-domain>/admin`
   - Set your **RBI Gateway Base URL** (e.g. `https://rbi-gateway.company.com`)
   - Customize colors, logo, and message

## Configuration Fields (KV)

| Field | Description |
|-------|-------------|
| `title` | Page heading |
| `message` | Body text shown to the user |
| `logoUrl` | URL of a logo image to display |
| `primaryColor` | Primary button/accent color (hex) |
| `secondaryColor` | Page background color (hex) |
| `rbiGatewayUrl` | Base URL of your Cloudflare Clientless RBI gateway |
| `redirectDelay` | Seconds before auto-redirect (0 = immediate) |

## How It Works

When a user fails an Access policy, they are redirected to this worker with `?original_url=<url>&kid=<kid>` query parameters. The worker renders a branded page with a countdown timer. When the timer reaches 0 (or if set to 0 seconds), the user is automatically redirected to the RBI gateway. If the user clicks **Open in Isolated Browser**, they are sent to:

```
<rbiGatewayUrl><original-url>?kid=<kid>
```

For example, if your RBI gateway base URL is `https://edwindowtest.cloudflareaccess.com/browser/`, the original URL is `https://app.company.com`, and the KID is `abc123`, the user will be redirected to:

```
https://edwindowtest.cloudflareaccess.com/browser/https://app.company.com?kid=abc123
```
