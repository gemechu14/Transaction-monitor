#!/usr/bin/env bash
# Builds the frontend on this machine and deploys it to the test server over SSH. The server
# needs only Node.js: nothing is installed or built there, and it needs no internet or GitHub
# access. Run from Git Bash in the project root.
#
#   scripts/deploy-test.sh deploy   [-y] [--skip-install]
#       build DEPLOY_REF and make it the live site
#   scripts/deploy-test.sh rollback [-y]
#       switch back to the release before the current one
#   scripts/deploy-test.sh status
#       show the live release, the app's state, what is on its port and kept releases
#
# How it runs on the server: each build is unpacked to DEPLOY_APP_DIR/releases/<time>, and
# DEPLOY_APP_DIR/current links to the live one. The app runs under pm2, or a systemd service when
# pm2 isn't installed, on DEPLOY_PORT. If a new release doesn't answer, the previous one is put back.
# Deploy the backend first (its own scripts/deploy-test.sh): the frontend sends every /api call to it.
#
# The site's settings are built into it, so they come from this machine: every PROD_* line in .env
# is used without the prefix, e.g.
#
#   PROD_AUTH_BACKEND_URL=http://10.12.53.67:4400     where the backend answers      (required)
#   PROD_NEXT_PUBLIC_API_BASE_URL=...                  the WSO2 gateway, as on the server today
#
# Your other .env lines (the ones for local development) are never used in the build. Put no secrets
# here: the site is sent to every browser, and NEXT_PUBLIC_* values can be read by anyone using it.
#
# Deploy settings come from DEPLOY_* lines in .env (only those lines are read; the file is never run):
#
# Several servers: name each one and prefix its own lines with the name, e.g. OLD_DEPLOY_SERVER=...
# and NEW_DEPLOY_PORT=... (and OLD_PROD_AUTH_BACKEND_URL=... for the build). A plain DEPLOY_* line is
# used when the server has none of its own. DEPLOY_TARGET=new picks the server when none is given;
# --target old (or -t old) on any command picks it for that run.
#
#   DEPLOY_TARGET=                        the server to use when --target isn't given
#
#   DEPLOY_SERVER=youruser@10.12.53.67   SSH login                                       (required)
#   DEPLOY_SSH_PORT=22
#   DEPLOY_SSH_KEY=                       private key path; leave empty to use the password
#   DEPLOY_SSH_PASSWORD=                  SSH password (used when no key is set)
#   DEPLOY_SUDO_PASSWORD=                 only for the systemd setup; leave empty to be prompted
#   DEPLOY_REF=main                       branch or commit to deploy
#   DEPLOY_APP_DIR=integration-hub/frontend  on the server; relative paths are from the SSH user's home
#   DEPLOY_NAME=hub-frontend              the app's name in pm2 / systemd
#   DEPLOY_PORT=3002                      port the site listens on
#   DEPLOY_RUNNER=auto                    auto (pm2 if installed, else systemd), pm2, systemd or docker
#                                         docker: for a server without Node.js or internet. The site runs in
#                                         DEPLOY_NODE_IMAGE (built on this machine and uploaded once), on
#                                         127.0.0.1 only, behind the server's nginx.
#   DEPLOY_NODE=                         the server's Node.js binary when the default `node` is too old,
#                                         e.g. /home/you/.nvm/versions/node/v22.23.2/bin/node (nvm isn't
#                                         loaded over SSH); used for the check and to run the app
#   DEPLOY_NODE_IMAGE=tm-node:22          docker: the image the site runs in
#   DEPLOY_OLD_CONTAINER=                 docker: a container holding the port before these scripts (e.g.
#                                         hub-web). It is stopped, and only it, when the port is taken.
#   DEPLOY_KEEP_RELEASES=5                releases kept for rollback
#   DEPLOY_REMOTE_TMP=/tmp                upload directory on the server
#   DEPLOY_OLD_DIR=                       folder of the site as it was set up before these scripts, e.g.
#                                         /data/wso2D/Transaction Monitoring. When that old site holds the
#                                         port, it is stopped; only a process running from this folder is.
set -euo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")/.."
ENV_FILE="${ENV_FILE:-.env}"
REPO_DIR="$(pwd)"
# A separate checkout used only for building, so your working folder (its .env, uncommitted
# changes and running dev server) never ends up in a production build.
BUILD_DIR="${BUILD_DIR:-$HOME/.hub-deploy/frontend}"

log()  { printf '\n\033[1;34m==> %s\033[0m\n' "$*"; }
ok()   { printf '    \033[32mOK\033[0m %s\n' "$*"; }
warn() { printf '    \033[33mWARN\033[0m %s\n' "$*"; }
die()  { printf '\n\033[1;31mERROR: %s\033[0m\n' "$*" >&2; exit 1; }

