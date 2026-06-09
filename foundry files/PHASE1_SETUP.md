# Phase 1 Setup — Microsoft Foundry Connectivity

## What this does

Adds one new endpoint to your existing Express server:

```
POST /api/test-foundry
```

Sends `"Reply with only the word SUCCESS"` to Microsoft Foundry via the official
`@azure/ai-projects` SDK and returns:

```json
{ "success": true, "response": "SUCCESS", "model": "gpt-4.1-mini", "latencyMs": 1243 }
```

All existing endpoints (`/api/github/fetch`, `/api/analyze`, `/api/chat`, `/api/test`)
are completely untouched.

---

## Files changed

| File | What changed |
|---|---|
| `server.ts` | Added 2 imports + `getFoundryClient()` function + `/api/test-foundry` endpoint |
| `package.json` | Added `@azure/ai-projects` and `@azure/identity` to dependencies |
| `.env.example` | Added `AZURE_AI_PROJECT_ENDPOINT` and `AZURE_AI_MODEL_DEPLOYMENT_NAME` |

---

## Step 1 — Create Azure resources

You need exactly two Azure resources. Both are free to create.

### 1a. Microsoft Foundry Project

1. Go to **https://ai.azure.com**
2. Click **New project** (or open an existing one)
3. On the **Overview** page, copy the **Project endpoint**
   - Format: `https://<resource>.services.ai.azure.com/api/projects/<project>`
   - This becomes `AZURE_AI_PROJECT_ENDPOINT`

### 1b. Deploy a model inside the project

1. Inside your Foundry project, click **Models + endpoints**
2. Click **Deploy model** → select **gpt-4.1-mini** (cheapest option)
3. Give it any deployment name (e.g. `gpt-4.1-mini`)
4. Copy the value from the **Name** column after deployment
   - This becomes `AZURE_AI_MODEL_DEPLOYMENT_NAME`

> **Role requirement**: Your Azure account needs the **Azure AI Developer** role
> on the Foundry resource. If you created the resource yourself you already have it.
> Otherwise: Azure portal → Foundry resource → Access Control (IAM) → Add role assignment.

---

## Step 2 — Set environment variables

Copy `.env.example` to `.env` (or `.env.local`) and fill in your values:

```bash
cp .env.example .env
```

Edit `.env`:

```bash
# Keep your existing Gemini key
GEMINI_API_KEY="your-real-gemini-key"

# Add these two new lines
AZURE_AI_PROJECT_ENDPOINT="https://yourresource.services.ai.azure.com/api/projects/yourproject"
AZURE_AI_MODEL_DEPLOYMENT_NAME="gpt-4.1-mini"
```

---

## Step 3 — Install the new packages

```bash
npm install @azure/ai-projects@2.0.0 @azure/identity
```

Or replace your `package.json` with the one provided and run:

```bash
npm install
```

---

## Step 4 — Authenticate with Azure (local dev)

`DefaultAzureCredential` picks up your Azure CLI session automatically.

```bash
az login
az account set --subscription "YOUR-SUBSCRIPTION-ID-OR-NAME"
```

To verify you're on the right subscription:

```bash
az account show --query "{name:name, id:id}" -o table
```

No API key is needed. Authentication uses your Azure identity.

---

## Step 5 — Start the dev server

```bash
npm run dev
```

You should see in the console:

```
Server running on port 3000 in development mode
```

---

## Step 6 — Test the endpoint

### With curl:

```bash
curl -X POST http://localhost:3000/api/test-foundry \
  -H "Content-Type: application/json"
```

### With PowerShell:

```powershell
Invoke-RestMethod -Method POST `
  -Uri "http://localhost:3000/api/test-foundry" `
  -ContentType "application/json"
```

### With a REST client (e.g. Insomnia / Postman):

```
POST http://localhost:3000/api/test-foundry
Content-Type: application/json
Body: (empty)
```

---

## Expected responses

### Success

```json
{
  "success": true,
  "response": "SUCCESS",
  "raw": "SUCCESS",
  "model": "gpt-4.1-mini",
  "latencyMs": 1347
}
```

### Connectivity works but unexpected model text

```json
{
  "success": true,
  "response": "Sure! SUCCESS",
  "warning": "Foundry connectivity confirmed but model did not reply 'SUCCESS'. Check the deployment name or try re-running the test.",
  "model": "gpt-4.1-mini",
  "latencyMs": 1102
}
```

### Error — not logged in

```json
{
  "success": false,
  "error": "... — run `az login` and ensure your subscription is active: `az account set --subscription <id>`",
  "latencyMs": 312
}
```

### Error — wrong deployment name

```json
{
  "success": false,
  "error": "... 404 ... — verify AZURE_AI_PROJECT_ENDPOINT is the exact URL from Foundry portal → Overview, and AZURE_AI_MODEL_DEPLOYMENT_NAME matches the Name column in Models + endpoints",
  "latencyMs": 890
}
```

---

## Verify existing endpoints still work

These should be completely unaffected:

```bash
# GitHub fetch (needs a valid GitHub URL)
curl -X POST http://localhost:3000/api/github/fetch \
  -H "Content-Type: application/json" \
  -d '{"url":"https://github.com/microsoft/vscode"}'

# Gemini diagnostic (needs GEMINI_API_KEY set)
curl -X POST http://localhost:3000/api/test \
  -H "Content-Type: application/json"
```

---

## Troubleshooting

| Symptom | Cause | Fix |
|---|---|---|
| `AZURE_AI_PROJECT_ENDPOINT is not set` | Missing env var | Add it to `.env` |
| `401` / `credential` / `token` in error | Not logged in to Azure CLI | Run `az login` |
| `404` / `not found` in error | Wrong endpoint or deployment name | Re-copy from Foundry portal — the endpoint is case-sensitive |
| `403` / `forbidden` in error | Missing role assignment | Add Azure AI Developer role in Access Control (IAM) |
| `Cannot find module '@azure/ai-projects'` | Package not installed | Run `npm install @azure/ai-projects@2.0.0 @azure/identity` |

---

## SDK versions used

| Package | Version | Source |
|---|---|---|
| `@azure/ai-projects` | `2.0.0` | npmjs.com/package/@azure/ai-projects |
| `@azure/identity` | `^4.4.0` | npmjs.com/package/@azure/identity |

All class names, method names, and API patterns verified against official
Microsoft Foundry documentation and the Azure SDK for JS GitHub repository.
