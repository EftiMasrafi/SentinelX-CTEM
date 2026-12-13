import csv
from io import BytesIO, StringIO
from html import escape

from django.http import HttpResponse, HttpResponseBadRequest
from django.utils import timezone

from findings.models import Finding
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import mm
from reportlab.platypus import (
    SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle
)


def get_report_findings(request):
    findings = Finding.objects.select_related("target", "source_scan").all()

    target_id = request.GET.get("target_id")
    scan_id = request.GET.get("scan_id")

    if target_id:
        if not target_id.isdigit():
            return None, HttpResponseBadRequest("Invalid target_id")
        findings = findings.filter(target_id=target_id)

    if scan_id:
        if not scan_id.isdigit():
            return None, HttpResponseBadRequest("Invalid scan_id")
        findings = findings.filter(source_scan_id=scan_id)

    return findings, None


def findings_csv(request):
    findings, error = get_report_findings(request)
    if error:
        return error

    output = StringIO(newline="")
    writer = csv.writer(output)

    writer.writerow([
        "Finding ID", "Target", "Target Type", "Base URL",
        "Scan ID", "Scan Profile", "Scan Status", "Source",
        "Category", "Title", "Severity", "CVSS Score",
        "Affected URL", "Status", "False Positive",
        "Evidence", "Recommendation", "Analyst Note",
        "First Seen", "Last Seen",
    ])

    for f in findings:
        scan = f.source_scan
        writer.writerow([
            f.pk, f.target.name, f.target.get_target_type_display(),
            f.target.base_url, scan.pk if scan else "",
            scan.profile if scan else "", scan.status if scan else "",
            f.source, f.category, f.title, f.severity,
            f.cvss_score if f.cvss_score is not None else "",
            f.url, f.status, f.is_false_positive,
            f.evidence, f.recommendation, f.analyst_note,
            f.first_seen_at.isoformat() if f.first_seen_at else "",
            f.last_seen_at.isoformat() if f.last_seen_at else "",
        ])

    response = HttpResponse(
        "\ufeff" + output.getvalue(),
        content_type="text/csv; charset=utf-8",
    )
    response["Content-Disposition"] = (
        'attachment; filename="sentinelx-findings.csv"'
    )
    return response


def pdf_text(value):
    value = str(value or "")
    value = value.encode("latin-1", "replace").decode("latin-1")
    return escape(value).replace("\n", "<br/>")


