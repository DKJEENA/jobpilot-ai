/* ============================================
   JobPilot AI — Frontend Application Logic
   ============================================ */

const API = '';

// ========== Utilities ==========
function $(sel) { return document.querySelector(sel); }
function $$(sel) { return document.querySelectorAll(sel); }

function showToast(message, type = 'info') {
  const container = $('#toast-container');
  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  const icons = { success: '✅', error: '❌', info: 'ℹ️', warning: '⚠️' };
  toast.innerHTML = `<span>${icons[type] || ''}</span><span>${message}</span>`;
  container.appendChild(toast);
  setTimeout(() => toast.remove(), 4500);
}

function showLoading(text = 'Processing...') {
  $('#loading-text').textContent = text;
  $('#loading-overlay').classList.add('active');
}

function hideLoading() {
  $('#loading-overlay').classList.remove('active');
}

async function apiCall(endpoint, options = {}) {
  const url = `${API}${endpoint}`;
  const config = {
    headers: { 'Content-Type': 'application/json' },
    ...options
  };
  if (options.body && typeof options.body === 'object') {
    config.body = JSON.stringify(options.body);
  }
  const res = await fetch(url, config);
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || `Request failed: ${res.status}`);
  return data;
}

// ========== Tab Navigation ==========
function initTabs() {
  $$('.nav-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const tab = btn.dataset.tab;
      $$('.nav-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      $$('.tab-panel').forEach(p => p.classList.remove('active'));
      $(`#tab-${tab}`).classList.add('active');
    });
  });
}

// ========== Health Check ==========
async function checkHealth() {
  try {
    const data = await apiCall('/api/health');
    if (data.status === 'ok') {
      $('#status-dot').classList.add('connected');
      $('#status-text').textContent = 'Connected';
    }
  } catch (e) {
    $('#status-dot').classList.remove('connected');
    $('#status-text').textContent = 'Disconnected';
  }
}

// ========== Resume Builder ==========
let educationCount = 0;
let experienceCount = 0;
let projectCount = 0;

function addEducationEntry(data = {}) {
  const container = $('#education-entries');
  const id = educationCount++;
  const html = `
    <div class="dynamic-entry" data-edu-id="${id}">
      <button class="entry-remove" onclick="this.parentElement.remove()">×</button>
      <div class="form-grid">
        <div class="form-group">
          <label>School/University</label>
          <input type="text" class="edu-school" value="${data.school || ''}" placeholder="MIT">
        </div>
        <div class="form-group">
          <label>Degree</label>
          <input type="text" class="edu-degree" value="${data.degree || ''}" placeholder="B.Tech in Computer Science">
        </div>
        <div class="form-group">
          <label>Location</label>
          <input type="text" class="edu-location" value="${data.location || ''}" placeholder="Cambridge, MA">
        </div>
        <div class="form-group">
          <label>Dates</label>
          <input type="text" class="edu-dates" value="${data.dates || ''}" placeholder="2021 — 2025">
        </div>
        <div class="form-group">
          <label>GPA</label>
          <input type="text" class="edu-gpa" value="${data.gpa || ''}" placeholder="3.8/4.0">
        </div>
      </div>
      <div class="form-group" style="margin-top:8px">
        <label>Highlights (one per line)</label>
        <textarea class="edu-highlights" rows="2" placeholder="Dean's List&#10;Teaching Assistant">${(data.highlights || []).join('\n')}</textarea>
      </div>
    </div>
  `;
  container.insertAdjacentHTML('beforeend', html);
}

function addExperienceEntry(data = {}) {
  const container = $('#experience-entries');
  const id = experienceCount++;
  const html = `
    <div class="dynamic-entry" data-exp-id="${id}">
      <button class="entry-remove" onclick="this.parentElement.remove()">×</button>
      <div class="form-grid">
        <div class="form-group">
          <label>Title</label>
          <input type="text" class="exp-title" value="${data.title || ''}" placeholder="Software Engineer">
        </div>
        <div class="form-group">
          <label>Company</label>
          <input type="text" class="exp-company" value="${data.company || ''}" placeholder="Google">
        </div>
        <div class="form-group">
          <label>Location</label>
          <input type="text" class="exp-location" value="${data.location || ''}" placeholder="Mountain View, CA">
        </div>
        <div class="form-group">
          <label>Dates</label>
          <input type="text" class="exp-dates" value="${data.dates || ''}" placeholder="Jun 2024 — Present">
        </div>
      </div>
      <div class="form-group" style="margin-top:8px">
        <label>Bullet Points (one per line)</label>
        <textarea class="exp-bullets bullets-textarea" rows="4" placeholder="Developed RESTful APIs serving 10K+ requests/day&#10;Improved CI/CD pipeline reducing deploy time by 40%">${(data.bullets || []).join('\n')}</textarea>
      </div>
    </div>
  `;
  container.insertAdjacentHTML('beforeend', html);
}

