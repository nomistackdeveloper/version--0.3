# OryoHub – All-in-One Free Online Web Tools

**Live Site:** [https://oryohub.com](https://oryohub.com)

OryoHub is a fast, lightweight, browser-based multi-tool hub built with HTML5, Tailwind CSS, and vanilla JavaScript. Designed for instant access with zero sign-up requirements, it brings together everyday calculators, file converters, smart generators, and content/SEO checkers under one clean interface.

---

## Included Tools

### 1. Calculator Tools
* **BMI Calculator** (`/tools/bmi-calculator/`) – Calculate Body Mass Index and healthy weight ranges.
* **Age Calculator** (`/tools/age-calculator/`) – Calculate exact age in years, months, weeks, and days.
* **Loan Calculator** (`/tools/loan-calculator/`) – Estimate monthly EMI payments, total interest, and amortization.
* **Salary Calculator** (`/tools/salary-calculator/`) – Convert hourly, daily, monthly, and annual salaries.

### 2. Converter Tools
* **Image to PDF** (`/tools/image-to-pdf/`) – Merge JPG, PNG, and WebP images into a downloadable PDF.
* **PDF to Word** (`/tools/pdf-to-word/`) – Extract text and convert PDF documents into editable Word files.
* **Currency Converter** (`/tools/currency-converter/`) – Convert global currencies (USD, EUR, GBP, PKR, INR, etc.).
* **Unit Converter** (`/tools/unit-converter/`) – Convert length, weight, temperature, area, speed, and storage units.

### 3. Generator Tools
* **Password Generator** (`/tools/password-generator/`) – Generate strong, customizable random passwords.
* **Name Generator** (`/tools/name-generator/`) – Generate brand names, usernames, and creative ideas.
* **QR Code Generator** (`/tools/qr-code-generator/`) – Turn URLs, Wi-Fi credentials, or text into downloadable QR codes.
* **Invoice Generator** (`/tools/invoice-generator/`) – Build itemized client invoices with tax calculations and PDF export.

### 4. Checker Tools
* **Plagiarism Checker** (`/tools/plagiarism-checker/`) – Scan essays and articles for duplicate phrasing and originality.
* **Grammar Checker** (`/tools/grammar-checker/`) – Detect and fix spelling, punctuation, and grammar issues.
* **Website Speed Checker** (`/tools/website-speed-checker/`) – Analyze webpage performance and load times.
* **YouTube Thumbnail Downloader** (`/tools/youtube-thumbnail-downloader/`) – Preview and download HD/4K YouTube thumbnails.

### 5. AI Wrapper Tools (Upcoming)
* **AI Resume Builder** (`/tools/ai-resume-builder/`) – Generate ATS-friendly resumes powered by AI.
* **AI Caption Builder** (`/tools/ai-caption-builder/`) – Generate social media captions and hashtags with AI.

---

## Repository Structure

```text
oryohub/
├── index.html                  # Main Hub Landing Page (Search, Category Filter, Grid)
├── CNAME                       # Custom domain configuration (oryohub.com)
├── robots.txt                  # Search engine crawler directives
├── sitemap.xml                 # XML sitemap for Google Search Console
├── manifest.json               # Progressive Web App (PWA) manifest
├── README.md                   # Project documentation
│
├── assets/
│   ├── css/
│   │   └── style.css           # Global custom styles, card animations & print rules
│   └── images/
│       ├── logo.svg            # OryoHub vector brand logo
│       └── og-banner.png       # Open Graph social sharing banner (1200x630)
│
├── pages/                      # Core informational & policy pages
│   ├── about.html
│   ├── contact.html
│   ├── privacy-policy.html
│   └── terms.html
│
└── tools/                      # Individual tool directories (clean URL routing)
    ├── bmi-calculator/index.html
    ├── age-calculator/index.html
    └── ...
```

---

## Deployment on GitHub Pages

1. Push all files to the `main` branch of your GitHub repository.
2. Open **Settings → Pages** in your GitHub repository.
3. Under **Build and deployment**, select **Deploy from a branch** and choose `main` (`/ (root)`).
4. Ensure the `CNAME` file in the root directory contains `oryohub.com`.
5. Configure your domain DNS records (`A` records pointing to GitHub Pages IPs and a `CNAME` record for `www` pointing to `<username>.github.io`) and enable **Enforce HTTPS**.

---

## License

&copy; OryoHub.com. All rights reserved.
