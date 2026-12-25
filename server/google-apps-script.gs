/**
 * Google Apps Script Web App — gửi thiệp trực tiếp từ chính Gmail của bạn qua HTTPS (port 443).
 * Miễn phí 100%, không cần thẻ tín dụng, không cần tên miền riêng, KHÔNG bị Railway chặn!
 *
 * Cách cài (chỉ mất 60 giây):
 * 1. Mở https://script.google.com bằng tài khoản Gmail gửi thư (duymanh06206@gmail.com)
 * 2. Nhấn "Dự án mới" (New project), dán toàn bộ mã này vào Code.gs rồi Lưu.
 * 3. Nhấn "Triển khai" (Deploy) → "Tạo bản triển khai mới" (New deployment)
 *    - Loại: "Ứng dụng web" (Web app)
 *    - Thực thi dưới tư cách (Execute as): "Tôi" (Me)
 *    - Ai có quyền truy cập (Who has access): "Bất kỳ ai" (Anyone)
 * 4. Nhấn Triển khai, cấp quyền gửi Gmail, copy URL dạng https://script.google.com/macros/s/.../exec
 * 5. Gửi URL đó cho tôi (hoặc gắn vào biến môi trường GAS_EMAIL_URL trên Railway) là XONG!
 */
function doPost(e) {
  try {
    var payload = JSON.parse(e.postData.contents || '{}');
    var to = String(payload.to || '').trim();
    var subject = String(payload.subject || 'Chúc Mừng Năm Mới 2027!').trim();
    var htmlBody = String(payload.html || '');
    var textBody = String(payload.text || '');
    var fromName = String(payload.fromName || 'Đêm Hội Pháo Hoa 2027');

    if (!to || to.indexOf('@') === -1) {
      return jsonResponse({ ok: false, error: 'Email người nhận không hợp lệ' });
    }

    var options = {
      name: fromName,
      htmlBody: htmlBody,
    };

    if (payload.imageBase64) {
      var blob = Utilities.newBlob(
        Utilities.base64Decode(payload.imageBase64),
        'image/png',
        payload.imageName || 'thiep-chuc-mung-2027.png'
      );
      options.inlineImages = {
        'newyear-card-2027@fireworks': blob,
      };
      options.attachments = [blob];
    }

    GmailApp.sendEmail(to, subject, textBody, options);
    return jsonResponse({ ok: true });
  } catch (err) {
    return jsonResponse({ ok: false, error: String(err) });
  }
}

function jsonResponse(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(
    ContentService.MimeType.JSON
  );
}