# Last KEY=value line in a file (later lines win), quotes and CR stripped.
value_in() {
    [[ -f "$2" ]] || return 0
    { grep -E "^[[:space:]]*$1=" "$2" || true; } | tail -n 1 | cut -d= -f2- \
        | sed -e 's/\r$//' -e 's/^[[:space:]]*//' -e 's/[[:space:]]*$//' -e 's/^["'\'']//' -e 's/["'\'']$//'
}
# A setting for the chosen server: <TARGET>_<KEY> when that line exists, else <KEY>.
env_get() {
    if [[ -n "${TARGET:-}" ]] && grep -qE "^[[:space:]]*${TARGET}_$1=" "$ENV_FILE" 2>/dev/null; then
        value_in "${TARGET}_$1" "$ENV_FILE"
    else
        value_in "$1" "$ENV_FILE"
    fi
}

confirm() {
    [[ "$ASSUME_YES" == "1" ]] && return 0
    local answer
    read -r -p "    $1 [y/N] " answer
    [[ "$answer" =~ ^[Yy]$ ]] || die "Cancelled"
}

load_settings() {
    [[ -f "$ENV_FILE" ]] || die "$ENV_FILE not found"
    # --target wins, then DEPLOY_TARGET; names are case-insensitive (old = OLD).
    TARGET="${TARGET:-$(value_in DEPLOY_TARGET "$ENV_FILE")}"
    TARGET="$(printf '%s' "$TARGET" | tr '[:lower:]' '[:upper:]')"
    [[ -z "$TARGET" || "$TARGET" =~ ^[A-Z][A-Z0-9]*$ ]] || die "The target name must be letters and digits, e.g. old or new"
    if [[ -n "$TARGET" ]] && ! grep -qE "^[[:space:]]*${TARGET}_DEPLOY_" "$ENV_FILE"; then
        die "No ${TARGET}_DEPLOY_* lines in $ENV_FILE for target '${TARGET,,}'"
    fi
    [[ -f "$ENV_FILE" ]] || die "$ENV_FILE not found (run from the project root)"
    SERVER="$(env_get DEPLOY_SERVER)"
    SSH_PORT="$(env_get DEPLOY_SSH_PORT)";               SSH_PORT="${SSH_PORT:-22}"
    SSH_KEY="$(env_get DEPLOY_SSH_KEY)"
    SSH_PASSWORD="$(env_get DEPLOY_SSH_PASSWORD)"
    SUDO_PASSWORD="$(env_get DEPLOY_SUDO_PASSWORD)"
    REF="$(env_get DEPLOY_REF)";                         REF="${REF:-main}"
    APP_DIR="$(env_get DEPLOY_APP_DIR)";                 APP_DIR="${APP_DIR:-integration-hub/frontend}"
    NAME="$(env_get DEPLOY_NAME)";                       NAME="${NAME:-hub-frontend}"
    PORT="$(env_get DEPLOY_PORT)";                       PORT="${PORT:-3002}"
    RUNNER="$(env_get DEPLOY_RUNNER)";                   RUNNER="${RUNNER:-auto}"
    KEEP_RELEASES="$(env_get DEPLOY_KEEP_RELEASES)";     KEEP_RELEASES="${KEEP_RELEASES:-5}"
    REMOTE_TMP="$(env_get DEPLOY_REMOTE_TMP)";           REMOTE_TMP="${REMOTE_TMP:-/tmp}"
    OLD_DIR="$(env_get DEPLOY_OLD_DIR)";                 OLD_DIR="${OLD_DIR%/}"
    NODE_BIN="$(env_get DEPLOY_NODE)"
    IMAGE="$(env_get DEPLOY_NODE_IMAGE)";                IMAGE="${IMAGE:-tm-node:22}"
    OLD_CONTAINER="$(env_get DEPLOY_OLD_CONTAINER)"
    HEALTH_URL="http://127.0.0.1:$PORT/login"

    [[ -n "$SERVER" ]] || die "Set ${TARGET:+${TARGET}_}DEPLOY_SERVER=youruser@server-ip in $ENV_FILE"
    printf '    target: \033[1m%s\033[0m  %s, port %s\n' "${TARGET:-default}" "$SERVER" "$PORT"
    [[ "$KEEP_RELEASES" =~ ^[1-9][0-9]*$ ]] || die "DEPLOY_KEEP_RELEASES must be a number >= 1"
    [[ "$PORT" =~ ^[0-9]+$ ]] || die "DEPLOY_PORT must be a number"
    [[ "$RUNNER" =~ ^(auto|pm2|systemd|docker)$ ]] || die "DEPLOY_RUNNER must be auto, pm2, systemd or docker"
    [[ "$RUNNER" != "docker" || -n "$SUDO_PASSWORD" ]] || die "DEPLOY_RUNNER=docker needs DEPLOY_SUDO_PASSWORD: docker runs through sudo where no one can type it"
    [[ -n "$(env_get PROD_AUTH_BACKEND_URL)" ]] || die "Set PROD_AUTH_BACKEND_URL=http://<server>:<backend port> in $ENV_FILE"

    SSH_OPTS=(-p "$SSH_PORT" -o StrictHostKeyChecking=accept-new -o ConnectTimeout=15)
    SCP_OPTS=(-P "$SSH_PORT" -o StrictHostKeyChecking=accept-new -o ConnectTimeout=15)
    if [[ -n "$SSH_KEY" ]]; then
        [[ -f "$SSH_KEY" ]] || die "DEPLOY_SSH_KEY not found: $SSH_KEY"
        SSH_OPTS+=(-i "$SSH_KEY" -o IdentitiesOnly=yes)
        SCP_OPTS+=(-i "$SSH_KEY" -o IdentitiesOnly=yes)
    elif [[ -n "$SSH_PASSWORD" ]]; then
        # Feed the password to ssh/scp through SSH_ASKPASS (OpenSSH 8.4+, as shipped with Git for Windows)
        ASKPASS="$WORK/askpass.sh"
        printf '#!/usr/bin/env bash\nprintf "%%s\\n" "$DEPLOY_SSH_PASSWORD"\n' > "$ASKPASS"
        chmod 700 "$ASKPASS"
        export DEPLOY_SSH_PASSWORD="$SSH_PASSWORD" SSH_ASKPASS="$ASKPASS" SSH_ASKPASS_REQUIRE=force
        export DISPLAY="${DISPLAY:-:0}"
    fi
}