def summary_pdf(request):
    findings, error = get_report_findings(request)
    if error:
        return error

    buffer = BytesIO()
    doc = SimpleDocTemplate(
        buffer,
        pagesize=A4,
        rightMargin=18 * mm,
        leftMargin=18 * mm,
        topMargin=20 * mm,
        bottomMargin=18 * mm,
        title="SentinelX Security Assessment Report",
    )

    styles = getSampleStyleSheet()
    styles.add(ParagraphStyle(
        name="FindingTitle",
        parent=styles["Heading2"],
        fontSize=10,
        leading=13,
        spaceBefore=10,
        spaceAfter=5,
    ))
    styles.add(ParagraphStyle(
        name="Detail",
        parent=styles["BodyText"],
        fontSize=8,
        leading=11,
        splitLongWords=1,
    ))

    story = [
        Paragraph("SentinelX Security Assessment Report", styles["Title"]),
        Spacer(1, 8),
        Paragraph(
            f"Generated: {pdf_text(timezone.now().strftime('%Y-%m-%d %H:%M:%S %Z'))}",
            styles["BodyText"],
        ),
        Paragraph(
            "Automated scan results require manual validation. "
            "No findings does not guarantee that a target is secure.",
            styles["BodyText"],
        ),
        Spacer(1, 12),
    ]

    total = findings.count()
    severity_order = [
        "Critical", "High", "Medium", "Low", "Informational"
    ]
    severity_counts = {
        severity: findings.filter(severity__iexact=severity).count()
        for severity in severity_order
    }

    story.append(Paragraph("Executive Summary", styles["Heading1"]))
    story.append(Paragraph(
        f"Total findings: <b>{total}</b>",
        styles["BodyText"],
    ))

    summary_data = [["Severity", "Findings"]]
    summary_data.extend([
        [severity, str(severity_counts[severity])]
        for severity in severity_order
    ])
    summary_table = Table(summary_data, colWidths=[75 * mm, 35 * mm])
    summary_table.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#26364A")),
        ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
        ("GRID", (0, 0), (-1, -1), 0.4, colors.grey),
        ("PADDING", (0, 0), (-1, -1), 6),
    ]))
    story.extend([summary_table, Spacer(1, 12)])

    targets = (
        findings.order_by("target__target_type", "target__name")
        .values("target__name", "target__target_type", "target__base_url")
        .distinct()
    )
    story.append(Paragraph("Targets in Scope", styles["Heading1"]))

    if targets:
        target_data = [["Target", "Type", "Base URL"]]
        for target in targets:
            target_data.append([
                pdf_text(target["target__name"]),
                pdf_text(target["target__target_type"]).upper(),
                pdf_text(target["target__base_url"]),
            ])
        target_table = Table(
            target_data,
            colWidths=[48 * mm, 25 * mm, 97 * mm],
            repeatRows=1,
        )
        target_table.setStyle(TableStyle([
            ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#26364A")),
            ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
            ("GRID", (0, 0), (-1, -1), 0.4, colors.grey),
            ("VALIGN", (0, 0), (-1, -1), "TOP"),
            ("PADDING", (0, 0), (-1, -1), 5),
        ]))
        story.extend([target_table, Spacer(1, 12)])
    else:
        story.append(Paragraph("No findings in this report.", styles["BodyText"]))

    story.extend([
        Spacer(1, 10),
        Paragraph("Detailed Findings", styles["Heading1"]),
    ])

    for f in findings:
        scan = f.source_scan
        story.append(Paragraph(
            f"#{f.pk} — {pdf_text(f.title)}",
            styles["FindingTitle"],
        ))

        details = [
            ["Target", pdf_text(f.target.name)],
            ["Target Type", pdf_text(f.target.get_target_type_display())],
            ["Base URL", pdf_text(f.target.base_url)],
            ["Severity", pdf_text(f.severity)],
            ["CVSS Score", pdf_text(f.cvss_score)],
            ["Source", pdf_text(f.source)],
            ["Category", pdf_text(f.category)],
            ["Affected URL", pdf_text(f.url)],
            ["Status", pdf_text(f.status)],
            ["False Positive", "Yes" if f.is_false_positive else "No"],
            ["Scan", pdf_text(
                f"#{scan.pk} | {scan.profile} | {scan.status}"
                if scan else "Not linked to a scan"
            )],
            ["Evidence", pdf_text(f.evidence[:3000])],
            ["Recommendation", pdf_text(f.recommendation[:3000])],
            ["Analyst Note", pdf_text(f.analyst_note)],
            ["First Seen", pdf_text(f.first_seen_at)],
            ["Last Seen", pdf_text(f.last_seen_at)],
        ]

        detail_table = Table(
            [
                [
                    Paragraph(f"<b>{label}</b>", styles["Detail"]),
                    Paragraph(value or "—", styles["Detail"]),
                ]
                for label, value in details
            ],
            colWidths=[35 * mm, 135 * mm],
        )
        detail_table.setStyle(TableStyle([
            ("GRID", (0, 0), (-1, -1), 0.3, colors.lightgrey),
            ("BACKGROUND", (0, 0), (0, -1), colors.HexColor("#EEF2F6")),
            ("VALIGN", (0, 0), (-1, -1), "TOP"),
            ("PADDING", (0, 0), (-1, -1), 5),
        ]))
        story.extend([detail_table, Spacer(1, 10)])

    def add_page_number(canvas, document):
        canvas.saveState()
        canvas.setFont("Helvetica", 8)
        canvas.drawString(18 * mm, 10 * mm, "SentinelX Security Report")
        canvas.drawRightString(
            A4[0] - 18 * mm, 10 * mm, f"Page {document.page}"
        )
        canvas.restoreState()

    doc.build(
        story,
        onFirstPage=add_page_number,
        onLaterPages=add_page_number,
    )

    response = HttpResponse(
        buffer.getvalue(),
        content_type="application/pdf",
    )
    response["Content-Disposition"] = (
        'attachment; filename="sentinelx-security-report.pdf"'
    )
    return response
