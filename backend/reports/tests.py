from django.test import TestCase, Client
from assets.models import Target
from findings.models import Finding


class ReportTests(TestCase):
    def setUp(self):
        target = Target.objects.create(slug="juice-shop", name="OWASP Juice Shop", base_url="http://juice-shop:3000/")
        Finding.objects.create(target=target, source="nmap", fingerprint="b" * 64, title="Open HTTP service", severity="Informational", evidence="Port 3000 open")
        self.client = Client()

    def test_csv_has_lab_disclosure_and_headers(self):
        response = self.client.get("/api/reports/findings.csv")
        self.assertEqual(response.status_code, 200)
        self.assertIn(b"local lab only", response.content.lower())
        self.assertIn(b"Finding ID", response.content)

    def test_pdf_is_generated(self):
        response = self.client.get("/api/reports/summary.pdf")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response["Content-Type"], "application/pdf")
        self.assertTrue(response.content.startswith(b"%PDF-"))
