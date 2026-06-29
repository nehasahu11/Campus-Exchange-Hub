const forgotPasswordTemplate = ({ name, otp }) => `
<!DOCTYPE html>
<html>
<head><meta charset="UTF-8"/></head>
<body style="font-family:Arial,sans-serif;background:#f7f9fc;padding:40px 0;">
  <div style="max-width:480px;margin:0 auto;background:#fff;border-radius:16px;
              box-shadow:0 4px 24px rgba(0,0,0,.1);overflow:hidden;">
    <div style="background:linear-gradient(135deg,#1a1a2e,#0f3460);padding:32px;text-align:center;">
      <h1 style="color:#e8c97e;margin:0;font-size:24px;">Campus Exchange Hub</h1>
      <p style="color:rgba(255,255,255,.7);margin:8px 0 0;">Password Reset Request</p>
    </div>
    <div style="padding:32px;">
      <p style="color:#2d3748;font-size:16px;">Hi ${name},</p>
      <p style="color:#4a5568;line-height:1.6;">
        We received a request to reset your password. Use the OTP below:
      </p>
      <div style="background:#f7f9fc;border-radius:12px;padding:24px;text-align:center;margin:24px 0;">
        <div style="font-size:40px;font-weight:900;letter-spacing:12px;color:#1a1a2e;">
          ${otp}
        </div>
        <p style="color:#a0aec0;font-size:13px;margin:8px 0 0;">
          Valid for 15 minutes · Single use only
        </p>
      </div>
      <p style="color:#718096;font-size:14px;line-height:1.6;">
        If you did not request this, ignore this email. Your account is safe.
      </p>
    </div>
    <div style="background:#f7f9fc;padding:20px;text-align:center;">
      <p style="color:#a0aec0;font-size:13px;margin:0;">
        © 2025 Campus Exchange Hub
      </p>
    </div>
  </div>
</body>
</html>
`;

const reservationConfirmationTemplate = ({
  buyerName, sellerName, productTitle, pickupLocation, pickupDate, pickupTime,
}) => `
<!DOCTYPE html>
<html>
<head><meta charset="UTF-8"/></head>
<body style="font-family:Arial,sans-serif;background:#f7f9fc;padding:40px 0;">
  <div style="max-width:480px;margin:0 auto;background:#fff;border-radius:16px;
              box-shadow:0 4px 24px rgba(0,0,0,.1);overflow:hidden;">
    <div style="background:linear-gradient(135deg,#1a1a2e,#0f3460);padding:32px;text-align:center;">
      <h1 style="color:#e8c97e;margin:0;font-size:24px;">Reservation Confirmed!</h1>
    </div>
    <div style="padding:32px;">
      <p style="color:#2d3748;font-size:16px;">Hi ${buyerName},</p>
      <p style="color:#4a5568;line-height:1.6;">
        Great news! <strong>${sellerName}</strong> has confirmed your reservation for:
      </p>
      <div style="background:#f7f9fc;border-radius:12px;padding:20px;margin:20px 0;">
        <div style="font-weight:700;font-size:18px;color:#1a1a2e;margin-bottom:12px;">
          ${productTitle}
        </div>
        <div style="color:#4a5568;font-size:14px;line-height:2;">
          📍 <strong>Location:</strong> ${pickupLocation}<br/>
          📅 <strong>Date:</strong> ${pickupDate}<br/>
          🕐 <strong>Time:</strong> ${pickupTime}
        </div>
      </div>
      <div style="background:#c6f6d5;border-radius:8px;padding:16px;">
        <p style="color:#276749;margin:0;font-size:14px;font-weight:600;">
          💵 Payment: Cash at pickup. No online payment required.
        </p>
      </div>
    </div>
    <div style="background:#f7f9fc;padding:20px;text-align:center;">
      <p style="color:#a0aec0;font-size:13px;margin:0;">
        © 2025 Campus Exchange Hub
      </p>
    </div>
  </div>
</body>
</html>
`;

module.exports = { forgotPasswordTemplate, reservationConfirmationTemplate };