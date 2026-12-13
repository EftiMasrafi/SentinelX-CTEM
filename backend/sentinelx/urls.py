
from django.http import JsonResponse
from django.urls import include, path

from . import views


urlpatterns = [
    path(
        "health/",
        lambda request: JsonResponse({
            "status": "ok",
            "service": "sentinelx-api",
        }),
    ),
    path("api/csrf/", views.csrf_token_view, name="api-csrf"),
    path("api/auth/login/", views.auth_login_view, name="api-auth-login"),
    path("api/auth/logout/", views.auth_logout_view, name="api-auth-logout"),
    path("api/auth/me/", views.auth_me_view, name="api-auth-me"),
    path("api/targets/", views.targets_view, name="api-targets"),
    path("api/scans/", views.scans_view, name="api-scans"),
    path(
        "api/scans/<int:scan_id>/",
        views.scan_detail_view,
        name="api-scan-detail",
    ),
    path("api/findings/", views.findings_view, name="api-findings"),
    path("api/findings/<int:finding_id>/status/", views.finding_review_view, name="api-finding-review"),
    path("api/reports/", include("reports.urls")),
]


