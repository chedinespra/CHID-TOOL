
const infoDialog = document.getElementById("infoDialog");
const toolDialog = document.getElementById("toolDialog");
const toolTitle = document.getElementById("toolTitle");
const toolContent = document.getElementById("toolContent");

let downloadUrls = [];

if (window.pdfjsLib) {
  pdfjsLib.GlobalWorkerOptions.workerSrc =
    "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
}

// PROJECT INFORMATION
document.getElementById("projectInfoBtn").addEventListener("click", () => {
  infoDialog.showModal();
});

document.getElementById("aboutInfoBtn").addEventListener("click", () => {
  infoDialog.showModal();
});

// CLOSE DIALOGS
document.querySelectorAll("[data-close]").forEach(button => {
  button.addEventListener("click", () => {
    document.getElementById(button.dataset.close).close();
  });
});

[infoDialog, toolDialog].forEach(dialog => {
  dialog.addEventListener("click", event => {
    if (event.target === dialog) dialog.close();
  });
});

// TOOL CONFIGURATION
const tools = {
  "pdf-to-image": {
    title: "PDF to Image",
    description: "Convert PDF pages into JPG or PNG images.",
    accept: ".pdf,application/pdf",
    multiple: false,
    label: "Choose PDF file",
    options: `
      <label class="tool-option">
        Image format
        <select id="format">
          <option value="png">PNG</option>
          <option value="jpeg">JPG</option>
        </select>
      </label>`
  },

  "images-to-pdf": {
    title: "Images to PDF",
    description: "Combine multiple images into one PDF document.",
    accept: "image/*",
    multiple: true,
    label: "Choose images",
    options: ""
  },

  "merge-pdf": {
    title: "Merge PDF",
    description: "Combine multiple PDF documents into one file.",
    accept: ".pdf,application/pdf",
    multiple: true,
    label: "Choose PDF files",
    options: ""
  },

  "split-pdf": {
    title: "Split PDF",
    description: "Extract specific pages from your PDF.",
    accept: ".pdf,application/pdf",
    multiple: false,
    label: "Choose PDF file",
    options: `
      <label class="tool-option">
        Pages to extract
        <input id="pages" type="text" placeholder="Example: 1,3,5-7">
      </label>`
  },

  "compress-image": {
    title: "Compress Image",
    description: "Reduce the size of your image.",
    accept: "image/*",
    multiple: false,
    label: "Choose image",
    options: `
      <label class="tool-option">
        Image quality: <span id="qualityValue">70%</span>
        <input id="quality" type="range" min="20" max="100" value="70">
      </label>`
  },

  "resize-image": {
    title: "Resize Image",
    description: "Change the width and height of your image.",
    accept: "image/*",
    multiple: false,
    label: "Choose image",
    options: `
      <label class="tool-option">
        Width (pixels)
        <input id="width" type="number" min="1" max="10000" placeholder="Width">
      </label>
      <label class="tool-option">
        Height (pixels)
        <input id="height" type="number" min="1" max="10000" placeholder="Height">
      </label>`
  }
};

// OPEN TOOL
document.querySelectorAll("[data-tool]").forEach(card => {
  card.addEventListener("click", () => {
    openTool(card.dataset.tool);
  });
});

