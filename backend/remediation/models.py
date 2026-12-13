from django.db import models
from findings.models import Finding


class StatusEvent(models.Model):
    finding = models.ForeignKey(Finding, on_delete=models.CASCADE, related_name="status_events")
    from_status = models.CharField(max_length=16, blank=True)
    to_status = models.CharField(max_length=16)
    note = models.CharField(max_length=500, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["created_at", "pk"]

    def __str__(self):
        return f"{self.finding_id}: {self.from_status or 'new'} → {self.to_status}"

class FindingReviewEvent(models.Model):
    finding = models.ForeignKey(
        Finding,
        on_delete=models.CASCADE,
        related_name="review_events",
    )
    reviewer = models.ForeignKey(
        "auth.User",
        null=True,
        on_delete=models.SET_NULL,
    )
    action = models.CharField(max_length=32)
    note = models.CharField(max_length=500)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at", "-pk"]
