#!/usr/bin/env bash
# Creates the labels the issue templates use. Safe to run more than once: --force
# updates a label that already exists.
#
# Needs the GitHub CLI (https://cli.github.com/), signed in with `gh auth login`.
# Run it from inside your repository:      scripts/setup-labels.sh
# Or name the repository explicitly:       scripts/setup-labels.sh your-name/your-repo
# On Windows, run it from Git Bash.

set -euo pipefail

repo_args=()
if [[ $# -gt 0 ]]; then
  repo_args=(--repo "$1")
fi

create_label() {
  local name="$1" color="$2" description="$3"
  # The ${...+...} form keeps an empty array safe under `set -u` in older Bash versions.
  gh label create "$name" --color "$color" --description "$description" --force ${repo_args[@]+"${repo_args[@]}"}
}

create_label "story" "1D76DB" "A user story from the backlog, with a REQ ID and acceptance criteria"
create_label "defect" "D73A4A" "Behaviour that differs from the specification, with a severity"
create_label "change-request" "FBCA04" "A change the client asked for after the requirements were agreed"

echo "Labels story, defect and change-request are ready."
