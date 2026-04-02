import { Router } from 'express';
import { v4 as uuidv4 } from 'uuid';
import db from './db.js';
import { scrapeJobPage, autoApplyToJob } from './scraper.js';
import { analyzeJobPosting } from './ai.js';

const router = Router();

// POST analyze job URL(s)
router.post('/analyze', async (req, res) => {
  try {
    const { urls } = req.body; // Array of URLs or single URL string
    
    if (!urls) {
      return res.status(400).json({ error: 'urls field is required (string or array of strings)' });
    }

    const urlList = Array.isArray(urls) ? urls : [urls];
    const results = [];

    for (const url of urlList) {
      try {
        console.log(`📋 Scraping job: ${url}`);
        const pageData = await scrapeJobPage(url);
        
        let analysis = null;
        try {
          analysis = await analyzeJobPosting(pageData.content);
        } catch (aiErr) {
          console.warn('AI analysis skipped:', aiErr.message);
        }

        const jobEntry = {
          id: uuidv4(),
          url,
          pageTitle: pageData.title,
          applyUrl: pageData.applyUrl || analysis?.applicationUrl || url,
          analysis,
          scrapedAt: new Date().toISOString(),
          status: 'analyzed'
        };

        // Save to DB
        await db.read();
        db.data.applications.push(jobEntry);
        await db.write();

        results.push(jobEntry);
      } catch (err) {
        results.push({ url, error: err.message, status: 'failed' });
      }
    }

    res.json({ success: true, jobs: results });
  } catch (error) {
    console.error('Job analyze error:', error);
    res.status(500).json({ error: error.message });
  }
});

// POST apply to a job
router.post('/apply', async (req, res) => {
  try {
    const { jobId, url, userData } = req.body;

    if (!url && !jobId) {
      return res.status(400).json({ error: 'url or jobId is required' });
    }

    let targetUrl = url;
    if (jobId) {
      await db.read();
      const job = db.data.applications.find(a => a.id === jobId);
      if (!job) return res.status(404).json({ error: 'Job not found' });
      targetUrl = job.applyUrl || job.url;
    }

    const defaultUserData = {
      name: userData?.name || 'Daksh Jeena',
      email: userData?.email || '',
      phone: userData?.phone || '',
      linkedin: userData?.linkedin || '',
      website: userData?.website || '',
      resumePath: userData?.resumePath || null,
      ...userData
    };

    console.log(`🤖 Auto-applying to: ${targetUrl}`);
    const result = await autoApplyToJob(targetUrl, defaultUserData);

    // Update status in DB
    await db.read();
    const appIndex = db.data.applications.findIndex(a => a.url === targetUrl || a.id === jobId);
    if (appIndex >= 0) {
      db.data.applications[appIndex].status = 'applied';
      db.data.applications[appIndex].appliedAt = new Date().toISOString();
      db.data.applications[appIndex].applyResult = result;
    } else {
      db.data.applications.push({
        id: uuidv4(),
        url: targetUrl,
        status: 'applied',
        appliedAt: new Date().toISOString(),
        applyResult: result
      });
    }
    await db.write();

    res.json({ success: true, result });
  } catch (error) {
    console.error('Auto-apply error:', error);
    res.status(500).json({ error: error.message });
  }
});

// GET application history
router.get('/history', async (req, res) => {
  await db.read();
  res.json(db.data.applications || []);
});

// DELETE clear history
router.delete('/history', async (req, res) => {
  await db.read();
  db.data.applications = [];
  await db.write();
  res.json({ success: true, message: 'History cleared' });
});

export default router;
