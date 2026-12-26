"use strict";

/* =================================
   1. SUPABASE CONNECTION
================================= */

const SUPABASE_URL = "https://hkoeqborcyocounkpiyw.supabase.co";

const SUPABASE_KEY = "sb_publishable_rNRDIMZ4NySdn92xYoalbw_G4-lTNZf";

let supabaseClient = null;

if (window.supabase && SUPABASE_KEY) {
  supabaseClient = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_KEY
  );
} else {
  console.warn("Supabase connection needs attention.");
}
/* =================================
   2. GENERAL HELPERS
================================= */

function getElement(id) {
  return document.getElementById(id);
}

function showMessage(element, message, type = "info") {
  if (!element) return;

  element.textContent = message;
  element.className = "status-message " + type;
  element.style.display = "block";
}

function scrollToSection(element) {
  if (!element) return;

  element.scrollIntoView({
    behavior: "smooth",
    block: "start"
  });
}

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = filename;

  document.body.appendChild(link);
  link.click();
  link.remove();

  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

/* =================================
   3. INTRO SCREEN
================================= */

const intro = getElement("intro");
const congratulations = getElement("congratulations");
const skipIntroButton = getElement("skip-intro");

let introTimer = null;
let introProgress = 0;

let progressBar = null;
let loadingPercent = null;
let loadingMessage = null;

function prepareIntroElements() {
  if (!intro) return;

  const content = intro.querySelector(".intro-content");

  if (!content) return;

  progressBar = content.querySelector(".intro-progress");

  loadingPercent = content.querySelector("#loading-percent");

  if (!loadingPercent) {
    loadingPercent = document.createElement("p");
    loadingPercent.id = "loading-percent";
    content.appendChild(loadingPercent);
  }

  loadingMessage = content.querySelector("#loading-message");

  if (!loadingMessage) {
    loadingMessage = document.createElement("p");
    loadingMessage.id = "loading-message";
    content.appendChild(loadingMessage);
  }
}

function showWebsite() {
  const sections = [
    "home",
    "tools",
    "pricing",
    "about",
    "about-us",
    "guide",
    "contact",
    "dashboard"
  ];

  sections.forEach(id => {
    const section = getElement(id);

    if (section) {
      section.style.display = "";
    }
  });

  const account = getElement("account");
  const intro = getElement("intro");
  const navbar = document.querySelector(".navbar");
  const footer = document.querySelector(".footer");

  if (account) account.style.display = "none";
  if (intro) intro.style.display = "none";
  if (navbar) navbar.style.display = "";
  if (footer) footer.style.display = "";
}
function closeIntro() {
  if (introTimer) {
    clearInterval(introTimer);
    introTimer = null;
  }

  if (intro) {
    intro.style.display = "none";
  }

  if (congratulations) {
    congratulations.style.display = "flex";
    congratulations.classList.add("show");
  } else {
    showWebsite();
  }
}

function closeCongratulations() {
  if (congratulations) {
    congratulations.style.display = "none";
    congratulations.classList.remove("show");
  }

  showWebsite();
}

function startIntro() {
  if (!intro) {
    showWebsite();
    return;
  }

  if (introTimer) {
    clearInterval(introTimer);
    introTimer = null;
  }

  prepareIntroElements();

  intro.style.display = "flex";
  introProgress = 0;

  if (progressBar) {
    progressBar.style.width = "0%";
  }

  if (loadingPercent) {
    loadingPercent.textContent = "0%";
  }

  if (loadingMessage) {
    loadingMessage.textContent = "Preparing your workspace...";
  }

  const messages = [
    "Preparing your workspace...",
    "Loading PDF tools...",
    "Setting up your experience...",
    "Almost ready..."
  ];

  let messageIndex = 0;

  introTimer = setInterval(() => {
    introProgress += 1;

    if (progressBar) {
      progressBar.style.width = introProgress + "%";
    }

    if (loadingPercent) {
      loadingPercent.textContent = introProgress + "%";
    }

    if (introProgress % 25 === 0 && loadingMessage) {
      loadingMessage.textContent =
        messages[Math.min(messageIndex, messages.length - 1)];

      messageIndex++;
    }

    if (introProgress >= 100) {
      clearInterval(introTimer);
      introTimer = null;

      setTimeout(closeIntro, 300);
    }
  }, 120);
}
window.closeIntro = closeIntro;
window.closeCongratulations = closeCongratulations;

/* =================================
   4. NAVIGATION MENU
================================= */

const menuToggle = getElement("menu-toggle");
const navMenu = getElement("nav-menu");
const menuOverlay = getElement("menu-overlay");

function openMenu() {
  if (!navMenu) return;

  navMenu.classList.add("active");
  navMenu.classList.add("open");

  if (menuOverlay) {
    menuOverlay.classList.add("active");
    menuOverlay.style.display = "block";
  }

  if (menuToggle) {
    menuToggle.setAttribute("aria-expanded", "true");
  }
}

