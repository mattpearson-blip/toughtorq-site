#!/usr/bin/env python3
"""Regenerate the BTORQ cutsheet from the website's canonical product record.

Requires reportlab. Run from any directory:
    python scripts/generate-btorq-cutsheet.py

The product illustration is the current website asset; specifications and model
names are read directly from the catalog, never maintained in a second table.
"""

from html import escape
import json
from pathlib import Path

from reportlab.lib import colors
from reportlab.lib.styles import ParagraphStyle
from reportlab.pdfgen import canvas
from reportlab.platypus import Paragraph, Table, TableStyle


ROOT = Path(__file__).resolve().parents[1]
PRODUCT = json.loads(
    (ROOT / "data/catalog/products/battery-torque-guns.json").read_text()
)
OUTPUT = ROOT / "public/BTORQ-Series-Cut-Sheet.pdf"
RED = colors.HexColor("#ed1c24")
DARK = colors.HexColor("#3f4448")
GRAY = colors.HexColor("#62676a")
LIGHT = colors.HexColor("#f2f3f3")
WHITE = colors.white


def paragraph(c, text, x, top, width, size=9, leading=13, color=DARK):
    style = ParagraphStyle(
        "text", fontName="Helvetica", fontSize=size, leading=leading,
        textColor=color, spaceBefore=0, spaceAfter=0,
    )
    para = Paragraph(text, style)
    _, height = para.wrap(width, 1000)
    para.drawOn(c, x, top - height)
    return top - height


def number(value):
    return f"{value:g}" if isinstance(value, (int, float)) else str(value)


def main():
    models = [m for m in PRODUCT["models"] if m["active"] and m["public"]]
    if not models or any(not m["model"].startswith("BTORQ") for m in models):
        raise ValueError("The cutsheet requires the current BTORQ catalog names.")

    c = canvas.Canvas(str(OUTPUT), pagesize=(612, 792), invariant=1)
    c.setTitle("ToughTorq BTORQ Series | Digital Battery Torque Guns")
    c.setAuthor("ToughTorq")
    c.setSubject("BTORQ model specifications, torque ranges and dimensions")
    c.setKeywords("ToughTorq, BTORQ, digital battery torque guns, technical specifications")

    c.setFillColor(RED)
    c.rect(0, 786, 612, 6, fill=1, stroke=0)
    c.drawImage(
        str(ROOT / "public/TOUGHTORQ-logo.png"), 36, 733,
        width=238, height=28.18, mask="auto",
    )
    c.setFont("Helvetica-Bold", 8)
    c.setFillColor(GRAY)
    c.drawRightString(576, 753, "PRODUCT CUTSHEET")
    c.setFont("Helvetica", 8)
    c.drawRightString(576, 740, f"Catalog {PRODUCT['catalogVersion']}")

    c.setFont("Helvetica-Bold", 30)
    c.setFillColor(DARK)
    c.drawString(36, 693, "BTORQ Series")
    c.setFont("Helvetica", 16)
    c.drawString(36, 669, "Digital Battery Torque Guns")
    c.setStrokeColor(RED)
    c.setLineWidth(1.2)
    c.line(36, 654, 576, 654)

    top = paragraph(
        c, escape(PRODUCT["longDescription"]), 36, 636, 280,
        size=9.5, leading=14,
    )
    top -= 13
    feature_groups = [
        "Digital torque and angle settings with torque tracking and a digital setting display",
        "Brushless motor and digital torque control",
        "Tightening and loosening repeatability under 5%",
        "Quick-charge function under 60 minutes",
        "Heavy-duty transport and storage case",
    ]
    for feature in feature_groups:
        c.setFillColor(RED)
        c.rect(36, top - 7, 3, 3, fill=1, stroke=0)
        top = paragraph(c, escape(feature), 46, top, 265, size=8.5, leading=11.5) - 5

    c.drawImage(
        str(ROOT / "public/toughtorq-btorq-battery-torque-gun.png"),
        325, 469, width=251, height=167.33, mask="auto",
    )
    c.setFont("Helvetica", 7.5)
    c.setFillColor(GRAY)
    c.drawCentredString(450.5, 460, "BTORQ1500 shown")

    c.setFont("Helvetica-Bold", 12)
    c.setFillColor(DARK)
    c.drawString(36, 425, "Models and technical specifications")
    rows = [["Model", "Torque range\n(ft-lb)", "Drive\n(in)", "D\n(in)", "L\n(in)",
             "K\n(in)", "Max speed\n(rpm)", "Weight\n(lb)"]]
    for model in models:
        spec = model["specifications"]
        dimensions = {d["key"]: d["value"] for d in model["dimensions"]}
        rows.append([
            model["model"],
            f"{number(spec['torqueMinFtLb'])} - {number(spec['torqueMaxFtLb'])}",
            str(spec["squareDriveIn"]),
            f"{dimensions['D']:.2f}",
            f"{dimensions['L']:.2f}",
            f"{dimensions['K']:.2f}",
            number(spec["maxSpeedRpm"]),
            number(spec["weightLb"]),
        ])

    table = Table(
        rows, colWidths=[100, 110, 52, 45, 45, 45, 80, 63],
        rowHeights=[34] + [23] * len(models),
    )
    table.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), DARK),
        ("TEXTCOLOR", (0, 0), (-1, 0), WHITE),
        ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
        ("FONTSIZE", (0, 0), (-1, 0), 8),
        ("LEADING", (0, 0), (-1, 0), 10),
        ("FONTNAME", (0, 1), (0, -1), "Helvetica-Bold"),
        ("FONTSIZE", (0, 1), (-1, -1), 8.5),
        ("TEXTCOLOR", (0, 1), (-1, -1), DARK),
        ("ALIGN", (1, 0), (-1, -1), "CENTER"),
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
        ("LEFTPADDING", (0, 0), (-1, -1), 7),
        ("RIGHTPADDING", (0, 0), (-1, -1), 7),
        ("ROWBACKGROUNDS", (0, 1), (-1, -1), [WHITE, LIGHT]),
        ("LINEBELOW", (0, 1), (-1, -1), 0.3, colors.HexColor("#dedede")),
    ]))
    _, height = table.wrap(540, 400)
    table.drawOn(c, 36, 409 - height)

    top = 148
    top = paragraph(
        c, "<b>Dimensions:</b> D, L and K are in inches. Match sockets to the listed "
        "square-drive size and fastener. Select reaction equipment for the required torque "
        "and available reaction point.", 36, top, 540, size=8, leading=11.5,
    ) - 8
    paragraph(
        c, "<b>Accessories:</b> " + escape(
            ", ".join(PRODUCT["accessories"]) + "."
        ), 36, top, 540, size=8, leading=11.5,
    )

    c.setStrokeColor(colors.HexColor("#dedede"))
    c.setLineWidth(0.5)
    c.line(36, 59, 576, 59)
    c.setFillColor(GRAY)
    c.setFont("Helvetica", 7.5)
    c.drawString(36, 43, "Source: ToughTorq technical catalog")
    c.setFillColor(RED)
    c.setFont("Helvetica-Bold", 9)
    c.drawRightString(576, 43, "toughtorq.com")
    c.linkURL("https://toughtorq.com/products/battery-torque-guns", (470, 39, 576, 53))
    c.showPage()
    c.save()
    print(f"Generated {OUTPUT.name} with {len(models)} canonical BTORQ models.")


if __name__ == "__main__":
    main()
