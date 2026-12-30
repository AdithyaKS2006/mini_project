from reportlab.pdfgen import canvas
from reportlab.lib.pagesizes import A4
from reportlab.lib.units import cm
from reportlab.lib import colors
from io import BytesIO
from django.utils import timezone
import qrcode
import base64

def generate_evidence_certificate(evidence) -> bytes:
    """
    Generate a court-admissible PDF certificate for digital evidence.
    
    The certificate contains:
    - Evidence details (filename, hash, timestamps)
    - Blockchain transaction proof
    - QR code for instant verification
    - Officer signature block
    - Case reference
    """
    buffer = BytesIO()
    c = canvas.Canvas(buffer, pagesize=A4)
    width, height = A4

    # ── Header ───────────────────────────────────────
    c.setFillColorRGB(0.05, 0.05, 0.15)
    c.rect(0, height - 4*cm, width, 4*cm, fill=True, stroke=False)
    
    c.setFillColor(colors.white)
    c.setFont('Helvetica-Bold', 18)
    c.drawCentredString(width/2, height - 1.5*cm, 
                        'DIGITAL EVIDENCE INTEGRITY CERTIFICATE')
    
    c.setFont('Helvetica', 10)
    c.drawCentredString(width/2, height - 2.2*cm,
                        'CyberNyaya Platform | Admissible under Section 65B Indian Evidence Act')
    
    c.setFont('Helvetica', 9)
    c.setFillColor(colors.lightgrey)
    c.drawCentredString(width/2, height - 2.8*cm,
                        f'Certificate Generated: {timezone.now().strftime("%d %B %Y at %H:%M:%S IST")}')

    # ── Case Details ──────────────────────────────────
    y = height - 5.5*cm
    c.setFillColor(colors.black)
    
    def draw_field(label, value, y_pos):
        c.setFont('Helvetica-Bold', 9)
        c.setFillColor(colors.darkgrey)
        c.drawString(2*cm, y_pos, label.upper() + ':')
        c.setFont('Helvetica', 10)
        c.setFillColor(colors.black)
        c.drawString(6*cm, y_pos, str(value) if value else 'N/A')
        return y_pos - 0.7*cm
    
    y = draw_field('Case Number', evidence.case_number, y)
    y = draw_field('Evidence Category', 
                   evidence.get_evidence_category_display(), y)
    y = draw_field('File Name', evidence.filename, y)
    y = draw_field('File Size', f'{evidence.file_size_bytes:,} bytes', y)
    y = draw_field('Collected By', 
                   f'{evidence.custodian.get_full_name()} '
                   f'(Badge: {evidence.officer_badge_number})', y)
    y = draw_field('Collection Location', evidence.collection_location, y)
    y = draw_field('Device Seized From', evidence.device_seized_from, y)
    
    y -= 0.5*cm
    
    # ── Hash Section ──────────────────────────────────
    c.setFillColorRGB(0.95, 0.98, 0.95)
    c.rect(1.5*cm, y - 2.5*cm, width - 3*cm, 2.5*cm, 
           fill=True, stroke=True)
    
    c.setFillColor(colors.black)
    c.setFont('Helvetica-Bold', 10)
    c.drawString(2*cm, y - 0.6*cm, 'SHA-256 CRYPTOGRAPHIC HASH (Evidence Fingerprint):')
    
    c.setFont('Courier', 8)
    c.setFillColorRGB(0.1, 0.4, 0.1)
    # Split hash across 2 lines for readability
    hash_val = evidence.file_hash_sha256
    c.drawString(2*cm, y - 1.2*cm, hash_val[:32])
    c.drawString(2*cm, y - 1.7*cm, hash_val[32:])
    
    y -= 3.2*cm
    
    # ── Blockchain Proof ──────────────────────────────
    c.setFillColor(colors.black)
    c.setFont('Helvetica-Bold', 10)
    c.drawString(2*cm, y, 'BLOCKCHAIN IMMUTABILITY PROOF:')
    y -= 0.6*cm
    
    c.setFont('Helvetica', 9)
    if evidence.tx_hash:
        c.drawString(2*cm, y, f'Transaction Hash: {evidence.tx_hash}')
        y -= 0.5*cm
        c.drawString(2*cm, y, f'Network: Polygon Mumbai Testnet')
        y -= 0.5*cm
        c.drawString(2*cm, y, 
                     f'Verify at: https://mumbai.polygonscan.com/tx/{evidence.tx_hash}')
    else:
        c.setFillColor(colors.orange)
        c.drawString(2*cm, y, 
                     'Blockchain anchoring pending — '
                     'hash computed and recorded locally')
    
    y -= 1.5*cm
    
    # ── QR Code ──────────────────────────────────────
    verify_url = (
        f'http://cybersandbox.local/verify/{evidence.id}/'
        f'?hash={evidence.file_hash_sha256}'
    )
    
    qr = qrcode.QRCode(version=1, box_size=4, border=2)
    qr.add_data(verify_url)
    qr.make(fit=True)
    qr_img = qr.make_image(fill_color='black', back_color='white')
    
    qr_buffer = BytesIO()
    qr_img.save(qr_buffer, format='PNG')
    qr_buffer.seek(0)
    
    from reportlab.lib.utils import ImageReader
    qr_reader = ImageReader(qr_buffer)
    c.drawImage(qr_reader, width - 6*cm, y - 4*cm, 4*cm, 4*cm)
    
    c.setFont('Helvetica', 8)
    c.setFillColor(colors.black)
    c.drawCentredString(width - 4*cm, y - 4.4*cm, 'Scan to verify')
    c.drawCentredString(width - 4*cm, y - 4.8*cm, 'integrity instantly')
    
    # ── Legal Statement ───────────────────────────────
    y -= 1*cm
    c.setFillColorRGB(0.95, 0.95, 1.0)
    c.rect(1.5*cm, y - 3*cm, width - 3*cm, 3*cm, 
           fill=True, stroke=True)
    
    c.setFillColor(colors.black)
    c.setFont('Helvetica-Bold', 9)
    c.drawString(2*cm, y - 0.5*cm, 'LEGAL CERTIFICATION:')
    
    c.setFont('Helvetica', 8)
    legal_text = (
        'This certificate confirms that the digital evidence identified above was '
        'cryptographically hashed at the time of collection. The SHA-256 hash '
        'constitutes a digital fingerprint that will change if even a single bit '
        'of the file is modified. This certificate is admissible as electronic '
        'evidence under Section 65B of the Indian Evidence Act, 1872 and satisfies '
        'the requirements of the Information Technology Act, 2000.'
    )
    
    # Word wrap the legal text
    from reportlab.lib.styles import getSampleStyleSheet
    from reportlab.platypus import Paragraph
    
    lines = []
    words = legal_text.split()
    line = ''
    for word in words:
        test = (line + ' ' + word).strip()
        if c.stringWidth(test, 'Helvetica', 8) < (width - 4*cm):
            line = test
        else:
            lines.append(line)
            line = word
    if line:
        lines.append(line)
    
    for i, line in enumerate(lines[:4]):
        c.drawString(2*cm, y - 1.0*cm - i*0.4*cm, line)
    
    # ── Signature Block ───────────────────────────────
    y -= 4*cm
    c.setFont('Helvetica', 9)
    c.line(2*cm, y, 8*cm, y)
    c.line(width - 8*cm, y, width - 2*cm, y)
    
    y -= 0.4*cm
    c.drawString(2*cm, y, 'Investigating Officer Signature')
    c.drawString(width - 8*cm, y, 'Supervising Inspector Signature')
    
    y -= 0.4*cm
    c.drawString(2*cm, y, 
                 f'{evidence.custodian.get_full_name()}, '
                 f'{evidence.collection_location}')
    
    # ── Footer ────────────────────────────────────────
    c.setFillColorRGB(0.05, 0.05, 0.15)
    c.rect(0, 0, width, 1.5*cm, fill=True, stroke=False)
    c.setFillColor(colors.white)
    c.setFont('Helvetica', 7)
    c.drawCentredString(
        width/2, 0.8*cm,
        f'CyberNyaya | Certificate ID: {evidence.id} | '
        f'Verify: cybersandbox.local/verify/{evidence.id}/'
    )
    
    c.save()
    buffer.seek(0)
    return buffer.getvalue()