function closeMenu() {
  if (!navMenu) return;

  navMenu.classList.remove("active");
  navMenu.classList.remove("open");

  if (menuOverlay) {
    menuOverlay.classList.remove("active");
    menuOverlay.style.display = "none";
  }

  if (menuToggle) {
    menuToggle.setAttribute("aria-expanded", "false");
  }
}

if (menuToggle) {
  menuToggle.addEventListener("click", () => {
    if (
      navMenu &&
      (navMenu.classList.contains("active") ||
       navMenu.classList.contains("open"))
    ) {
      closeMenu();
    } else {
      openMenu();
    }
  });
}

if (menuOverlay) {
  menuOverlay.addEventListener("click", closeMenu);
}

if (navMenu) {
  navMenu.querySelectorAll("a").forEach(link => {
    link.addEventListener("click", closeMenu);
  });
}

/* =================================
   5. PDF TOOL SELECTION
================================= */

const workspace = getElement("workspace");
const toolTitle = getElement("tool-title");
const toolDescription = getElement("tool-description");
const fileInput = getElement("file-input");
const uploadArea = document.querySelector(".upload-area");
const fileList = getElement("file-list");
const fileStatus = getElement("status-message");
const processButton = getElement("process-button");

const toolInformation = {
  merge: {
    title: "Merge PDF",
    description: "Combine multiple PDF files into one document.",
    multiple: true
  },

  split: {
    title: "Split PDF",
    description: "Separate a PDF document into individual pages.",
    multiple: false
  },

  rotate: {
    title: "Rotate PDF",
    description: "Rotate the pages of your PDF document.",
    multiple: false
  },

  images: {
    title: "Images to PDF",
    description: "Convert your images into one PDF document.",
    multiple: true
  },

  pdfimages: {
    title: "PDF to Images",
    description: "Convert PDF pages into image files.",
    multiple: false
  },

  compress: {
    title: "Compress PDF",
    description: "Reduce the size of a PDF document where supported.",
    multiple: false
  }

  ,
deletepages: {
  title: "Delete PDF Pages",
  description: "Remove unwanted pages from your PDF.",
  multiple: false
},

extractpages: {
  title: "Extract PDF Pages",
  description: "Save selected pages into a new PDF.",
  multiple: false
},

pagenumbers: {
  title: "Add Page Numbers",
  description: "Add page numbers to your PDF.",
  multiple: false
},

watermark: {
  title: "Add Text Watermark",
  description: "Place a text watermark on your PDF pages.",
  multiple: false
}
};

let selectedTool = "merge";
let selectedFiles = [];

function selectTool(toolName) {
  const tool = toolInformation[toolName];

  if (!tool) return;

  selectedTool = toolName;
  selectedFiles = [];

  if (toolTitle) {
    toolTitle.textContent = tool.title;
  }

  if (toolDescription) {
    toolDescription.textContent = tool.description;
  }

  if (fileInput) {
    fileInput.value = "";
    fileInput.multiple = tool.multiple;

    fileInput.accept =
      toolName === "images"
        ? "image/png,image/jpeg"
        : ".pdf,application/pdf";
  }

  if (fileList) {
    fileList.innerHTML = "";
  }

  showMessage(
    fileStatus,
    "Select your file to continue.",
    "info"
  );

  if (workspace) {
    workspace.hidden = false;
    workspace.style.display = "block";
    scrollToSection(workspace);
  }
}

window.selectTool = selectTool;

/* =================================
   6. TOOL SEARCH
================================= */

const toolSearch = getElement("tool-search");

if (toolSearch) {
  toolSearch.addEventListener("input", () => {
    const searchText = toolSearch.value.toLowerCase().trim();

    document.querySelectorAll(
      ".tool-card, .tool-item"
    ).forEach(card => {
      const text = card.textContent.toLowerCase();

      card.style.display =
        text.includes(searchText) ? "" : "none";
    });
  });
}

/* =================================
   7. FILE SELECTION AND UPLOAD
================================= */

function displaySelectedFiles() {
  if (!fileList) return;

  fileList.innerHTML = "";

  selectedFiles.forEach(file => {
    const item = document.createElement("div");
    item.className = "selected-file";

    const name = document.createElement("span");
    name.textContent = file.name;

    const size = document.createElement("small");
    size.textContent =
      (file.size / 1024 / 1024).toFixed(2) + " MB";

    item.appendChild(name);
    item.appendChild(size);

    fileList.appendChild(item);
  });
}

