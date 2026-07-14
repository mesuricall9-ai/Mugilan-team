import os
from reportlab.lib.pagesizes import letter
from reportlab.lib import colors
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle
from reportlab.lib.enums import TA_CENTER, TA_LEFT, TA_JUSTIFY

def create_abstract(filename):
    # Setup document - margins at 0.5 inch (36 points) to maximize printable space
    doc = SimpleDocTemplate(
        filename,
        pagesize=letter,
        rightMargin=36,
        leftMargin=36,
        topMargin=36,
        bottomMargin=36
    )
    
    styles = getSampleStyleSheet()
    
    # Custom styles matching generate_pdf.py but optimized for 1-page fit
    title_style = ParagraphStyle(
        'DocTitle',
        parent=styles['Heading1'],
        fontName='Helvetica-Bold',
        fontSize=22,
        leading=26,
        textColor=colors.HexColor('#1E293B'),
        spaceAfter=2
    )
    
    subtitle_style = ParagraphStyle(
        'DocSubtitle',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=11,
        leading=14,
        textColor=colors.HexColor('#64748B'),
        spaceAfter=8
    )
    
    section_heading = ParagraphStyle(
        'SectionHeading',
        parent=styles['Heading2'],
        fontName='Helvetica-Bold',
        fontSize=12,
        leading=15,
        textColor=colors.HexColor('#0F172A'),
        spaceBefore=8,
        spaceAfter=4,
        borderColor=colors.HexColor('#2563EB'),
        borderWidth=1,
        borderRadius=2,
        borderPadding=3
    )

    body_style = ParagraphStyle(
        'Body',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=9,
        leading=13,
        textColor=colors.HexColor('#334155'),
        alignment=TA_JUSTIFY,
        spaceAfter=4
    )

    meta_label_style = ParagraphStyle(
        'MetaLabel',
        fontName='Helvetica-Bold',
        fontSize=8.5,
        leading=11,
        textColor=colors.HexColor('#475569')
    )
    
    meta_val_style = ParagraphStyle(
        'MetaVal',
        fontName='Helvetica',
        fontSize=8.5,
        leading=11,
        textColor=colors.HexColor('#1E293B')
    )

    table_header_style = ParagraphStyle(
        'TableHeader',
        fontName='Helvetica-Bold',
        fontSize=8.5,
        leading=11,
        textColor=colors.white,
        alignment=TA_LEFT
    )

    table_cell_style = ParagraphStyle(
        'TableCell',
        fontName='Helvetica',
        fontSize=8,
        leading=11,
        textColor=colors.HexColor('#334155'),
        alignment=TA_LEFT
    )

    table_cell_bold_style = ParagraphStyle(
        'TableCellBold',
        parent=table_cell_style,
        fontName='Helvetica-Bold',
        textColor=colors.HexColor('#0F172A')
    )

    story = []

    # Title & Subtitle
    story.append(Paragraph("AeroShield", title_style))
    story.append(Paragraph("Smart Air Quality Prediction & Monitoring System", subtitle_style))
    story.append(Spacer(1, 2))

    # Decorative blue line
    line_table = Table([['']], colWidths=[540]) # Width matching new margins (612 - 72 = 540)
    line_table.setStyle(TableStyle([
        ('LINEABOVE', (0,0), (-1,-1), 2, colors.HexColor('#2563EB')),
        ('BOTTOMPADDING', (0,0), (-1,-1), 0),
        ('TOPPADDING', (0,0), (-1,-1), 0),
    ]))
    story.append(line_table)
    story.append(Spacer(1, 6))

    # Metadata Panel
    meta_data = [
        [Paragraph("Presented By:", meta_label_style), Paragraph("Mugilan's Team (Presenter: Mugilan)", meta_val_style)],
        [Paragraph("Document Type:", meta_label_style), Paragraph("Project Abstract & Core Summary", meta_val_style)],
        [Paragraph("Target Platform:", meta_label_style), Paragraph("AeroShield Web Application", meta_val_style)],
        [Paragraph("Verification Status:", meta_label_style), Paragraph("<b>VERIFIED META</b> (US-EPA AQI Index Mapping & Simulated Telemetry)", ParagraphStyle('GreenMeta', parent=meta_val_style, textColor=colors.HexColor('#16A34A')))],
        [Paragraph("Date / Version:", meta_label_style), Paragraph("July 14, 2026 / Version 1.0", meta_val_style)]
    ]
    meta_table = Table(meta_data, colWidths=[120, 420])
    meta_table.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,-1), colors.HexColor('#F8FAFC')),
        ('PADDING', (0,0), (-1,-1), 4),
        ('BOX', (0,0), (-1,-1), 1, colors.HexColor('#E2E8F0')),
        ('INNERGRID', (0,0), (-1,-1), 0.5, colors.HexColor('#F1F5F9')),
        ('VALIGN', (0,0), (-1,-1), 'MIDDLE'),
    ]))
    story.append(meta_table)
    story.append(Spacer(1, 6))

    # Abstract Section
    story.append(Paragraph("Project Abstract", section_heading))
    
    abstract_text = (
        "Urban air pollution is a critical, dynamic threat to public health. While traditional monitoring platforms "
        "simply display static historical data, <b>AeroShield</b> introduces an interactive, real-time simulation "
        "and multi-pollutant predictive environment. AeroShield models live telemetry sensor drifts using Brownian wind "
        "fluctuations across five station nodes in Tamil Nadu. It implements a meteorological forecasting engine that dynamically "
        "computes fine particle (PM2.5, PM10), gaseous (NO2, SO2, CO), and tropospheric ozone (O3) concentrations based on "
        "user-controlled sliders (temperature, wind shear, humidity, traffic volume, and industrial outputs). By translating "
        "raw outputs into standard US-EPA AQI categories, AeroShield instantly pushes audio-visual alert notifications (Web Audio "
        "API chimes and browser banners) and generates personalized, cohort-specific health advice for Seniors, Asthmatics, "
        "and Outdoor Workers. Built entirely as a serverless Single-Page Application (SPA) using HTML5, CSS3, and Vanilla JavaScript, "
        "AeroShield operates with zero server maintenance costs while achieving high performance and responsiveness."
    )
    story.append(Paragraph(abstract_text, body_style))
    story.append(Spacer(1, 4))

    # Features and Scope Table
    story.append(Paragraph("Core Innovative Features", section_heading))
    
    headers = [
        Paragraph("Feature Module", table_header_style),
        Paragraph("Technical Implementation Details", table_header_style)
    ]
    
    rows = [
        [
            Paragraph("Live Telemetry Loop", table_cell_bold_style),
            Paragraph("Simulates high-frequency drifts at station markers. Simulates localized anomaly overrides (e.g. chemical fires and highway gridlocks) to test alerts.", table_cell_style)
        ],
        [
            Paragraph("AI Dispersion Predictor", table_cell_bold_style),
            Paragraph("Client-side mathematical regression modelling wind shear scavenging, thermal winter inversions, and high-heat ozone formation dynamics.", table_cell_style)
        ],
        [
            Paragraph("EPA AQI Mapping", table_cell_bold_style),
            Paragraph("Implements US-EPA segmented linear interpolation. Automatically matches dominant pollutant indexes to determine overall safety classifications.", table_cell_style)
        ],
        [
            Paragraph("Cohort Advisory Board", table_cell_bold_style),
            Paragraph("Generates targeted checksheets (e.g. restrict outdoor exposure, carry inhalers, use N95 PPE) matching current WHO safety guidelines.", table_cell_style)
        ]
    ]
    
    table_data = [headers] + rows
    col_widths = [130, 410]
    
    comp_table = Table(table_data, colWidths=col_widths)
    comp_table.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,0), colors.HexColor('#1E3A8A')),
        ('ALIGN', (0,0), (-1,-1), 'LEFT'),
        ('VALIGN', (0,0), (-1,-1), 'TOP'),
        ('GRID', (0,0), (-1,-1), 0.5, colors.HexColor('#CBD5E1')),
        ('BACKGROUND', (0,1), (-1,-1), colors.white),
        ('ROWBACKGROUNDS', (0,1), (-1,-1), [colors.white, colors.HexColor('#F8FAFC')]),
        ('TOPPADDING', (0,0), (-1,-1), 4),
        ('BOTTOMPADDING', (0,0), (-1,-1), 4),
        ('LEFTPADDING', (0,0), (-1,-1), 5),
        ('RIGHTPADDING', (0,0), (-1,-1), 5),
    ]))
    story.append(comp_table)
    story.append(Spacer(1, 4))

    # Keywords List
    keywords_p = Paragraph("<b>Keywords:</b> Air Quality Index (AQI), Telemetry Simulation, US-EPA Standards, Heuristic Forecasting, Leaflet.js GIS, Single-Page Application (SPA)", ParagraphStyle('Keywords', parent=body_style, fontSize=8, textColor=colors.HexColor('#475569')))
    story.append(keywords_p)
    story.append(Spacer(1, 6))

    # Stamp
    stamp_data = [
        [
            Paragraph("PROJECT ABSTRACT VALIDATION STAMP", ParagraphStyle('StampTitle', fontName='Helvetica-Bold', fontSize=8, textColor=colors.HexColor('#1E3A8A'), alignment=TA_CENTER)),
            Paragraph("MUGILAN'S TEAM CERTIFICATION", ParagraphStyle('StampTitle2', fontName='Helvetica-Bold', fontSize=8, textColor=colors.HexColor('#1E3A8A'), alignment=TA_CENTER))
        ],
        [
            Paragraph("<font color='#16A34A'><b>VERIFIED ABSTRACT DATA</b></font><br/>EPA Standard Segment Math Compliant<br/>Zero-Server Cloud Execution Stack", ParagraphStyle('StampBody', fontName='Helvetica', fontSize=7.5, leading=10, alignment=TA_CENTER)),
            Paragraph("Architect: Mugilan's Team<br/>Core Platform: AeroShield Web<br/>Date: July 14, 2026", ParagraphStyle('StampBody2', fontName='Helvetica', fontSize=7.5, leading=10, alignment=TA_CENTER))
        ]
    ]
    stamp_table = Table(stamp_data, colWidths=[270, 270])
    stamp_table.setStyle(TableStyle([
        ('BOX', (0,0), (-1,-1), 1.2, colors.HexColor('#1E3A8A')),
        ('INNERGRID', (0,0), (-1,-1), 0.8, colors.HexColor('#93C5FD')),
        ('BACKGROUND', (0,0), (-1,0), colors.HexColor('#EFF6FF')),
        ('ALIGN', (0,0), (-1,-1), 'CENTER'),
        ('VALIGN', (0,0), (-1,-1), 'MIDDLE'),
        ('PADDING', (0,0), (-1,-1), 5),
    ]))
    
    story.append(stamp_table)

    # Build the document
    doc.build(story)

if __name__ == '__main__':
    create_abstract("AeroShield_Abstract.pdf")
    print("Project Abstract PDF Generated successfully!")