# ---------------------------------------------------------------------------------------------
# The part that runs on the server, as the SSH user. Written into the bundle, never run here.
# ---------------------------------------------------------------------------------------------
write_remote_script() {
    cat > "$1" <<'REMOTE'
#!/usr/bin/env bash
set -euo pipefail
: "${APP_DIR:?}" "${NAME:?}" "${PORT:?}" "${RUNNER:?}" "${KEEP_RELEASES:?}" "${HEALTH_URL:?}" "${TS:?}"
OLD_DIR="${OLD_DIR:-}" IMAGE="${IMAGE:-}" OLD_CONTAINER="${OLD_CONTAINER:-}"
BUNDLE_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
# DEPLOY_NODE: put that Node first, so the version check, pm2 and the systemd service all use it.
if [[ -n "${NODE_BIN:-}" ]]; then
    [[ -x "$NODE_BIN" ]] || { printf '\n\033[1;31mERROR: DEPLOY_NODE not found on the server: %s\033[0m\n' "$NODE_BIN" >&2; exit 1; }
    export PATH="$(dirname "$NODE_BIN"):$PATH"
fi
cd "$HOME"
APP_DIR="$(mkdir -p "$APP_DIR" && cd "$APP_DIR" && pwd)"
RELEASES="$APP_DIR/releases"
NEW_RELEASE=""

log()  { printf '\n\033[1;34m==> %s\033[0m\n' "$*"; }
ok()   { printf '    \033[32mOK\033[0m %s\n' "$*"; }
warn() { printf '    \033[33mWARN\033[0m %s\n' "$*"; }
die()  { printf '\n\033[1;31mERROR: %s\033[0m\n' "$*" >&2; exit 1; }

# On any abort, drop the half-installed release unless it is the live one.
cleanup_failed_release() {
    local rc=$?
    if (( rc != 0 )) && [[ -n "$NEW_RELEASE" && "$(current_release)" != "$NEW_RELEASE" ]]; then
        rm -rf "${RELEASES:?}/$NEW_RELEASE"
    fi
}
trap cleanup_failed_release EXIT

current_release() {
    local target
    target="$(readlink "$APP_DIR/current" 2>/dev/null || true)"
    [[ -n "$target" ]] && basename "$target" || true
}

# Atomically repoint APP_DIR/current at releases/<name>.
point_to() {
    ln -sfn "releases/$1" "$APP_DIR/current.tmp"
    mv -Tf "$APP_DIR/current.tmp" "$APP_DIR/current"
}

# Runs a command as root, with the sudo password from the first line of stdin when given.
as_root() {
    if sudo -n true 2>/dev/null; then sudo "$@"
    elif [[ -n "${SUDO_PW:-}" ]]; then printf '%s\n' "$SUDO_PW" | sudo -S -p '' "$@"
    else sudo "$@"
    fi
}

runner() {
    if [[ "$RUNNER" == "auto" ]]; then
        command -v pm2 >/dev/null && echo pm2 || echo systemd
    else
        echo "$RUNNER"
    fi
}

port_in_use() { (exec 3<>"/dev/tcp/127.0.0.1/$PORT") 2>/dev/null; }

# The container named in DEPLOY_OLD_CONTAINER, if it is running: stopped and kept (not removed), with
# its restart policy turned off so it stays down. Nothing else is stopped.
stop_old_container() {
    [[ -n "$OLD_CONTAINER" ]] || return 1
    [[ -n "$(as_root docker ps -q --filter "name=^/${OLD_CONTAINER}\$" 2>/dev/null)" ]] || return 1
    log "stopping the old container $OLD_CONTAINER (kept, so it can be started again)"
    as_root docker update --restart=no "$OLD_CONTAINER" >/dev/null
    as_root docker stop "$OLD_CONTAINER" >/dev/null
}

# The app as it was set up before these scripts (DEPLOY_OLD_DIR), if it is what holds the port:
# stops it and the launchers waiting on it (sh -c "next start", npm start), and nothing else.
# Returns 1 when the port is held by anything that isn't running from that folder.
stop_old_app() {
    [[ -n "$OLD_DIR" ]] || return 1
    local pid cwd parent cmd pids
    pid="$(as_root ss -ltnpH "sport = :$PORT" 2>/dev/null | grep -o 'pid=[0-9]*' | head -n 1 | cut -d= -f2 || true)"
    [[ -n "$pid" ]] || return 1
    cwd="$(as_root readlink "/proc/$pid/cwd" 2>/dev/null || true)"
    [[ "$cwd" == "$OLD_DIR" ]] || return 1
    pids=("$pid"); parent="$pid"
    for _ in 1 2; do
        parent="$(ps -o ppid= -p "$parent" 2>/dev/null | tr -d ' ' || true)"
        [[ -n "$parent" && "$parent" != "1" ]] || break
        cmd="$(ps -o args= -p "$parent" 2>/dev/null || true)"
        [[ "$cmd" == *"next start"* || "$cmd" == *npm*start* ]] || break
        pids+=("$parent")
    done
    log "stopping the old app on port $PORT (from $OLD_DIR): ${pids[*]}"
    as_root kill "${pids[@]}"
}

# Stops our app, then makes sure nothing else holds the port (e.g. the app as it was set up before
# these scripts): two apps can't share it, and we won't stop something we didn't start.
stop_app() {
    case "$(runner)" in
        pm2) pm2 describe "$NAME" >/dev/null 2>&1 && pm2 delete "$NAME" >/dev/null || true ;;
        systemd) as_root systemctl stop "$NAME" 2>/dev/null || true ;;
        docker) as_root docker rm -f "$NAME" >/dev/null 2>&1 || true ;;
    esac
    local i
    for i in 1 2 3 4 5 6 7 8 9 10; do port_in_use || return 0; sleep 1; done
    if stop_old_container || stop_old_app; then
        for i in 1 2 3 4 5 6 7 8 9 10; do port_in_use || { ok "old site stopped"; return 0; }; sleep 1; done
    fi
    warn "port $PORT is still taken by something these scripts didn't start:"
    (ss -ltnp 2>/dev/null || netstat -ltnp 2>/dev/null) | grep ":$PORT " | sed 's/^/      /' || true
    die "Stop the old app on port $PORT (see 'pm2 list', 'systemctl', 'docker ps'), then deploy again"
}