function handleFiles(files) {
  if (!files || files.length === 0) return;

  const incomingFiles = Array.from(files);

  if (selectedTool === "images") {
    const validImages = incomingFiles.filter(file =>
      ["image/jpeg", "image/png"].includes(file.type)
    );

    if (validImages.length !== incomingFiles.length) {
      showMessage(fileStatus, "Please select JPG or PNG images only.", "error");
      return;
    }

    selectedFiles = validImages;

  } else {
    const validPDFs = incomingFiles.filter(file =>
      file.type === "application/pdf" ||
      file.name.toLowerCase().endsWith(".pdf")
    );

    if (validPDFs.length !== incomingFiles.length) {
      showMessage(fileStatus, "Please select valid PDF files only.", "error");
      return;
    }

    if (selectedTool !== "merge" && validPDFs.length > 1) {
      showMessage(fileStatus, "This tool accepts one PDF file at a time.", "error");
      return;
    }

    selectedFiles = validPDFs;
  }

  displaySelectedFiles();

  showMessage(
    fileStatus,
    selectedFiles.length + " file(s) selected successfully.",
    "success"
  );
}
/* =================================
   8. DAILY FREE USAGE COUNTER
================================= */

const usageCounter = getElement("usage-count");

const DAILY_FREE_LIMIT = 5;
const USAGE_STORAGE_KEY = "pdfmaster_daily_usage";

function getTodayKey() {
  const date = new Date();

  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0")
  ].join("-");
}

function getUsageData() {
  try {
    const saved = JSON.parse(
      localStorage.getItem(USAGE_STORAGE_KEY)
    );

    if (saved && saved.date === getTodayKey()) {
      return saved;
    }
  } catch (error) {
    console.warn("Could not read usage data.", error);
  }

  return {
    date: getTodayKey(),
    count: 0
  };
}

function updateUsageCounter() {
  const usage = getUsageData();

  const remaining = Math.max(
    0,
    DAILY_FREE_LIMIT - usage.count
  );

  if (usageCounter) {
    usageCounter.textContent =
      remaining + " free operations remaining today";
  }
}

function canUseFreeOperation() {
  const usage = getUsageData();

  if (usage.count >= DAILY_FREE_LIMIT) {
    showMessage(
      fileStatus,
      "Your daily free operations have been used. Please try again tomorrow.",
      "error"
    );

    return false;
  }

  return true;
}

function recordFreeOperation() {
  const usage = getUsageData();

  usage.count++;

  localStorage.setItem(
    USAGE_STORAGE_KEY,
    JSON.stringify(usage)
  );

  updateUsageCounter();
}

/* =================================
   9. LOAD PDF LIBRARIES
================================= */

function loadLibrary(url) {
  return new Promise((resolve, reject) => {
    const script = document.createElement("script");

    script.src = url;
    script.async = true;

    script.onload = resolve;

    script.onerror = () => {
      reject(new Error("Could not load PDF library."));
    };

    document.head.appendChild(script);
  });
}

async function ensurePDFLibraries() {
  if (!window.PDFLib) {
    await loadLibrary(
      "https://unpkg.com/pdf-lib@1.17.1/dist/pdf-lib.min.js"
    );
  }

  if (!window.PDFLib) {
    throw new Error("PDF processing library is unavailable.");
  }

  if (!window.pdfjsLib) {
    await loadLibrary(
      "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js"
    );
  }

  if (window.pdfjsLib) {
    window.pdfjsLib.GlobalWorkerOptions.workerSrc =
      "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
  }
}

/* =================================
   10. PROCESS BUTTON
================================= */

if (processButton) {
  processButton.addEventListener("click", async () => {
    if (selectedFiles.length === 0) {
      showMessage(
        fileStatus,
        "Please select a file first.",
        "error"
      );
      return;
    }

    if (!canUseFreeOperation()) return;

    processButton.disabled = true;
    processButton.textContent = "Processing...";

    try {
      await ensurePDFLibraries();

      await processSelectedFiles();

      recordFreeOperation();

      showMessage(
        fileStatus,
        "Your document has been processed successfully.",
        "success"
      );

    } catch (error) {
      console.error(error);

      showMessage(
        fileStatus,
        error.message || "Something went wrong.",
        "error"
      );

    } finally {
      processButton.disabled = false;
      processButton.textContent = "Process Document";
    }
  });
}

/* =================================
   11. PDF PROCESSING ROUTER
================================= */

async function processSelectedFiles() {
  switch (selectedTool) {
    case "merge":
      return mergePDFs();

    case "split":
      return splitPDF();

    case "rotate":
      return rotatePDF();

    case "images":
      return imagesToPDF();

    case "pdfimages":
      return pdfToImages();

    case "compress":
      throw new Error(
        "PDF compression is not enabled yet."
      );

      case "deletepages":
  return deletePDFPages();

case "extractpages":
  return extractPDFPages();

case "pagenumbers":
  return addPDFPageNumbers();

case "watermark":
  return addPDFWatermark();

    default:
      throw new Error("Please select a valid PDF tool.");
  }
}

/* =================================
   12. MERGE PDF FILES
================================= */

