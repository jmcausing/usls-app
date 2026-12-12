"""Create/update the USLS Connect demo on Sevalla, in its own project. No database: the demo keeps data in each browser.

Idempotent: resource IDs are saved in .env (gitignored) and reused. Reads SEVALLA_API_KEY from .env. Secrets are never printed.

  python3 tools/sevalla_deploy.py          # create what's missing, configure, deploy, wait
  python3 tools/sevalla_deploy.py status   # app, deployments, URL
"""
import json
import sys
import time
import urllib.error
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
ENV_PATH = ROOT / ".env"
API = "https://api.sevalla.com/v3"
PROJECT_NAME = "USLS Connect"
CLUSTER_ID = "be742235-da2c-4033-8417-e31d4ea0fba7"   # Singapore, closest to PH (same as other Causing Designs apps)
REPO = "https://github.com/jmcausing/usls-app"
APP_NAME = "usls-connect-demo"
WEB_SIZE = "9ebe3dab-3539-4bf2-8511-9afabcfaaf2a"     # h1 hobby: plenty for a static demo
PORT = 8080


def read_env():
    env = {}
    if ENV_PATH.exists():
        for line in ENV_PATH.read_text().splitlines():
            if "=" in line and not line.lstrip().startswith("#"):
                k, v = line.split("=", 1)
                env[k.strip()] = v.strip().strip('"')
    return env


def save_env(**updates):
    lines = ENV_PATH.read_text().splitlines() if ENV_PATH.exists() else []
    for key, value in updates.items():
        entry = f"{key}={value}"
        for i, line in enumerate(lines):
            if line.startswith(f"{key}="):
                lines[i] = entry
                break
        else:
            lines.append(entry)
    ENV_PATH.write_text("\n".join(lines) + "\n")
    ENV_PATH.chmod(0o600)


def api(method, path, body=None, ok404=False):
    req = urllib.request.Request(
        API + path, method=method,
        data=json.dumps(body).encode() if body is not None else None,
        headers={"Authorization": f"Bearer {read_env()['SEVALLA_API_KEY']}",
                 **({"Content-Type": "application/json"} if body is not None else {}),
                 "User-Agent": "usls-deploy/1.0"})
    try:
        with urllib.request.urlopen(req, timeout=60) as r:
            raw = r.read()
            return json.loads(raw) if raw else {}
    except urllib.error.HTTPError as e:
        if ok404 and e.code == 404:
            return None
        raise SystemExit(f"{method} {path} -> {e.code}: {e.read().decode()[:600]}")


def data(resp):
    return resp.get("data", resp) if isinstance(resp, dict) else resp


def ensure_project():
    env = read_env()
    if env.get("SEVALLA_PROJECT_ID"):
        return env["SEVALLA_PROJECT_ID"]
    existing = next((p for p in data(api("GET", "/projects")) if p.get("display_name") == PROJECT_NAME), None)
    pid = existing["id"] if existing else data(api("POST", "/projects", {"display_name": PROJECT_NAME}))["id"]
    save_env(SEVALLA_PROJECT_ID=pid)
    print(f"project: {PROJECT_NAME} ({pid})")
    return pid


def ensure_app(project_id):
    env = read_env()
    if env.get("SEVALLA_APP_ID"):
        return env["SEVALLA_APP_ID"]
    app = data(api("POST", "/applications", {
        "display_name": APP_NAME, "cluster_id": CLUSTER_ID, "source": "privateGit", "git_type": "github",
        "repo_url": REPO, "default_branch": "main", "project_id": project_id}))
    save_env(SEVALLA_APP_ID=app["id"])
    print(f"app created: {app['id']}")
    return app["id"]


def configure(app_id):
    api("PATCH", f"/applications/{app_id}", {
        "build_type": "dockerfile", "docker_context": ".", "dockerfile_path": "Dockerfile", "auto_deploy": True})
    procs = data(api("GET", f"/applications/{app_id}/processes"))
    web = next(p for p in procs if p["type"] == "web")
    api("PATCH", f"/applications/{app_id}/processes/{web['id']}", {"port": PORT, "resource_type_id": WEB_SIZE})
    existing = {x["key"]: x for x in data(api("GET", f"/applications/{app_id}/env-vars")) or []}
    for key, value in {"NODE_ENV": "production", "PORT": str(PORT), "TZ": "Asia/Manila"}.items():
        body = {"key": key, "value": value, "is_runtime": True, "is_buildtime": False, "is_secret": False}
        if key in existing:
            api("PUT", f"/applications/{app_id}/env-vars/{existing[key]['id']}", body)
        else:
            api("POST", f"/applications/{app_id}/env-vars", body)


def app_url(app_id):
    domains = data(api("GET", f"/applications/{app_id}/domains"))
    host = next(d.get("name") or d.get("domain") for d in domains)
    return f"https://{host}"


def deploy(app_id):
    d = api("POST", f"/applications/{app_id}/deployments", {"branch": "main"})
    dep_id = d.get("id") or data(d).get("id")
    print(f"deploying {dep_id}")
    for _ in range(90):
        time.sleep(20)
        status = data(api("GET", f"/applications/{app_id}/deployments/{dep_id}")).get("status")
        print(f"  {time.strftime('%H:%M:%S')} {status}", flush=True)
        if status not in ("waiting", "inProgress", "building", "deploying", "queued", None):
            if status not in ("success", "successful", "ready", "deploymentSuccess"):
                raise SystemExit(f"deploy ended: {status}")
            return
    raise SystemExit("deploy still running after 30 minutes")


def status():
    app_id = read_env().get("SEVALLA_APP_ID")
    if not app_id:
        print("no app yet")
        return
    a = data(api("GET", f"/applications/{app_id}"))
    print(json.dumps({k: a.get(k) for k in ("display_name", "status", "build_type", "auto_deploy")}))
    for d in (data(api("GET", f"/applications/{app_id}/deployments")) or [])[:3]:
        print(d.get("created_at"), d.get("status"), (d.get("commit_sha") or "")[:7])
    print(app_url(app_id))


if __name__ == "__main__":
    if sys.argv[1:] == ["status"]:
        status()
        sys.exit()
    pid = ensure_project()
    app_id = ensure_app(pid)
    configure(app_id)
    deploy(app_id)
    print(f"online: {app_url(app_id)}")
