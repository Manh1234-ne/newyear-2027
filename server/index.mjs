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
  const ip = req.headers['x-forwarded-for']?.toString().split(',')[0]?.trim() || req.socket.remoteAddress || 'unknown';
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

  if (!EMAIL_RE.test(cleanEmail)) {
    return res.status(400).json({ ok: false, error: 'Địa chỉ email người nhận không hợp lệ.' });
  }
  if (cleanMessage.length < 4) {
    return res.status(400).json({ ok: false, error: 'Lời chúc quá ngắn (tối thiểu 4 ký tự).' });
  }

  // Optional CID-embedded PNG greeting card rendered by the client canvas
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
      cid: 'newyear-card-2027@fireworks',
    });
    hasCardImage = true;
  }

  const subject = `✨ Chúc Mừng Năm Mới 2027, ${cleanRecipient}! – Thiệp từ ${cleanSender}`;
  const html = `
<!doctype html>
<html lang="vi">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${escapeHtml(subject)}</title>
  </head>
  <body style="margin:0;padding:24px;background-color:#040615;font-family:'Segoe UI',Arial,sans-serif;color:#fef3c7;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:640px;margin:0 auto;background:linear-gradient(155deg,#070b24 0%,#160c36 58%,#090b22 100%);border:1px solid rgba(251,191,36,0.4);border-radius:20px;overflow:hidden;">
      <tr>
        <td style="padding:28px 28px 16px;text-align:center;">
          <p style="margin:0;font-size:11px;letter-spacing:0.26em;text-transform:uppercase;color:#fcd34d;font-weight:700;">
            ✨ ĐÊM HỘI PHÁO HOA 2027 ✨
          </p>
          <h1 style="margin:10px 0 0;font-size:32px;line-height:1.15;color:#fde68a;font-family:Georgia,serif;">
            HAPPY NEW YEAR 2027
          </h1>
          <p style="margin:10px 0 0;font-size:14px;color:#e2e8f0;">
            Thân gửi <strong style="color:#fde68a;">${escapeHtml(cleanRecipient)}</strong>
          </p>
        </td>
      </tr>
      ${
        hasCardImage
          ? `<tr>
        <td style="padding:0 24px 16px;text-align:center;">
          <img src="cid:newyear-card-2027@fireworks" alt="Thiệp chúc mừng năm mới 2027" style="width:100%;max-width:580px;height:auto;border-radius:14px;border:1px solid rgba(253,224,71,0.35);display:block;margin:0 auto;" />
        </td>
      </tr>`
          : ''
      }
      <tr>
        <td style="padding:8px 32px 20px;text-align:center;">
          <p style="margin:0;font-size:18px;line-height:1.65;color:#fffbeb;font-style:italic;font-family:Georgia,serif;">
            “${escapeHtml(cleanMessage)}”
          </p>
          <p style="margin:16px 0 0;font-size:13px;letter-spacing:0.14em;text-transform:uppercase;color:#fcd34d;font-weight:700;">
            — ${escapeHtml(cleanSender)} —
          </p>
        </td>
      </tr>
      <tr>
        <td style="padding:8px 28px 30px;text-align:center;">
          <a href="${escapeHtml(safeShareUrl)}" target="_blank" rel="noopener noreferrer" style="display:inline-block;padding:14px 30px;border-radius:999px;background:linear-gradient(135deg,#ffd66b,#f59e0b);color:#0f172a;font-size:13px;font-weight:800;letter-spacing:0.12em;text-transform:uppercase;text-decoration:none;">
            Mở thiệp pháo hoa động 2027
          </a>
          <p style="margin:16px 0 0;font-size:11px;color:#94a3b8;">
            Chào năm mới – Khởi đầu mới – Thành công mới
          </p>
        </td>
      </tr>
    </table>
  </body>
</html>`.trim();

  const text = [
    `Thân gửi ${cleanRecipient},`,
    '',
    'HAPPY NEW YEAR 2027!',
    '',
    `"${cleanMessage}"`,
    '',
    `Mở thiệp pháo hoa động tại: ${safeShareUrl}`,
    '',
    `— ${cleanSender}`,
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
  console.log(`[NewYear2027 Email API] Listening on http://localhost:${PORT} (SMTP configured: ${isSmtpConfigured})`);
});