function addProjectEntry(data = {}) {
  const container = $('#project-entries');
  const id = projectCount++;
  const html = `
    <div class="dynamic-entry" data-proj-id="${id}">
      <button class="entry-remove" onclick="this.parentElement.remove()">×</button>
      <div class="form-grid">
        <div class="form-group">
          <label>Project Name</label>
          <input type="text" class="proj-name" value="${data.name || ''}" placeholder="AI Resume Builder">
        </div>
        <div class="form-group">
          <label>Technologies</label>
          <input type="text" class="proj-tech" value="${data.technologies || ''}" placeholder="React, Node.js, OpenAI">
        </div>
      </div>
      <div class="form-group" style="margin-top:8px">
        <label>Bullet Points (one per line)</label>
        <textarea class="proj-bullets bullets-textarea" rows="3" placeholder="Built full-stack app with 1000+ users&#10;Integrated ML model for content optimization">${(data.bullets || []).join('\n')}</textarea>
      </div>
    </div>
  `;
  container.insertAdjacentHTML('beforeend', html);
}

function collectResumeData() {
  const data = {
    name: $('#r-name').value.trim(),
    email: $('#r-email').value.trim(),
    phone: $('#r-phone').value.trim(),
    linkedin: $('#r-linkedin').value.trim(),
    github: $('#r-github').value.trim(),
    portfolio: $('#r-portfolio').value.trim(),
    summary: $('#r-summary').value.trim(),
    education: [],
    experience: [],
    projects: [],
    skills: {
      languages: $('#r-languages').value.split(',').map(s => s.trim()).filter(Boolean),
      frameworks: $('#r-frameworks').value.split(',').map(s => s.trim()).filter(Boolean),
      tools: $('#r-tools').value.split(',').map(s => s.trim()).filter(Boolean),
      concepts: $('#r-concepts').value.split(',').map(s => s.trim()).filter(Boolean)
    },
    certifications: $('#r-certifications').value.split('\n').map(s => s.trim()).filter(Boolean)
  };

  // Collect education
  $$('#education-entries .dynamic-entry').forEach(entry => {
    data.education.push({
      school: entry.querySelector('.edu-school').value.trim(),
      degree: entry.querySelector('.edu-degree').value.trim(),
      location: entry.querySelector('.edu-location').value.trim(),
      dates: entry.querySelector('.edu-dates').value.trim(),
      gpa: entry.querySelector('.edu-gpa').value.trim(),
      highlights: entry.querySelector('.edu-highlights').value.split('\n').map(s => s.trim()).filter(Boolean)
    });
  });

  // Collect experience
  $$('#experience-entries .dynamic-entry').forEach(entry => {
    data.experience.push({
      title: entry.querySelector('.exp-title').value.trim(),
      company: entry.querySelector('.exp-company').value.trim(),
      location: entry.querySelector('.exp-location').value.trim(),
      dates: entry.querySelector('.exp-dates').value.trim(),
      bullets: entry.querySelector('.exp-bullets').value.split('\n').map(s => s.trim()).filter(Boolean)
    });
  });

  // Collect projects
  $$('#project-entries .dynamic-entry').forEach(entry => {
    data.projects.push({
      name: entry.querySelector('.proj-name').value.trim(),
      technologies: entry.querySelector('.proj-tech').value.trim(),
      bullets: entry.querySelector('.proj-bullets').value.split('\n').map(s => s.trim()).filter(Boolean)
    });
  });

  return data;
}

