import { Router } from 'express';
import { readFileSync, existsSync, mkdirSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import Handlebars from 'handlebars';
import puppeteer from 'puppeteer';
import { v4 as uuidv4 } from 'uuid';
import multer from 'multer';
import db from './db.js';
import { tailorResume, parseResumeText } from './ai.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const router = Router();

const outputDir = join(__dirname, '..', 'output');
if (!existsSync(outputDir)) {
  mkdirSync(outputDir, { recursive: true });
}

// Register Handlebars helpers
Handlebars.registerHelper('join', function (arr, separator) {
  if (!Array.isArray(arr)) return '';
  return arr.join(separator || ', ');
});

Handlebars.registerHelper('ifCond', function (v1, v2, options) {
  if (v1 === v2) return options.fn(this);
  return options.inverse(this);
});

// Sample resume data — Daksh Jeena's actual resume
const sampleResume = {
  name: "Daksh Jeena",
  phone: "+91-8376818630",
  email: "daksh.jeena@gmail.com",
  linkedin: "linkedin.com/in/daksh-jeena-747856231",
  github: "",
  portfolio: "",
  summary: "Assistant Manager-level cloud contact center operations specialist and IVR Designer with over 3+ years of experience. Expert in supporting high-volume customer environments, optimizing call flows, and improving SLA adherence using Genesys, Avaya, and Cisco systems. Microsoft-certified in AI and Security.",
  education: [
    {
      school: "K.R. Mangalam University",
      degree: "Master of Computer Applications (MCA) — Artificial Intelligence",
      location: "Delhi",
      dates: "2024 — 2026",
      gpa: "",
      highlights: []
    },
    {
      school: "GGSIPU",
      degree: "Bachelor of Computer Applications (BCA)",
      location: "Delhi",
      dates: "2021 — 2024",
      gpa: "",
      highlights: []
    }
  ],
  experience: [
    {
      title: "Technical Support Engineer / IVR Designer",
      company: "Intermedia Cloud Communications / Teleperformance",
      location: "New Delhi, India",
      dates: "Sep 2022 — Present",
      bullets: [
        "Optimized IVR routing logic and call flows for Genesys, Avaya, and Cisco systems, maintaining strict SLA and AHT adherence",
        "Reduced unwarranted call inflow by partnering with SME teams to eliminate incorrect tagging and pricing deviation LOAs",
        "Decreased avoidable escalations through real-time monitoring, error analysis, and performance reporting",
        "In-depth knowledge of VOIP and cloud contact center",
        "Worked on multiple integrations with Salesforce, Okta, and other CRM Environments",
        "Authored 10+ detailed SOPs and process knowledge bases, improving team compliance and process adherence"
      ]
    }
  ],
  projects: [],
  skills: {
    languages: ["IVR/Call Flow Optimization", "SLA/AHT/CSAT Governance", "Routing Logic"],
    frameworks: ["L1/L2 Support", "Root Cause Analysis", "Escalation Management"],
    tools: ["Genesys", "Avaya", "Cisco", "CRM Systems", "MS Excel", "Analytics Dashboards", "Salesforce", "Okta"],
    concepts: ["Team Handling (20+ agents)", "Resource & Shift Planning", "Feedback Coaching", "VOIP", "Cloud Contact Center"]
  },
  certifications: [
    "Microsoft Certified: Azure AI Fundamentals",
    "Microsoft Certified: Security, Compliance, and Identity Fundamentals",
    "Google IT Automation with Python",
    "Customer Service Foundations Certification"
  ]
};

// GET sample resume data
router.get('/sample', (req, res) => {
  res.json(sampleResume);
});

// POST generate PDF
router.post('/generate', async (req, res) => {
  try {
    const resumeData = req.body;
    
    if (!resumeData || !resumeData.name) {
      return res.status(400).json({ error: 'Resume data is required with at least a name field' });
    }

    // Load and compile template
    const templatePath = join(__dirname, '..', 'templates', 'resume-jake.hbs');
    const templateHtml = readFileSync(templatePath, 'utf8');
    const template = Handlebars.compile(templateHtml);
    const html = template(resumeData);

    // Generate PDF with Puppeteer
    const browser = await puppeteer.launch({
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox']
    });
    const page = await browser.newPage();
    await page.setContent(html, { waitUntil: 'networkidle0' });
    
    const id = uuidv4();
    const pdfPath = join(outputDir, `${id}.pdf`);
    
    await page.pdf({
      path: pdfPath,
      format: 'A4',
      printBackground: true,
      margin: { top: '0', right: '0', bottom: '0', left: '0' }
    });

    await browser.close();

    // Save to DB
    await db.read();
    db.data.resumes.push({
      id,
      name: resumeData.name,
      data: resumeData,
      createdAt: new Date().toISOString(),
      pdfPath
    });
    await db.write();

    res.json({ 
      success: true, 
      id, 
      message: 'Resume PDF generated successfully',
      downloadUrl: `/api/resume/download/${id}`
    });
  } catch (error) {
    console.error('Resume generation error:', error);
    res.status(500).json({ error: error.message });
  }
});

// POST tailor resume with AI
router.post('/tailor', async (req, res) => {
  try {
    const { resumeData, jobDescription } = req.body;
    
    if (!resumeData || !jobDescription) {
      return res.status(400).json({ error: 'resumeData and jobDescription are required' });
    }

    const tailored = await tailorResume(resumeData, jobDescription);
    res.json({ success: true, tailoredResume: tailored });
  } catch (error) {
    console.error('AI tailor error:', error);
    res.status(500).json({ error: error.message });
  }
});

// GET download PDF
router.get('/download/:id', async (req, res) => {
  try {
    await db.read();
    const resume = db.data.resumes.find(r => r.id === req.params.id);
    
    if (!resume) {
      return res.status(404).json({ error: 'Resume not found' });
    }

    if (!existsSync(resume.pdfPath)) {
      return res.status(404).json({ error: 'PDF file not found' });
    }

    const safeName = resume.name.replace(/[^a-zA-Z0-9]/g, '_');
    res.download(resume.pdfPath, `${safeName}_Resume.pdf`);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// GET list all resumes
router.get('/list', async (req, res) => {
  await db.read();
  const resumes = db.data.resumes.map(r => ({
    id: r.id,
    name: r.name,
    createdAt: r.createdAt,
    downloadUrl: `/api/resume/download/${r.id}`
  }));
  res.json(resumes);
});

// File upload config
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB max
  fileFilter: (req, file, cb) => {
    const allowed = ['.pdf', '.txt', '.doc', '.docx'];
    const ext = '.' + file.originalname.split('.').pop().toLowerCase();
    if (allowed.includes(ext)) cb(null, true);
    else cb(new Error('Only PDF, TXT, DOC, DOCX files are allowed'));
  }
});

// POST upload & parse resume
router.post('/parse-upload', (req, res) => {
  // Manual multer handling for better error messages
  upload.single('resume')(req, res, async (multerErr) => {
    if (multerErr) {
      console.error('Multer error:', multerErr.message);
      return res.status(400).json({ error: 'File upload error: ' + multerErr.message });
    }
    
    try {
      if (!req.file) {
        return res.status(400).json({ error: 'No file uploaded. Click "Upload Resume" and select a PDF or TXT file.' });
      }

      let resumeText = '';
      const ext = req.file.originalname.split('.').pop().toLowerCase();

      if (ext === 'txt') {
        resumeText = req.file.buffer.toString('utf8');
      } else if (ext === 'pdf') {
        try {
          const pdfjsLib = await import('pdfjs-dist/legacy/build/pdf.mjs');
          const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(req.file.buffer) });
          const pdf = await loadingTask.promise;
          const textParts = [];
          for (let i = 1; i <= pdf.numPages; i++) {
            const page = await pdf.getPage(i);
            const content = await page.getTextContent();
            const pageText = content.items.map(item => item.str).join(' ');
            textParts.push(pageText);
          }
          resumeText = textParts.join('\n');
        } catch (pdfErr) {
          console.error('PDF parse error:', pdfErr.message);
          return res.status(400).json({ error: 'Could not read PDF. Try a text-based PDF (not a scanned image).' });
        }
      } else {
        resumeText = req.file.buffer.toString('utf8').replace(/[^\x20-\x7E\n\r]/g, ' ');
      }

      if (!resumeText || resumeText.trim().length < 20) {
        return res.status(400).json({ error: 'Could not extract text from file. Try a different PDF or TXT file.' });
      }

      console.log(`📄 Parsing uploaded resume (${req.file.originalname}, ${resumeText.length} chars)`);
      const parsedResume = await parseResumeText(resumeText);
      res.json({ success: true, resume: parsedResume });
    } catch (error) {
      console.error('Resume upload/parse error:', error);
      res.status(500).json({ error: error.message });
    }
  });
});

export default router;

