from django.db import models
from django.utils import timezone
from assets.models import Target

class Finding(models.Model):
    class Status(models.TextChoices):
        OPEN = "Open", "Open"
        IN_PROGRESS = "In Progress", "In Progress"
        FIXED = "Fixed", "Fixed"
        VERIFIED = "Verified", "Verified"
    target = models.ForeignKey(Target, on_delete=models.PROTECT, related_name="findings")
    source_scan = models.ForeignKey("scans.Scan", null=True, blank=True, on_delete=models.SET_NULL, related_name="findings")
    source = models.CharField(max_length=16)
    fingerprint = models.CharField(max_length=64, unique=True)
    title = models.CharField(max_length=240)
    category = models.CharField(max_length=120, blank=True)
    severity = models.CharField(max_length=24, default="Informational")
    cvss_score = models.FloatField(null=True, blank=True)
    cvss_source = models.CharField(max_length=160, blank=True)
    url = models.CharField(max_length=500, blank=True)
    recommendation = models.TextField(blank=True)
    evidence = models.TextField(blank=True)
    status = models.CharField(max_length=16, choices=Status.choices, default=Status.OPEN)
    is_false_positive = models.BooleanField(default=False)
    analyst_note = models.CharField(max_length=500, blank=True)
    first_seen_at = models.DateTimeField(auto_now_add=True)
    last_seen_at = models.DateTimeField(default=timezone.now)

    class Meta:
        ordering = ["-last_seen_at", "-pk"]
