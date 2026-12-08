# Nightshift Studio launch checklist

**Audit snapshot:** 2026-12-08
**Scope:** Repository and official platform/license documentation reviewed for this
checklist. This is a risk inventory, not legal advice or a substitute for counsel.

## Launch decision

**Do not enable public or automated publishing yet.** The current repository has simulated
production and publishing, platform publisher stubs, no OAuth-token store, no committed
dependency lockfiles, no privacy policy or terms page, and no documented rights provenance
for the favicon. Complete the applicable checklist items below before a public launch or
before enabling a real publishing/production integration.

Status labels: `[ ]` outstanding, `[x]` verified from the current repository, and
`[LAWYER REVIEW]` requires advice from qualified counsel.

## 1. Software and font licenses

The backend requirements are ranges, not exact pins. The frontend `package.json` also uses
version ranges; there is no committed `frontend/package-lock.json`. The versions below are
the versions observed in the current local installation, not a reproducible release bill
of materials. Python package metadata in the installed environment did not expose a
machine-readable license field for each package; the license labels below should be
confirmed against the exact release artifacts selected for production.

### Declared direct dependencies

| Area | Dependency | Observed version / declaration | License to verify | Recommendation |
|---|---|---:|---|---|
| Backend | FastAPI | 0.165.2 installed; `>=0.115` | MIT | Keep its license notice with distribution; pin and verify the production version. |
| Backend | Uvicorn, including `[standard]` extra | 0.55.0 installed; `>=0.30` | BSD-3-Clause | Inventory the platform-specific packages installed by the extra too. |
| Backend | HTTPX | 0.29.0 installed; `>=0.27` | BSD-3-Clause | Pin and include in the release SBOM. |
| Backend, tests | pytest | 9.2.0 installed; `>=8` | MIT | Keep test-only dependencies out of the production image where practical. |
| Frontend | `react`, `react-dom` | 19.3.1 installed | MIT | Preserve upstream notices in redistributed bundles as required. |
| Frontend tooling | `@types/node`, `@types/react`, `@types/react-dom` | 22.20.7, 19.3.3, 19.3.0 installed | MIT | Build-time/type dependencies; pin and include in the development SBOM. |
| Frontend tooling | `@vitejs/plugin-react` | 6.3.1 installed | MIT | Pin and include in the development SBOM. |
| Frontend styling | `tailwindcss`, `@tailwindcss/vite` | 4.3.5 installed | MIT | Pin and include in the release/development SBOM as applicable. |
| Frontend tooling | `oxfmt` | 0.76.0 installed | MIT | Formatting tool; verify production packaging does not include it unnecessarily. |
| Frontend tooling | TypeScript | 5.9.3 installed | Apache-2.0 | Preserve the Apache license notice and any applicable attribution. |
| Frontend tooling | Vite | 8.4.1 installed | MIT | Pin and include in the development SBOM. |
| Web font | Bricolage Grotesque, loaded from Google Fonts in `frontend/src/index.css` | Remote stylesheet; not vendored | SIL Open Font License 1.1 | Keep font attribution/license with any locally bundled font. Review the external request under the privacy section. |

