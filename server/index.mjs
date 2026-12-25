import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import nodemailer from 'nodemailer';

const PORT = Number(process.env.PORT || 3001);
const SMTP_HOST = process.env.SMTP_HOST || 'smtp.gmail.com';
const SMTP_PORT = Number(process.env.SMTP_PORT || 465);
const SMTP_SECURE = String(process.env.SMTP_SECURE ?? 'true').toLowerCase() === 'true';
const SMTP_USER = process.env.SMTP_USER || '';
const SMTP_PASS = process.env.SMTP_PASS || '';
const FROM_NAME = process.env.SMTP_FROM_NAME || 'Đêm Hội Pháo Hoa 2027';

const DEFAULT_ORIGINS = [
  'https://manh1234-ne.github.io',
  'http://localhost:5173',
  'http://localhost:4173',
  'http://127.0.0.1:5173',
  'http://127.0.0.1:4173',
];
const envOrigins = (process.env.ALLOWED_ORIGINS || '')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);
const ALLOWED_ORIGINS = new Set([...DEFAULT_ORIGINS, ...envOrigins]);

const EMAIL_THEME_STYLES = {
  'imperial-gold': {
    outerBg: '#030512',
    cardBg: '#0b1030',
    panelBg: '#11163c',
    border: '#d9a441',
    accent: '#fde68a',
    muted: '#f5cb6e',
    btnBg: '#f59e0b',
    btnText: '#0f172a',
    name: 'Đêm Vàng Hoàng Gia',
  },
  'crimson-lantern': {
    outerBg: '#11030a',
    cardBg: '#2e0917',
    panelBg: '#3e0d20',
    border: '#e8a84a',
    accent: '#ffe082',
    muted: '#fda4af',
    btnBg: '#f59e0b',
    btnText: '#1a060e',
    name: 'Đỏ Son Phú Quý',
  },
  'aurora-violet': {
    outerBg: '#060318',
    cardBg: '#190f42',
    panelBg: '#241658',
    border: '#c084fc',
    accent: '#f5d0fe',
    muted: '#e9d5ff',
    btnBg: '#e879f9',
    btnText: '#110524',
    name: 'Cực Quang Huyền Bí',
  },
  'sapphire-star': {
    outerBg: '#020814',
    cardBg: '#0a1f42',
    panelBg: '#0f2b57',
    border: '#7dd3fc',
    accent: '#e0f2fe',
    muted: '#bae6fd',
    btnBg: '#38bdf8',
    btnText: '#082f49',
    name: 'Sao Đêm Xanh Ngọc',
  },
};

const app = express();
app.use(express.json({ limit: '5mb' }));
app.use(
  cors({
    origin(origin, cb) {
      if (!origin || ALLOWED_ORIGINS.has(origin)) {
        cb(null, true);
      } else {
        cb(new Error('Origin not allowed by CORS'));
      }
    },
    methods: ['GET', 'POST', 'OPTIONS'],
  })
);

// Lightweight in-memory rate limit: max 8 emails per 10 minutes per IP
const rateBuckets = new Map();
const RATE_LIMIT_MAX = 8;
const RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000;

function checkRateLimit(ip) {
  const now = Date.now();
  const entry = rateBuckets.get(ip);
  if (!entry || now > entry.resetAt) {
    rateBuckets.set(ip, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
    return true;
  }
  if (entry.count >= RATE_LIMIT_MAX) return false;
  entry.count += 1;
  return true;
}

const isSmtpConfigured = Boolean(SMTP_USER && SMTP_PASS);
const transporter = isSmtpConfigured
  ? nodemailer.createTransport({
      host: SMTP_HOST,
      port: SMTP_PORT,
      secure: SMTP_SECURE,
      auth: {
        user: SMTP_USER,
        pass: SMTP_PASS,
      },
    })
  : null;

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    smtpConfigured: isSmtpConfigured,
    host: SMTP_HOST,
    port: SMTP_PORT,
    secure: SMTP_SECURE,
  });
});

