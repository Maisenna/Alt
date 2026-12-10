import os

# The bundled demo site uses "change-me" sensor tokens on purpose. Tests that check the refusal
# pass allow_insecure=False explicitly.
os.environ.setdefault("DD_ALLOW_INSECURE_DEMO", "1")
for k in ("DD_CLOUD_URL", "DD_SITE_KEY"):
    os.environ.pop(k, None)
