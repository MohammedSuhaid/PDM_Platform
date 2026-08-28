import os
import re
import base64
import docx
from docx.shared import Inches, Pt, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.oxml import parse_xml
from docx.oxml.ns import nsdecls

DOCS_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "docs")

COLOR_PRIMARY = RGBColor(79, 70, 229)    # Indigo #4F46E5
COLOR_SECONDARY = RGBColor(30, 41, 59)  # Slate Dark #1E293B
COLOR_MUTED = RGBColor(100, 116, 139)   # Slate Muted #64748B
COLOR_TEXT = RGBColor(15, 23, 42)       # Text dark #0F172A
COLOR_CODE_BG = "F1F5F9"

def parse_inline_formatting(paragraph, text, default_color=COLOR_TEXT, is_code=False):
    # Regex splits by bold (**text**), inline code (`code`), or link [text](url)
    parts = re.split(r'(\*\*.*?\*\*|`.*?`|\[.*?\]\(.*?\))', text)
    for part in parts:
        if not part:
            continue
        if part.startswith('**') and part.endswith('**'):
            r = paragraph.add_run(part[2:-2])
            r.font.bold = True
            r.font.color.rgb = COLOR_SECONDARY
        elif part.startswith('`') and part.endswith('`'):
            r = paragraph.add_run(part[1:-1])
            r.font.name = 'Consolas'
            r.font.size = Pt(9.5)
            r.font.color.rgb = RGBColor(180, 30, 80)
        elif part.startswith('[') and '](' in part and part.endswith(')'):
            m = re.match(r'\[(.*?)\]\((.*?)\)', part)
            if m:
                r = paragraph.add_run(m.group(1))
                r.font.color.rgb = COLOR_PRIMARY
                r.font.underline = True
            else:
                paragraph.add_run(part)
        else:
            r = paragraph.add_run(part)
            r.font.color.rgb = default_color
            if is_code:
                r.font.name = 'Consolas'

def format_table(table, headers, rows):
    table.alignment = WD_TABLE_ALIGNMENT.CENTER
    hdr_cells = table.rows[0].cells
    num_cols = len(headers)
    for i, header_text in enumerate(headers):
        hdr_cells[i].text = header_text.strip()
        shd = parse_xml(r'<w:shd {} w:fill="4F46E5"/>'.format(nsdecls('w')))
        hdr_cells[i]._tc.get_or_add_tcPr().append(shd)
        for p in hdr_cells[i].paragraphs:
            p.paragraph_format.space_before = Pt(3)
            p.paragraph_format.space_after = Pt(3)
            for r in p.runs:
                r.font.bold = True
                r.font.color.rgb = RGBColor(255, 255, 255)
                r.font.size = Pt(9.5)
    for r_idx, row_data in enumerate(rows):
        row_cells = table.add_row().cells
        bg_color = "F8FAFC" if r_idx % 2 == 0 else "FFFFFF"
        for c_idx in range(min(num_cols, len(row_data))):
            row_cells[c_idx].text = row_data[c_idx].strip()
            shd = parse_xml(r'<w:shd {} w:fill="{}"/>'.format(nsdecls('w'), bg_color))
            row_cells[c_idx]._tc.get_or_add_tcPr().append(shd)
            for p in row_cells[c_idx].paragraphs:
                p.paragraph_format.space_before = Pt(2)
                p.paragraph_format.space_after = Pt(2)
                for r in p.runs:
                    r.font.size = Pt(9)