start_app() {
    local dir="$RELEASES/$1"
    case "$(runner)" in
        pm2)
            (cd "$dir" && PORT="$PORT" HOSTNAME=0.0.0.0 NODE_ENV=production \
                pm2 start server.js --name "$NAME" --cwd "$dir" --time >/dev/null)
            pm2 save >/dev/null
            ;;
        systemd)
            # The service runs from APP_DIR/current, so a restart picks up the new release.
            local unit; unit="$(mktemp)"
            cat > "$unit" <<UNIT
[Unit]
Description=Integration Hub frontend ($NAME)
After=network.target

[Service]
User=$(id -un)
WorkingDirectory=$APP_DIR/current
Environment=NODE_ENV=production PORT=$PORT HOSTNAME=0.0.0.0
ExecStart=$(command -v node) server.js
Restart=always
RestartSec=5

[Install]
WantedBy=multi-user.target
UNIT
            as_root install -m 644 "$unit" "/etc/systemd/system/$NAME.service"
            rm -f "$unit"
            as_root systemctl daemon-reload
            as_root systemctl enable --now "$NAME" >/dev/null 2>&1
            as_root systemctl restart "$NAME"
            ;;
        docker)
            # Stock image, release mounted in at the same path.
            as_root docker run -d --name "$NAME" --restart unless-stopped --network host \
                -v "$APP_DIR:$APP_DIR" -w "$dir" \
                -e NODE_ENV=production -e PORT="$PORT" -e HOSTNAME=127.0.0.1 \
                "$IMAGE" node server.js >/dev/null
            ;;
    esac
}