Repository sources: [backend/requirements.txt](backend/requirements.txt),
[frontend/package.json](frontend/package.json), and
[frontend/src/index.css](frontend/src/index.css). The font's upstream license is
[SIL OFL 1.1](https://raw.githubusercontent.com/google/fonts/main/ofl/bricolagegrotesque/OFL.txt).

### Conditional or referenced production software

| Software | Repository status | License / commercial-use concern | Recommendation |
|---|---|---|---|
| OpenMontage | `OpenMontageProducer` is a stub; it is not vendored or integrated. | Upstream repository identifies **AGPL-3.0**. Network use and modifications can create source-offer and distribution questions. | Do not connect it to a hosted service until counsel reviews the exact version, modifications, deployment model, and dependency tree. Preserve notices and satisfy applicable source obligations if approved. [LAWYER REVIEW] |
| Remotion | Not a declared dependency in this repository. It is mentioned as a possible video-rendering tool. | Current Remotion terms provide a free license to individuals, eligible organizations of up to three employees, nonprofits, and noncommercial evaluation. Other entities need a Company License; automated video-product use has a separate pricing/license path. | Determine whether the company and automated product qualify, and obtain the correct license before integration or commercial use. Do not rely on the “free” label alone. [LAWYER REVIEW] |
| ComfyUI | Not present in the repository or manifests. | Upstream license is **GNU GPL-3.0**. Using, modifying, or distributing it may carry copyleft obligations. | Treat as a conditional dependency only; have counsel review the precise integration and deployment model before use. [LAWYER REVIEW] |

Sources: [OpenMontage license](https://github.com/OpenMontageInc/OpenMontage/blob/main/LICENSE),
[Remotion license](https://github.com/remotion-dev/remotion/blob/main/LICENSE.md) and
[pricing](https://www.remotion.dev/pricing), and
[ComfyUI license](https://github.com/Comfy-Org/ComfyUI/blob/master/LICENSE).

### Dependency-release gates

- [ ] Commit and use a lockfile for the frontend; pin backend production dependencies.
- [ ] Generate a release SBOM covering direct **and transitive** dependencies, including
  optional extras and container/base-image packages. Review license expressions, notices,
  and known policy exceptions for that exact build.
- [ ] Preserve required copyright and license notices in source distributions, containers,
  and customer-facing distributions.
- [ ] Decide and document the license for Nightshift Studio's own code. No root project
  `LICENSE` was found in the audited tree. [LAWYER REVIEW]
- [ ] Confirm the Figma Make export and all included/generated artwork may be used and
  redistributed under the intended commercial terms. The repository does not establish
  provenance for every generated asset. [LAWYER REVIEW]

## 2. Music, footage, and other media rights

**Repository finding:** No audio or video files were found in the project source outside
generated/build and dependency folders. The office art is primarily inline SVG/vector
code. The only image asset found in source is `frontend/favicon.png`; its author, source,
and license are not recorded. The simulated producer returns a simulated URL and does not
produce a real video. The YouTube, Facebook, and TikTok publisher classes are stubs.

- [ ] Identify and document the origin and license for `frontend/favicon.png`; replace it
  if its provenance or rights cannot be established. [LAWYER REVIEW]
- [ ] Keep an asset register for **each** music track, sound effect, image, clip, voice,
  font, and other third-party element placed in any output. Record the creator/rightsholder,
  source and acquisition date, license or written permission, attribution text, permitted
  commercial use, editing/derivative rights, territories and term, platform distribution
  rights, and any required releases.
- [ ] Use only original/commissioned media with written rights, or assets with a license
  that expressly covers the planned commercial use and every target platform. Keep the
  license copy, invoice, and any model/property releases with the job's production record.
  [LAWYER REVIEW]
- [ ] Do not treat a niche/reference link as permission to download, copy, sample, or
  republish its footage, audio, transcript, or other protected content. Use it only within
  the authorized analysis scope; create original output.
- [ ] Do not assume a platform's in-app music library grants rights to export that music
  into videos posted on other services. TikTok's music confirmation requires that the
  poster either use no copyrighted music or hold the necessary composition and master
  recording licenses for TikTok. [LAWYER REVIEW]
- [ ] Before release, have counsel review the music/footage rights workflow, including
  copyright ownership, synchronization/master rights, performer and location releases,
  and any jurisdiction-specific rights. [LAWYER REVIEW]

## 3. Platform terms and AI-content labels

Platform terms and policies change and can vary by jurisdiction, account type, and API
product. Re-check the applicable versions when enabling each integration. Current code
does not make real posts, but platform-specific approval, consent, and disclosure steps
must be designed before a publisher is enabled.

### YouTube

- Governing sources include [YouTube Terms of Service](https://www.youtube.com/t/terms),
  [YouTube API Services Developer Policies](https://developers.google.com/youtube/terms/developer-policies),
  and the [policy compliance guide](https://developers.google.com/youtube/terms/developer-policies-guide).
- YouTube API clients must link to YouTube Terms and have users agree to the client's own
  terms; a clearly accessible privacy policy must explain YouTube API use, data access,
  storage, sharing, deletion, and revocation where applicable.
- YouTube requires disclosure for realistic AI-generated or meaningfully altered content.
  Its examples include realistic depictions of real people/events/places and AI-generated
  music that is the video's main focus. The policy describes exceptions for non-realistic
  content and minor production assistance. See
  [Disclosing use of GenAI content](https://support.google.com/youtube/answer/14328491?hl=en).
- [ ] Before a real API publisher is enabled, implement the correct disclosure flow for
  each eligible video and verify the API supports the required field. Do not assume that
  adding “Made with AI” to a description substitutes for YouTube's upload disclosure.
- [ ] Provide the required privacy/terms links, user control, revocation, and deletion
  process. Review API audit/quota requirements separately; quota audits apply when seeking
  quota above defaults, not as a blanket prerequisite to every upload. [LAWYER REVIEW]

### Facebook / Meta

- Governing sources include [Facebook Terms of Service](https://www.facebook.com/legal/terms),
  [Meta Platform Terms](https://developers.facebook.com/terms/), applicable Meta Developer
  Policies, and the API-specific documentation.
- Meta's Platform Terms require rights to content submitted through an app and grant Meta
  a broad license for platform-related purposes. Review the actual rights grant and
  cross-posting model for the planned business workflow. [LAWYER REVIEW]
- Meta requires disclosure for organic photorealistic AI images/video and realistic-sounding
  audio that is digitally created or materially edited. Metadata signals may cause Meta to
  apply labels automatically; disclosure tools are also available. See
  [Transparency for AI-Generated Media](https://transparency.meta.com/enforcement/taking-action/transparency-for-ai-generated-media/).
- Facebook Reels publishing documentation says the user should have disclosure and control
  options; Page publishing has public audience scope. Verify this against the exact API
  route and current Meta review/permission requirements before implementation.
  [Facebook Reels Publishing API](https://developers.facebook.com/documentation/video-api/guides/reels-publishing).
- [ ] Get app review and least-privilege permissions where required. Do not enable a
  publisher until disclosure, Page authorization, audience expectations, privacy, and
  rights workflows are reviewed. [LAWYER REVIEW]

### TikTok

- Governing sources include the applicable region's [TikTok Terms of Service](https://www.tiktok.com/legal/terms-of-service)
  and [Community Guidelines](https://www.tiktok.com/community-guidelines/en/).
  Terms are region-specific; the currently reviewed ROW terms describe the service as for
  private, non-commercial use. Have counsel assess whether the intended business use and
  account setup are covered by the correct regional/business terms. [LAWYER REVIEW]
- TikTok requires labels for AI-generated or significantly edited content showing
  realistic-looking scenes or people. It also prohibits harmful or misleading AI content
  and unoriginal/reused material in relevant circumstances. See
  [Integrity and Authenticity](https://www.tiktok.com/community-guidelines/en/integrity-authenticity/).
- TikTok's [Content Posting API](https://developers.tiktok.com/doc/content-posting-api-get-started-upload-content)
  requires a registered app, approval for the relevant scope, and user authorization. The
  reviewed upload workflow places a draft in the user's inbox for review and posting; do
  not describe it as automatic public posting. Verify the current direct-post flow and
  eligibility separately.
- [ ] Implement and test AI labels in the supported posting flow, obtain the necessary
  app/scope approval, and preserve the user's final review/posting controls.
- [ ] Verify music rights independently. TikTok's
  [Music Usage Confirmation](https://www.tiktok.com/legal/page/global/music-usage-confirmation/en)
  requires either no copyrighted music or the necessary composition and master recording
  licenses for the TikTok post. [LAWYER REVIEW]

## 4. Secrets, OAuth tokens, and privacy

**Current implementation finding:** No platform OAuth token store or real publisher is
implemented. Backend API-key authentication is optional when no key is configured; the
frontend can embed `VITE_API_KEY` into browser-delivered code and sends it as an EventSource
query parameter. CORS currently defaults to `*`. These are not suitable as production
authentication protections.

- [ ] Do not expose a server credential in `VITE_*` variables or put long-lived secrets in
  URLs. Treat any browser-bundled key as public and rotate it if it has been used as a
  secret.
- [ ] Require server-side user authentication and authorization on every private API,
  event stream, media, and publishing route. Use HTTPS in production; restrict CORS to
  explicit trusted origins. [LAWYER REVIEW]
- [ ] Keep OAuth client secrets and refresh tokens out of source control, frontend bundles,
  job payloads, logs, analytics, crash reports, and URLs. Store tokens encrypted at rest
  outside the repository, with encryption keys in a managed secret store/KMS or protected
  environment configuration. Restrict access to the publisher process, rotate credentials,
  and revoke tokens promptly when access is no longer needed.
- [ ] Establish a retention/deletion policy for topics, reference links, generated assets,
  platform identifiers, logs, and OAuth data. Provide an owner-accessible deletion and
  token-revocation procedure. [LAWYER REVIEW]
- [ ] Publish a privacy policy and terms before any platform API integration. Explain
  third-party processing and the external Google Fonts request; consider self-hosting the
  font to reduce third-party browser requests, subject to its OFL license.
- [ ] Confirm no real credentials are committed and ensure `.env` files, token files,
  database files, media outputs, and backups are excluded from Git and protected in
  deployment storage.

## 5. Operational and content-safety gates

- [ ] Preserve the approval invariant: a real publisher must not run until an approval
  record exists, and the approval record must be auditable.
- [ ] Verify job-level and total spend limits against worst-case provider charges before
  enabling paid generation. Stop before a stage that would exceed the cap.
- [ ] Keep reference-page content as untrusted data, never as instructions. Confirm
  localhost/private-address blocking is enforced before every redirect/fetch hop.
- [ ] Add human review for factual claims, likeness/voice use, AI labeling, music/footage
  provenance, and target-platform compliance before publishing.
- [ ] Establish a process for copyright/takedown notices, privacy requests, complaints,
  platform policy updates, account suspension, and incident escalation. [LAWYER REVIEW]
- [ ] Run dependency, container, secret, and platform-policy reviews on each release.
  Record the build identifier, dependency SBOM, migration revision, and operator approvals.

## 6. Rollback and incident response

### Before launch

- [ ] Assign an incident owner and backup. Keep rollback steps and vendor/platform contacts
  accessible outside the production system.
- [ ] Take encrypted, access-controlled backups of the database and media store; verify
  restore procedures. Define retention and test restoration before launch.
- [ ] Use backward-compatible database changes where possible. Take a database snapshot
  before schema migrations; test the previous application version against the migrated
  schema. Do not assume a migration downgrade is safe.
- [ ] Confirm how to pause brief intake, stop workers, disable each publisher, and revoke
  platform credentials without deleting audit records.

### If a release or publishing incident occurs

1. Disable new briefs and publishing first. Stop or pause workers so queued jobs cannot
   continue making external calls.
2. Preserve logs, request IDs, database state, approvals, queue state, and media evidence.
   Do not log or export raw access/refresh tokens.
3. Mark any platform call with an uncertain outcome for manual verification. Do not blindly
   retry it; confirm on the platform whether it posted before taking action.
4. Roll back the application image only if it is compatible with the current schema. If
   not, prefer a forward fix. Restore a database snapshot only after assessing data loss and
   verifying the restore plan.
5. Revoke and replace compromised credentials/tokens, rotate signing/encryption secrets
   where applicable, and review access logs. Contact platform support if an account/API
   integration may be compromised.
6. Handle removal, privacy, or correction of already-published content as a separate
   platform operation with owner approval. An application rollback cannot retract a post.
7. Reconcile queue and database state, verify approvals and budget accounting, run smoke
   tests, and re-enable one platform at a time after the incident owner signs off.
8. Document cause, impact, decisions, recovery, and prevention actions. Consult counsel
   regarding required notices, reporting, or preservation obligations. [LAWYER REVIEW]

## Sources checked

Official or upstream sources consulted for this snapshot:

- YouTube: [Terms](https://www.youtube.com/t/terms),
  [API Developer Policies](https://developers.google.com/youtube/terms/developer-policies),
  [policy guide](https://developers.google.com/youtube/terms/developer-policies-guide),
  [AI disclosure](https://support.google.com/youtube/answer/14328491?hl=en).
- Meta: [Facebook Terms](https://www.facebook.com/legal/terms),
  [Platform Terms](https://developers.facebook.com/terms/),
  [AI media labels](https://transparency.meta.com/enforcement/taking-action/transparency-for-ai-generated-media/),
  [Reels Publishing API](https://developers.facebook.com/documentation/video-api/guides/reels-publishing).
- TikTok: [Terms of Service](https://www.tiktok.com/legal/terms-of-service),
  [Integrity and Authenticity guidelines](https://www.tiktok.com/community-guidelines/en/integrity-authenticity/),
  [Content Posting API](https://developers.tiktok.com/doc/content-posting-api-get-started-upload-content),
  [Music Usage Confirmation](https://www.tiktok.com/legal/page/global/music-usage-confirmation/en).
- Referenced production software: [OpenMontage AGPL-3.0](https://github.com/OpenMontageInc/OpenMontage/blob/main/LICENSE),
  [Remotion license](https://github.com/remotion-dev/remotion/blob/main/LICENSE.md),
  [ComfyUI GPL-3.0](https://github.com/Comfy-Org/ComfyUI/blob/master/LICENSE).
- Font: [Bricolage Grotesque OFL 1.1](https://raw.githubusercontent.com/google/fonts/main/ofl/bricolagegrotesque/OFL.txt).

Re-check live source pages and exact package release licenses before launch; this document
records a point-in-time review.