def markdown_to_docx(md_path, docx_path, title, subtitle):
    doc = docx.Document()
    for section in doc.sections:
        section.top_margin = Inches(1)
        section.bottom_margin = Inches(1)
        section.left_margin = Inches(1)
        section.right_margin = Inches(1)

    style_normal = doc.styles['Normal']
    font = style_normal.font
    font.name = 'Calibri'
    font.size = Pt(11)
    font.color.rgb = COLOR_TEXT

    # Cover Header
    p_top = doc.add_paragraph()
    p_top.paragraph_format.space_before = Pt(60)
    
    p_title = doc.add_paragraph()
    p_title.alignment = WD_ALIGN_PARAGRAPH.CENTER
    r_title = p_title.add_run(title)
    r_title.font.name = 'Arial'
    r_title.font.size = Pt(22)
    r_title.font.bold = True
    r_title.font.color.rgb = COLOR_PRIMARY
    p_title.paragraph_format.space_after = Pt(6)

    p_sub = doc.add_paragraph()
    p_sub.alignment = WD_ALIGN_PARAGRAPH.CENTER
    r_sub = p_sub.add_run(subtitle)
    r_sub.font.name = 'Arial'
    r_sub.font.size = Pt(14)
    r_sub.font.bold = True
    r_sub.font.color.rgb = COLOR_SECONDARY
    p_sub.paragraph_format.space_after = Pt(16)

    p_div = doc.add_paragraph()
    p_div.alignment = WD_ALIGN_PARAGRAPH.CENTER
    r_div = p_div.add_run("―" * 35)
    r_div.font.color.rgb = COLOR_PRIMARY
    p_div.paragraph_format.space_after = Pt(40)

    p_meta = doc.add_paragraph()
    p_meta.alignment = WD_ALIGN_PARAGRAPH.CENTER
    runs_meta = [
        ("Course / Project: ", True), ("CSE470 Software Engineering Capstone\n", False),
        ("Version: ", True), ("2.0 (Production-Hardened)\n", False),
        ("Date: ", True), ("August 2026\n", False),
        ("Audience: ", True), ("Faculty Evaluators, Academic Reviewers & Clients\n", False)
    ]
    for m_text, m_bold in runs_meta:
        r = p_meta.add_run(m_text)
        r.font.size = Pt(10.5)
        r.font.bold = m_bold
        r.font.color.rgb = COLOR_SECONDARY if m_bold else COLOR_MUTED

    doc.add_page_break()

    with open(md_path, 'r', encoding='utf-8') as f:
        lines = f.readlines()

    in_code_block = False
    code_lines = []
    in_table = False
    table_headers = []
    table_rows = []

    for line in lines:
        line_str = line.rstrip('\r\n')

        # Code block toggle
        if line_str.startswith('```'):
            if in_code_block:
                # End of code block
                p_code = doc.add_paragraph()
                p_code.paragraph_format.space_before = Pt(4)
                p_code.paragraph_format.space_after = Pt(6)
                p_code.paragraph_format.line_spacing = 1.05
                shd = parse_xml(r'<w:shd {} w:fill="{}"/>'.format(nsdecls('w'), COLOR_CODE_BG))
                p_code._p.get_or_add_pPr().append(shd)
                r_c = p_code.add_run("\n".join(code_lines))
                r_c.font.name = 'Consolas'
                r_c.font.size = Pt(8.5)
                r_c.font.color.rgb = RGBColor(30, 41, 59)
                code_lines = []
                in_code_block = False
            else:
                in_code_block = True
                code_lines = []
            continue

        if in_code_block:
            code_lines.append(line_str)
            continue

        # Table detection
        if '|' in line_str and line_str.strip().startswith('|') and line_str.strip().endswith('|'):
            cells = [c.strip() for c in line_str.strip().split('|')[1:-1]]
            # Separator row like |---|---|
            if all(re.match(r'^:?-+:?$', c) for c in cells):
                continue
            if not in_table:
                in_table = True
                table_headers = cells
                table_rows = []
            else:
                table_rows.append(cells)
            continue
        else:
            if in_table:
                # Flush table
                if table_headers and table_rows:
                    t = doc.add_table(rows=1, cols=len(table_headers))
                    format_table(t, table_headers, table_rows)
                    doc.add_paragraph().paragraph_format.space_after = Pt(6)
                in_table = False
                table_headers = []
                table_rows = []

        # Empty lines
        if not line_str.strip():
            continue

        # Horizontal rules
        if line_str.strip() in ['---', '***', '___']:
            p_hr = doc.add_paragraph()
            p_hr.paragraph_format.space_before = Pt(6)
            p_hr.paragraph_format.space_after = Pt(6)
            r_hr = p_hr.add_run("―" * 45)
            r_hr.font.color.rgb = RGBColor(226, 232, 240)
            continue

        # Headings
        if line_str.startswith('# '):
            p = doc.add_paragraph()
            p.paragraph_format.space_before = Pt(18)
            p.paragraph_format.space_after = Pt(6)
            p.paragraph_format.keep_with_next = True
            r = p.add_run(line_str[2:].strip())
            r.font.name = 'Arial'
            r.font.size = Pt(16)
            r.font.bold = True
            r.font.color.rgb = COLOR_PRIMARY
        elif line_str.startswith('## '):
            p = doc.add_paragraph()
            p.paragraph_format.space_before = Pt(14)
            p.paragraph_format.space_after = Pt(4)
            p.paragraph_format.keep_with_next = True
            r = p.add_run(line_str[3:].strip())
            r.font.name = 'Arial'
            r.font.size = Pt(13)
            r.font.bold = True
            r.font.color.rgb = COLOR_SECONDARY
        elif line_str.startswith('### '):
            p = doc.add_paragraph()
            p.paragraph_format.space_before = Pt(10)
            p.paragraph_format.space_after = Pt(3)
            p.paragraph_format.keep_with_next = True
            r = p.add_run(line_str[4:].strip())
            r.font.name = 'Arial'
            r.font.size = Pt(11.5)
            r.font.bold = True
            r.font.color.rgb = COLOR_SECONDARY
        elif line_str.startswith('#### '):
            p = doc.add_paragraph()
            p.paragraph_format.space_before = Pt(8)
            p.paragraph_format.space_after = Pt(2)
            p.paragraph_format.keep_with_next = True
            r = p.add_run(line_str[5:].strip())
            r.font.name = 'Arial'
            r.font.size = Pt(10.5)
            r.font.bold = True
            r.font.color.rgb = COLOR_SECONDARY

        # Blockquote
        elif line_str.startswith('> '):
            p = doc.add_paragraph()
            p.paragraph_format.space_before = Pt(2)
            p.paragraph_format.space_after = Pt(4)
            p.paragraph_format.left_indent = Inches(0.25)
            parse_inline_formatting(p, line_str[2:].strip(), default_color=COLOR_MUTED)

        # Bullet list
        elif line_str.strip().startswith(('- ', '* ', '+ ')):
            p = doc.add_paragraph(style='List Bullet')
            p.paragraph_format.space_before = Pt(1)
            p.paragraph_format.space_after = Pt(2)
            p.paragraph_format.line_spacing = 1.12
            text_val = line_str.strip()[2:]
            parse_inline_formatting(p, text_val)

        # Numbered list
        elif re.match(r'^\d+\.\s+', line_str.strip()):
            p = doc.add_paragraph(style='List Number')
            p.paragraph_format.space_before = Pt(1)
            p.paragraph_format.space_after = Pt(2)
            p.paragraph_format.line_spacing = 1.12
            text_val = re.sub(r'^\d+\.\s+', '', line_str.strip())
            parse_inline_formatting(p, text_val)

        # Standard Paragraph
        else:
            p = doc.add_paragraph()
            p.paragraph_format.space_before = Pt(2)
            p.paragraph_format.space_after = Pt(4)
            p.paragraph_format.line_spacing = 1.15
            parse_inline_formatting(p, line_str.strip())

    # Flush any remaining table
    if in_table and table_headers and table_rows:
        t = doc.add_table(rows=1, cols=len(table_headers))
        format_table(t, table_headers, table_rows)

    doc.save(docx_path)
    print(f"Generated {docx_path}")

