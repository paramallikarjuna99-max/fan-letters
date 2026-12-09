const sampleAnnouncements = [
  { title: "A note from your fan family", body: "Dear Rohit, we may be cheering from different places, but our love for you brings us together like one big family. Your smile and positive energy make our days brighter. Keep being yourself — we’re always here, cheering you on!", sign: "With love, Maya · Mumbai" },
  { title: "Keep shining, Rohit!", body: "Dear Rohit, you have a special place in our hearts. We’re proud to call ourselves part of your fan family, and we’ll keep supporting you through every new chapter. Sending you strength, happiness, and lots of love.", sign: "Always cheering, Arjun · Pune" },
  { title: "A letter from your Rohit family", body: "Hi Rohit, our family at home enjoys sharing your moments and talking about all the things we admire about you. You bring people together, even from far away. Please know that this extended family of fans is wishing you happiness and success.", sign: "With affection, Nina & family" },
  { title: "Your family is cheering for you", body: "Dear Rohit, whenever life brings a new challenge, remember your fan family is sending positive thoughts your way. Stay confident, take care of yourself, and keep giving everything your best. We’re always rooting for you!", sign: "Your fan, Sam · Hyderabad" }
];

const uploadStorageKey = "rohitFanLetters.v1";
let uploadedAnnouncements = [];
try {
  const savedLetters = JSON.parse(window.localStorage.getItem(uploadStorageKey) || "[]");
  if (Array.isArray(savedLetters)) uploadedAnnouncements = savedLetters.filter((letter) => letter && typeof letter.body === "string" && letter.body.trim());
} catch {
  uploadedAnnouncements = [];
}
let announcements = [...sampleAnnouncements, ...uploadedAnnouncements];

const sheet = document.querySelector("#scroll-sheet");
const letterCopy = document.querySelector("#letter-copy");
const title = document.querySelector("#announcement-title");
const body = document.querySelector("#announcement-body");
const sign = document.querySelector("#announcement-sign");
const count = document.querySelector("#announcement-count");
let current = 0;
let changing = false;

function showAnnouncement(index) {
  current = (index + announcements.length) % announcements.length;
  const announcement = announcements[current];
  title.textContent = announcement.title;
  body.textContent = announcement.body;
  sign.textContent = `— ${announcement.sign}`;
  count.textContent = `${String(current + 1).padStart(2, "0")} / ${String(announcements.length).padStart(2, "0")}`;
}

function turnPage(step) {
  if (changing) return;
  changing = true;
  letterCopy.classList.add("fading");
  window.setTimeout(() => {
    showAnnouncement(current + step);
    letterCopy.classList.remove("fading");
    window.setTimeout(() => { changing = false; }, 300);
  }, 220);
}

showAnnouncement(current);
sheet.addEventListener("click", () => turnPage(1));
document.querySelector("#previous-announcement").addEventListener("click", () => turnPage(-1));
document.querySelector("#next-announcement").addEventListener("click", () => turnPage(1));
document.querySelector("#next-announcement-text").addEventListener("click", () => turnPage(1));
window.setInterval(() => turnPage(1), 10000);

const fileInput = document.querySelector("#letter-files");
const uploadStatus = document.querySelector("#upload-status");
document.querySelector("#upload-button").addEventListener("click", () => fileInput.click());

function titleFromFilename(filename) {
  return filename.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " ").trim() || "A fan letter for Rohit";
}

function normalizeJsonLetters(value) {
  const entries = Array.isArray(value) ? value : [value];
  return entries.map((entry, index) => {
    if (typeof entry === "string") {
      return { title: `Fan letter ${index + 1}`, body: entry.trim(), sign: "From Rohit’s fan family" };
    }
    if (!entry || typeof entry !== "object") throw new Error("Each JSON letter must be an object or text string.");
    const bodyText = entry.body ?? entry.message ?? entry.content;
    if (typeof bodyText !== "string" || !bodyText.trim()) throw new Error("Each JSON letter needs a non-empty body field.");
    return {
      title: String(entry.title ?? entry.subject ?? `A fan letter for Rohit`),
      body: bodyText.trim(),
      sign: String(entry.sign ?? entry.sender ?? entry.author ?? "From Rohit’s fan family")
    };
  });
}

fileInput.addEventListener("change", async () => {
  const files = Array.from(fileInput.files || []);
  if (!files.length) return;
  uploadStatus.textContent = "Reading letters…";

  try {
    const newLetters = [];
    for (const file of files) {
      if (file.size > 250_000) throw new Error(`${file.name} is larger than 250 KB.`);
      const text = await file.text();
      if (file.name.toLowerCase().endsWith(".json")) {
        newLetters.push(...normalizeJsonLetters(JSON.parse(text)));
      } else {
        const bodyText = text.trim();
        if (!bodyText) throw new Error(`${file.name} is empty.`);
        newLetters.push({ title: titleFromFilename(file.name), body: bodyText, sign: "From Rohit’s fan family" });
      }
    }

    uploadedAnnouncements.push(...newLetters);
    window.localStorage.setItem(uploadStorageKey, JSON.stringify(uploadedAnnouncements));
    announcements = [...sampleAnnouncements, ...uploadedAnnouncements];
    changing = false;
    showAnnouncement(announcements.length - newLetters.length);
    uploadStatus.textContent = `${newLetters.length} letter${newLetters.length === 1 ? "" : "s"} added. Saved in this browser.`;
  } catch (error) {
    uploadStatus.textContent = error instanceof SyntaxError
      ? "Could not read that JSON file. Check its format and try again."
      : error.message || "Could not load the selected files.";
  } finally {
    fileInput.value = "";
  }
});