# Healthy = the sign-in page answers on its port.
healthy() {
    local code i
    for i in $(seq 1 20); do
        code="$(curl -s -o /dev/null -w '%{http_code}' --max-time 5 "$HEALTH_URL" 2>/dev/null || true)"
        if [[ "$code" =~ ^[23] ]]; then ok "$HEALTH_URL -> $code"; backend_reachable; return; fi
        sleep 3
    done
    warn "$HEALTH_URL -> ${code:-no answer}"
    return 1
}

# The site passes every /api call to the backend, so its /api/health must answer through it.
backend_reachable() {
    local base="${HEALTH_URL%/login}" code
    code="$(curl -s -o /dev/null -w '%{http_code}' --max-time 10 "$base/api/health" 2>/dev/null || true)"
    if [[ "$code" == "200" ]]; then ok "backend through the site: /api/health -> 200"; return 0; fi
    # A backend from before /api/health: its sign-in check still answers.
    if [[ "$code" == "404" ]]; then
        code="$(curl -s -o /dev/null -w '%{http_code}' --max-time 10 "$base/api/auth/me" 2>/dev/null || true)"
        if [[ "$code" == "401" ]]; then ok "backend through the site: /api/auth/me -> 401"; return 0; fi
    fi
    warn "the site is up but can't reach the backend (/api/health -> ${code:-no answer}): deploy the backend first, or check PROD_AUTH_BACKEND_URL"
    return 1
}

# Makes releases/<name> live; puts the previous one back if it doesn't come up.
activate() {
    local name="$1" previous
    previous="$(current_release)"
    stop_app
    point_to "$name"
    start_app "$name"
    if healthy; then return 0; fi
    warn "the logs say:"
    case "$(runner)" in
        pm2) pm2 logs "$NAME" --lines 30 --nostream 2>/dev/null | sed 's/^/      /' || true ;;
        systemd) as_root journalctl -u "$NAME" -n 30 --no-pager 2>/dev/null | sed 's/^/      /' || true ;;
        docker) as_root docker logs --tail 30 "$NAME" 2>&1 | sed 's/^/      /' || true ;;
    esac
    if [[ -n "$previous" && "$previous" != "$name" && -d "$RELEASES/$previous" ]]; then
        warn "switching back to $previous"
        stop_app; point_to "$previous"; start_app "$previous"
    fi
    die "Release $name did not come up${previous:+; $previous is live again}"
}

prune_releases() {
    local current keep=0 name
    current="$(current_release)"
    for name in $(ls -1 "$RELEASES" | sort -r); do
        keep=$((keep + 1))
        if (( keep > KEEP_RELEASES )) && [[ "$name" != "$current" ]]; then rm -rf "${RELEASES:?}/$name"; fi
    done
}

status() {
    log "live release"
    printf '    %s\n' "$(current_release || true)"
    [[ -f "$APP_DIR/RELEASE" ]] && sed 's/^/    /' "$APP_DIR/RELEASE"
    log "app $NAME ($(runner))"
    case "$(runner)" in
        pm2) pm2 describe "$NAME" 2>/dev/null | grep -E '^\s*│ (status|uptime|restarts) ' | sed 's/^/    /' || echo "    not started" ;;
        systemd) systemctl is-active "$NAME" 2>/dev/null | sed 's/^/    /' || true ;;
        docker) as_root docker ps -a --filter "name=^/${NAME}\$" --format '{{.Status}}' 2>/dev/null | sed 's/^/    /' || true ;;
    esac
    printf '    %s -> %s\n' "$HEALTH_URL" "$(curl -s -o /dev/null -w '%{http_code}' --max-time 5 "$HEALTH_URL" 2>/dev/null || echo 'no answer')"
    log "listening on port $PORT"
    (ss -ltnp 2>/dev/null || netstat -ltnp 2>/dev/null) | grep ":$PORT " | sed 's/^/    /' || echo "    nothing"
    log "server"
    printf '    node %s, pm2 %s\n' "$(node -v 2>/dev/null || echo missing)" "$(pm2 -v 2>/dev/null || echo missing)"
    log "releases kept ($RELEASES)"
    ls -1 "$RELEASES" 2>/dev/null | sort -r | sed 's/^/    /' || echo "    (none)"
}

# Node.js 20.9 or later, as Next.js 16 needs.
check_node() {
    if [[ "$(runner)" == "docker" ]]; then
        as_root docker image inspect "$IMAGE" >/dev/null 2>&1 || die "The image $IMAGE is not on the server"
        return 0
    fi
    command -v node >/dev/null || die "Node.js is not installed on the server (needs 20.9 or later)"
    local v major minor
    v="$(node -p 'process.versions.node')"
    major="${v%%.*}"; minor="${v#*.}"; minor="${minor%%.*}"
    (( major > 20 || (major == 20 && minor >= 9) )) || die "Node.js 20.9 or later is needed; the server has $v"
}