def markdown_to_google_docs_html(md_path, html_path, title, subtitle):
    with open(md_path, 'r', encoding='utf-8') as f:
        md_text = f.read()

    # Convert Markdown to clean semantic HTML
    # Images
    img_b64 = ""
    class_img = os.path.join(DOCS_DIR, "class_diagram.png")
    if os.path.exists(class_img):
        with open(class_img, "rb") as im_f:
            img_b64 = base64.b64encode(im_f.read()).decode('utf-8')

    html_body = []
    lines = md_text.split('\n')
    in_code = False
    code_buf = []
    in_table = False
    tbl_headers = []
    tbl_rows = []

    for line in lines:
        if line.startswith('```'):
            if in_code:
                html_body.append(f"<pre><code>{chr(10).join(code_buf)}</code></pre>")
                code_buf = []
                in_code = False
            else:
                in_code = True
                code_buf = []
            continue

        if in_code:
            code_buf.append(line.replace('&', '&amp;').replace('<', '&lt;').replace('>', '&gt;'))
            continue

        if '|' in line and line.strip().startswith('|') and line.strip().endswith('|'):
            cells = [c.strip() for c in line.strip().split('|')[1:-1]]
            if all(re.match(r'^:?-+:?$', c) for c in cells):
                continue
            if not in_table:
                in_table = True
                tbl_headers = cells
                tbl_rows = []
            else:
                tbl_rows.append(cells)
            continue
        else:
            if in_table:
                th_html = "".join([f"<th>{h}</th>" for h in tbl_headers])
                tr_html = "".join(["<tr>" + "".join([f"<td>{c}</td>" for c in r]) + "</tr>" for r in tbl_rows])
                html_body.append(f"<table><thead><tr>{th_html}</tr></thead><tbody>{tr_html}</tbody></table>")
                in_table = False
                tbl_headers = []
                tbl_rows = []

        if not line.strip():
            continue

        if line.strip() in ['---', '***']:
            html_body.append("<hr/>")
            continue

        # Format inline formatting
        formatted = line.strip()
        formatted = re.sub(r'\*\*(.*?)\*\*', r'<strong>\1</strong>', formatted)
        formatted = re.sub(r'`(.*?)`', r'<code>\1</code>', formatted)
        formatted = re.sub(r'\[(.*?)\]\((.*?)\)', r'<a href="\2">\1</a>', formatted)

        if line.startswith('# '):
            html_body.append(f"<h1>{line[2:].strip()}</h1>")
        elif line.startswith('## '):
            html_body.append(f"<h2>{line[3:].strip()}</h2>")
        elif line.startswith('### '):
            html_body.append(f"<h3>{line[4:].strip()}</h3>")
        elif line.startswith('#### '):
            html_body.append(f"<h4>{line[5:].strip()}</h4>")
        elif line.startswith('> '):
            html_body.append(f"<blockquote>{formatted[2:]}</blockquote>")
        elif line.strip().startswith(('- ', '* ')):
            html_body.append(f"<ul><li>{formatted[2:]}</li></ul>")
        elif re.match(r'^\d+\.\s+', line.strip()):
            txt = re.sub(r'^\d+\.\s+', '', formatted)
            html_body.append(f"<ol><li>{txt}</li></ol>")
        else:
            html_body.append(f"<p>{formatted}</p>")

    if in_table:
        th_html = "".join([f"<th>{h}</th>" for h in tbl_headers])
        tr_html = "".join(["<tr>" + "".join([f"<td>{c}</td>" for c in r]) + "</tr>" for r in tbl_rows])
        html_body.append(f"<table><thead><tr>{th_html}</tr></thead><tbody>{tr_html}</tbody></table>")

    full_html = f"""<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <title>{title}</title>
  <style>
    @page {{ size: letter; margin: 1in; }}
    body {{
      font-family: Arial, Helvetica, sans-serif;
      line-height: 1.6;
      color: #0f172a;
      max-width: 850px;
      margin: 0 auto;
      padding: 40px 20px;
      background: #ffffff;
    }}
    .cover {{
      text-align: center;
      padding: 80px 0 40px 0;
      page-break-after: always;
      border-bottom: 2px solid #e2e8f0;
      margin-bottom: 40px;
    }}
    .cover h1 {{
      font-size: 26px;
      color: #4f46e5;
      margin-bottom: 10px;
    }}
    .cover h2 {{
      font-size: 16px;
      color: #1e293b;
      font-weight: 600;
      margin-bottom: 30px;
    }}
    .cover p {{
      color: #64748b;
      font-size: 13px;
    }}
    h1 {{
      font-size: 20px;
      color: #4f46e5;
      border-bottom: 2px solid #e2e8f0;
      padding-bottom: 6px;
      margin-top: 36px;
    }}
    h2 {{
      font-size: 16px;
      color: #1e293b;
      margin-top: 24px;
    }}
    h3 {{
      font-size: 14px;
      color: #334155;
      margin-top: 18px;
    }}
    p, li {{
      font-size: 13.5px;
      color: #334155;
    }}
    pre {{
      background: #f1f5f9;
      padding: 12px;
      border-radius: 6px;
      font-family: Consolas, monospace;
      font-size: 12px;
      overflow-x: auto;
      border: 1px solid #cbd5e1;
    }}
    code {{
      font-family: Consolas, monospace;
      font-size: 12px;
      color: #b41e50;
      background: #f8fafc;
      padding: 2px 4px;
      border-radius: 4px;
    }}
    table {{
      width: 100%;
      border-collapse: collapse;
      margin: 16px 0;
      font-size: 12.5px;
    }}
    th, td {{
      border: 1px solid #cbd5e1;
      padding: 8px 12px;
      text-align: left;
    }}
    th {{
      background: #4f46e5;
      color: #ffffff;
    }}
    tr:nth-child(even) {{
      background: #f8fafc;
    }}
    blockquote {{
      border-left: 4px solid #4f46e5;
      padding-left: 12px;
      margin: 12px 0;
      color: #475569;
      background: #f8fafc;
      padding: 8px 12px;
    }}
    a {{
      color: #4f46e5;
      text-decoration: underline;
    }}
  </style>
</head>
<body>
  <div class="cover">
    <h1>{title}</h1>
    <h2>{subtitle}</h2>
    <p><strong>Course:</strong> CSE470 Software Engineering Capstone</p>
    <p><strong>Version:</strong> 3.0 (Production-Hardened & Viva-Aligned) | August 2026</p>
  </div>
  {"".join(html_body)}
</body>
</html>
"""
    with open(html_path, 'w', encoding='utf-8') as f:
        f.write(full_html)
    print(f"Generated {html_path}")

