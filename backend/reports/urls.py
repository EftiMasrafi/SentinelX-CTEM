from django.urls import path
from . import views
urlpatterns = [path("findings.csv", views.findings_csv), path("summary.pdf", views.summary_pdf)]
