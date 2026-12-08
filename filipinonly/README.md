# FilipinOnly — From-Scratch Local Setup & Demo Runbook (Offline)

Local demo stack (no Wi‑Fi needed after prep):
- **PHP + MySQL (XAMPP):** the FilipinOnly app (`http://localhost:8000`)
- **n8n (self-hosted, free):** automation workflows (`http://localhost:5678`)
- **Ollama (local AI):** drafts receipt/status text (`http://127.0.0.1:11434`)
- **Mailpit:** local SMTP + inbox to “receive” emails (`http://localhost:8025`, SMTP `127.0.0.1:1025`)

> Offline note: real Gmail/Outlook delivery needs internet. For a no-Wi‑Fi demo, Mailpit is the “user inbox” (it captures any address). The AI text is generated locally by Ollama.

---

## 1) Prerequisites (install once, with internet)
1. **XAMPP** (PHP + MySQL). Confirm PHP exists: `C:\xampp\php\php.exe`.
2. **Node.js LTS** (includes npm/npx). Verify: `node -v` and `npm -v`.
3. **n8n (global, one-time):**
   ```powershell
   npm install -g --allow-scripts=@parcel/watcher,isolated-vm,sqlite3,protobufjs,agent-browser,oracledb,msgpackr-extract,ssh2,@sentry/node-native-stacktrace,@sentry/node-cpu-profiler,@confluentinc/kafka-javascript,@scarf/scarf,vue-demi n8n
   n8n --version
   ```