function populateResumeForm(data) {
  $('#r-name').value = data.name || '';
  $('#r-email').value = data.email || '';
  $('#r-phone').value = data.phone || '';
  $('#r-linkedin').value = data.linkedin || '';
  $('#r-github').value = data.github || '';
  $('#r-portfolio').value = data.portfolio || '';
  $('#r-summary').value = data.summary || '';

  // Skills
  if (data.skills) {
    $('#r-languages').value = (data.skills.languages || []).join(', ');
    $('#r-frameworks').value = (data.skills.frameworks || []).join(', ');
    $('#r-tools').value = (data.skills.tools || []).join(', ');
    $('#r-concepts').value = (data.skills.concepts || []).join(', ');
  }

  // Certifications
  $('#r-certifications').value = (data.certifications || []).join('\n');

  // Education
  $('#education-entries').innerHTML = '';
  educationCount = 0;
  (data.education || []).forEach(edu => addEducationEntry(edu));

  // Experience
  $('#experience-entries').innerHTML = '';
  experienceCount = 0;
  (data.experience || []).forEach(exp => addExperienceEntry(exp));

  // Projects
  $('#project-entries').innerHTML = '';
  projectCount = 0;
  (data.projects || []).forEach(proj => addProjectEntry(proj));
}

async function loadSampleResume() {
  try {
    showLoading('Loading sample data...');
    const data = await apiCall('/api/resume/sample');
    populateResumeForm(data);
    hideLoading();
    showToast('Sample resume loaded!', 'success');
  } catch (e) {
    hideLoading();
    showToast('Failed to load sample: ' + e.message, 'error');
  }
}

async function generatePDF() {
  const data = collectResumeData();
  if (!data.name) {
    showToast('Please enter at least your name', 'warning');
    return;
  }
  try {
    showLoading('Generating Overleaf-quality PDF...');
    const result = await apiCall('/api/resume/generate', { method: 'POST', body: data });
    hideLoading();
    showToast('Resume PDF generated! 🎉', 'success');
    loadResumeList();

    // Auto-download
    const link = document.createElement('a');
    link.href = result.downloadUrl;
    link.download = `${data.name.replace(/\s+/g, '_')}_Resume.pdf`;
    link.click();
  } catch (e) {
    hideLoading();
    showToast('PDF generation failed: ' + e.message, 'error');
  }
}

async function tailorResume() {
  const resumeData = collectResumeData();
  const jobDescription = $('#r-job-desc').value.trim();

  if (!resumeData.name) {
    showToast('Fill in your resume data first', 'warning');
    return;
  }
  if (!jobDescription) {
    showToast('Paste a job description to tailor against', 'warning');
    return;
  }

  try {
    showLoading('AI is tailoring your resume...');
    const result = await apiCall('/api/resume/tailor', {
      method: 'POST',
      body: { resumeData, jobDescription }
    });
    hideLoading();
    if (result.tailoredResume) {
      populateResumeForm(result.tailoredResume);
      showToast('Resume tailored by AI! Review the changes.', 'success');
    }
  } catch (e) {
    hideLoading();
    showToast('AI tailor failed: ' + e.message, 'error');
  }
}

