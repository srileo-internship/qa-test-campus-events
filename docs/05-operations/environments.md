# Environments

Purpose: every place the system runs, how each is configured, and where its settings live. Reviewed at gate G6.

## Environments

_One row per environment. Production is the live address the gate checks; it must answer `/health` over HTTPS._

| Environment | Address                 | Deployed from           | Database                    | Purpose                 |
| ----------- | ----------------------- | ----------------------- | --------------------------- | ----------------------- |
| Local       | `http://localhost:3000` | Your working copy       | PostgreSQL in Docker        | Development             |
| Production  |                         | `main`, by the pipeline | Hosted PostgreSQL (name it) | The client and the gate |

## Configuration

_Every environment variable the application reads, matching `.env.example`: what it is for, whether it is a secret, and where it is set in each environment. Never write a real value here._

| Variable       | Purpose                       | Secret | Local  | Production       |
| -------------- | ----------------------------- | ------ | ------ | ---------------- |
| `DATABASE_URL` | PostgreSQL connection address | Yes    | `.env` | Host settings    |
| `AUTH_SECRET`  | Signs sessions                | Yes    | `.env` | Host settings    |
| `APP_BASE_URL` | The address users open        | No     | `.env` | Host settings    |
| `COMMIT_SHA`   | The commit `/health` reports  | No     | Unset  | Set by the build |

## Hosting

_The application host and the database host you chose, the free-tier limits that affect you (sleep after inactivity, storage, connections, monthly hours), the date you checked those terms, and your fallback if a host stops working. Match the PostgreSQL major version of your local and pipeline databases to the hosted one._

## Access

_Who can deploy and change settings in each environment, and how access would be handed over. Name accounts by role, never with passwords or tokens._

## Data and backups

_Where production data lives, whether the host backs it up, how you would restore it, and how test data is kept out of production._
