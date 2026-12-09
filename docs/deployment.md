# Deployment

## Platform: AWS S3 (static website hosting)

## Bucket: `military-manager-fe` (ap-southeast-2)

## URL: http://military-manager-fe.s3-website-ap-southeast-2.amazonaws.com

## Build Command
```bash
npm run build
```
Outputs a static export to `./out` (see `next.config.mjs`: `output: "export"`, `trailingSlash: true`).

## Deploy Command
```bash
aws s3 sync ./out s3://military-manager-fe --delete
```

AWS CLI: on the dev Mac use profile `military` (`export AWS_PROFILE=military AWS_REGION=ap-southeast-2`).

> Order matters when an API contract changes: deploy the BE to Lambda first, then sync the FE (e.g. 2026-12-09 `leaveFrom`/`leaveTo` became date-time — an FE ahead of the BE cannot create giấy ra vào).

## Desktop App (Tauri, Windows)
- Source: `src-tauri/`; the app bundles the static export and calls the same API (`NEXT_PUBLIC_BASE_API` from repo Actions variables).
- Release:
  1. Bump the version in `src-tauri/tauri.conf.json`, `src-tauri/Cargo.toml` and the `crm-military` entry in `src-tauri/Cargo.lock`.
  2. Commit to `main`, then push a tag: `git tag vX.Y.Z && git push origin vX.Y.Z`.
  3. GitHub Actions `.github/workflows/release-desktop.yml` (windows-latest) builds the NSIS installer, signs it (`TAURI_SIGNING_PRIVATE_KEY` secret) and uploads `*_x64-setup.exe`, a fixed-name `QuanLyQuanNhan_x64-setup.exe` and `latest.json` to the GitHub Release (~15–20 min).
- The in-app "cập nhật" button (`components/DesktopUpdateButton.tsx`) reads `releases/latest/download/latest.json`, so installed apps see the new version once the release is published.
- **Don't overlap releases**: GitHub marks the most recently *published* release as "latest". If `vA` is still building when `vB` is pushed and `vA` finishes last, `latest.json` points back to `vA` and apps never see `vB`. Wait for the previous release run to complete before pushing the next tag (an unpushed local tag can be moved with `git tag -f vX.Y.Z HEAD` to include later commits).

## Bucket Configuration (one-time, already applied)
- Static website hosting enabled: index document `index.html`, error document `404.html`
- Block Public Access: disabled (all 4 settings off)
- Bucket policy: public `s3:GetObject` on `arn:aws:s3:::military-manager-fe/*`

## Environment Variables
- `NEXT_PUBLIC_BASE_API` — backend API base URL, read at build time from `.env.local` (not committed). Currently: `https://xgour62062.execute-api.ap-southeast-2.amazonaws.com`

## Custom Domain / HTTPS
Not configured. The S3 website endpoint is HTTP-only. To add HTTPS/custom domain, put a CloudFront distribution (with Origin Access Control) in front of the bucket and re-enable Block Public Access on the bucket (CloudFront would fetch privately via OAC instead of the public bucket policy).

## Rollback
Previous versions are not retained (`--delete` removes stale files on each sync and bucket versioning is off). To roll back, rebuild from the desired git commit and re-run the deploy command.

## Backend / CORS
Backend lives in a separate repo: `D:\military` (Spring Boot on Lambda, API Gateway HTTP API `military-manager`, SAM stack).

Fixed 2026-07-17: all protected endpoints returned 401 on CORS preflight `OPTIONS` because `WebSecurityConfig`'s `anyRequest().authenticated()` blocked preflight before it reached the controllers' `@CrossOrigin`. Fix: permit `HttpMethod.OPTIONS` on `/**` in the security filter chain (`src/main/java/com/military/security/WebSecurityConfig.java`).

Backend build/deploy (code-only update, no CloudFormation changes). Repo remote: `git@github.com:chienhnc/military.git`. On macOS without JDK 17 see the BE repo's `docs/deployment.md` (JDK 23 flags). Lambda cold start is ~7–8 s (SnapStart off, by decision 2026-12-09):
```powershell
# Must use JDK 17 — Lombok annotation processing fails on newer JDKs (e.g. 25) installed as default
cd D:\military
$env:JAVA_HOME = "C:\Program Files\Java\jdk-17.0.18"
$env:PATH = "$env:JAVA_HOME\bin;$env:PATH"
mvn clean package -DskipTests
aws lambda update-function-code --function-name military-manager-api --zip-file fileb://target/military-manager-0.0.1-SNAPSHOT-aws.jar
```
For full infra changes (new resources, params), use `deploy_lambda.ps1` / `sam deploy` per `D:\military\DEPLOY_LAMBDA.md` instead — that needs `JwtSecret` and `S3Bucket` values.