async function mergePDFs() {
  if (selectedFiles.length < 2) {
    throw new Error("Select at least two PDF files to merge.");
  }

  const { PDFDocument } = PDFLib;
  const mergedPDF = await PDFDocument.create();

  for (const file of selectedFiles) {
    const bytes = await file.arrayBuffer();
    const pdf = await PDFDocument.load(bytes);

    const pages = await mergedPDF.copyPages(
      pdf,
      pdf.getPageIndices()
    );

    pages.forEach(page => mergedPDF.addPage(page));
  }

  const result = await mergedPDF.save();

  downloadBlob(
    new Blob([result], { type: "application/pdf" }),
    "PDFMASTER-Merged.pdf"
  );
}

/* =================================
   13. SPLIT PDF FILE
================================= */

async function splitPDF() {
  const { PDFDocument } = PDFLib;

  const bytes = await selectedFiles[0].arrayBuffer();
  const originalPDF = await PDFDocument.load(bytes);

  const pageCount = originalPDF.getPageCount();

  for (let i = 0; i < pageCount; i++) {
    const newPDF = await PDFDocument.create();

    const [page] = await newPDF.copyPages(
      originalPDF,
      [i]
    );

    newPDF.addPage(page);

    const result = await newPDF.save();

    downloadBlob(
      new Blob([result], { type: "application/pdf" }),
      "PDFMASTER-Page-" + (i + 1) + ".pdf"
    );
  }
}

/* =================================
   14. ROTATE PDF
================================= */

async function rotatePDF() {
  const { PDFDocument, degrees } = PDFLib;

  const bytes = await selectedFiles[0].arrayBuffer();
  const pdf = await PDFDocument.load(bytes);

  pdf.getPages().forEach(page => {
    const currentAngle = page.getRotation().angle;

    page.setRotation(
      degrees((currentAngle + 90) % 360)
    );
  });

  const result = await pdf.save();

  downloadBlob(
    new Blob([result], { type: "application/pdf" }),
    "PDFMASTER-Rotated.pdf"
  );
}

/* =================================
   15. CONVERT IMAGES TO PDF
================================= */

async function imagesToPDF() {
  const { PDFDocument } = PDFLib;
  const pdf = await PDFDocument.create();

  for (const file of selectedFiles) {
    const bytes = await file.arrayBuffer();

    let image;

    if (file.type === "image/png") {
      image = await pdf.embedPng(bytes);
    } else {
      image = await pdf.embedJpg(bytes);
    }

    const page = pdf.addPage([
      image.width,
      image.height
    ]);

    page.drawImage(image, {
      x: 0,
      y: 0,
      width: image.width,
      height: image.height
    });
  }

  const result = await pdf.save();

  downloadBlob(
    new Blob([result], { type: "application/pdf" }),
    "PDFMASTER-Images.pdf"
  );
}

/* =================================
   16. CONVERT PDF TO IMAGES
================================= */

async function pdfToImages() {
  if (!window.pdfjsLib) {
    throw new Error("PDF image converter is unavailable.");
  }

  const bytes = await selectedFiles[0].arrayBuffer();

  const pdf = await window.pdfjsLib.getDocument({
    data: new Uint8Array(bytes)
  }).promise;

  for (
    let pageNumber = 1;
    pageNumber <= pdf.numPages;
    pageNumber++
  ) {
    const page = await pdf.getPage(pageNumber);

    const viewport = page.getViewport({
      scale: 1.5
    });

    const canvas = document.createElement("canvas");
    const context = canvas.getContext("2d");

    canvas.width = viewport.width;
    canvas.height = viewport.height;

    await page.render({
      canvasContext: context,
      viewport: viewport
    }).promise;

    const blob = await new Promise(resolve => {
      canvas.toBlob(resolve, "image/png");
    });

    if (!blob) {
      throw new Error("Could not create PDF page image.");
    }

    downloadBlob(
      blob,
      "PDFMASTER-Page-" + pageNumber + ".png"
    );
  }
}

function showPremiumUpgrade() {
  const paymentSection = document.getElementById("payment");

  if (paymentSection) {
    paymentSection.scrollIntoView({
      behavior: "smooth",
      block: "start"
    });
  } else {
    alert("Please visit the Premium section to upgrade your plan.");
  }
}

/* =================================
   PDFMASTER PREMIUM TOOL FUNCTIONS
================================= */

