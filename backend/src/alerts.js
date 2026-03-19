// ============================================================
//  alerts.js  —  Telegram Bot + Email notifications
//  Fires when a viral post is detected
// ============================================================

const nodemailer = require("nodemailer");

// ── Telegram ────────────────────────────────────────────────

const TELEGRAM_TOKEN = process.env.TELEGRAM_BOT_TOKEN;
const TELEGRAM_CHAT = process.env.TELEGRAM_CHAT_ID;

async function sendTelegram(message) {
  if (!TELEGRAM_TOKEN || !TELEGRAM_CHAT) {
    console.warn("[Alerts] Telegram not configured, skipping");
    return false;
  }

  const url = `https://api.telegram.org/bot${TELEGRAM_TOKEN}/sendMessage`;
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      chat_id: TELEGRAM_CHAT,
      text: message,
      parse_mode: "HTML",
      disable_web_page_preview: false,
    }),
  });

  const data = await res.json();
  if (!data.ok) {
    console.error("[Telegram] Error:", data.description);
    return false;
  }
  console.log(`[Telegram] Alert sent for message`);
  return true;
}

async function sendTelegramPhoto(imageUrl, caption) {
  if (!TELEGRAM_TOKEN || !TELEGRAM_CHAT) return false;

  const url = `https://api.telegram.org/bot${TELEGRAM_TOKEN}/sendPhoto`;
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      chat_id: TELEGRAM_CHAT,
      photo: imageUrl,
      caption,
      parse_mode: "HTML",
    }),
  });

  const data = await res.json();
  return data.ok;
}

// ── Email ────────────────────────────────────────────────────

const mailer = nodemailer.createTransport({
  service: "SendGrid",
  auth: {
    user: "apikey",
    pass: process.env.SENDGRID_API_KEY,
  },
});

async function sendEmail(subject, htmlBody) {
  if (!process.env.SENDGRID_API_KEY) {
    console.warn("[Alerts] Email not configured, skipping");
    return false;
  }

  await mailer.sendMail({
    from: process.env.ALERT_FROM_EMAIL || "alerts@viralsense.app",
    to: process.env.ALERT_TO_EMAIL,
    subject,
    html: htmlBody,
  });

  console.log(`[Email] Alert sent: ${subject}`);
  return true;
}

// ── Alert Builder ────────────────────────────────────────────

/**
 * Fire all configured alert channels for a viral post
 * @param {ScoredPost} post
 */
async function fireViralAlert(post) {
  const score = post.viralScore || post.viral_score;
  const likes = fmtNum(post.likes);
  const comments = fmtNum(post.comments);
  const engRate = post.eng_rate || post.scoring?.engRate || "?";
  const url = post.url || `https://www.instagram.com/p/${post.short_code}/`;

  // ── Telegram Message ──────────────────────────────────────
  const tgMsg = [
    `🔥 <b>VIRAL POST DETECTED</b>`,
    ``,
    `👤 <b>@${post.username}</b>`,
    `📊 Viral Score: <b>${score}%</b>`,
    `❤️  Likes: <b>${likes}</b>`,
    `💬 Comments: <b>${comments}</b>`,
    `📈 Eng. Rate: <b>${engRate}%</b>`,
    `📸 Type: ${post.type}`,
    ``,
    `🔗 <a href="${url}">View Post on Instagram</a>`,
    ``,
    `⏰ Detected at ${new Date().toLocaleTimeString()}`,
  ].join("\n");

  const channels = [];

  const tgSent = await sendTelegram(tgMsg);
  if (tgSent) {
    channels.push("telegram");
    // Also try to send the post image
    if (post.display_url || post.displayUrl) {
      await sendTelegramPhoto(
        post.display_url || post.displayUrl,
        `@${post.username} — Score: ${score}% | ${likes} likes`,
      ).catch(() => {});
    }
  }

  // ── Email ─────────────────────────────────────────────────
  const emailHtml = `
    <div style="font-family:sans-serif;max-width:600px;margin:0 auto;background:#0a0a0a;color:#fff;border-radius:16px;overflow:hidden">
      <div style="background:linear-gradient(135deg,#833ab4,#fd1d1d);padding:24px;text-align:center">
        <h1 style="margin:0;font-size:28px">🔥 Viral Post Detected</h1>
        <p style="margin:8px 0 0;opacity:0.9">ViralSense Alert</p>
      </div>
      <div style="padding:24px">
        <div style="background:#1c1c1e;border-radius:12px;padding:20px;margin-bottom:16px">
          <div style="font-size:22px;font-weight:700;color:#ff2d55;margin-bottom:4px">@${post.username}</div>
          <div style="color:#8e8e93;font-size:14px">Viral Score: <strong style="color:#ff9f0a">${score}%</strong></div>
        </div>
        <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin-bottom:20px">
          ${[
            ["❤️ Likes", likes],
            ["💬 Comments", comments],
            ["📈 Eng. Rate", engRate + "%"],
          ]
            .map(
              ([l, v]) =>
                `<div style="background:#2c2c2e;border-radius:10px;padding:14px;text-align:center">
               <div style="font-size:20px;font-weight:700">${v}</div>
               <div style="font-size:11px;color:#636366;margin-top:4px">${l}</div>
             </div>`,
            )
            .join("")}
        </div>
        <a href="${url}" style="display:block;background:linear-gradient(135deg,#833ab4,#fd1d1d);color:#fff;text-decoration:none;text-align:center;padding:14px;border-radius:10px;font-weight:700">
          View Post on Instagram →
        </a>
      </div>
    </div>`;

  const emailSent = await sendEmail(
    `🔥 Viral Post: @${post.username} (Score: ${score}%)`,
    emailHtml,
  );
  if (emailSent) channels.push("email");

  return channels;
}

function fmtNum(n) {
  if (n >= 1_000_000) return (n / 1_000_000).toFixed(1) + "M";
  if (n >= 1_000) return (n / 1_000).toFixed(1) + "K";
  return String(n);
}

module.exports = { fireViralAlert, sendTelegram, sendEmail };