function openTool(toolId) {
  const config = tools[toolId];

  if (!config) return;

  downloadUrls.forEach(url => URL.revokeObjectURL(url));
  downloadUrls = [];

  toolTitle.textContent = config.title;

  toolContent.innerHTML = `
    <form class="tool-form" id="activeToolForm">
      <p style="color:#89869b;font-size:13px">
        ${config.description}
      </p>

      <label class="file-drop" for="fileInput">
        <span style="font-size:30px">♡</span>
        <strong>${config.label}</strong>
        <span>Click to browse your device</span>
        <input
          type="file"
          id="fileInput"
          accept="${config.accept}"
          ${config.multiple ? "multiple" : ""}
          required
        >
      </label>

      <p id="fileNames" class="tool-status">
        No files selected.
      </p>

      ${config.options}

      <button type="submit" class="tool-submit" id="processButton">
        Start processing →
      </button>

      <p class="tool-status" id="toolStatus" aria-live="polite"></p>
      <div id="toolOutput"></div>
    </form>
  `;

  const fileInput = document.getElementById("fileInput");

  fileInput.addEventListener("change", () => {
    const files = Array.from(fileInput.files);
    document.getElementById("fileNames").textContent =
      files.length
        ? files.map(file => file.name).join(", ")
        : "No files selected.";
  });

  const quality = document.getElementById("quality");
  if (quality) {
    quality.addEventListener("input", () => {
      document.getElementById("qualityValue").textContent =
        quality.value + "%";
    });
  }

  document.getElementById("activeToolForm").addEventListener("submit", async event => {
    event.preventDefault();

    const files = Array.from(fileInput.files);
    const status = document.getElementById("toolStatus");
    const button = document.getElementById("processButton");
    const output = document.getElementById("toolOutput");

    output.innerHTML = "";

    if (!files.length) {
      status.textContent = "Please select a file first.";
      status.className = "tool-status error";
      return;
    }

    if (files.some(file => file.size > 50 * 1024 * 1024)) {
      status.textContent = "Maximum file size is 50 MB per file.";
      status.className = "tool-status error";
      return;
    }

    button.disabled = true;
    button.textContent = "Processing...";
    status.className = "tool-status";
    status.textContent = "Please wait while your file is processed...";

    try {
      switch (toolId) {
        case "pdf-to-image":
          await pdfToImage(files[0]);
          break;

        case "images-to-pdf":
          await imagesToPdf(files);
          break;

        case "merge-pdf":
          await mergePdf(files);
          break;

        case "split-pdf":
          await splitPdf(files[0]);
          break;

        case "compress-image":
          await compressImage(files[0]);
          break;

        case "resize-image":
          await resizeImage(files[0]);
          break;
      }

      status.textContent = "Finished! Your file is ready.";
      status.className = "tool-status success";

    } catch (error) {
      console.error(error);
      status.textContent = error.message || "Something went wrong.";
      status.className = "tool-status error";

    } finally {
      button.disabled = false;
      button.textContent = "Start processing →";
    }
  });

  toolDialog.showModal();
}

// DOWNLOAD HELPER
function addDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  downloadUrls.push(url);

  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.textContent = "↓ Download " + filename;
  link.className = "tool-submit";
  link.style.display = "block";
  link.style.textAlign = "center";
  link.style.textDecoration = "none";
  link.style.marginTop = "12px";

  document.getElementById("toolOutput").appendChild(link);
}

// PDF TO IMAGE
async function pdfToImage(file) {
  if (!window.pdfjsLib) {
    throw new Error("PDF library failed to load. Check your internet connection.");
  }

  const format = document.getElementById("format").value;
  const data = new Uint8Array(await file.arrayBuffer());
  const pdf = await pdfjsLib.getDocument({ data }).promise;

  if (pdf.numPages > 100) {
    throw new Error("Maximum supported PDF length is 100 pages.");
  }

  for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber++) {
    const page = await pdf.getPage(pageNumber);
    const viewport = page.getViewport({ scale: 1.5 });

    const canvas = document.createElement("canvas");
    const context = canvas.getContext("2d");

    canvas.width = viewport.width;
    canvas.height = viewport.height;

    await page.render({
      canvasContext: context,
      viewport
    }).promise;

    const mime = format === "png" ? "image/png" : "image/jpeg";
    const blob = await new Promise(resolve => canvas.toBlob(resolve, mime, 0.92));

    if (!blob) throw new Error("Could not create image.");

    addDownload(blob, `page-${pageNumber}.${format}`);
  }
}