// Read page numbers such as 1,3,5-7
function getSelectedPageNumbers(pageCount) {
  const input = prompt(
    "Enter page numbers (example: 1,3,5-7):"
  );

  if (input === null) return null;

  const pages = new Set();

  const parts = input.split(",");

  for (const part of parts) {
    const value = part.trim();

    if (/^\d+$/.test(value)) {
      const page = Number(value);

      if (page < 1 || page > pageCount) {
        throw new Error("Page number is outside the PDF.");
      }

      pages.add(page - 1);

    } else if (/^\d+\s*-\s*\d+$/.test(value)) {
      const [start, end] = value.split("-").map(Number);

      if (
        start < 1 ||
        end > pageCount ||
        start > end
      ) {
        throw new Error("Invalid page range.");
      }

      for (let page = start; page <= end; page++) {
        pages.add(page - 1);
      }

    } else {
      throw new Error("Enter valid page numbers or ranges.");
    }
  }

  if (pages.size === 0) {
    throw new Error("No pages selected.");
  }

  return [...pages].sort((a, b) => a - b);
}


// 1. DELETE PDF PAGES
async function deletePDFPages() {
  const { PDFDocument } = PDFLib;

  const bytes = await selectedFiles[0].arrayBuffer();
  const pdf = await PDFDocument.load(bytes);

  const pageCount = pdf.getPageCount();

  const pages = getSelectedPageNumbers(pageCount);

  if (pages === null) return;

  if (pages.length >= pageCount) {
    throw new Error("You cannot delete every page.");
  }

  pages.sort((a, b) => b - a);

  pages.forEach(pageIndex => {
    pdf.removePage(pageIndex);
  });

  const result = await pdf.save();

  downloadBlob(
    new Blob([result], { type: "application/pdf" }),
    "PDFMASTER-Pages-Deleted.pdf"
  );
}


// 2. EXTRACT PDF PAGES
async function extractPDFPages() {
  const { PDFDocument } = PDFLib;

  const bytes = await selectedFiles[0].arrayBuffer();
  const original = await PDFDocument.load(bytes);

  const pages = getSelectedPageNumbers(
    original.getPageCount()
  );

  if (pages === null) return;

  const newPDF = await PDFDocument.create();

  const copiedPages = await newPDF.copyPages(
    original,
    pages
  );

  copiedPages.forEach(page => newPDF.addPage(page));

  const result = await newPDF.save();

  downloadBlob(
    new Blob([result], { type: "application/pdf" }),
    "PDFMASTER-Extracted-Pages.pdf"
  );
}


// 3. ADD PAGE NUMBERS
async function addPDFPageNumbers() {
  const { PDFDocument, StandardFonts, rgb } = PDFLib;

  const bytes = await selectedFiles[0].arrayBuffer();
  const pdf = await PDFDocument.load(bytes);

  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const pages = pdf.getPages();

  pages.forEach((page, index) => {
    const { width } = page.getSize();

    const number = String(index + 1);

    page.drawText(number, {
      x: width / 2 - 10,
      y: 20,
      size: 12,
      font: font,
      color: rgb(0.1, 0.1, 0.1)
    });
  });

  const result = await pdf.save();

  downloadBlob(
    new Blob([result], { type: "application/pdf" }),
    "PDFMASTER-Page-Numbers.pdf"
  );
}


// 4. ADD TEXT WATERMARK
async function addPDFWatermark() {
  const { PDFDocument, StandardFonts, rgb, degrees } = PDFLib;

  const watermarkText = prompt(
    "Enter the watermark text:"
  );

  if (watermarkText === null) return;

  if (!watermarkText.trim()) {
    throw new Error("Please enter watermark text.");
  }

  const bytes = await selectedFiles[0].arrayBuffer();
  const pdf = await PDFDocument.load(bytes);

  const font = await pdf.embedFont(StandardFonts.HelveticaBold);

  pdf.getPages().forEach(page => {
    const { width, height } = page.getSize();

    page.drawText(watermarkText.trim(), {
      x: width * 0.15,
      y: height * 0.5,
      size: 35,
      font: font,
      color: rgb(0.5, 0.5, 0.5),
      opacity: 0.25,
      rotate: degrees(35)
    });
  });

  const result = await pdf.save();

  downloadBlob(
    new Blob([result], { type: "application/pdf" }),
    "PDFMASTER-Watermarked.pdf"
  );
}

/* =================================
   17. PREMIUM PLAN SELECTION
================================= */

let selectedPlan = null;
let selectedPlanPrice = null;

function selectPlan(planName, amount) {
  selectedPlan = planName;
  selectedPlanPrice = Number(amount);

  document.querySelectorAll(
    ".plan-options > *, .plan-option"
  ).forEach(option => {
    option.classList.remove("selected");
  });

  const paymentSection = getElement("payment");

  if (paymentSection) {
    scrollToSection(paymentSection);
  }

  const selectedPlanDisplay = getElement("selected-plan");

  if (selectedPlanDisplay) {
    selectedPlanDisplay.textContent =
      planName + " - ₦" +
      selectedPlanPrice.toLocaleString("en-NG");
  }
}

window.selectPlan = selectPlan;

/* Make pricing options selectable */

const planOptions = document.querySelector(".plan-options");

