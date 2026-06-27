/**
 * Forgot Password — OTP Email
 * Sent when a user requests a password reset
 */
const forgotPasswordTemplate = ({ name, otp, expiryMinutes = 15 }) => `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8"/>
  <meta name="viewport" content="width=device-width, initial-scale=1.0"/>
  <title>Password Reset OTP</title>
  <style>
    body{margin:0;padding:0;background:#f0f4f8;font-family:'Segoe UI',Arial,sans-serif;}
    .wrap{max-width:600px;margin:40px auto;background:#fff;border-radius:16px;overflow:hidden;box-shadow:0 4px 24px rgba(0,0,0,.08);}
    .head{background:linear-gradient(135deg,#1a1a2e 0%,#16213e 50%,#0f3460 100%);padding:40px 32px;text-align:center;}
    .head h1{color:#e8c97e;font-size:24px;margin:0;letter-spacing:1px;}
    .head p{color:#a8b2c1;font-size:14px;margin:8px 0 0;}
    .body{padding:40px 32px;}
    .greeting{font-size:18px;color:#1a1a2e;font-weight:600;margin-bottom:16px;}
    .msg{color:#4a5568;font-size:15px;line-height:1.7;margin-bottom:32px;}
    .otp-box{background:linear-gradient(135deg,#f7f3e8,#fdf6e0);border:2px dashed #e8c97e;border-radius:12px;padding:28px;text-align:center;margin-bottom:32px;}
    .otp-label{font-size:13px;color:#718096;text-transform:uppercase;letter-spacing:1.5px;margin-bottom:12px;}
    .otp-code{font-size:42px;font-weight:800;color:#1a1a2e;letter-spacing:10px;}
    .expiry{font-size:13px;color:#e53e3e;margin-top:12px;font-weight:500;}
    .warn{background:#fff5f5;border-left:4px solid #fc8181;padding:16px 20px;border-radius:8px;margin-bottom:32px;}
    .warn p{margin:0;color:#742a2a;font-size:14px;line-height:1.6;}
    .foot{background:#f7f9fc;padding:24px 32px;text-align:center;border-top:1px solid #e2e8f0;}
    .foot p{margin:0;color:#a0aec0;font-size:12px;line-height:1.8;}
    .brand{color:#e8c97e;font-weight:700;}
  </style>
</head>
<body>
  <div class="wrap">
    <div class="head">
      <h1>🎓 Campus Exchange Hub</h1>
      <p>Reuse. Share. Save. Learn.</p>
    </div>
    <div class="body">
      <p class="greeting">Hello, ${name}!</p>
      <p class="msg">
        We received a request to reset the password for your account.
        Use the One-Time Password below to proceed. Do not share this code with anyone.
      </p>
      <div class="otp-box">
        <p class="otp-label">Your OTP Code</p>
        <div class="otp-code">${otp}</div>
        <p class="expiry">⏱ Expires in ${expiryMinutes} minutes</p>
      </div>
      <div class="warn">
        <p>⚠️ If you did not request a password reset, please ignore this email. Your account remains secure.</p>
      </div>
    </div>
    <div class="foot">
      <p>This is an automated message from <span class="brand">Campus Exchange Hub</span>.<br/>
      Please do not reply to this email.</p>
    </div>
  </div>
</body>
</html>
`.trim();


/**
 * Reservation Confirmation Email
 * Sent to the buyer when a seller confirms their reservation
 */