SUDO_PW=""
[[ "${SUDO_PW_ON_STDIN:-0}" == "1" ]] && IFS= read -r SUDO_PW || true
mkdir -p "$RELEASES"

# One deploy, rollback or restart at a time: two at once would fight over the app and its current
# link. The lock goes when this script ends, however it ends.
case "${1:-status}" in
    deploy|rollback|restart)
        if command -v flock >/dev/null; then
            exec 9>"$APP_DIR/.deploy.lock"
            flock -n 9 || die "Another deploy or rollback is running on this server; try again when it has finished"
        else
            warn "flock is not installed, so a second deploy at the same time is not stopped"
        fi
        ;;
esac

case "${1:-status}" in
    deploy)
        check_node
        [[ ! -e "$RELEASES/$TS" ]] || die "Release $TS already exists"
        log "unpacking release $TS"
        NEW_RELEASE="$TS"
        mkdir -p "$RELEASES/$TS"
        tar -xzf "$BUNDLE_DIR/app.tar.gz" -C "$RELEASES/$TS"
        [[ -f "$RELEASES/$TS/server.js" ]] || die "Bundle has no server.js"
        log "activating $TS"
        activate "$TS"
        { cat "$BUNDLE_DIR/VERSION"; echo "release=$TS"; echo "installed_at=$(date -Is)"; } > "$APP_DIR/RELEASE"
        prune_releases
        ok "release $TS is live"
        status
        ;;
    rollback)
        cur="$(current_release)"
        [[ -n "$cur" ]] || die "No release is live yet"
        prev="$(ls -1 "$RELEASES" | sort | awk -v c="$cur" '$0 < c' | tail -n 1)"
        [[ -n "$prev" ]] || die "No release older than $cur to roll back to"
        log "rolling back $cur -> $prev"
        activate "$prev"
        { echo "rolled_back_from=$cur"; echo "release=$prev"; echo "installed_at=$(date -Is)"; } > "$APP_DIR/RELEASE"
        ok "rollback finished"
        status
        ;;
    restart)
        cur="$(current_release)"
        [[ -n "$cur" ]] || die "No release is live yet"
        stop_app; start_app "$cur"; healthy || die "The app did not come back up"
        ;;
    has-image) as_root docker image inspect "$IMAGE" >/dev/null 2>&1 && echo yes || echo no ;;
    load-image) as_root docker load -i "$BUNDLE_DIR/node-image.tar.gz" | sed 's/^/    /' ;;
    status) status ;;
    *) die "Unknown command '$1'" ;;
esac
REMOTE
}

# ---------------------------------------------------------------------------------------------
# Talking to the server
# ---------------------------------------------------------------------------------------------

# Uploads the bundle in $WORK/bundle and runs remote.sh <cmd> on the server (2 SSH connections).
# Extra environment for remote.sh can be given as NAME=value arguments after the command.
run_on_server() {
    local cmd="$1"; shift
    local remote_dir="$REMOTE_TMP/hub-frontend-deploy-$TS"
    [[ -f "$WORK/bundle/remote.sh" ]] || { mkdir -p "$WORK/bundle"; write_remote_script "$WORK/bundle/remote.sh"; }
    # Only a deploy needs the app itself; everything else sends just the script.
    if [[ "$cmd" == "deploy" ]]; then
        tar -czf "$WORK/bundle.tar.gz" -C "$WORK/bundle" --exclude node-image.tar.gz .
    elif [[ "$cmd" == "load-image" ]]; then
        tar -czf "$WORK/bundle.tar.gz" -C "$WORK/bundle" remote.sh node-image.tar.gz
    else
        tar -czf "$WORK/bundle.tar.gz" -C "$WORK/bundle" remote.sh
    fi
    scp -q "${SCP_OPTS[@]}" "$WORK/bundle.tar.gz" "$SERVER:$remote_dir.tar.gz" \
        || die "Upload failed (check DEPLOY_SERVER, VPN/network and SSH credentials)"

    # A terminal only where sudo may ask for its password (the systemd setup), never when the
    # output is read by this script.
    local tty=()
    [[ "$cmd" =~ ^(deploy|rollback|restart)$ && -t 0 ]] && tty=(-t)
    local env_args remote extra=""
    env_args="$(printf 'APP_DIR=%q NAME=%q PORT=%q RUNNER=%q KEEP_RELEASES=%q HEALTH_URL=%q TS=%q OLD_DIR=%q IMAGE=%q OLD_CONTAINER=%q NODE_BIN=%q' \
        "$APP_DIR" "$NAME" "$PORT" "$RUNNER" "$KEEP_RELEASES" "$HEALTH_URL" "$TS" "$OLD_DIR" "$IMAGE" "$OLD_CONTAINER" "$NODE_BIN")"
    local kv; for kv in "$@"; do extra+=" $(printf '%q' "$kv")"; done
    remote="mkdir -p '$remote_dir' && tar -xzf '$remote_dir.tar.gz' -C '$remote_dir' && rm -f '$remote_dir.tar.gz'"
    if [[ -n "$SUDO_PASSWORD" ]]; then
        remote+=" && env $env_args SUDO_PW_ON_STDIN=1$extra bash '$remote_dir/remote.sh' $cmd"
        remote+="; rc=\$?; rm -rf '$remote_dir'; exit \$rc"
        printf '%s\n' "$SUDO_PASSWORD" | ssh "${SSH_OPTS[@]}" "$SERVER" "$remote"
    else
        remote+=" && env $env_args$extra bash '$remote_dir/remote.sh' $cmd"
        remote+="; rc=\$?; rm -rf '$remote_dir'; exit \$rc"
        ssh "${tty[@]+"${tty[@]}"}" "${SSH_OPTS[@]}" "$SERVER" "$remote"
    fi
}