if (planOptions) {
  planOptions.addEventListener("click", event => {
    const option = event.target.closest(
      ".plan-option, p, button, label"
    );

    if (!option) return;

    const text = option.textContent.trim();

    const match = text.match(
      /(\d+)\s*(?:months?|month)\D*₦?\s*([\d,]+)/i
    );

    if (!match) return;

    const duration = match[1] + " months";
    const amount = match[2].replace(/,/g, "");

    selectPlan(duration, amount);
  });
}

/* =================================
   18. PAYMENT METHOD DISPLAY
================================= */

const paymentDetails = getElement("payment-details");
const paymentMethod = getElement("payment-method");
const selectedProvider = getElement("selected-provider");

function showPayment(provider) {
  const supportedProviders = ["OPay", "PalmPay"];

  if (!supportedProviders.includes(provider)) return;

  if (paymentDetails) {
    paymentDetails.style.display = "block";
  }

  if (paymentMethod) {
    paymentMethod.textContent = provider;
  }

  if (selectedProvider) {
    selectedProvider.textContent = provider;
  }

  const paymentHeading = getElement("payment-heading");

  if (paymentHeading) {
    paymentHeading.textContent =
      "Complete Your Payment with " + provider;
  }

  scrollToSection(paymentDetails);
}

window.showPayment = showPayment;

/* =================================
   19. PAYMENT WARNING
================================= */

const paymentWarning = getElement("payment-warning");

if (paymentWarning) {
  paymentWarning.textContent =
    "Important: Confirm the account details before transferring. Keep your payment receipt. Payments displayed here are not automatically verified and do not activate Premium access. Contact PDFMASTER support for confirmation.";
}

/* =================================
   20. ACCOUNT REGISTRATION
================================= */

const registerForm = getElement("register-form");
const registerMessage = getElement("register-message");

if (registerForm) {
  registerForm.addEventListener("submit", async event => {
    event.preventDefault();

    if (!supabaseClient) {
      showMessage(registerMessage, "Account service is not connected.", "error");
      return;
    }

    const name = getElement("register-name")?.value.trim();
    const email = getElement("register-email")?.value.trim();
    const password = getElement("register-password")?.value;
    const confirmPassword = getElement("register-confirm-password")?.value;

    if (!name || !email || !password || !confirmPassword) {
      showMessage(registerMessage, "Please complete all registration fields.", "error");
      return;
    }

    if (password !== confirmPassword) {
      showMessage(registerMessage, "Your passwords do not match.", "error");
      return;
    }

    if (password.length < 8) {
      showMessage(registerMessage, "Your password must contain at least 8 characters.", "error");
      return;
    }

    try {
      const { data, error } = await supabaseClient.auth.signUp({
        email: email,
        password: password,
        options: {
          data: {
            full_name: name
          }
        }
      });

      if (error) throw error;

      if (data.session) {
        showMessage(registerMessage, "Account created successfully! Welcome to PDFMASTER.", "success");
      } else {
        showMessage(registerMessage, "Account created! Please confirm your email before signing in.", "success");
      }

      registerForm.reset();

    } catch (error) {
      showMessage(
        registerMessage,
        error.message || "Registration failed.",
        "error"
      );
    }
  });
}
/* =================================
   21. ACCOUNT LOGIN
================================= */

const loginForm = getElement("login-form");
const loginMessage = getElement("login-message");

if (loginForm) {
  loginForm.addEventListener("submit", async event => {
    event.preventDefault();

    if (!supabaseClient) {
      showMessage(
        loginMessage,
        "Account service is not connected.",
        "error"
      );
      return;
    }

    const email = getElement("login-email")?.value.trim();
    const password = getElement("login-password")?.value;

    if (!email || !password) {
      showMessage(
        loginMessage,
        "Enter your email and password.",
        "error"
      );
      return;
    }

    try {
      const { error } =
        await supabaseClient.auth.signInWithPassword({
          email: email,
          password: password
        });

      if (error) throw error;

      showMessage(
        loginMessage,
        "Login successful.",
        "success"
      );

      loginForm.reset();

      

    } catch (error) {
      showMessage(
        loginMessage,
        error.message || "Login failed.",
        "error"
      );
    }
  });
}

/* =================================
   22. FORGOT PASSWORD
================================= */

const resetForm = getElement("forgot-password-form");
const resetMessage = getElement("reset-message");

if (resetForm) {
  resetForm.addEventListener("submit", async event => {
    event.preventDefault();

    if (!supabaseClient) {
      showMessage(
        resetMessage,
        "Account service is not connected.",
        "error"
      );
      return;
    }

    const email = getElement("reset-email")?.value.trim();

    if (!email) {
      showMessage(
        resetMessage,
        "Enter your registered email address.",
        "error"
      );
      return;
    }

    try {
      const { error } =
        await supabaseClient.auth.resetPasswordForEmail(
          email,
          {
            redirectTo: window.location.origin
          }
        );

      if (error) throw error;

      showMessage(
        resetMessage,
        "If the email is registered, password reset instructions will be sent.",
        "success"
      );

      resetForm.reset();

    } catch (error) {
      showMessage(
        resetMessage,
        error.message || "Password reset request failed.",
        "error"
      );
    }
  });
}

