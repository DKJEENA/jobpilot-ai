import puppeteer from 'puppeteer';

/**
 * Scrape a job posting page and extract its text content
 */
export async function scrapeJobPage(url) {
  let browser;
  try {
    browser = await puppeteer.launch({
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox']
    });
    const page = await browser.newPage();
    
    // Set a realistic user agent
    await page.setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36');
    
    await page.goto(url, { 
      waitUntil: 'networkidle2',
      timeout: 30000 
    });

    // Wait for content to load
    await new Promise(r => setTimeout(r, 2000));

    // Extract page content
    const pageData = await page.evaluate(() => {
      // Remove scripts, styles, navs, footers
      const removeSelectors = ['script', 'style', 'nav', 'footer', 'header', 'iframe', 'noscript'];
      removeSelectors.forEach(sel => {
        document.querySelectorAll(sel).forEach(el => el.remove());
      });

      // Try to find the main job content
      const jobSelectors = [
        '[class*="job-description"]', '[class*="jobDescription"]',
        '[class*="job-detail"]', '[class*="jobDetail"]',
        '[class*="posting"]', '[class*="vacancy"]',
        '[id*="job-description"]', '[id*="jobDescription"]',
        'article', 'main', '[role="main"]',
        '.job-description', '.description', '#job-details',
        '.job-posting', '.listing-content'
      ];

      let jobContent = null;
      for (const selector of jobSelectors) {
        const el = document.querySelector(selector);
        if (el && el.textContent.trim().length > 100) {
          jobContent = el.textContent.trim();
          break;
        }
      }

      if (!jobContent) {
        jobContent = document.body.textContent.trim();
      }

      // Get title
      const title = document.title || '';
      
      // Try to find apply button/link
      const applySelectors = [
        'a[href*="apply"]', 'button[class*="apply"]',
        '[class*="apply-button"]', '[data-testid*="apply"]',
        'a[class*="apply"]'
      ];
      let applyUrl = null;
      for (const selector of applySelectors) {
        const el = document.querySelector(selector);
        if (el) {
          applyUrl = el.href || el.closest('a')?.href || null;
          break;
        }
      }

      return {
        title,
        content: jobContent.substring(0, 10000), // Limit content size
        applyUrl,
        url: window.location.href
      };
    });

    return pageData;
  } catch (error) {
    throw new Error(`Failed to scrape ${url}: ${error.message}`);
  } finally {
    if (browser) await browser.close();
  }
}

/**
 * Attempt to auto-fill and submit a job application form
 */
export async function autoApplyToJob(url, userData) {
  let browser;
  try {
    browser = await puppeteer.launch({
      headless: false, // Show browser for debugging
      args: ['--no-sandbox', '--disable-setuid-sandbox', '--start-maximized']
    });
    const page = await browser.newPage();
    await page.setViewport({ width: 1920, height: 1080 });
    
    await page.setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36');
    
    await page.goto(url, { waitUntil: 'networkidle2', timeout: 30000 });
    await new Promise(r => setTimeout(r, 2000));

    // Try to find and click apply button
    const applyClicked = await page.evaluate(() => {
      const applySelectors = [
        'a[href*="apply"]', 'button[class*="apply"]',
        '[class*="apply-button"]', 'button:has-text("Apply")',
        'a:has-text("Apply")'
      ];
      for (const sel of applySelectors) {
        try {
          const el = document.querySelector(sel);
          if (el) {
            el.click();
            return true;
          }
        } catch(e) { continue; }
      }
      return false;
    });

    await new Promise(r => setTimeout(r, 2000));

    // Try to fill form fields
    const fieldMappings = {
      name: ['[name*="name"]', '[id*="name"]', '[placeholder*="name"]', '[autocomplete="name"]'],
      email: ['[name*="email"]', '[id*="email"]', '[type="email"]', '[placeholder*="email"]', '[autocomplete="email"]'],
      phone: ['[name*="phone"]', '[id*="phone"]', '[type="tel"]', '[placeholder*="phone"]', '[autocomplete="tel"]'],
      linkedin: ['[name*="linkedin"]', '[id*="linkedin"]', '[placeholder*="linkedin"]'],
      website: ['[name*="website"]', '[name*="portfolio"]', '[id*="website"]', '[placeholder*="website"]']
    };

    const filledFields = {};
    for (const [field, selectors] of Object.entries(fieldMappings)) {
      if (!userData[field]) continue;
      for (const selector of selectors) {
        try {
          const element = await page.$(selector);
          if (element) {
            await element.click({ clickCount: 3 }); // Select all
            await element.type(userData[field]);
            filledFields[field] = true;
            break;
          }
        } catch (e) { continue; }
      }
    }

    // Try to upload resume if file input exists
    if (userData.resumePath) {
      try {
        const fileInput = await page.$('input[type="file"]');
        if (fileInput) {
          await fileInput.uploadFile(userData.resumePath);
          filledFields.resume = true;
        }
      } catch (e) {
        console.warn('Could not upload resume:', e.message);
      }
    }

    // Take a screenshot for records
    const screenshotPath = `output/apply_${Date.now()}.png`;
    await page.screenshot({ path: screenshotPath, fullPage: true });

    await browser.close();

    return {
      success: true,
      applyClicked,
      filledFields,
      screenshot: screenshotPath,
      message: `Attempted auto-fill. Fields filled: ${Object.keys(filledFields).join(', ') || 'none found'}`
    };
  } catch (error) {
    if (browser) await browser.close();
    throw new Error(`Auto-apply failed for ${url}: ${error.message}`);
  }
}
