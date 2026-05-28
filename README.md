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
- **Admin panel (`/admin`)** — Simple UI to customize theme, logo, message, and RBI gateway URL. Settings persist in Cloudflare KV.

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
     https://<your-worker-domain>/?target=https://<original-app-url>
     ```
     Example:
     ```
     https://rbi-redirect-worker.your-subdomain.workers.dev/?target=https://app.company.com
     ```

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

## How It Works

When a user fails an Access policy, they are redirected to this worker with a `?target=<original-url>` query parameter. The worker renders a branded page with two options. If the user clicks **Open in Isolated Browser**, they are sent to:

```
<rbiGatewayUrl><target-url>
```

For example, if your RBI gateway base URL is `https://edwindowtest.cloudflareaccess.com/browser/` and the target is `https://app.company.com`, the user will be redirected to:

```
https://edwindowtest.cloudflareaccess.com/browser/https://app.company.com
```