async function loadResumeList() {
  try {
    const resumes = await apiCall('/api/resume/list');
    const container = $('#resume-list');
    if (resumes.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" style="width:48px;height:48px;opacity:0.3;margin-bottom:8px"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><path d="M14 2v6h6"/></svg>
          <p>No resumes generated yet</p>
          <p class="text-muted">Fill in your details and click Generate PDF</p>
        </div>
      `;
      return;
    }
    container.innerHTML = resumes.map(r => `
      <div class="resume-item">
        <div class="resume-item-info">
          <div class="resume-item-name">${escapeHtml(r.name)}</div>
          <div class="resume-item-date">${new Date(r.createdAt).toLocaleString()}</div>
        </div>
        <a href="${r.downloadUrl}" download>⬇ Download</a>
      </div>
    `).join('');
  } catch (e) {
    console.warn('Failed to load resumes:', e.message);
  }
}

// ========== Job Blaster ==========
async function analyzeJobs() {
  const urlText = $('#job-urls').value.trim();
  if (!urlText) {
    showToast('Paste at least one job URL', 'warning');
    return;
  }

  const urls = urlText.split('\n').map(u => u.trim()).filter(Boolean);
  
  try {
    showLoading(`Analyzing ${urls.length} job(s)...`);
    const result = await apiCall('/api/jobs/analyze', {
      method: 'POST',
      body: { urls }
    });
    hideLoading();
    showToast(`${result.jobs.length} job(s) analyzed!`, 'success');
    renderJobs(result.jobs);
    loadApplicationHistory();
  } catch (e) {
    hideLoading();
    showToast('Analysis failed: ' + e.message, 'error');
  }
}

function renderJobs(jobs) {
  const container = $('#jobs-list');
  if (!jobs || jobs.length === 0) {
    container.innerHTML = '<div class="empty-state"><p class="text-muted">No jobs analyzed yet</p></div>';
    return;
  }

  container.innerHTML = jobs.map(job => {
    if (job.error) {
      return `
        <div class="job-card" style="border-color: rgba(239,68,68,0.2);">
          <div class="job-card-header">
            <div class="job-card-title" style="color: var(--error);">❌ Failed</div>
          </div>
          <p class="text-muted">${escapeHtml(job.url)}</p>
          <p style="color: var(--error); font-size:12px;">${escapeHtml(job.error)}</p>
        </div>
      `;
    }
    const a = job.analysis || {};
    return `
      <div class="job-card">
        <div class="job-card-header">
          <div>
            <div class="job-card-title">${escapeHtml(a.title || job.pageTitle || 'Job Posting')}</div>
            <div class="job-card-company">${escapeHtml(a.company || 'Unknown Company')}</div>
          </div>
          <span class="badge badge-${job.status}">${job.status}</span>
        </div>
        <div class="job-card-details">
          ${a.location ? `<span>📍 ${escapeHtml(a.location)}</span>` : ''}
          ${a.type ? `<span>💼 ${escapeHtml(a.type)}</span>` : ''}
          ${a.salary ? `<span>💰 ${escapeHtml(a.salary)}</span>` : ''}
        </div>
        ${a.skills ? `
          <div class="job-card-skills">
            ${a.skills.slice(0, 8).map(s => `<span class="skill-tag">${escapeHtml(s)}</span>`).join('')}
          </div>
        ` : ''}
        ${a.summary ? `<p class="text-muted" style="margin-bottom:10px;">${escapeHtml(a.summary)}</p>` : ''}
        <div class="job-card-actions">
          <button class="btn btn-sm btn-primary" onclick="applyToJob('${job.id}')">🤖 Auto-Apply</button>
          <a href="${escapeHtml(job.url)}" target="_blank" class="btn btn-sm btn-ghost">🔗 View</a>
        </div>
      </div>
    `;
  }).join('');
}

async function applyToJob(jobId) {
  const userData = {
    name: $('#app-name').value.trim(),
    email: $('#app-email').value.trim(),
    phone: $('#app-phone').value.trim(),
    linkedin: $('#app-linkedin').value.trim()
  };

  try {
    showLoading('Auto-applying to job...');
    const result = await apiCall('/api/jobs/apply', {
      method: 'POST',
      body: { jobId, userData }
    });
    hideLoading();
    showToast('Auto-apply attempted! ' + (result.result?.message || ''), 'success');
    loadApplicationHistory();
  } catch (e) {
    hideLoading();
    showToast('Auto-apply failed: ' + e.message, 'error');
  }
}

async function applyToAllJobs() {
  try {
    const history = await apiCall('/api/jobs/history');
    const analyzedJobs = history.filter(j => j.status === 'analyzed');
    if (analyzedJobs.length === 0) {
      showToast('No analyzed jobs to apply to. Analyze some jobs first.', 'warning');
      return;
    }

    showLoading(`Auto-applying to ${analyzedJobs.length} jobs...`);
    for (const job of analyzedJobs) {
      try {
        await applyToJob(job.id);
      } catch (e) {
        console.warn('Failed to apply to', job.url, e.message);
      }
    }
    hideLoading();
    showToast(`Finished applying to ${analyzedJobs.length} jobs!`, 'success');
  } catch (e) {
    hideLoading();
    showToast('Batch apply failed: ' + e.message, 'error');
  }
}

async function loadApplicationHistory() {
  try {
    const history = await apiCall('/api/jobs/history');
    const container = $('#application-history');
    if (!history || history.length === 0) {
      container.innerHTML = '<div class="empty-state"><p class="text-muted">No applications yet</p></div>';
      return;
    }

    container.innerHTML = history.map(app => `
      <div class="job-card">
        <div class="job-card-header">
          <div>
            <div class="job-card-title">${escapeHtml(app.analysis?.title || app.pageTitle || 'Job')}</div>
            <div class="job-card-company">${escapeHtml(app.analysis?.company || '')}</div>
          </div>
          <span class="badge badge-${app.status}">${app.status}</span>
        </div>
        <p class="text-muted" style="font-size:11px">${escapeHtml(app.url || '')}</p>
        ${app.appliedAt ? `<p class="text-muted" style="font-size:11px">Applied: ${new Date(app.appliedAt).toLocaleString()}</p>` : ''}
      </div>
    `).join('');
  } catch (e) {
    console.warn('Failed to load history:', e);
  }
}

// ========== Cold Mailer ==========
async function generateAIEmail() {
  const context = {
    senderName: $('#ai-sender-name').value.trim(),
    recipientName: $('#ai-recipient-name').value.trim(),
    company: $('#ai-company').value.trim(),
    position: $('#ai-position').value.trim(),
    skills: $('#ai-skills').value.trim(),
    notes: $('#ai-notes').value.trim()
  };

  if (!context.senderName) {
    showToast('Enter your name', 'warning');
    return;
  }

  try {
    showLoading('AI is generating your email...');
    const result = await apiCall('/api/email/generate', {
      method: 'POST',
      body: context
    });
    hideLoading();

    if (result.email) {
      $('#email-subject').value = result.email.subject || '';
      $('#email-body').value = result.email.body || '';
      showToast('Email generated! Review and send.', 'success');
    }
  } catch (e) {
    hideLoading();
    showToast('AI email generation failed: ' + e.message, 'error');
  }
}

async function sendEmail() {
  const toText = $('#email-to').value.trim();
  const subject = $('#email-subject').value.trim();
  const body = $('#email-body').value.trim();

  if (!toText || !subject) {
    showToast('Recipient and subject are required', 'warning');
    return;
  }

  // Parse to field - support multiple emails
  const lines = toText.split('\n').map(l => l.trim()).filter(Boolean);
  
  if (lines.length === 1 && !lines[0].includes(',')) {
    // Single email send
    try {
      showLoading('Sending email...');
      await apiCall('/api/email/send', {
        method: 'POST',
        body: { to: lines[0], subject, html: body }
      });
      hideLoading();
      showToast('Email sent! 📧', 'success');
      loadEmailLogs();
    } catch (e) {
      hideLoading();
      showToast('Failed to send: ' + e.message, 'error');
    }
  } else {
    // Multiple emails — use bulk
    await sendBulkEmails();
  }
}

async function sendBulkEmails() {
  const toText = $('#email-to').value.trim();
  const subject = $('#email-subject').value.trim();
  const body = $('#email-body').value.trim();

  if (!toText || !subject) {
    showToast('Recipients and subject are required', 'warning');
    return;
  }

  const lines = toText.split('\n').map(l => l.trim()).filter(Boolean);
  const recipients = lines.map(line => {
    if (line.includes(',')) {
      const parts = line.split(',').map(p => p.trim());
      return { name: parts[0], email: parts[1] };
    }
    return line; // Just an email
  });

  try {
    showLoading(`Sending ${recipients.length} emails...`);
    const result = await apiCall('/api/email/bulk', {
      method: 'POST',
      body: { recipients, subject, html: body }
    });
    hideLoading();
    showToast(result.message || `Bulk send initiated for ${recipients.length} recipients`, 'success');
    
    // Refresh logs after a delay to catch some results
    setTimeout(loadEmailLogs, 5000);
  } catch (e) {
    hideLoading();
    showToast('Bulk send failed: ' + e.message, 'error');
  }
}

async function loadEmailLogs() {
  try {
    const logs = await apiCall('/api/email/logs');
    const container = $('#email-logs');
    
    if (!logs || logs.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" style="width:48px;height:48px;opacity:0.3;margin-bottom:8px"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></svg>
          <p>No emails sent yet</p>
          <p class="text-muted">Compose an email and hit Send</p>
        </div>
      `;
      return;
    }

    container.innerHTML = logs.slice(0, 50).map(log => `
      <div class="email-entry">
        <div class="email-entry-header">
          <span class="email-entry-to">${escapeHtml(log.to)}</span>
          <span class="badge badge-${log.status}">${log.status}</span>
        </div>
        <div class="email-entry-subject">${escapeHtml(log.subject || '')}</div>
        <div class="email-entry-time">${new Date(log.sentAt).toLocaleString()}</div>
        ${log.error ? `<div style="color:var(--error);font-size:11px;margin-top:4px">${escapeHtml(log.error)}</div>` : ''}
      </div>
    `).join('');
  } catch (e) {
    console.warn('Failed to load email logs:', e);
  }
}