/* =================================
   23. DASHBOARD
================================= */

async function loadDashboard() {
  if (!supabaseClient) return;

  try {
    const {
      data: { user },
      error
    } = await supabaseClient.auth.getUser();

    if (error) throw error;
    if (!user) return;

    const name =
      user.user_metadata?.full_name || "PDFMASTER User";

    const dashboardName = getElement("dashboard-name");
    const dashboardEmail = getElement("dashboard-email");
    const dashboardStatus = getElement("dashboard-status");
    const dashboardPlan = getElement("dashboard-plan");
    const dashboardUsage = getElement("dashboard-usage");
    const dashboardExpiry = getElement("dashboard-expiry");

    if (dashboardName) {
      dashboardName.textContent = name;
    }

    if (dashboardEmail) {
      dashboardEmail.textContent = user.email || "Not available";
    }

    if (dashboardStatus) {
      dashboardStatus.textContent = "Account registered";
    }

    if (dashboardPlan) {
      dashboardPlan.textContent = "Free Plan";
    }

    const usage = getUsageData();

    if (dashboardUsage) {
      dashboardUsage.textContent =
        Math.max(0, DAILY_FREE_LIMIT - usage.count) +
        " free operations remaining today";
    }

    if (dashboardExpiry) {
      dashboardExpiry.textContent =
        "No active Premium subscription";
    }

  } catch (error) {
    console.error("Dashboard error:", error);
  }
}

/* =================================
   24. LOGOUT
================================= */

const logoutButton = getElement("logout-button");

if (logoutButton) {
  logoutButton.addEventListener("click", async () => {
    if (!supabaseClient) return;

    try {
      const { error } = await supabaseClient.auth.signOut();

      if (error) throw error;

      window.location.reload();

    } catch (error) {
      console.error("Logout failed:", error);
      alert("Unable to log out. Please try again.");
    }
  });
}

/* =================================
   25. UPGRADE BUTTONS
================================= */

const upgradeButtons = document.querySelectorAll(
  ".premium-card a[href='#payment'], .upgrade-button"
);

upgradeButtons.forEach(button => {
  button.addEventListener("click", () => {
    const paymentSection = getElement("payment");

    if (paymentSection) {
      scrollToSection(paymentSection);
    }
  });
});

/* =================================
   26. WEBSITE INITIALIZATION
================================= */
document.addEventListener("DOMContentLoaded", async () => {

  if (skipIntroButton) {
    skipIntroButton.addEventListener("click", closeIntro);
  }

  updateUsageCounter();

  if (!supabaseClient) {
    showAccountScreen();
    return;
  }

  const { data, error } =
    await supabaseClient.auth.getSession();

  if (error || !data.session) {
    showAccountScreen();
  } else {
    await loadDashboard();
    startIntro();
  }

  supabaseClient.auth.onAuthStateChange(
    async (event, session) => {

      if (event === "SIGNED_IN" && session) {
        await loadDashboard();
        startIntro();
      }

      if (event === "SIGNED_OUT") {
        showAccountScreen();
      }

    }
  );

});

// ===================================
// ACCOUNT SCREEN SWITCHING
// ===================================

const registerScreen = document.getElementById("register-screen");
const loginScreen = document.getElementById("login-screen");

const showLoginButton = document.getElementById("show-login");
const showRegisterButton = document.getElementById("show-register");

if (showLoginButton) {
  showLoginButton.addEventListener("click", function () {
    registerScreen.style.display = "none";
    loginScreen.style.display = "block";
  });
}

if (showRegisterButton) {
  showRegisterButton.addEventListener("click", function () {
    loginScreen.style.display = "none";
    registerScreen.style.display = "block";
  });
}

// ===================================
// PDFMASTER ACCOUNT FIRST SCREEN
// ===================================

function showAccountScreen() {
  const sectionsToHide = [
    "home",
    "tools",
    "pricing",
    "dashboard",
    "payment",
    "about",
    "about-us",
    "guide",
    "contact"
  ];

  sectionsToHide.forEach(id => {
    const section = document.getElementById(id);

    if (section) {
      section.style.display = "none";
    }
  });

  const navbar = document.querySelector(".navbar");
  const footer = document.querySelector(".footer");

  if (navbar) navbar.style.display = "none";
  if (footer) footer.style.display = "none";

  const intro = document.getElementById("intro");
  const congratulations = document.getElementById("congratulations");
  const account = document.getElementById("account");

  if (intro) intro.style.display = "none";

  if (congratulations) {
    congratulations.style.display = "none";
    congratulations.classList.remove("show");
  }

  if (account) {
    account.style.display = "block";
    account.scrollIntoView({ behavior: "instant" });
  }
}
/* =================================
   PDFMASTER PREMIUM PLAN SELECTION
================================= */

