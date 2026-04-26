const ENCRYPT_URL = "http://127.0.0.1:5000/api/encrypt";

// --- 1. UI TOGGLE LOGIC ---
// Switches input fields based on dropdown selection (AES vs RSA/Hybrid)
document.getElementById("algorithm").addEventListener("change", (e) => {
  const val = e.target.value;

  // AES Section: Show only if AES is selected
  const aesSettings = document.getElementById("aes-settings");
  if (aesSettings) {
    aesSettings.classList.toggle("d-none", val !== "AES");
  }

  // RSA/Hybrid Section: Show if RSA or HYBRID is selected
  const rsaSettings = document.getElementById("rsa-settings");
  if (rsaSettings) {
    // RSA and Hybrid both need Public/Private keys
    rsaSettings.classList.toggle("d-none", val === "AES");
  }
  // --- KEY GENERATOR LOGIC ---
  const genBtn = document.getElementById("genKeysBtn");
  if (genBtn) {
    genBtn.addEventListener("click", async () => {
      genBtn.innerText = "Generating...";
      try {
        const response = await fetch("/api/encrypt/generate-keys"); // Adjusted path to match typical setup
        const data = await response.json();

        if (data.success) {
          document.getElementById("publicKey").value = data.public_key;
          document.getElementById("privateKey").value = data.private_key;
          genBtn.innerText = "✅ Keys Generated!";
          setTimeout(() => (genBtn.innerText = "⚡ Generate New Keys"), 2000);
        } else {
          alert("Error: " + data.error);
        }
      } catch (err) {
        console.error(err);
        alert("Failed to get keys.");
        genBtn.innerText = "❌ Error";
      }
    });
  }
});

// Toggle between Text and File tabs
function switchTab(event, mode) {
  // Hide/Show Sections
  document
    .getElementById("textSection")
    .classList.toggle("d-none", mode !== "text");
  document
    .getElementById("fileSection")
    .classList.toggle("d-none", mode !== "file");

  // Update Active Tab Style
  document
    .querySelectorAll(".nav-link")
    .forEach((b) => b.classList.remove("active"));
  event.target.classList.add("active");

  // Force AES for Files (Files only work with AES)
  if (mode === "file") {
    const algSelect = document.getElementById("algorithm");
    algSelect.value = "AES";
    algSelect.dispatchEvent(new Event("change")); // Trigger UI update
  }
}

// --- 2. TEXT ENCRYPTION LOGIC ---
async function processData(operation) {
  const token = localStorage.getItem("token");
  const method = document.getElementById("algorithm").value;
  const text = document.getElementById("inputText").value;
  const key = document.getElementById("aesKey").value;

  // Safely get RSA inputs if they exist
  const pubKeyElem = document.getElementById("publicKey");
  const privKeyElem = document.getElementById("privateKey");
  const pubKey = pubKeyElem ? pubKeyElem.value : null;
  const privKey = privKeyElem ? privKeyElem.value : null;

  if (!text) return alert("Please enter text first.");

  // Validation
  if (method === "AES" && !key) return alert("AES Secret Key is required.");
  if (
    (method === "RSA" || method === "HYBRID") &&
    operation === "encrypt" &&
    !pubKey
  )
    return alert("Public Key is required for encryption.");
  if (
    (method === "RSA" || method === "HYBRID") &&
    operation === "decrypt" &&
    !privKey
  )
    return alert("Private Key is required for decryption.");

  const payload = {
    method,
    operation,
    text,
    key: method === "AES" ? key : null,
    publicKey: method !== "AES" ? pubKey : null,
    privateKey: method !== "AES" ? privKey : null,
  };

  try {
    const res = await fetch(`${ENCRYPT_URL}/process`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(payload),
    });

    const data = await res.json();

    if (res.ok) {
      document.getElementById("outputText").value = data.result;
    } else {
      alert(data.message || "Processing failed");
    }
  } catch (err) {
    console.error(err);
    alert("Server Error. Check console.");
  }
}

// --- 3. FILE ENCRYPTION LOGIC ---
async function processFile(operation) {
  const token = localStorage.getItem("token");
  const fileInput = document.getElementById("fileInput");
  const key = document.getElementById("aesKey").value;
  const status = document.getElementById("fileStatus");

  // Basic Checks
  if (!fileInput.files[0]) return alert("Please select a file first.");
  if (!key) return alert("Please enter a Secret Key (AES) on the left.");

  // Prepare Data
  const formData = new FormData();
  formData.append("file", fileInput.files[0]);
  formData.append("operation", operation);
  formData.append("key", key);

  status.innerText = "Processing... please wait.";
  status.className = "text-info mt-2";

  try {
    const res = await fetch(`${ENCRYPT_URL}/file`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
      body: formData,
    });

    if (res.ok) {
      // Handle File Download
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);

      // Extract Filename from Headers
      const disp = res.headers.get("Content-Disposition");
      let filename = "downloaded_file";
      if (disp && disp.includes("filename=")) {
        filename = disp.split(/filename=['"]?([^'"]+)['"]?/)[1];
      }

      // Fallback Filename Logic
      if (!filename || filename === "downloaded_file") {
        const originalName = fileInput.files[0].name;
        if (operation === "encrypt") {
          filename = `enc_${originalName}.sc`;
        } else {
          filename = `dec_${originalName
            .replace("enc_", "")
            .replace(".sc", "")}`;
        }
      }

      // Setup Download Button
      const downloadBtn = document.getElementById("downloadBtn");
      downloadBtn.href = url;
      downloadBtn.download = filename;
      downloadBtn.classList.remove("d-none");
      downloadBtn.innerText = `Download ${filename}`;

      status.innerText = "Success! File is ready.";
      status.className = "text-success mt-2";
    } else {
      const err = await res.json();
      status.innerText = "Error: " + err.message;
      status.className = "text-danger mt-2";
    }
  } catch (e) {
    console.error(e);
    status.innerText = "Server connection failed.";
    status.className = "text-danger mt-2";
  }
}

// --- 4. UTILITIES ---
function copyText() {
  const outputText = document.getElementById("outputText");
  if (!outputText.value) return;

  outputText.select();
  outputText.setSelectionRange(0, 99999);
  navigator.clipboard.writeText(outputText.value).then(() => {
    alert("Copied to clipboard!");
  });
}