def main():
    guides = [
        {
            "md": os.path.join(DOCS_DIR, "FEATURE_GUIDE.md"),
            "docx": os.path.join(DOCS_DIR, "FEATURE_GUIDE.docx"),
            "html": os.path.join(DOCS_DIR, "FEATURE_GUIDE_GoogleDocs_Ready.html"),
            "title": "NEXUSEDU FEATURE MAPPING & TESTING GUIDE",
            "subtitle": "Complete 48-Feature Architecture, Implementation & Testing Matrix across 12 Modules"
        },
        {
            "md": os.path.join(DOCS_DIR, "IMPLEMENTATION_GUIDE.md"),
            "docx": os.path.join(DOCS_DIR, "IMPLEMENTATION_GUIDE.docx"),
            "html": os.path.join(DOCS_DIR, "IMPLEMENTATION_GUIDE_GoogleDocs_Ready.html"),
            "title": "NEXUSEDU DEEP TECHNICAL IMPLEMENTATION GUIDE",
            "subtitle": "Master Technical Implementation, Package Integration & Subsystems Deep-Dive"
        },
        {
            "md": os.path.join(DOCS_DIR, "STUDY_GUIDE.md"),
            "docx": os.path.join(DOCS_DIR, "STUDY_GUIDE.docx"),
            "html": os.path.join(DOCS_DIR, "STUDY_GUIDE_GoogleDocs_Ready.html"),
            "title": "NEXUSEDU SYSTEM & ARCHITECTURE STUDY GUIDE",
            "subtitle": "Master 3-Tier Architecture, 12 Core Modules & Technical Implementation"
        },
        {
            "md": os.path.join(DOCS_DIR, "VIVA_AND_DEMO_GUIDE.md"),
            "docx": os.path.join(DOCS_DIR, "VIVA_AND_DEMO_GUIDE.docx"),
            "html": os.path.join(DOCS_DIR, "VIVA_AND_DEMO_GUIDE_GoogleDocs_Ready.html"),
            "title": "NEXUSEDU MASTER VIVA & DEMONSTRATION GUIDE",
            "subtitle": "Comprehensive Academic Defense, System Q&A & 9-Act Live Demo Script"
        },
        {
            "md": os.path.join(DOCS_DIR, "SRS_DOCUMENT.md"),
            "docx": os.path.join(DOCS_DIR, "SRS_DOCUMENT.docx"),
            "html": os.path.join(DOCS_DIR, "SRS_DOCUMENT_GoogleDocs_Ready.html"),
            "title": "SOFTWARE REQUIREMENT SPECIFICATION (SRS)",
            "subtitle": "NexusEdu: Explain-and-Teach (E-T) Peer Learning & Tutoring Platform"
        }
    ]

    for g in guides:
        if os.path.exists(g["md"]):
            markdown_to_docx(g["md"], g["docx"], g["title"], g["subtitle"])
            markdown_to_google_docs_html(g["md"], g["html"], g["title"], g["subtitle"])

if __name__ == "__main__":
    main()