let selectedPremiumPlan = null;

function selectPremiumPlan(duration, price) {
  selectedPremiumPlan = {
    duration: duration,
    price: price
  };

  document.getElementById("selected-plan-summary").style.display = "block";

  document.getElementById("selected-plan-name").textContent = duration;

  document.getElementById("selected-plan-price").textContent =
    "₦" + price.toLocaleString("en-NG");

  document.getElementById("continue-to-payment").disabled = false;

  document.querySelectorAll(".plan-option").forEach(button => {
    button.classList.remove("selected");
  });

  event.currentTarget.classList.add("selected");
}

function continueToPayment() {
  if (!selectedPremiumPlan) {
    alert("Please select a Premium plan first.");
    return;
  }

  const paymentSection = document.getElementById("payment");

  if (!paymentSection) return;

  document.getElementById("checkout-plan").textContent =
    selectedPremiumPlan.duration;

  document.getElementById("checkout-price").textContent =
    "₦" + selectedPremiumPlan.price.toLocaleString("en-NG");

  paymentSection.scrollIntoView({
    behavior: "smooth"
  });
}

window.selectPremiumPlan = selectPremiumPlan;
window.continueToPayment = continueToPayment;

/* =================================
   PDFMASTER PAYMENT COPY BUTTONS
================================= */

async function copyPaymentDetail(value, button) {
  try {
    await navigator.clipboard.writeText(value);

    const originalText = button.textContent;
    button.textContent = "Copied!";

    setTimeout(() => {
      button.textContent = originalText;
    }, 1500);

  } catch (error) {
    const temporaryInput = document.createElement("textarea");

    temporaryInput.value = value;
    document.body.appendChild(temporaryInput);

    temporaryInput.select();
    document.execCommand("copy");
    temporaryInput.remove();

    button.textContent = "Copied!";

    setTimeout(() => {
      button.textContent = "Copy";
    }, 1500);
  }
}

window.copyPaymentDetail = copyPaymentDetail;

/* =================================
   PDFMASTER PAYMENT RECEIPT SUBMISSION
================================= */

const receiptForm = document.getElementById("payment-receipt-form");

if (receiptForm) {
  receiptForm.addEventListener("submit", async function(event) {
    event.preventDefault();

    const message = document.getElementById("receipt-message");
    const submitButton = document.getElementById("submit-payment-receipt");

    const provider = document.getElementById("receipt-provider").value;
    const reference = document.getElementById("transaction-reference").value.trim();
    const file = document.getElementById("payment-receipt-file").files[0];

    if (!supabaseClient) {
      message.textContent = "Payment service is unavailable.";
      return;
    }

    if (!selectedPremiumPlan) {
      message.textContent = "Please select a Premium plan first.";
      return;
    }

    if (!provider || !reference || !file) {
      message.textContent = "Please complete all fields.";
      return;
    }

    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/webp",
      "application/pdf"
    ];

    if (!allowedTypes.includes(file.type)) {
      message.textContent = "Please upload a JPG, PNG, WEBP or PDF receipt.";
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      message.textContent = "Your receipt must be smaller than 5 MB.";
      return;
    }

    submitButton.disabled = true;
    submitButton.textContent = "Submitting...";

    try {
      const { data: userData, error: userError } =
        await supabaseClient.auth.getUser();

      if (userError) throw userError;

      const user = userData.user;

      if (!user) {
        throw new Error("Please sign in before submitting your receipt.");
      }

      const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
      const filePath =
        user.id + "/" + crypto.randomUUID() + "-" + safeName;

      const { error: uploadError } = await supabaseClient.storage
        .from("payment-receipts")
        .upload(filePath, file, {
          contentType: file.type,
          upsert: false
        });

      if (uploadError) throw uploadError;

      const { error: insertError } = await supabaseClient
        .from("payment_submissions")
        .insert({
          user_id: user.id,
          plan_duration: selectedPremiumPlan.duration,
          amount: selectedPremiumPlan.price,
          payment_method: provider,
          transaction_reference: reference,
          receipt_url: filePath
        });

      if (insertError) {
        await supabaseClient.storage
          .from("payment-receipts")
          .remove([filePath]);

        throw insertError;
      }

      message.textContent =
        "Receipt submitted successfully! Your payment is awaiting review.";

      receiptForm.reset();

    } catch (error) {
      console.error("Receipt submission error:", error);
      message.textContent =
        error.message || "Receipt submission failed. Please try again.";

    } finally {
      submitButton.disabled = false;
      submitButton.textContent = "Submit Payment for Review";
    }
  });
}