// ========== Helpers ==========
function escapeHtml(str) {
  if (!str) return '';
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

// ========== Event Listeners ==========
document.addEventListener('DOMContentLoaded', () => {
  initTabs();
  checkHealth();

  // Resume
  $('#btn-load-sample').addEventListener('click', loadSampleResume);
  $('#btn-generate-pdf').addEventListener('click', generatePDF);
  $('#btn-tailor-resume').addEventListener('click', tailorResume);
  $('#btn-add-education').addEventListener('click', () => addEducationEntry());
  $('#btn-add-experience').addEventListener('click', () => addExperienceEntry());
  $('#btn-add-project').addEventListener('click', () => addProjectEntry());
  $('#btn-refresh-resumes').addEventListener('click', loadResumeList);
  
  // Upload Resume
  $('#btn-upload-resume').addEventListener('click', () => {
    $('#resume-file-input').click();
  });
  $('#resume-file-input').addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    
    try {
      showLoading('AI is parsing your resume...');
      const formData = new FormData();
      formData.append('resume', file);
      
      const res = await fetch('/api/resume/parse-upload', {
        method: 'POST',
        body: formData
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Upload failed');
      
      if (data.resume) {
        // Handle skills that come as strings or arrays
        if (data.resume.skills) {
          const sk = data.resume.skills;
          if (typeof sk.languages === 'string') sk.languages = sk.languages.split(',').map(s => s.trim());
          if (typeof sk.frameworks === 'string') sk.frameworks = sk.frameworks.split(',').map(s => s.trim());
          if (typeof sk.tools === 'string') sk.tools = sk.tools.split(',').map(s => s.trim());
          if (typeof sk.concepts === 'string') sk.concepts = sk.concepts.split(',').map(s => s.trim());
        }
        populateResumeForm(data.resume);
        showToast(`Resume parsed from "${file.name}"! Review the data below.`, 'success');
      }
      hideLoading();
    } catch (err) {
      hideLoading();
      showToast('Failed to parse resume: ' + err.message, 'error');
    }
    // Reset file input
    e.target.value = '';
  });

  // Jobs
  $('#btn-analyze-jobs').addEventListener('click', analyzeJobs);
  $('#btn-apply-all').addEventListener('click', applyToAllJobs);
  $('#btn-refresh-jobs').addEventListener('click', loadApplicationHistory);
  $('#btn-clear-history').addEventListener('click', async () => {
    await apiCall('/api/jobs/history', { method: 'DELETE' });
    loadApplicationHistory();
    showToast('History cleared', 'info');
  });

  // Email
  $('#btn-generate-email').addEventListener('click', generateAIEmail);
  $('#btn-send-email').addEventListener('click', sendEmail);
  $('#btn-send-bulk').addEventListener('click', sendBulkEmails);
  $('#btn-refresh-emails').addEventListener('click', loadEmailLogs);
  $('#btn-clear-emails').addEventListener('click', async () => {
    await apiCall('/api/email/logs', { method: 'DELETE' });
    loadEmailLogs();
    showToast('Email logs cleared', 'info');
  });

  // Initial data loads
  loadResumeList();
  loadApplicationHistory();
  loadEmailLogs();

  // Add one empty entry for each section by default
  addEducationEntry();
  addExperienceEntry();
  addProjectEntry();
});

// Make applyToJob available globally for onclick
window.applyToJob = applyToJob;
