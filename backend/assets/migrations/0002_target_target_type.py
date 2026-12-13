from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("assets", "0001_initial"),
    ]

    operations = [
        migrations.AddField(
            model_name="target",
            name="target_type",
            field=models.CharField(
                choices=[
                    ("lab", "Local Lab"),
                    ("live", "Live Website"),
                ],
                default="lab",
                max_length=16,
            ),
        ),
    ]