// IMAGES TO PDF
async function imagesToPdf(files) {
  if (!window.PDFLib) {
    throw new Error("PDF library failed to load. Check your internet connection.");
  }

  const { PDFDocument } = PDFLib;
  const pdf = await PDFDocument.create();

  for (const file of files) {
    if (!file.type.startsWith("image/")) continue;

    const image = await loadImage(file);
    const canvas = document.createElement("canvas");
    canvas.width = image.width;
    canvas.height = image.height;

    canvas.getContext("2d").drawImage(image, 0, 0);

    const bytes = await new Promise(resolve =>
      canvas.toBlob(resolve, "image/jpeg", 0.92)
    );

    if (!bytes) throw new Error("Could not process an image.");

    const imageBytes = await bytes.arrayBuffer();
    const embedded = await pdf.embedJpg(imageBytes);

    const page = pdf.addPage([embedded.width, embedded.height]);
    page.drawImage(embedded, {
      x: 0,
      y: 0,
      width: embedded.width,
      height: embedded.height
    });
  }

  if (!pdf.getPageCount()) throw new Error("No valid images found.");

  const result = await pdf.save();
  addDownload(new Blob([result], { type: "application/pdf" }), "images.pdf");
}

// MERGE PDF
async function mergePdf(files) {
  if (!window.PDFLib) {
    throw new Error("PDF library failed to load. Check your internet connection.");
  }

  const { PDFDocument } = PDFLib;
  const merged = await PDFDocument.create();

  for (const file of files) {
    const source = await PDFDocument.load(await file.arrayBuffer());
    const pages = await merged.copyPages(source, source.getPageIndices());

    pages.forEach(page => merged.addPage(page));
  }

  const result = await merged.save();
  addDownload(new Blob([result], { type: "application/pdf" }), "merged.pdf");
}

// SPLIT PDF
async function splitPdf(file) {
  if (!window.PDFLib) {
    throw new Error("PDF library failed to load. Check your internet connection.");
  }

  const { PDFDocument } = PDFLib;
  const source = await PDFDocument.load(await file.arrayBuffer());
  const pageCount = source.getPageCount();

  const expression = document.getElementById("pages").value.trim();

  if (!expression) {
    throw new Error("Enter the page numbers you want to extract.");
  }

  const selected = new Set();

  for (const part of expression.split(",")) {
    const range = part.trim().match(/^(\d+)(?:-(\d+))?$/);

    if (!range) throw new Error("Invalid page format. Example: 1,3,5-7");

    const start = Number(range[1]);
    const end = Number(range[2] || range[1]);

    if (start < 1 || end < start || end > pageCount) {
      throw new Error(`Choose pages between 1 and ${pageCount}.`);
    }

    for (let page = start; page <= end; page++) {
      selected.add(page - 1);
    }
  }

  const resultPdf = await PDFDocument.create();
  const copied = await resultPdf.copyPages(source, [...selected]);

  copied.forEach(page => resultPdf.addPage(page));

  const result = await resultPdf.save();
  addDownload(new Blob([result], { type: "application/pdf" }), "extracted-pages.pdf");
}

// LOAD IMAGE
function loadImage(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const image = new Image();

    image.onload = () => {
      URL.revokeObjectURL(url);
      resolve(image);
    };

    image.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Unable to open this image."));
    };

    image.src = url;
  });
}

// COMPRESS IMAGE
async function compressImage(file) {
  const image = await loadImage(file);
  const canvas = document.createElement("canvas");

  canvas.width = image.width;
  canvas.height = image.height;

  canvas.getContext("2d").drawImage(image, 0, 0);

  const quality = Number(document.getElementById("quality").value) / 100;

  const blob = await new Promise(resolve =>
    canvas.toBlob(resolve, "image/jpeg", quality)
  );

  if (!blob) throw new Error("Image compression failed.");

  addDownload(blob, "compressed-image.jpg");
}

// RESIZE IMAGE
async function resizeImage(file) {
  const image = await loadImage(file);

  const width = Number(document.getElementById("width").value);
  const height = Number(document.getElementById("height").value);

  if (!Number.isInteger(width) || !Number.isInteger(height) ||
      width < 1 || height < 1 || width > 10000 || height > 10000) {
    throw new Error("Enter valid width and height (1–10000 pixels).");
  }

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;

  canvas.getContext("2d").drawImage(image, 0, 0, width, height);

  const blob = await new Promise(resolve =>
    canvas.toBlob(resolve, "image/png")
  );

  if (!blob) throw new Error("Image resizing failed.");

  addDownload(blob, "resized-image.png");
}