const reservationConfirmationTemplate = ({
  buyerName,
  sellerName,
  productTitle,
  pickupLocation,
  pickupDate,
  pickupTime,
}) => `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8"/>
  <meta name="viewport" content="width=device-width, initial-scale=1.0"/>
  <title>Reservation Confirmed</title>
  <style>
    body{margin:0;padding:0;background:#f0f4f8;font-family:'Segoe UI',Arial,sans-serif;}
    .wrap{max-width:600px;margin:40px auto;background:#fff;border-radius:16px;overflow:hidden;box-shadow:0 4px 24px rgba(0,0,0,.08);}
    .head{background:linear-gradient(135deg,#1a1a2e 0%,#16213e 50%,#0f3460 100%);padding:40px 32px;text-align:center;}
    .head h1{color:#e8c97e;font-size:24px;margin:0;letter-spacing:1px;}
    .badge{display:inline-block;background:#c6f6d5;color:#22543d;padding:6px 20px;border-radius:50px;font-weight:700;font-size:14px;margin-top:12px;}
    .body{padding:40px 32px;}
    .greeting{font-size:18px;color:#1a1a2e;font-weight:600;margin-bottom:16px;}
    .msg{color:#4a5568;font-size:15px;line-height:1.7;margin-bottom:24px;}
    .card{background:#f7f9fc;border-radius:12px;padding:24px;margin-bottom:24px;}
    .row{display:flex;justify-content:space-between;align-items:center;padding:10px 0;border-bottom:1px solid #e2e8f0;}
    .row:last-child{border-bottom:none;}
    .lbl{color:#718096;font-size:13px;font-weight:600;text-transform:uppercase;letter-spacing:.5px;}
    .val{color:#1a1a2e;font-size:14px;font-weight:500;text-align:right;max-width:60%;}
    .note{background:#ebf8ff;border-left:4px solid #63b3ed;padding:16px 20px;border-radius:8px;}
    .note p{margin:0;color:#2c5282;font-size:14px;line-height:1.6;}
    .foot{background:#f7f9fc;padding:24px 32px;text-align:center;border-top:1px solid #e2e8f0;}
    .foot p{margin:0;color:#a0aec0;font-size:12px;line-height:1.8;}
    .brand{color:#e8c97e;font-weight:700;}
  </style>
</head>
<body>
  <div class="wrap">
    <div class="head">
      <h1>🎓 Campus Exchange Hub</h1>
      <span class="badge">✅ Reservation Confirmed</span>
    </div>
    <div class="body">
      <p class="greeting">Hello, ${buyerName}!</p>
      <p class="msg">
        Your reservation has been confirmed by <strong>${sellerName}</strong>.
        Here are your pickup details. Payment is to be made directly to the seller at pickup.
      </p>
      <div class="card">
        <div class="row">
          <span class="lbl">Item</span>
          <span class="val">${productTitle}</span>
        </div>
        <div class="row">
          <span class="lbl">Seller</span>
          <span class="val">${sellerName}</span>
        </div>
        <div class="row">
          <span class="lbl">Pickup Location</span>
          <span class="val">${pickupLocation}</span>
        </div>
        <div class="row">
          <span class="lbl">Date</span>
          <span class="val">${pickupDate}</span>
        </div>
        <div class="row">
          <span class="lbl">Time</span>
          <span class="val">${pickupTime}</span>
        </div>
        <div class="row">
          <span class="lbl">Payment</span>
          <span class="val">Cash — Pay at Pickup</span>
        </div>
      </div>
      <div class="note">
        <p>📌 Please be on time. To cancel, use your reservations dashboard at least 2 hours before pickup.</p>
      </div>
    </div>
    <div class="foot">
      <p>This is an automated message from <span class="brand">Campus Exchange Hub</span>.<br/>
      Please do not reply to this email.</p>
    </div>
  </div>
</body>
</html>
`.trim();


/**
 * New Message Notification Email
 * Sent when a user receives a chat message while offline
 */
const newMessageTemplate = ({ recipientName, senderName, productTitle, previewText }) => `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8"/>
  <meta name="viewport" content="width=device-width, initial-scale=1.0"/>
  <title>New Message</title>
  <style>
    body{margin:0;padding:0;background:#f0f4f8;font-family:'Segoe UI',Arial,sans-serif;}
    .wrap{max-width:600px;margin:40px auto;background:#fff;border-radius:16px;overflow:hidden;box-shadow:0 4px 24px rgba(0,0,0,.08);}
    .head{background:linear-gradient(135deg,#1a1a2e 0%,#16213e 50%,#0f3460 100%);padding:36px 32px;text-align:center;}
    .head h1{color:#e8c97e;font-size:24px;margin:0;}
    .body{padding:40px 32px;}
    .greeting{font-size:18px;color:#1a1a2e;font-weight:600;margin-bottom:16px;}
    .bubble{background:#f0f4f8;border-radius:12px;padding:20px 24px;margin:24px 0;border-left:4px solid #e8c97e;}
    .bubble .sender{font-size:12px;color:#718096;margin-bottom:8px;font-weight:600;text-transform:uppercase;}
    .bubble .preview{color:#2d3748;font-size:15px;line-height:1.6;}
    .context{font-size:13px;color:#718096;margin-top:4px;}
    .cta{text-align:center;margin-top:32px;}
    .btn{display:inline-block;background:linear-gradient(135deg,#1a1a2e,#0f3460);color:#e8c97e;padding:14px 32px;border-radius:8px;text-decoration:none;font-weight:700;font-size:15px;}
    .foot{background:#f7f9fc;padding:24px 32px;text-align:center;border-top:1px solid #e2e8f0;}
    .foot p{margin:0;color:#a0aec0;font-size:12px;line-height:1.8;}
    .brand{color:#e8c97e;font-weight:700;}
  </style>
</head>
<body>
  <div class="wrap">
    <div class="head">
      <h1>🎓 Campus Exchange Hub</h1>
    </div>
    <div class="body">
      <p class="greeting">Hello, ${recipientName}!</p>
      <p style="color:#4a5568;font-size:15px;line-height:1.7;">
        You have a new message from <strong>${senderName}</strong>
        ${productTitle ? `regarding <strong>${productTitle}</strong>` : ''}.
      </p>
      <div class="bubble">
        <div class="sender">${senderName}</div>
        <div class="preview">${previewText}</div>
      </div>
      <div class="cta">
        <a href="${process.env.FRONTEND_URL}/pages/chat.html" class="btn">View Message →</a>
      </div>
    </div>
    <div class="foot">
      <p>This is an automated message from <span class="brand">Campus Exchange Hub</span>.<br/>
      Please do not reply to this email.</p>
    </div>
  </div>
</body>
</html>
`.trim();


module.exports = {
  forgotPasswordTemplate,
  reservationConfirmationTemplate,
  newMessageTemplate,
};