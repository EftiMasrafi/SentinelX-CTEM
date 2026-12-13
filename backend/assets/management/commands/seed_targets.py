from django.core.management.base import BaseCommand
from assets.models import Target


SEEDED_TARGETS = (
    {"slug": "juice-shop", "name": "OWASP Juice Shop", "base_url": "http://juice-shop:3000/"},
    {"slug": "dvwa", "name": "Damn Vulnerable Web Application", "base_url": "http://dvwa:4280/"},
)


class Command(BaseCommand):
    help = "Seed the two fixed local vulnerable lab targets."

    def handle(self, *args, **options):
        for item in SEEDED_TARGETS:
            Target.objects.update_or_create(
                slug=item["slug"],
                defaults={**item, "kind": "intentionally-vulnerable-lab", "authorized_lab": True, "enabled": True},
            )
        self.stdout.write(self.style.SUCCESS("Seeded only Juice Shop and DVWA local lab targets."))
