// ---------- Find the parts of the page (by their id) ----------
const scene = document.getElementById("scene");
const roleSelect = document.getElementById("target-role");
const fileInput = document.getElementById("resume-file");
const paper = document.getElementById("dropzone");
const fileNameText = document.getElementById("file-name");
const message = document.getElementById("check-message");
const checkBtn = document.getElementById("check-btn");

const resultCard = document.getElementById("result-card");
const resultTitle = document.getElementById("result-title");
const resultSummary = document.getElementById("result-summary");
const foundList = document.getElementById("found-list");
const missingList = document.getElementById("missing-list");
const resultNote = document.getElementById("result-note");

const MAX_BYTES = 2 * 1024 * 1024;   // same limit as the server: 2 MB


// ---------- Small helpers ----------

// Show a message under the title. Green when isSuccess is true, red when it is false.
function showMessage(text, isSuccess) {
    message.textContent = text;
    message.classList.toggle("success", isSuccess);
}

// Wait some milliseconds (so the laser has time to be seen)
function wait(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
}


// ---------- Who is logged in? ----------
async function loadUser() {
    try {
        const response = await fetch("/api/auth/me");
        // 401 -> not logged in, so go to the login page
        if (response.status === 401) {
            window.location.href = "login.html";
            return;
        }
        const user = await response.json();
        document.getElementById("user-name").textContent = user.full_name;
    } catch (error) {
        showMessage("Cannot reach the server. Is it running?", false);
    }
}

// Pick the target role the user saved in the profile (if there is one)
async function loadSavedRole() {
    try {
        const response = await fetch("/api/profile");
        if (!response.ok) return;
        const data = await response.json();
        if (data.profile) {
            roleSelect.value = data.profile.target_role;
        }
    } catch (error) {
        // No saved role is fine, the dropdown keeps its first option
    }
}


// ---------- Choosing the file ----------

// Is this file OK? Returns an error text, or "" when everything is fine
function checkFile(file) {
    const looksLikePdf = file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");
    if (!looksLikePdf) return "Please choose a PDF file.";
    if (file.size > MAX_BYTES) return "The PDF is too big. The maximum size is 2 MB.";
    return "";
}

// Runs when a file was chosen (by clicking or by dropping)
function handleFileChosen() {
    const file = fileInput.files[0];

    // No file (the user pressed Cancel in the picker)
    if (!file) {
        fileNameText.textContent = "No file chosen yet";
        paper.classList.remove("has-file");
        return;
    }

    fileNameText.textContent = file.name;   // textContent is safe: text only
    paper.classList.add("has-file");
    showMessage(checkFile(file), false);    // shows the error, or clears the line
}

fileInput.addEventListener("change", handleFileChosen);

// Drag and drop: the paper lights up while a file is over it
paper.addEventListener("dragover", (event) => {
    event.preventDefault();   // without this, the browser does not allow dropping
    paper.classList.add("dragover");
});
paper.addEventListener("dragleave", () => {
    paper.classList.remove("dragover");
});
paper.addEventListener("drop", (event) => {
    event.preventDefault();
    paper.classList.remove("dragover");
    if (event.dataTransfer.files.length > 0) {
        fileInput.files = event.dataTransfer.files;   // put the dropped file into the input
        handleFileChosen();
    }
});

// A file dropped OUTSIDE the paper must not make the browser open the PDF
window.addEventListener("dragover", (event) => event.preventDefault());
window.addEventListener("drop", (event) => event.preventDefault());


// ---------- Show the result ----------

// Put one chip for each skill into a box. kind is "found" or "missing".
function fillChips(box, skills, kind, emptyText) {
    box.innerHTML = "";   // empty the box first

    // No skills in this list -> one small line instead of an empty box
    if (skills.length === 0) {
        const chip = document.createElement("span");
        chip.className = "chip missing";
        chip.textContent = emptyText;
        box.append(chip);
        return;
    }

    skills.forEach((skill, index) => {
        const chip = document.createElement("span");
        chip.className = "chip " + kind;
        chip.textContent = skill;
        chip.style.setProperty("--i", index);   // chips pop in one after another
        box.append(chip);
    });
}

function showResult(result) {
    resultTitle.textContent = "Result for " + result.role;
    resultSummary.textContent = `${result.found.length} of ${result.total} skills found`;

    fillChips(foundList, result.found, "found", "None found yet");
    fillChips(missingList, result.missing, "missing", "Nothing missing");

    resultNote.textContent =
        "This is a simple skill match on our own list, not an AI score. " +
        "A skill shown as missing may still be on your resume under a different name.";

    resultCard.hidden = false;
    resultCard.scrollIntoView({ behavior: "smooth", block: "nearest" });
}


// ---------- Check the resume ----------
async function checkResume() {
    const file = fileInput.files[0];

    // Check everything before we send anything
    if (!file) {
        showMessage("Please choose your resume PDF first.", false);
        return;
    }
    const problem = checkFile(file);
    if (problem) {
        showMessage(problem, false);
        return;
    }

    checkBtn.disabled = true;
    paper.classList.add("scanning");   // the laser starts moving
    showMessage("Scanning your resume...", true);

    // A file upload is sent as a form, not as JSON
    // Do NOT set the Content-Type yourself: the browser sets it, with the right boundary
    const formData = new FormData();
    formData.append("target_role", roleSelect.value);
    formData.append("file", file);

    try {
        // Wait for the answer, and at least 1.4 seconds so the laser is visible
        const [response] = await Promise.all([
            fetch("/api/resume/check", { method: "POST", body: formData }),
            wait(1400),
        ]);

        if (response.status === 401) {
            window.location.href = "login.html";
            return;
        }

        const data = await response.json();

        if (!response.ok) {
            // Our own errors send a text in "detail". Other errors send a list, so we use a plain text.
            const text = typeof data.detail === "string" ? data.detail : "Could not check this file. Please try again.";
            showMessage(text, false);
            return;
        }

        showMessage("Scan complete!", true);
        showResult(data);
    } catch (error) {
        showMessage("Cannot reach the server. Is it running?", false);
    } finally {
        checkBtn.disabled = false;
        paper.classList.remove("scanning");   // the laser stops
    }
}

checkBtn.addEventListener("click", checkResume);


// ---------- The 3D tilt: the scene follows the mouse ----------
// People who turned motion down in their device settings do not get the tilt
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

if (!reduceMotion) {
    window.addEventListener("mousemove", (event) => {
        // x and y go from -0.5 to 0.5 (the middle of the screen is 0)
        const x = event.clientX / window.innerWidth - 0.5;
        const y = event.clientY / window.innerHeight - 0.5;
        scene.style.setProperty("--ry", (x * 10) + "deg");    // left-right turn
        scene.style.setProperty("--rx", (-y * 8) + "deg");    // up-down turn
    });

    // Mouse leaves the window -> the scene slowly comes back to the middle
    document.addEventListener("mouseleave", () => {
        scene.style.setProperty("--ry", "0deg");
        scene.style.setProperty("--rx", "0deg");
    });
}


// ---------- Log out ----------
document.getElementById("logout-btn").addEventListener("click", async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    window.location.href = "login.html";
});


// ---------- Run when the page opens ----------
loadUser();
loadSavedRole();