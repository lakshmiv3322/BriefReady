# Deploy BriefReady to Vercel

## Import the GitHub repository

1. Sign in at [vercel.com](https://vercel.com/) and choose **Add New… → Project**.
2. Connect GitHub if prompted, find `lakshmiv3322/BriefReady`, and select **Import**.
3. In **Configure Project**, set **Framework Preset** to **Vite**, **Root Directory** to `./`, **Build Command** to `npm run build`, and **Output Directory** to `dist`.
4. Before deploying, expand **Environment Variables**. Add each variable below for both **Production** and **Preview**. Do not add a `VITE_` prefix.

| Name          | Rules-only value     | AI-enabled value                               |
| ------------- | -------------------- | ---------------------------------------------- |
| `AI_PROVIDER` | `none`               | `gemini`, `openai`, or `anthropic`             |
| `AI_API_KEY`  | Leave empty or unset | The provider's secret API key                  |
| `AI_MODEL`    | Leave empty or unset | A model name supported by that provider        |
| `AI_BASE_URL` | Leave empty or unset | Optional; only for OpenAI-compatible endpoints |

`AI_API_KEY` is a server-only secret. Never put it in a `VITE_` variable, source file, or browser code. Rules-only mode works without provider credentials. `AI_BASE_URL` is only used by the OpenAI-compatible provider; Gemini and Anthropic use their provider endpoints.

5. Select **Deploy** and wait for the deployment to finish.
6. To deploy again after changing environment variables, open the Vercel project, select **Deployments**, open the latest deployment's **…** menu, and choose **Redeploy**. Confirm that the redeploy uses the intended Production or Preview environment.
7. Open the deployment URL and verify it. Use Vercel's **Settings → Domains** to attach the apex/custom domain if needed; the app uses same-origin API requests and does not need a hard-coded deployment URL.

## Test the deployed API

From PowerShell, replace the URL with the exact deployment URL (no trailing slash):

```powershell
curl.exe --% -i -X POST https://YOUR_DEPLOYMENT_URL/api/analyze -H "Content-Type: application/json" --data-raw "{\"text\":\"Build a modern website quickly.\"}"
```

With `AI_PROVIDER=none`, expect HTTP 200 and a JSON response like:

```json
{ "ok": false, "code": "DISABLED" }
```

That response means the optional server-side model provider is disabled; the website still analyzes requests with its local rules engine. For AI mode, confirm that the selected provider, model, key, and (if applicable) base URL are set in the environment for the deployment you are testing, then redeploy.

## Pre-submission checklist

## Verification for the current workspace

- Current checkout HEAD before these uncommitted changes: `9eb9c2a298a038f19a943b15f08c4803aa863f78`. Record the new commit SHA after committing this work.
- Verification results below were run against the current working tree, including these local changes.
- `npm run verify:docs`: passed; 7 required documents scanned.
- `npm run check`: passed; 36 files and 243 unit tests passed, production build passed, bundle gzip 149.48 kB, and 17 build-output files passed the secret scan.
- `npm run test:e2e`: passed; 12 Chromium smoke/axe tests.
- `npm audit --omit=dev`: passed; 0 vulnerabilities.

## Confirm after you push and deploy

- [ ] Open the fresh Vercel Production URL and confirm this committed SHA is identified by the deployment.
- [ ] Repeat `/`, `/app`, `/accuracy`, `/privacy`, and a synthetic `/api/analyze` request against the Production URL.
- [ ] Confirm the browser console is clean and report the final URL only after these checks pass.

- [ ] Open the Production URL in a private/incognito window.
- [ ] Use the four quick-test cards to run the bakery, detailed, tricky, and prompt-injection samples; verify the input fills without an automatic review.
- [ ] Review the kickoff verdict and use the Expectation Gap and Scope Risks shortcuts before moving to the other tabs.
- [ ] Open the browser console and confirm there are no errors or warnings during normal use.
- [ ] Test the page at a phone-sized viewport or on a phone; check that controls remain usable and there is no horizontal scrolling.
- [ ] Confirm the GitHub repository visibility is **Public** if required for submission.
- [ ] Check repository history for accidentally committed credentials. For example, from PowerShell:

  ```powershell
  git log --all -p | Select-String -Pattern 'sk-[A-Za-z0-9_-]{20,}|AIza[A-Za-z0-9_-]{30,}'
  ```

  Review any matches rather than assuming they are secrets; do not print or share actual credential values. A search for the variable name `AI_API_KEY` alone will also match legitimate source code.

- [ ] If using rules-only mode, confirm the Vercel environment has `AI_PROVIDER=none` for Production and Preview and that `/api/analyze` returns the disabled response above.
