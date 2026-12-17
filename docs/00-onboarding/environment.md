# Environment check

Purpose: proof that your laptop has the toolchain this project needs. Reviewed at gate G0.

Written by `npm run check:env` (`scripts/check-environment.mjs`) on 2026-12-17. Do not edit the System, Tools and Result sections by hand: fix what the table reports, run the script again and commit the result. Write your own notes under Notes; the script keeps that section.

## System

| Item | Value |
| --- | --- |
| Operating system | macOS 27.2.1 (arm64) |
| Date of the check | 2026-12-17 04:38 UTC |
| Node.js running this script | v24.13.0 |

## Tools

| Tool | Required | Found version | Status |
| --- | --- | --- | --- |
| Git | Yes | 2.54.0 | OK |
| Node.js | Yes | 24.13.0 | Works, but the pipeline uses 22 (see .nvmrc) |
| npm | Yes | 11.6.2 | OK |
| Docker or Podman | Yes | docker 29.6.1 | OK |
| PostgreSQL client (psql) | No | Not found | Not found (optional) |
| Visual Studio Code | No | Not found | Not found (optional) |

## Result

All required tools were found.

## Notes

- **Node.js 24 instead of 22.** My laptop already had Node.js 24.13.0 for another project, and the
  check reports it as working but different from the pipeline's version 22 in `.nvmrc`. I kept 24
  for now because `npm ci`, `npm test` and `npm run build` all pass on it. To catch any difference
  before the pipeline does, I will install 22 with `nvm install 22 && nvm use` (nvm reads `.nvmrc`)
  before phase 3, when I start writing application code.
- **Docker runs through Colima, not Docker Desktop.** On this Mac the `docker` command talks to a
  Colima virtual machine, so the check finds Docker 29.6.1 even when the machine is stopped. The
  first time I ran `docker info` it failed with "Cannot connect to the Docker daemon". Fix: start
  the machine with `colima start --cpu 2 --memory 4` before running the database container from the
  README. 4 GB is enough for PostgreSQL and the Next.js dev server together on my 16 GB laptop.
- **psql and VS Code are not installed.** Both are optional. I use a different editor, and for the
  database I will run `docker exec -it project-db psql -U app` inside the container instead of
  installing the client on the laptop.
- **npm cache permissions.** `npm ci` first failed with `EACCES` on files in `~/.npm` owned by root
  from an old `sudo npm install`. I used a separate cache folder with `--cache` instead of running
  npm with sudo; the long-term fix is `sudo chown -R $(whoami) ~/.npm`, which I will do once.
