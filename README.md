# headls lab

Test a governed Markdown repository from independent command-line clients. The same transition function runs embedded on SQLite, behind a loopback HTTP server, and on a private GPT Site backed by D1. All examples use synthetic data. This prototype is unsuitable for confidential content or production access control.

## Install and test

Use Node 24 (minimum 22.17), npm, and Bash. No runtime dependencies. From the extracted package directory run

```bash
npm run build
npm install -g .
headls --help
npm test
npm run model
```

If global installs require privileges, use `npm install -g --prefix "$HOME/.local" .` and add `$HOME/.local/bin` to PATH. Keep this directory available for linked installs. The CLI emits JSON by default. Node may print an experimental SQLite warning to stderr. Tests spawn real CLI processes, use fresh temporary directories and remove successful runs. Set HEADLS_TMP to an existing absolute scratch directory to choose their location. To exercise a packaged installation instead, set HEADLS_BIN to the absolute path of its headls executable before running npm test.

The model script requires Java 17+, curl and shasum. It checks a pinned TLC release, then runs a negative control. See [verification](VERIFICATION.md) and [implementation contract](LAB.md). [DESIGN.md](DESIGN.md) is the broader proposal.

## Private GPT Sites remote

Open https://headls-lab.feuersteiner.chatgpt.site as its owner. **Run remote test** executes a temporary synthetic flow in your browser through the same HTTP API. This works independently of the CLI credential.

For terminal access use the existing private Site service token for this exact Site, available through the owner's authenticated Sites get_site result (siwc_bypass_bearer_token). Use a trusted local secret manager or hidden shell input. No token ships in the package. A ChatGPT login cookie, API key or invitation file cannot replace the service credential. If your Sites interface cannot supply this value securely, use the browser test and the loopback commands below. Never post credentials in chat. Do not change visibility. In Bash run

```bash
read -rsp 'Sites service token: ' HEADLS_SITES_TOKEN
echo
export HEADLS_SITES_TOKEN
node test/accept.mjs live
```

This checks unauthenticated access, creates a random repo, runs independent clients against the deployed URL, races publishes, verifies a fresh read and deletes that repo. With a managed proxy use a Node version supporting NODE_USE_ENV_PROXY=1 and system CA trust. The CLI only sends the service token to the fixed HTTPS origin. It refuses redirects. The test expects the private gateway to redirect or deny unauthenticated requests. It stops before creating data on unexpected responses.

## Manual run

Pick one origin. For local-only operation use `unset ORIGIN`. For a loopback remote, first start `node server.mjs ./lab.sqlite 3741` from the package directory in another terminal. Restart it with the same path to retain state. Set `ORIGIN=http://127.0.0.1:3741`. For Sites set `ORIGIN=https://headls-lab.feuersteiner.chatgpt.site` after exporting the token.

Run this Bash sequence from a writable shell. Keep every generated invitation private.

```bash
set -e
lab=$(mktemp -d)
cd "$lab"
for who in owner alex cam dan guest; do
  mkdir "$who"
  if [ -n "${ORIGIN:-}" ]; then
    (cd "$who" && headls remote add origin "$ORIGIN")
  fi
done
repo="demo-$(node -p 'crypto.randomUUID()')"
(cd owner && headls init "$repo")
for who in alex cam dan guest; do
  (cd "$who" && headls join "../owner/.headls/invite/$who.json")
done
(
  cd alex
  headls task welcome
  headls work welcome docs/hello.md --new
  printf '# Welcome\n' > "$(ls draft-*.md)"
  headls save
  headls changes welcome
  headls test welcome
  headls submit welcome
)
for who in cam dan; do
  (cd "$who" && headls changes welcome && headls approve welcome)
done
(cd alex && headls changes welcome && headls publish welcome)
(cd guest && headls read docs/hello.md)
# After inspection, remove this synthetic repo only
(cd owner && headls status && headls cleanup "$repo")
unset HEADLS_SITES_TOKEN
echo "Local client directories and drafts remain in $lab"
```

The example writes one draft in a fresh directory. On subsequent edits use the exact filename returned by work. Remove only your temporary client directories when finished. If a test fails it prints the retained directory. Enter its local, http or live owner directory, run `headls status`, then `headls cleanup REPO` with that exact synthetic ID. A new init requires a fresh directory.

## Version 0.2 finance example

Use a **fresh embedded or loopback repository**. The deployed private Site remains on 0.1 and supports the earlier walkthrough. Its source deployment requires a push to its configured main branch. The 0.2 CLI was tested locally against both server versions. Use this replacement sequence after joining the same clients and before cleanup.

```bash
(cd alex && headls task billing && headls new billing invoice 1042 &&
 headls test billing && headls submit billing)
for who in cam dan; do
  (cd "$who" && headls inbox && headls review billing && headls approve billing)
done
(cd alex && headls changes billing && headls publish billing)
(cd guest && headls read finance/invoices/1042.md)
```

See LAB.md for pinned revision syntax and authorization. contextrie, agent-recipes and agentests remain possible adapters. No external packages or model calls are used.

For the private Site an authenticated owner can retrieve the existing service credential through Sites get_site for project appgprj_6b302273770c8191a8d4f8ee62b47a49. The field is siwc_bypass_bearer_token. Only on an explicit owner request can the Sites action generate_siwc_bypass_token issue or rotate it. Rotation invalidates the previous credential. Keep the value in a secure local secret store. The CLI uses OAI-Sites-Authorization with the Bearer scheme. Never paste it into chat, source, command history or output. No issuance or rotation was performed.
