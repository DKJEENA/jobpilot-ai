# 🚀 JobPilot AI

**All-in-one AI-powered Job Hunting Agent** — Resume Builder, Auto-Apply, and Cold Email Engine.

![Node.js](https://img.shields.io/badge/Node.js-18+-green?logo=nodedotjs)
![Gemini AI](https://img.shields.io/badge/Gemini_AI-2.5_Flash-blue?logo=google)
![Gmail SMTP](https://img.shields.io/badge/Email-Gmail_SMTP-red?logo=gmail)

---

## ✨ Features

### 📄 Resume Builder
- Professional **Overleaf/LaTeX-style PDF** generation
- Fill-in form with education, experience, projects, skills, certifications
- **AI Resume Tailor** — paste a job description and Gemini AI rewrites your bullet points to match
- One-click PDF download

### 🤖 Job Blaster
- Paste one or **multiple job URLs**
- **AI Job Analysis** — scrapes pages and extracts title, company, requirements, salary
- **Auto-Apply** — fills application forms automatically using Puppeteer
- Full application history tracking

### 📧 Cold Mailer
- **AI Email Generator** — Gemini generates personalized cold emails
- Supports `{{variables}}` for bulk personalization
- **Zero approval** — emails fire immediately
- Bulk send with automatic throttling (3s delay)
- Gmail SMTP integration

---

## 🖥️ Dashboard

Premium dark-mode web interface with glassmorphism design.

---

## ⚡ Quick Start

### 1. Clone & Install
```bash
git clone https://github.com/YOUR_USERNAME/jobpilot-ai.git
cd jobpilot-ai
npm install
```

### 2. Configure Environment
```bash
cp .env.example .env
```

Edit `.env` with your credentials:
```env
# Gmail SMTP (App Password required)
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-16-char-app-password

# Gemini AI
GEMINI_API_KEY=your-gemini-api-key
```

**Getting credentials:**
- **Gmail App Password**: [myaccount.google.com/apppasswords](https://myaccount.google.com/apppasswords) (requires 2FA)
- **Gemini API Key**: [aistudio.google.com/apikey](https://aistudio.google.com/apikey)

### 3. Run
```bash
npm start
```

Open **http://localhost:3000** in your browser.

---

## 🛠️ Tech Stack

| Component | Technology |
|-----------|-----------|
| Backend | Node.js, Express.js (ES Modules) |
| AI | Google Gemini 2.5 Flash |
| PDF Engine | Puppeteer + Handlebars |
| Email | Nodemailer (Gmail SMTP) |
| Database | lowdb (JSON file) |
| Frontend | Vanilla HTML/CSS/JS |

---

## 📡 API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/health` | Health check |
| GET | `/api/resume/sample` | Sample resume data |
| POST | `/api/resume/generate` | Generate PDF |
| POST | `/api/resume/tailor` | AI-tailor resume |
| GET | `/api/resume/download/:id` | Download PDF |
| POST | `/api/jobs/analyze` | Analyze job URLs |
| POST | `/api/jobs/apply` | Auto-apply to job |
| POST | `/api/email/send` | Send single email |
| POST | `/api/email/bulk` | Bulk send emails |
| POST | `/api/email/generate` | AI-generate email |

---

## 🚀 Deployment (Render)

This app is ready for deployment on [Render](https://render.com):

1. Push to GitHub
2. Create a new **Web Service** on Render
3. Connect your GitHub repo
4. Set environment variables in Render dashboard
5. Deploy!

> **Note**: Puppeteer requires a Chrome binary. On Render, use the `puppeteer` buildpack or set `PUPPETEER_SKIP_CHROMIUM_DOWNLOAD=true` and install Chrome via apt.

---

## 📝 License

MIT — Built by Daksh Jeena