app.post('/api/send-card', async (req, res) => {
  const ip =
    req.headers['x-forwarded-for']?.toString().split(',')[0]?.trim() ||
    req.socket.remoteAddress ||
    'unknown';
  if (!checkRateLimit(ip)) {
    return res.status(429).json({
      ok: false,
      error: 'Bạn đã gửi hơi nhiều email liên tiếp. Vui lòng thử lại sau vài phút nhé.',
    });
  }

  if (!transporter) {
    return res.status(503).json({
      ok: false,
      error: 'Máy chủ chưa cấu hình biến môi trường SMTP_USER / SMTP_PASS.',
    });
  }

  const {
    recipientName = 'Bạn thân mến',
    recipientEmail = '',
    senderName = 'Một người bạn',
    message = '',
    theme = 'imperial-gold',
    shareUrl = 'https://manh1234-ne.github.io/newyear-2027/',
    imageDataUrl = '',
  } = req.body || {};

  const cleanEmail = String(recipientEmail).trim();
  const cleanRecipient = String(recipientName).trim().slice(0, 60) || 'Bạn thân mến';
  const cleanSender = String(senderName).trim().slice(0, 60) || 'Một người bạn';
  const cleanMessage = String(message).trim().slice(0, 400);
  const safeShareUrl =
    typeof shareUrl === 'string' && /^https?:\/\//i.test(shareUrl.trim())
      ? shareUrl.trim()
      : 'https://manh1234-ne.github.io/newyear-2027/';
  const pal = EMAIL_THEME_STYLES[theme] || EMAIL_THEME_STYLES['imperial-gold'];

  if (!EMAIL_RE.test(cleanEmail)) {
    return res.status(400).json({ ok: false, error: 'Địa chỉ email người nhận không hợp lệ.' });
  }
  if (cleanMessage.length < 4) {
    return res.status(400).json({ ok: false, error: 'Lời chúc quá ngắn (tối thiểu 4 ký tự).' });
  }

  // Inline CID PNG greeting card rendered by the client canvas
  const attachments = [];
  let hasCardImage = false;
  if (
    typeof imageDataUrl === 'string' &&
    imageDataUrl.startsWith('data:image/png;base64,') &&
    imageDataUrl.length < 4_500_000
  ) {
    const base64Data = imageDataUrl.replace(/^data:image\/png;base64,/, '');
    attachments.push({
      filename: 'thiep-chuc-mung-2027.png',
      content: Buffer.from(base64Data, 'base64'),
      contentType: 'image/png',
      contentDisposition: 'inline',
      cid: 'newyear-card-2027@fireworks',
    });
    hasCardImage = true;
  }

  const subject = `✨ Chúc Mừng Năm Mới 2027, ${cleanRecipient}! – Thiệp từ ${cleanSender}`;
  const preheader = `${cleanSender} vừa gửi tặng ${cleanRecipient} một tấm thiệp pháo hoa rực rỡ nhân dịp Năm Mới 2027: "${cleanMessage}"`;

  const html = `
<!doctype html>
<html lang="vi">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta name="color-scheme" content="dark light" />
    <meta name="supported-color-schemes" content="dark light" />
    <title>${escapeHtml(subject)}</title>
  </head>
  <body style="margin:0;padding:0;background-color:${pal.outerBg};font-family:'Segoe UI',Roboto,Helvetica,Arial,sans-serif;-webkit-font-smoothing:antialiased;">
    <!-- Hidden inbox preview text -->
    <div style="display:none;max-height:0;overflow:hidden;opacity:0;mso-hide:all;color:transparent;font-size:1px;line-height:1px;">
      ${escapeHtml(preheader)}&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;
    </div>

    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" bgcolor="${pal.outerBg}" style="background-color:${pal.outerBg};width:100%;">
      <tr>
        <td align="center" style="padding:20px 12px 28px;">
          <!-- Outer luxury envelope card -->
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" bgcolor="${pal.cardBg}" style="max-width:620px;width:100%;background-color:${pal.cardBg};border:1px solid ${pal.border};border-radius:24px;overflow:hidden;box-shadow:0 20px 60px rgba(0,0,0,0.65);">
            <!-- Top foil bar -->
            <tr>
              <td height="4" bgcolor="${pal.border}" style="height:4px;background-color:${pal.border};font-size:0;line-height:0;">&nbsp;</td>
            </tr>

            <!-- Header -->
            <tr>
              <td align="center" style="padding:28px 24px 14px;">
                <table role="presentation" cellspacing="0" cellpadding="0" border="0">
                  <tr>
                    <td align="center" style="padding:6px 16px;border-radius:999px;border:1px solid ${pal.border};background-color:${pal.panelBg};">
                      <span style="font-size:10px;letter-spacing:0.22em;text-transform:uppercase;color:${pal.muted};font-weight:700;">
                        ✦ THIỆP CHÚC MỪNG NĂM MỚI 2027 ✦
                      </span>
                    </td>
                  </tr>
                </table>

                <h1 style="margin:16px 0 6px;font-family:Georgia,'Times New Roman',serif;font-size:30px;line-height:1.18;font-weight:900;color:${pal.accent};letter-spacing:0.02em;">
                  HAPPY NEW YEAR 2027
                </h1>
                <p style="margin:0;font-size:14px;line-height:1.5;color:#e2e8f0;">
                  Thân gửi <strong style="color:${pal.accent};">${escapeHtml(cleanRecipient)}</strong>
                </p>
              </td>
            </tr>

            <!-- Inline high-res PNG Card -->
            ${
              hasCardImage
                ? `<tr>
              <td align="center" style="padding:6px 18px 18px;">
                <a href="${escapeHtml(safeShareUrl)}" target="_blank" rel="noopener noreferrer" style="text-decoration:none;display:block;">
                  <img src="cid:newyear-card-2027@fireworks" alt="Thiệp chúc mừng năm mới 2027 từ ${escapeHtml(cleanSender)}" width="580" style="display:block;width:100%;max-width:580px;height:auto;border-radius:16px;border:1px solid ${pal.border};" />
                </a>
              </td>
            </tr>`
                : ''
            }

            <!-- Wish Quote Panel -->
            <tr>
              <td align="center" style="padding:0 20px 18px;">
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" bgcolor="${pal.panelBg}" style="width:100%;background-color:${pal.panelBg};border:1px solid rgba(255,255,255,0.12);border-radius:16px;">
                  <tr>
                    <td align="center" style="padding:22px 24px;">
                      <div style="width:44px;height:2px;background-color:${pal.border};margin:0 auto 14px;font-size:0;line-height:0;">&nbsp;</div>
                      <p style="margin:0;font-family:Georgia,'Times New Roman',serif;font-size:19px;line-height:1.65;color:#fffbeb;font-style:italic;">
                        “${escapeHtml(cleanMessage)}”
                      </p>
                      <div style="width:44px;height:2px;background-color:${pal.border};margin:14px auto 12px;font-size:0;line-height:0;">&nbsp;</div>
                      <p style="margin:0;font-size:12px;letter-spacing:0.18em;text-transform:uppercase;color:${pal.muted};font-weight:700;">
                        — ${escapeHtml(cleanSender)} —
                      </p>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>

            <!-- Bulletproof CTA Button -->
            <tr>
              <td align="center" style="padding:6px 24px 12px;">
                <table role="presentation" cellspacing="0" cellpadding="0" border="0">
                  <tr>
                    <td align="center" bgcolor="${pal.btnBg}" style="border-radius:999px;background-color:${pal.btnBg};">
                      <a href="${escapeHtml(safeShareUrl)}" target="_blank" rel="noopener noreferrer" style="display:inline-block;padding:15px 30px;font-size:13px;font-weight:800;letter-spacing:0.1em;text-transform:uppercase;color:${pal.btnText};text-decoration:none;border-radius:999px;">
                        ✨ Mở thiệp pháo hoa động 2027
                      </a>
                    </td>
                  </tr>
                </table>
                <p style="margin:12px 0 0;font-size:11px;line-height:1.5;color:#cbd5e1;">
                  Bấm nút trên để mở hiệu ứng pháo hoa tương tác dành riêng cho bạn, hoặc lưu ảnh thiệp đính kèm về máy.
                </p>
              </td>
            </tr>

            <!-- Footer -->
            <tr>
              <td align="center" style="padding:18px 24px 26px;border-top:1px solid rgba(255,255,255,0.08);">
                <p style="margin:0 0 4px;font-size:11px;color:${pal.muted};letter-spacing:0.12em;">
                  Chào năm mới • Khởi đầu mới • Thành công mới
                </p>
                <p style="margin:0;font-size:10px;color:#94a3b8;">
                  Mẫu thiệp: ${escapeHtml(pal.name)} · Gửi từ Đêm Hội Pháo Hoa 2027
                </p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`.trim();

  const text = [
    `✨ THIỆP CHÚC MỪNG NĂM MỚI 2027 ✨`,
    '',
    `Thân gửi ${cleanRecipient},`,
    '',
    `"${cleanMessage}"`,
    '',
    `Mở thiệp pháo hoa động dành riêng cho bạn tại:`,
    safeShareUrl,
    '',
    `— ${cleanSender}`,
    `Chào năm mới • Khởi đầu mới • Thành công mới`,
  ].join('\n');

  try {
    const info = await transporter.sendMail({
      from: `"${FROM_NAME}" <${SMTP_USER}>`,
      to: cleanEmail,
      subject,
      text,
      html,
      attachments,
    });
    return res.json({ ok: true, messageId: info.messageId });
  } catch (err) {
    console.error('[SMTP send error]', err);
    return res.status(500).json({
      ok: false,
      error: 'Không thể gửi email qua SMTP. Vui lòng kiểm tra cấu hình SMTP hoặc thử lại sau.',
    });
  }
});

app.listen(PORT, () => {
  console.log(
    `[NewYear2027 Email API] Listening on http://localhost:${PORT} (SMTP configured: ${isSmtpConfigured})`
  );
});
