from django.db import models
from assets.models import Target

class Scan(models.Model):
    class Status(models.TextChoices):
        QUEUED = "queued", "Queued"
        RUNNING = "running", "Running"
        COMPLETED = "completed", "Completed"
        FAILED = "failed", "Failed"
    class Profile(models.TextChoices):
        BASELINE = "baseline", "Baseline"
        ACTIVE = "active", "Active"
    target = models.ForeignKey(Target, on_delete=models.PROTECT, related_name="scans")
    scanners = models.JSONField(default=list)
    profile = models.CharField(max_length=16, choices=Profile.choices, default=Profile.BASELINE)
    authorized = models.BooleanField(default=False)
    active_confirmation = models.BooleanField(default=False)
    status = models.CharField(max_length=16, choices=Status.choices, default=Status.QUEUED)
    results = models.JSONField(default=dict, blank=True)
    error_summary = models.CharField(max_length=240, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    started_at = models.DateTimeField(null=True, blank=True)
    finished_at = models.DateTimeField(null=True, blank=True)