# ---------------------------------------------------------------------------------------------
# Building
# ---------------------------------------------------------------------------------------------

# Puts the build checkout on DEPLOY_REF and installs packages when they changed.
prepare_build() {
    local skip_install="$1" commit

    log "checking $REF"
    git rev-parse -q --verify "$REF^{commit}" >/dev/null || die "No branch or commit '$REF' here"
    if git fetch -q origin 2>/dev/null; then
        local remote_head; remote_head="$(git rev-parse -q --verify "origin/$REF" || true)"
        if [[ -n "$remote_head" && "$remote_head" != "$(git rev-parse "$REF")" ]]; then
            warn "local $REF ($(git rev-parse --short "$REF")) differs from origin/$REF ($(git rev-parse --short "$remote_head"))"
            warn "to get the latest: git switch $REF && git merge --ff-only origin/$REF"
            confirm "Deploy the local $REF anyway?"
        else
            ok "$REF @ $(git rev-parse --short "$REF") matches origin/$REF"
        fi
    else
        warn "could not fetch origin - deploying local $REF @ $(git rev-parse --short "$REF")"
    fi
    commit="$(git rev-parse "$REF")"

    if [[ ! -e "$BUILD_DIR/.git" ]]; then
        log "making the build checkout ($BUILD_DIR)"
        mkdir -p "$(dirname "$BUILD_DIR")"
        git worktree prune
        git worktree add --detach "$BUILD_DIR" "$commit" >/dev/null
    fi
    git -C "$BUILD_DIR" checkout -q --detach --force "$commit"
    git -C "$BUILD_DIR" clean -qfdx -e node_modules
    ok "build checkout at $(git -C "$BUILD_DIR" log -1 --format='%h %s')"

    local lock_hash; lock_hash="$(git -C "$BUILD_DIR" rev-parse HEAD:package-lock.json)"
    if [[ "$skip_install" != "1" && ( ! -d "$BUILD_DIR/node_modules" || "$(cat "$BUILD_DIR/node_modules/.lock-hash" 2>/dev/null)" != "$lock_hash" ) ]]; then
        log "npm ci (packages changed)"
        (cd "$BUILD_DIR" && npm ci --no-audit --no-fund) || die "npm ci failed"
        echo "$lock_hash" > "$BUILD_DIR/node_modules/.lock-hash"
    else
        ok "packages unchanged"
    fi
}

