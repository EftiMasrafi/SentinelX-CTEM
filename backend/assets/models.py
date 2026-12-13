from django.db import models


class Target(models.Model):
    class TargetType(models.TextChoices):
        LAB = "lab", "Local Lab"
        LIVE = "live", "Live Website"

    slug = models.SlugField(max_length=80, unique=True)
    name = models.CharField(max_length=160)
    base_url = models.URLField(max_length=500)
    kind = models.CharField(max_length=80, blank=True)
    target_type = models.CharField(
        max_length=16,
        choices=TargetType.choices,
        default=TargetType.LAB,
    )
    authorized_lab = models.BooleanField(default=False)
    enabled = models.BooleanField(default=False)
    authorization_confirmed = models.BooleanField(default=False)
    authorization_note = models.CharField(max_length=500, blank=True)
    authorization_confirmed_at = models.DateTimeField(null=True, blank=True)

    def __str__(self):
        return self.name

