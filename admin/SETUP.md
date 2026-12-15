# Setting up the Studio (one time, about 15 minutes)

The Studio lives at `https://www.thecosmicboat.com/admin`. It only works once
the steps below are done, and until then nobody can use it.

## 1. A GitHub token (lets the Studio publish)
1. GitHub, top-right picture, **Settings**, **Developer settings**, **Personal access tokens**, **Fine-grained tokens**, **Generate new token**.
2. Name: `Cosmic Boat Studio`. Expiry: 1 year (put a reminder in your diary to renew).
3. Repository access: **Only select repositories**, choose `cosmic-boat-site`.
4. Permissions, Repository permissions: **Contents: Read and write**. Nothing else.
5. Generate, and copy the token (starts `github_pat_`). Keep it for step 3.

## 2. Turn on Cloudflare Access (the login)
1. Cloudflare dashboard, **Zero Trust** (left menu). If asked, choose the Free plan and a team name, for example `thecosmicboat`.
2. **Access**, **Applications**, **Add an application**, **Self-hosted**.
3. Name `Cosmic Boat Studio`. Add two public hostnames (same domain, different paths):
   - `www.thecosmicboat.com` path `admin`
   - `www.thecosmicboat.com` path `api`
   (Add `thecosmicboat.com` too if it also serves the site.)
4. Add a policy: Action **Allow**, Include **Emails**, enter your email and Sandy's. Login method: one-time PIN by email is fine.
5. Save. Open the application again and copy the **Application Audience (AUD) Tag**.

## 3. Give the site its settings
Cloudflare dashboard, **Workers & Pages**, the site project, **Settings**, **Variables and Secrets**, add for **Production**:

| Name | Value | Type |
|---|---|---|
| `GITHUB_TOKEN` | the token from step 1 | Secret |
| `CF_ACCESS_TEAM_DOMAIN` | `yourteam.cloudflareaccess.com` | Text |
| `CF_ACCESS_AUD` | the AUD tag from step 2 | Text |
| `ALLOWED_EMAILS` | `you@example.com,sandy@example.com` | Text |

Then **Deployments**, the latest one, **Retry deployment** (settings only apply to new deployments).

## 4. Try it
Open `https://www.thecosmicboat.com/admin`, enter your email, enter the code you are sent. You should see the Overview.

## How it stays safe
- The login is checked twice: by Cloudflare Access in front, and again inside the save step, which verifies the signed login and the allowed-emails list. If either is missing, saving is refused.
- The GitHub token only has access to this one repository, only to its contents, and is stored as a secret that is never sent to the browser.
- Anything a person can change is limited to the data file and photos in `img/`.
- Every change is a commit in GitHub, so anything can be undone from the history.
- The repository is public, so the site data and photos are visible there. Nothing private should ever be added to it.