build_bundle() {
    log "build settings (PROD_* lines in $ENV_FILE${TARGET:+, ${TARGET}_PROD_* first})"
    local key
    : > "$BUILD_DIR/.env.production.local"
    # PROD_* lines, and the target's own <TARGET>_PROD_* lines (env_get prefers those).
    for key in $( { grep -oE '^[[:space:]]*PROD_[A-Za-z0-9_]+' "$ENV_FILE"
                    [[ -n "$TARGET" ]] && grep -oE "^[[:space:]]*${TARGET}_PROD_[A-Za-z0-9_]+" "$ENV_FILE" | sed "s/${TARGET}_//"
                  } | tr -d ' ' | sort -u); do
        printf '%s=%s\n' "${key#PROD_}" "$(env_get "$key")" >> "$BUILD_DIR/.env.production.local"
        # Shown so you can check them before building; anything named like a secret is hidden.
        if [[ "$key" =~ (SECRET|PASSWORD|TOKEN|KEY) ]]; then
            printf '    %s=(hidden)\n' "${key#PROD_}"
        else
            printf '    %s=%s\n' "${key#PROD_}" "$(env_get "$key")"
        fi
    done
    confirm "Build with these values and deploy to $SERVER (port $PORT)?"

    log "npm run build"
    # .env.production.local (written above) is the only settings file in the build checkout.
    (cd "$BUILD_DIR" && rm -rf .next && NEXT_OUTPUT=standalone npm run build) || die "Build failed"
    [[ -f "$BUILD_DIR/.next/standalone/server.js" ]] || die "Build produced no .next/standalone/server.js"

    log "packing"
    local app="$WORK/app"
    cp -r "$BUILD_DIR/.next/standalone" "$app"
    mkdir -p "$app/.next"
    cp -r "$BUILD_DIR/.next/static" "$app/.next/static"
    [[ -d "$BUILD_DIR/public" ]] && cp -r "$BUILD_DIR/public" "$app/public"
    # The settings are built in; no .env file goes to the server.
    rm -f "$app"/.env*

    mkdir -p "$WORK/bundle"
    tar -czf "$WORK/bundle/app.tar.gz" -C "$app" .
    {
        echo "ref=$REF"
        echo "commit=$(git -C "$BUILD_DIR" rev-parse HEAD)"
        echo "commit_message=$(git -C "$BUILD_DIR" log -1 --format=%s)"
        echo "built_at=$(date -Iseconds)"
        echo "built_by=$(git config user.name || whoami)"
    } > "$WORK/bundle/VERSION"
    write_remote_script "$WORK/bundle/remote.sh"
    ok "bundle ready ($(du -h "$WORK/bundle/app.tar.gz" | cut -f1))"
}

# ---------------------------------------------------------------------------------------------
# Commands

# docker: builds DEPLOY_NODE_IMAGE here (Node.js plus the OpenSSL that Prisma needs) and uploads it,
# once: the server has no internet to pull it.
ensure_image() {
    [[ "$RUNNER" == "docker" ]] || return 0
    log "app image $IMAGE on the server"
    if [[ "$(run_on_server has-image | tail -n 1 | tr -d '\r')" == "yes" ]]; then ok "already there"; return 0; fi
    command -v docker >/dev/null || die "Docker is needed on this machine to build $IMAGE"
    docker build -q -t "$IMAGE" - <<'DOCKERFILE' >/dev/null || die "Building $IMAGE failed (is Docker Desktop running?)"
FROM node:22-bookworm-slim
RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates && rm -rf /var/lib/apt/lists/*
DOCKERFILE
    ok "built $IMAGE"
    mkdir -p "$WORK/bundle"
    docker save "$IMAGE" | gzip > "$WORK/bundle/node-image.tar.gz"
    ok "saved ($(du -h "$WORK/bundle/node-image.tar.gz" | cut -f1)), uploading"
    run_on_server load-image
    rm -f "$WORK/bundle/node-image.tar.gz"
    ok "$IMAGE is on the server"
}

# ---------------------------------------------------------------------------------------------

deploy() {
    local skip_install=0 a
    for a in "$@"; do
        case "$a" in
            --skip-install) skip_install=1 ;;
            *) die "Unknown option '$a'" ;;
        esac
    done

    prepare_build "$skip_install"
    build_bundle
    ensure_image

    log "deploying"
    run_on_server deploy
    log "deploy finished"
}

main() {
    local cmd="${1:-}"; shift || true
    ASSUME_YES=0
    local args=() a
    TARGET=""
    while (( $# )); do
        case "$1" in
            -y|--yes) ASSUME_YES=1 ;;
            -t|--target) [[ -n "${2:-}" ]] || die "--target needs a name, e.g. --target old"; TARGET="$2"; shift ;;
            --target=*) TARGET="${1#--target=}" ;;
            *) args+=("$1") ;;
        esac
        shift
    done

    case "$cmd" in
        deploy|rollback|status) ;;
        *)
            sed -n '2,11p' "${BASH_SOURCE[0]}" | sed 's/^# \{0,1\}//'
            [[ -z "$cmd" ]] && exit 0
            die "Unknown command '$cmd'"
            ;;
    esac

    # Time first, so releases still sort by age; the suffix keeps two runs apart.
    TS="$(date +%Y%m%d-%H%M%S)-$(printf '%04x%04x' "$RANDOM" "$RANDOM")"
    WORK="$(mktemp -d)"
    trap 'rm -rf "$WORK"' EXIT
    load_settings

    case "$cmd" in
        deploy) deploy "${args[@]+"${args[@]}"}" ;;
        rollback|status)
            (( ${#args[@]} == 0 )) || die "Unknown option '${args[0]}'"
            [[ "$cmd" == "rollback" ]] && confirm "Roll $SERVER back to the previous release?"
            run_on_server "$cmd"
            ;;
    esac
}

main "$@"
