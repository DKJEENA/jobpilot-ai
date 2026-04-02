import { Router } from 'express';
import nodemailer from 'nodemailer';
import { v4 as uuidv4 } from 'uuid';
import db from './db.js';
import { generateColdEmail } from './ai.js';

const router = Router();
let transporter = null;

function initTransporter() {
  const host = process.env.SMTP_HOST || 'smtp.gmail.com';
  const port = parseInt(process.env.SMTP_PORT || '587');
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;

  if (!user || !pass || user === 'your-email@gmail.com') {
    console.warn('⚠️  SMTP credentials not configured. Email features disabled.');
    return null;
  }

  transporter = nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: { user, pass }
  });

  console.log(`✅ Email transporter initialized (${host})`);
  return transporter;
}

// Initialize on import
initTransporter();

// Helper: delay
const delay = (ms) => new Promise(resolve => setTimeout(resolve, ms));

// POST send a single email (NO APPROVAL NEEDED)
router.post('/send', async (req, res) => {
  try {
    if (!transporter) {
      return res.status(503).json({ error: 'SMTP not configured. Set SMTP_USER and SMTP_PASS in .env' });
    }

    const { to, subject, body, html } = req.body;

    if (!to || !subject) {
      return res.status(400).json({ error: 'to and subject are required' });
    }

    const senderName = process.env.SENDER_NAME || 'JobPilot User';
    const senderEmail = process.env.SENDER_EMAIL || process.env.SMTP_USER;

    const mailOptions = {
      from: `"${senderName}" <${senderEmail}>`,
      to,
      subject,
      text: body || '',
      html: html || body || ''
    };

    const info = await transporter.sendMail(mailOptions);

    const emailLog = {
      id: uuidv4(),
      to,
      subject,
      body: body || html,
      messageId: info.messageId,
      status: 'sent',
      sentAt: new Date().toISOString()
    };

    await db.read();
    db.data.emails.push(emailLog);
    await db.write();

    console.log(`📧 Email sent to ${to}: ${info.messageId}`);
    res.json({ success: true, messageId: info.messageId, emailLog });
  } catch (error) {
    console.error('Email send error:', error);

    // Log failed attempt
    await db.read();
    db.data.emails.push({
      id: uuidv4(),
      to: req.body.to,
      subject: req.body.subject,
      status: 'failed',
      error: error.message,
      sentAt: new Date().toISOString()
    });
    await db.write();

    res.status(500).json({ error: error.message });
  }
});

// POST send bulk emails (NO APPROVAL - fires away)
router.post('/bulk', async (req, res) => {
  try {
    if (!transporter) {
      return res.status(503).json({ error: 'SMTP not configured. Set SMTP_USER and SMTP_PASS in .env' });
    }

    const { recipients, subject, body, html, delayMs } = req.body;

    if (!recipients || !Array.isArray(recipients) || recipients.length === 0) {
      return res.status(400).json({ error: 'recipients array is required' });
    }

    if (!subject) {
      return res.status(400).json({ error: 'subject is required' });
    }

    const senderName = process.env.SENDER_NAME || 'JobPilot User';
    const senderEmail = process.env.SENDER_EMAIL || process.env.SMTP_USER;
    const throttleDelay = delayMs || 3000; // Default 3 sec between emails

    // Send immediately, respond with tracking info
    const batchId = uuidv4();
    
    // Start sending in background (non-blocking)
    (async () => {
      for (let i = 0; i < recipients.length; i++) {
        const recipient = recipients[i];
        const recipientEmail = typeof recipient === 'string' ? recipient : recipient.email;
        const recipientName = typeof recipient === 'string' ? '' : recipient.name || '';

        // variable substitution
        let emailSubject = subject.replace(/\{\{name\}\}/g, recipientName).replace(/\{\{email\}\}/g, recipientEmail);
        let emailBody = (html || body || '').replace(/\{\{name\}\}/g, recipientName).replace(/\{\{email\}\}/g, recipientEmail);
        if (typeof recipient === 'object') {
          // Replace any custom variables
          for (const [key, val] of Object.entries(recipient)) {
            emailSubject = emailSubject.replace(new RegExp(`\\{\\{${key}\\}\\}`, 'g'), val);
            emailBody = emailBody.replace(new RegExp(`\\{\\{${key}\\}\\}`, 'g'), val);
          }
        }

        try {
          const info = await transporter.sendMail({
            from: `"${senderName}" <${senderEmail}>`,
            to: recipientEmail,
            subject: emailSubject,
            html: emailBody,
            text: emailBody.replace(/<[^>]*>/g, '') // Strip HTML for text version
          });

          await db.read();
          db.data.emails.push({
            id: uuidv4(),
            batchId,
            to: recipientEmail,
            subject: emailSubject,
            status: 'sent',
            messageId: info.messageId,
            sentAt: new Date().toISOString()
          });
          await db.write();

          console.log(`📧 [${i + 1}/${recipients.length}] Sent to ${recipientEmail}`);
        } catch (err) {
          await db.read();
          db.data.emails.push({
            id: uuidv4(),
            batchId,
            to: recipientEmail,
            subject: emailSubject,
            status: 'failed',
            error: err.message,
            sentAt: new Date().toISOString()
          });
          await db.write();
          console.error(`❌ Failed to send to ${recipientEmail}:`, err.message);
        }

        // Throttle between sends
        if (i < recipients.length - 1) {
          await delay(throttleDelay);
        }
      }
      console.log(`✅ Bulk batch ${batchId} complete`);
    })();

    res.json({
      success: true,
      batchId,
      totalRecipients: recipients.length,
      message: `Sending ${recipients.length} emails with ${throttleDelay}ms delay between each. Check /api/email/logs for status.`
    });
  } catch (error) {
    console.error('Bulk email error:', error);
    res.status(500).json({ error: error.message });
  }
});

// POST generate AI cold email
router.post('/generate', async (req, res) => {
  try {
    const context = req.body;
    const email = await generateColdEmail(context);
    res.json({ success: true, email });
  } catch (error) {
    console.error('Email generation error:', error);
    res.status(500).json({ error: error.message });
  }
});

// GET email logs
router.get('/logs', async (req, res) => {
  await db.read();
  const emails = db.data.emails || [];
  // Sort by most recent
  emails.sort((a, b) => new Date(b.sentAt) - new Date(a.sentAt));
  res.json(emails);
});

// DELETE clear email logs
router.delete('/logs', async (req, res) => {
  await db.read();
  db.data.emails = [];
  await db.write();
  res.json({ success: true, message: 'Email logs cleared' });
});

export default router;
