// Find the parts of the page (by their ids)
const message = document.getElementById("coding-message");
const solvedSummary = document.getElementById("solved-summary");
const platformList = document.getElementById("platform-list");
const sheetList = document.getElementById("sheet-list");
const topicList = document.getElementById("topic-list");

// ---------- Things we remember while the page is open ----------
let topics = [];      // topics with their problems (from the server)
let solvedIds = [];   // ids of the problems this user has ticked
let selectedTopic = 0;   // which topic is open (0 = the first one)

// ---------- Small helpers ----------

// Show an error text above the topic list
function showMessage(text) {
    message.textContent = text;
}

// First letter of the first 2 words, for the avatar circle
function getInitials(fullName) {
    const words = fullName.trim().split(/\s+/);
    return words.slice(0, 2).map((word) => word[0]).join("").toUpperCase();
}


// ---------- Who is logged in? (for the top bar) ----------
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
        document.getElementById("user-email").textContent = user.email;
        document.getElementById("user-initials").textContent = getInitials(user.full_name);
    } catch (error) {
        showMessage("Cannot reach the server. Is it running?");
    }
}


// Log out button
document.getElementById("logout-btn").addEventListener("click", async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    window.location.href = "login.html";
});

// ---------- Get everything from the server ----------
async function loadCoding() {
    try {
        const response = await fetch("/api/coding");
        if (response.status === 401) {
            window.location.href = "login.html";
            return;
        }
        if (!response.ok) {
            showMessage("Could not load coding practice. Try again.");
            return;
        }
        const data = await response.json();
        topics = data.topics;
        solvedIds = data.solved_ids;

        renderLinkCards(platformList, data.platforms);
        renderLinkCards(sheetList, data.sheets);
        renderTopics();
    } catch (error) {
        showMessage("Cannot reach the server. Is it running?");
    }
}


// ---------- Draw the page ----------

// Make one link card for each platform or sheet
// "by" only exists for sheets, so we add it only when it is there
function renderLinkCards(container, items) {
    container.innerHTML = "";   // empty it first

    for (const item of items) {
        const card = document.createElement("a");
        card.className = "link-card";
        card.href = item.link;
        card.target = "_blank";              // open in a new tab
        card.rel = "noopener noreferrer";    // safe way to open other websites

        // textContent is safe: it shows text only and never runs HTML
        const name = document.createElement("div");
        name.className = "link-card-name";
        name.textContent = item.name;
        card.append(name);

        if (item.by) {
            const by = document.createElement("div");
            by.className = "link-card-by";
            by.textContent = item.by;
            card.append(by);
        }

        container.append(card);
    }
}
//  Save a tick (or remove it ) on the server, then draw the page again
async function saveTick(problemId, isChecked){
    // Ticked -> POST /api/coding/3 
    // Unticked -> DELETE /api/coding/3

    const method = isChecked ? "POST" : "DELETE";
    try {
        const response = await fetch("/api/coding/"+ problemId, { method: method});
        if(response.status === 401) {
            window.location.href = "login.html";
            return;
        }
        if(!response.ok){
            showMessage("Could not save your tick, Try again.");
            renderTopics();
            return;
        }
        showMessage("");

        //  Update our own list, so we don't need to ask the server again
        if(isChecked) {
            solvedIds.push(problemId);
        }
        else{
            solvedIds = solvedIds.filter((id) => id !== problemId);
        }
        renderTopics();
    } catch (error) {
        showMessage("Cannot reach the server, Is it running?");
        renderTopics();
    }
}

// Make ONE problem row: tick box, title, platform and Solve link
function makeProblemRow(problem) {
    const isSolved = solvedIds.includes(problem.id);

    const row = document.createElement("div");
    row.className = "problem";
    if (isSolved) row.classList.add("done");

    const tick = document.createElement("input");
    tick.type = "checkbox";
    tick.checked = isSolved;
    tick.addEventListener("change", () => saveTick(problem.id, tick.checked));

    const title = document.createElement("span");
    title.className = "problem-title";
    title.textContent = problem.title;

    const platform = document.createElement("span");
    platform.className = "problem-platform";
    // Gives a class like "platform-leetcode", so CSS can color each platform
    platform.classList.add("platform-" + problem.platform.toLowerCase());
    
    platform.textContent = problem.platform;

    const solve = document.createElement("a");
    solve.className = "solve-link";
    solve.href = problem.link;
    solve.target = "_blank";
    solve.rel = "noopener noreferrer";
    solve.textContent = "Solve";

    row.append(tick, title, platform, solve);
    return row;
}
// How many problems of one topic are ticked?
function countSolved(topic) {
    return topic.problems.filter((p) => solvedIds.includes(p.id)).length;
}

// The right side: title, progress bar and problems of ONE topic
function makeTopicPanel(topic) {
    const solvedHere = countSolved(topic);

    const panel = document.createElement("div");
    panel.className = "topic-panel";

    const head = document.createElement("div");
    head.className = "topic-head";

    const name = document.createElement("span");
    name.className = "topic-name";
    name.textContent = topic.topic;

    const count = document.createElement("span");
    count.className = "topic-count";
    count.textContent = solvedHere + " / " + topic.problems.length + " solved";

    head.append(name, count);

    const bar = document.createElement("div");
    bar.className = "progress-bar";
    const fill = document.createElement("div");
    fill.className = "progress-fill";
    fill.style.width = (solvedHere / topic.problems.length * 100) + "%";
    bar.append(fill);

    panel.append(head, bar);

    for (const problem of topic.problems) {
        panel.append(makeProblemRow(problem));
    }
    return panel;
}

// Draw the topic menu (left) and the open topic (right)
function renderTopics() {
    topicList.innerHTML = "";

    // The real count at the top of the page
    let totalProblems = 0;
    let totalSolved = 0;
    for (const topic of topics) {
        totalProblems += topic.problems.length;
        totalSolved += countSolved(topic);
    }
    solvedSummary.textContent = "Solved " + totalSolved + " of " + totalProblems;

    if (topics.length === 0) return;   // nothing to draw

    const layout = document.createElement("div");
    layout.className = "tracker-layout";

    const menu = document.createElement("div");
    menu.className = "topic-menu";

    // One button for each topic
    topics.forEach((topic, index) => {
        const solvedHere = countSolved(topic);

        const tab = document.createElement("button");
        tab.type = "button";
        tab.className = "topic-tab";
        if (index === selectedTopic) tab.classList.add("active");

        const name = document.createElement("span");
        name.className = "topic-tab-name";
        name.textContent = topic.topic;

        const count = document.createElement("span");
        count.className = "topic-tab-count";
        count.textContent = solvedHere + " / " + topic.problems.length;

        const bar = document.createElement("div");
        bar.className = "progress-bar";
        const fill = document.createElement("div");
        fill.className = "progress-fill";
        fill.style.width = (solvedHere / topic.problems.length * 100) + "%";
        bar.append(fill);

        tab.append(name, count, bar);

        // Clicking a topic opens it: remember its number, then draw again
        tab.addEventListener("click", () => {
            selectedTopic = index;
            renderTopics();
        });

        menu.append(tab);
    });

    layout.append(menu, makeTopicPanel(topics[selectedTopic]));
    topicList.append(layout);
}

// ---------- Run when the page opens ----------
loadUser();
loadCoding();