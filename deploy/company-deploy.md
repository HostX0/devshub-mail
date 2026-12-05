# Company webmail deployment

Pushes to `fix/independent-company-mail-admin` automatically update the company webmail. The `Deploy: Company webmail` workflow uploads the exact commit to the existing server. Other branches cannot use the production deployment environment. Pull-request checks remain unchanged.

The server runs focused administrator, mailbox, session, and language tests, a full TypeScript check, and the production standalone build. These checks run with two CPU cores and a 4 GiB Node heap. Dependencies are reused only while the lockfile matches. No application build runs on the maintainer's Mac or GitHub runner. The broad legacy test suite has separate pre-existing failures and is not a production deployment gate.

Before promotion, an isolated candidate on port 3131 uses a copy of the application state. Health, anonymous administrator access denial, and Arabic/English administrator login rendering must pass. The coordinator backs up the service definition and current state, switches the production service, and checks both local and public health. Failure restores the previous service and verifies its health. Production account state, sessions, secrets, Caddy configuration, and Stalwart are preserved. Older hashed browser assets remain available to open tabs.

The GitHub environment `company-production` permits only the company branch and stores `COMPANY_DEPLOY_SSH_KEY` and the verified host key as `COMPANY_DEPLOY_KNOWN_HOSTS`. The deployment key belongs to `company-mail-deploy`, has no interactive shell command or forwarding capability, and permits only `status` and `deploy <40-character revision>`. It is not a root login key. A root-owned coordinator starts repository build code as `company-mail-build`, with production state and credentials inaccessible. Uploaded archives cannot contain links. Runtime artifact links must be relative and resolve strictly inside their artifact directory; they are preserved without dereferencing.

The installed entrypoints are deliberately outside the uploaded source:

- `company-ssh.sh` → `/usr/local/libexec/company-mail-ssh`
- `company-build.sh` → `/usr/local/libexec/company-mail-build`
- `company-deploy.py` → `/usr/local/sbin/company-mail-deploy`

Changes to those privileged entrypoints require a maintainer to install the reviewed version through the existing server administration connection. Ordinary application changes deploy automatically. Public company branding is preserved by `/srv/alahmad-mail/ci/company-branding.css` and `/srv/alahmad-mail/ci/branding`; no private environment is copied into the build.

GitHub concurrency and `/run/lock/company-mail-deploy.lock` serialize releases. A manual server build should take that same lock, or finish before a branch push. GitHub's Re-run jobs control retries a failed deployment. The last successful revision is recorded in `/srv/alahmad-mail/ci/last-success.json`; service and state backups live in `/srv/alahmad-mail/private/ci-*`. State backups are retained for recovery and are never automatically restored over newer account changes.

Run `python3 deploy/test-company-deploy.py`, `bash -n deploy/company-build.sh`, and `sh -n deploy/company-ssh.sh` to check deployment boundaries and shell syntax without building or restarting webmail. Use the restricted key with SSH command `status` to check connectivity without deploying.

## Independent webmail on a shared mail server

A separate company instance needs its own service port, writable state directory,
session secret and administrator password. Configure `MAILBOX_ADMIN_DOMAINS` to
that company's domains only; do not expose the shared Stalwart operator password
as the company's webmail administrator password. Preserve the existing mail
service and its public URL. The JMAP session can advertise the existing server's
API/download/upload URLs even when discovery uses the new mail hostname.

For independent administrator sign-in use `STALWART_ADMIN_ACCESS=password`, not
`off`. `off` also blocks the mailbox administration routes; a successful admin
password form alone does not prove employee management works. Set
`STALWART_MAILBOX_ADMIN_CREDENTIALS_FILE` to an absolute, regular, non-symlink JSON
file owned by the service user, mode `0600`, containing `serverUrl`, `username`
and `password`. The `serverUrl` must be the HTTPS origin matching that instance's
configured `JMAP_SERVER_URL` (no path, query, or embedded credentials). Reusing a
credentials file from another company without updating its URL fails the trusted
server check. Keep the shared operator credential private on the server.

After signing in at `/admin/login`, open `/admin/mailboxes`: verify that it lists
only the intended domains and mailbox addresses, and that a mailbox's signatures
can be read and saved. Test with an owned/synthetic identity. Do not hand the
administrator a login link until these normal management operations work.

Use `shared-jmap.caddy.example` for an additional webmail origin. Caddy's
`header_down Access-Control-Allow-Origin <origin>` replaces the upstream value;
do not combine it with `header_down -Access-Control-Allow-Origin`. Deletion wins
and the resulting HTTP 200/204 response has no CORS permission. Server-side login
checks still pass in that state while every browser login fails. Use exact
origins, not `*`, and preserve CORS for the original webmail client. Check both the
new discovery host and every advertised JMAP origin. For shared-origin responses,
include `Vary: Origin` so a cache cannot reuse another origin's header.

Validate the existing complete Caddy configuration before a graceful reload.
Then run this read-only header check (Node 20+, no npm install required):

```sh
node deploy/check-browser-jmap.mjs \
  https://mail.example.test/jmap/session \
  https://webmail.example.test \
  https://existing-mail.example.test
```

For the authenticated check, provide `JMAP_CHECK_USERNAME` and
`JMAP_CHECK_PASSWORD` through the operator's protected environment. Never put the
password in command arguments, Git, CI logs or screenshots. The check performs
an authenticated session read and `Core/echo`; it does not send mail or change
mailbox data. Credentials are never sent to an advertised origin unless that
origin is explicitly listed, and redirects are rejected. Without credentials the
output explicitly says that authentication was not checked.

Before considering the release complete, use a real browser on the public
webmail origin: sign in to a synthetic/owned mailbox, open its inbox and an
existing message, open compose and verify its signature, then sign out. Confirm
that the original company website/webmail remain healthy. An HTTP session check
is not evidence that browser CORS, content security policy, discovery URLs and
client-side requests work together. Browser network errors should be diagnosed
using response status and CORS headers before telling a user they are blocked or
the password is wrong.

Regression check: `node --test deploy/test-browser-jmap.mjs`.

For a deployment whose default language is Arabic, set `Accept-Language: ar`
at the edge only when the user has no `NEXT_LOCALE` cookie, on all application
routes. Restricting that default to `/login` means a direct mailbox reload can
revert to English. An explicit saved language must keep precedence.
