"""Supabase public config for the website forms.
Reads config/supabase.json; SUPABASE_URL / SUPABASE_PUBLISHABLE_KEY environment variables override it.
Refuses secret keys so they can never end up in the public site."""
import json, os, pathlib
ROOT = pathlib.Path(__file__).resolve().parent.parent

def load():
    p = ROOT / "config/supabase.json"
    c = json.loads(p.read_text()) if p.exists() else {}
    url = os.environ.get("SUPABASE_URL", c.get("url", "")).strip().rstrip("/")
    key = os.environ.get("SUPABASE_PUBLISHABLE_KEY", c.get("publishable_key", "")).strip()
    if key.startswith("sb_secret_"):
        raise SystemExit("config/supabase.json holds a SECRET key. Use the publishable key (sb_publishable_...) instead.")
    if key.startswith("eyJ"):
        import base64
        try:
            claims = json.loads(base64.urlsafe_b64decode(key.split(".")[1] + "=="))
        except Exception:
            claims = {}
        if claims.get("role") not in (None, "anon"):
            raise SystemExit("config/supabase.json holds a non-anon key (role=%s). Use the publishable / anon key." % claims.get("role"))
    if url and not url.startswith("https://") and not (os.environ.get("FV_SB_ALLOW_LOCAL") and url.startswith("http://localhost")):
        raise SystemExit("Supabase url must start with https://")
    return {"url": url, "key": key} if url and key else {}

def script_tag():
    return "<script>window.FV_SB=" + json.dumps(load()) + ";</script>"
