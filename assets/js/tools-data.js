/* ==========================================================================
   OryoHub Tools Catalog Data (assets/js/tools-data.js)
   ========================================================================== */

(function () {
  "use strict";

  const TOOLS = [
    {
      name: "Image to PDF",
      category: "converter",
      categoryLabel: "Converter",
      desc: "Combine JPG, PNG, and WebP images into a single downloadable PDF document.",
      url: "tools/image-to-pdf/",
      icon: "file-image",
      color: "bg-orange-50 text-orange-600",
      tags: "jpg png photo to pdf merge document"
    },
    {
      name: "PDF Editor",
      category: "converter",
      categoryLabel: "Converter",
      desc: "Add or edit text, whiteout old text, insert, crop and resize images, and manage multi-page PDFs right in your browser.",
      url: "tools/pdf-editor/",
      icon: "file-image",
      color: "bg-blue-50 text-blue-600",
      tags: "pdf editor edit text whiteout image crop resize merge pages"
    },
    {
      name: "BMI Calculator",
      category: "calculator",
      categoryLabel: "Calculator",
      desc: "Calculate your Body Mass Index (BMI), healthy weight range, and BMI Prime instantly in Metric or Imperial units.",
      url: "tools/bmi-calculator/",
      icon: "heart-pulse",
      color: "bg-rose-50 text-rose-600",
      tags: "bmi calculator body mass index healthy weight metric imperial health fitness"
    },
    {
      name: "Age Calculator",
      category: "calculator",
      categoryLabel: "Calculator",
      desc: "Find your exact age in years, months, weeks, and days from your date of birth.",
      url: "tools/age-calculator/",
      icon: "calendar",
      color: "bg-blue-50 text-blue-600",
      tags: "birthday dob years days exact age"
    },
    {
      name: "Loan Calculator",
      category: "calculator",
      categoryLabel: "Calculator",
      desc: "Estimate monthly EMI payments, total interest, and amortization schedules.",
      url: "tools/loan-calculator/",
      icon: "landmark",
      color: "bg-emerald-50 text-emerald-600",
      tags: "emi mortgage finance interest bank monthly payment"
    },
    {
      name: "Salary Calculator",
      category: "calculator",
      categoryLabel: "Calculator",
      desc: "Convert hourly, daily, monthly, and annual salaries with tax & deduction estimates.",
      url: "tools/salary-calculator/",
      icon: "wallet",
      color: "bg-teal-50 text-teal-600",
      tags: "income wage paycheck hourly annual tax"
    },
    {
      name: "PDF to Word",
      category: "converter",
      categoryLabel: "Converter",
      desc: "Extract text and convert PDF files into editable Word documents cleanly.",
      url: "tools/pdf-to-word/",
      icon: "file-text",
      color: "bg-sky-50 text-sky-600",
      tags: "docx doc extract text pdf converter"
    },
    {
      name: "Currency Converter",
      category: "converter",
      categoryLabel: "Converter",
      desc: "Convert between global currencies including USD, EUR, GBP, PKR, and INR.",
      url: "tools/currency-converter/",
      icon: "arrow-left-right",
      color: "bg-green-50 text-green-600",
      tags: "exchange rate money forex usd eur pkr"
    },
    {
      name: "Word Editor & Converter",
      category: "office",
      categoryLabel: "Office",
      desc: "Edit Word documents (.docx, .txt, .html) with rich formatting, images, and tables, and export as .docx or .pdf.",
      url: "tools/word-editor/",
      icon: "file-text",
      color: "bg-blue-50 text-blue-600",
      tags: "word editor docx to pdf converter online document processor text"
    },
    {
      name: "Unit Converter",
      category: "converter",
      categoryLabel: "Converter",
      desc: "Convert length, weight, temperature, area, speed, and digital storage units.",
      url: "tools/unit-converter/",
      icon: "ruler",
      color: "bg-indigo-50 text-indigo-600",
      tags: "measurement kg lbs meters feet celsius fahrenheit"
    },
    {
      name: "Password Generator",
      category: "generator",
      categoryLabel: "Generator",
      desc: "Create strong, random, uncrackable passwords with custom length and symbols.",
      url: "tools/password-generator/",
      icon: "key-round",
      color: "bg-purple-50 text-purple-600",
      tags: "security random strong pass key"
    },
    {
      name: "Name Generator",
      category: "generator",
      categoryLabel: "Generator",
      desc: "Generate creative brand names, usernames, and character names in one click.",
      url: "tools/name-generator/",
      icon: "sparkles",
      color: "bg-fuchsia-50 text-fuchsia-600",
      tags: "business brand username random ideas"
    },
    {
      name: "QR Code Generator",
      category: "generator",
      categoryLabel: "Generator",
      desc: "Turn any URL, Wi-Fi login, or text into a high-resolution downloadable QR code.",
      url: "tools/qr-code-generator/",
      icon: "qr-code",
      color: "bg-slate-100 text-slate-800",
      tags: "barcode link scan url png svg"
    },
    {
      name: "Invoice Generator",
      category: "generator",
      categoryLabel: "Generator",
      desc: "Create professional client invoices with tax calculations and export to PDF.",
      url: "tools/invoice-generator/",
      icon: "receipt",
      color: "bg-cyan-50 text-cyan-600",
      tags: "bill receipt freelance pdf business accounting"
    },
    {
      name: "Plagiarism Checker",
      category: "checker",
      categoryLabel: "Checker",
      desc: "Scan essays, articles, and assignments for duplicate sentences and originality.",
      url: "tools/plagiarism-checker/",
      icon: "file-search",
      color: "bg-amber-50 text-amber-600",
      tags: "duplicate content originality essay check"
    },
    {
      name: "Grammar Checker",
      category: "checker",
      categoryLabel: "Checker",
      desc: "Fix spelling mistakes, punctuation errors, and awkward phrasing automatically.",
      url: "tools/grammar-checker/",
      icon: "spell-check",
      color: "bg-lime-50 text-lime-600",
      tags: "spelling punctuation writing proofread english"
    },
    {
      name: "Website Speed Checker",
      category: "checker",
      categoryLabel: "Checker",
      desc: "Analyze webpage load performance, response time, and optimization tips.",
      url: "tools/website-speed-checker/",
      icon: "gauge",
      color: "bg-red-50 text-red-600",
      tags: "seo performance page load test url"
    },
    {
      name: "YouTube Thumbnail Downloader",
      category: "checker",
      categoryLabel: "Checker",
      desc: "Preview and download HD/4K thumbnails from any YouTube video URL.",
      url: "tools/youtube-thumbnail-downloader/",
      icon: "youtube",
      color: "bg-rose-50 text-rose-600",
      tags: "yt image hd cover grabber video"
    },
    {
      name: "AI Resume Builder",
      category: "ai",
      categoryLabel: "AI Tool",
      desc: "Generate ATS-friendly resumes and tailored bullet points powered by AI.",
      url: "tools/ai-resume-builder/",
      icon: "file-user",
      color: "bg-violet-50 text-violet-600",
      tags: "cv job application artificial intelligence"
    },
    {
      name: "XLSX File Editor",
      category: "office",
      categoryLabel: "Office",
      desc: "Open, edit cells, manage sheets, add or remove rows and columns, filter data, and export XLSX spreadsheets.",
      url: "tools/xlsx-editor/",
      icon: "table",
      color: "bg-teal-50 text-teal-600",
      tags: "xlsx editor excel spreadsheet csv sheetjs rows columns export"
    },
    {
      name: "PNG to SVG Vectorizer",
      category: "converter",
      categoryLabel: "Converter",
      desc: "Convert PNG images into scalable SVG vectors with color quantization, path smoothing, and live comparison.",
      url: "tools/png-to-svg-vectorizer/",
      icon: "image",
      color: "bg-indigo-50 text-indigo-600",
      tags: "png to svg vectorizer vector image converter trace colors"
    },
    {
      name: "Video Compressor",
      category: "converter",
      categoryLabel: "Converter",
      desc: "Compress and resize MP4, WebM, and MOV videos locally in your browser with resolution and bitrate controls.",
      url: "tools/video-compressor/",
      icon: "video",
      color: "bg-indigo-50 text-indigo-600",
      tags: "video compressor compress video reduce video size mp4 webm mov bitrate resolution"
    },
    {
      name: "Image Compressor",
      category: "converter",
      categoryLabel: "Converter",
      desc: "Compress and resize PNG, JPEG, and WebP images locally with quality controls, size comparison, and download.",
      url: "tools/image-compressor/",
      icon: "image-down",
      color: "bg-sky-50 text-sky-600",
      tags: "image compressor compress image reduce file size webp jpg png resize"
    },
    {
      name: "AI Caption Builder",
      category: "ai",
      categoryLabel: "AI Tool",
      desc: "Create engaging Instagram, YouTube, and TikTok captions with smart hashtags.",
      url: "tools/ai-caption-builder/",
      icon: "wand-2",
      color: "bg-pink-50 text-pink-600",
      tags: "social media hashtags posts artificial intelligence"
    }
  ];

  window.ORYOHUB_TOOLS = TOOLS;
  window.TOOLS = TOOLS;
})();
