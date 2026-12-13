from pathlib import Path
import os
import secrets

ROOT = Path(__file__).resolve().parents[1]
TEMPLATE = ROOT / ".env.example"
ENV_FILE = ROOT / ".env"


def main() -> None:
    if ENV_FILE.exists():
        raise SystemExit(".env already exists; refusing to overwrite local secrets.")

    content = TEMPLATE.read_text(encoding="utf-8")
    replacements = {
        "CHANGE_ME_generate_a_long_random_password": secrets.token_hex(32),
        "CHANGE_ME_generate_a_long_random_django_secret": secrets.token_urlsafe(48),
        "CHANGE_ME_generate_a_long_random_zap_api_key": secrets.token_hex(24),
    }
    for placeholder, value in replacements.items():
        if placeholder not in content:
            raise SystemExit(f"Missing expected placeholder in .env.example: {placeholder}")
        content = content.replace(placeholder, value, 1)

    descriptor = os.open(ENV_FILE, os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600)
    with os.fdopen(descriptor, "w", encoding="utf-8", newline="\n") as env_file:
        env_file.write(content)
    print("Created local .env with fresh random values. It is ignored by Git; do not share it.")


if __name__ == "__main__":
    main()