4. **Ollama** (https://ollama.com). Pull the model while online (required for offline):
   ```powershell
   ollama pull phi3:mini
   ollama run phi3:mini "hi"   # quick test, then /bye
   ```
5. **Mailpit** (https://github.com/axllent/mailpit/releases) — download `mailpit-windows-amd64.zip` (or arm64), extract `mailpit.exe`.

## 2) Project config (check once)
File: `config.php`
- `ORDER_STORAGE_MODE` = `'mysql'`
- `DB_HOST=127.0.0.1`, `DB_PORT=3306`, `DB_NAME=filipinonly`, `DB_USER`/`DB_PASS` match your XAMPP MySQL (default used here: `root` / `root1234`).
- `N8N_WEBHOOK_BASE` = `http://127.0.0.1:5678/webhook` (n8n on same PC).
- `ADMIN_PASSWORD` = change if you want (used for `admin.php`).

## 3) Start everything (each demo) — 5 things, keep windows open
Open a separate PowerShell window per service and **leave them running** (closing/Ctrl+C stops that service).

### 3.1 MySQL
- Open **XAMPP Control Panel** → Start **MySQL**.

### 3.2 App (PHP) — Terminal 1
```powershell
cd "C:\School Coding Files\filipinonly"
C:\xampp\php\php.exe database\migrate.php   # safe to rerun; creates DB/tables/seeds
C:\xampp\php\php.exe -S localhost:8000      # keep open
```
- App: http://localhost:8000  |  Admin: http://localhost:8000/admin.php
- (If `php` were in PATH you could use `.\start-local.bat`, but on this PC use the full `C:\xampp\php\php.exe` path.)

### 3.3 n8n — Terminal 2
```powershell
n8n
```
- Wait for: `Editor is now accessible via: http://localhost:5678/` then open http://localhost:5678.
- First-ever run creates an encryption key at `C:\Users\<you>\.n8n\config` (normal).

### 3.4 Ollama — Terminal 3 (or Ollama desktop app)
```powershell
ollama serve
```
- Check: http://127.0.0.1:11434 shows `Ollama is running`. `ollama list` should show `phi3:mini`.

### 3.5 Mailpit — Terminal 4 (folder containing mailpit.exe)
```powershell
.\mailpit.exe
```
- Inbox UI: http://localhost:8025  |  SMTP: `127.0.0.1:1025` (no auth, no TLS).

### Quick health check
- 8000 = app loads, 5678 = n8n loads, 8025 = Mailpit loads, 11434 = “Ollama is running”.

## 4) n8n setup (one-time)

### 4.1 Import workflows
n8n (http://localhost:5678) → **Workflows** → **Add workflow** → **Import from File**:
- `n8n/workflows/01-create-order.json`  (receipt)  → **Publish/Active**
- `n8n/workflows/04-update-order-status.json` (status) → **Publish/Active**
- `02-get-order.json` / `03-list-orders.json` = legacy; **leave inactive** (MySQL handles reads).

> Important: workflows must be **Published/Active** (production `/webhook/...` URL). “Listen for test event” only uses the test URL and will NOT be triggered by the app.

### 4.2 SMTP credential (Mailpit)
**Credentials** → **+ Add credential** → **SMTP**:
- Host: `127.0.0.1` | Port: `1025` | User: *(blank)* | Password: *(blank)* | SSL/TLS: **OFF**
- Save as `Mailpit`.

### 4.3 Workflow 01 — AI receipt email
Open `FilipinOnly - 01 Order Created Notification`. Build this chain:
`Order Created Webhook -> Prepare Receipt Email -> HTTP Request -> Code -> Send Email -> Return Notification Payload`

1. Delete the connection between `Prepare Receipt Email` and `Return Notification Payload`.
2. **HTTP Request** node (after `Prepare Receipt Email`): Method `POST`, URL `http://127.0.0.1:11434/api/generate`, Send Body ON, Content Type JSON, Specify Body = Using JSON:
   ```json
   {"model":"phi3:mini","stream":false,"prompt":"Write a friendly 2-3 sentence Filipino food receipt email. Use ONLY verified facts: name={{ $json.order.customer_name }}, order={{ $json.order_number }}, status={{ $json.order.order_status }}, total=PHP {{ $json.order.total }}, delivery={{ $json.order.delivery_address }}. Do not invent or change payment/delivery facts."}
   ```
3. **Code** node (after HTTP Request), Run Once for All Items:
   ```js
   const prep = $('Prepare Receipt Email').first().json;
   const ai = ($json.response || 'Thank you for ordering from FilipinOnly!').toString().trim();
   const html = `<div style="font-family:Arial,sans-serif"><h2>FilipinOnly Receipt ${prep.order_number}</h2><p>${ai}</p><p><b>Status:</b> ${prep.order.order_status}</p><p><b>Total:</b> PHP ${Number(prep.order.total).toFixed(2)}</p><p><b>Deliver to:</b> ${prep.order.delivery_address}</p></div>`;
   return [{ json: { ...prep, email: { ...prep.email, html } } }];
   ```
4. **Send Email** node (after Code): Credential `Mailpit`, From `orders@filipinonly.local`, To `={{ $json.email.to }}`, Subject `={{ $json.email.subject }}`, Email Format `HTML`, HTML `={{ $json.email.html }}`.
5. Connect `Send Email` -> `Return Notification Payload`. **Save** (and keep Published).

### 4.4 Workflow 04 — AI status email
Open `FilipinOnly - 04 Order Status Notification`. Same pattern after `Prepare Status Email`:
- **HTTP Request** JSON:
  ```json
  {"model":"phi3:mini","stream":false,"prompt":"Write a friendly 1-2 sentence order update. Use ONLY verified facts: order={{ $json.order_number }}, status={{ $json.order_status }}. Do not invent facts."}
  ```
- **Code**:
  ```js
  const prep = $('Prepare Status Email').first().json;
  const ai = ($json.response || 'Your FilipinOnly order was updated.').toString().trim();
  const html = `<div style="font-family:Arial,sans-serif"><h2>Order ${prep.order_number}</h2><p>${ai}</p><p><b>Status:</b> ${prep.order_status}</p></div>`;
  return [{ json: { ...prep, email: { ...prep.email, html } } }];
  ```
- **Send Email**: same Mailpit credential + `={{ $json.email.to / subject / html }}`. Connect to `Return Notification Payload`. **Save/Publish**.

## 5) Demo script (what to show)
1. Show services running: app (8000), n8n (5678), Mailpit (8025), Ollama (11434).
2. Place an order at http://localhost:8000 (fill in a customer email).
3. App shows “Order placed successfully” (saved to MySQL). n8n → **Executions** shows a green run of workflow 01.
4. Open Mailpit http://localhost:8025 → show the **AI-generated receipt email** to that address.
5. Open http://localhost:8000/admin.php (admin password from `config.php`) → change order status.
6. Mailpit shows the **AI-generated status update email** (workflow 04).

## 6) How it works (for the panel)
- `api.php` saves verified order/status to MySQL, then `lib/order_store.php` POSTs the verified payload to n8n (`/webhook/filipinonly-order-create` or `-order-update`). Webhook/email failure does **not** roll back the MySQL save.
- n8n: Webhook → Code prepares verified fields → **Ollama (local AI) drafts friendly text using only those verified fields** (AI never decides paid/delivered) → Send Email sends via local SMTP to Mailpit.
- All local/offline: no cloud LLM, no real SMTP/internet required.

## 7) Stop / restart
- Stop: press `Ctrl+C` in a service’s terminal (or close it).
- Restart: rerun the start commands in section 3 (migrate not required every time).
- `n8n` is the start command after global install (install is one-time).

## 8) Troubleshooting
| Problem | Fix |
|---|---|
| `localhost:8000` can’t be reached | Start the PHP server (section 3.2) and keep terminal open; ensure MySQL is started in XAMPP. |
| `php` not recognized | Use `C:\xampp\php\php.exe` (full path). |
| `localhost:5678` can’t be reached | Run `n8n` and wait for “Editor is now accessible…”; keep terminal open. |
| n8n DB/sqlite3 error on `npx n8n` | Use global install (`npm install -g ... n8n`) then run `n8n`. |
| No email in Mailpit | Confirm workflow is **Published/Active**; check n8n **Executions** for red errors; Mailpit running on 1025; SMTP cred = 127.0.0.1:1025 no TLS/no auth; Ollama running and `phi3:mini` pulled. |
| Ollama errors / slow | `ollama serve` running; `ollama list` shows `phi3:mini`; first response may take a moment on CPU. |
| DB errors | MySQL running; `config.php` creds match XAMPP; rerun `C:\xampp\php\php.exe database\migrate.php`. |
| Port 8000 in use | Run `C:\xampp\php\php.exe -S localhost:8001` and open http://localhost:8001. |
