"use strict";

const baseline = window.chronosStatus;
const statuses = ["Planned", "In progress", "Needs review", "Blocked", "Verified"];
const storageKey = "chronos-tracker-" + baseline.date;
const items = document.querySelector("#items");
const filter = document.querySelector("#filter");
const summary = document.querySelector("#summary");
const message = document.querySelector("#message");
let changes = {};

try {
    changes = JSON.parse(localStorage.getItem(storageKey) || "{}") || {};
} catch {
    message.textContent = "Saved browser edits could not be read.";
}

function options(select, values) {
    select.replaceChildren(...values.map(value => new Option(value)));
}

function current() {
    return baseline.entries.map(entry => {
        const edit = changes[entry.id] || {};
        return {
            ...entry,
            status: statuses.includes(edit.status) ? edit.status : entry.status,
            note: typeof edit.note === "string" ? edit.note : entry.note || ""
        };
    });
}

function save(id, patch) {
    changes[id] = { ...changes[id], ...patch };
    try {
        localStorage.setItem(storageKey, JSON.stringify(changes));
        message.textContent = "Saved in this browser. Export to share through Git.";
    } catch {
        message.textContent = "Browser storage is unavailable. Export before closing.";
    }
}

function renderSummary(entries) {
    summary.replaceChildren(...statuses.map(status => {
        const metric = document.createElement("div");
        metric.className = "metric";
        const count = document.createElement("strong");
        count.textContent = entries.filter(entry => entry.status === status).length;
        metric.append(count, status);
        return metric;
    }));
}

function render() {
    const entries = current();
    renderSummary(entries);
    const shown = entries.filter(entry => filter.value === "All statuses" || entry.status === filter.value);
    items.replaceChildren();
    if (!shown.length) {
        items.textContent = "No workstreams match this status.";
    }
    for (const entry of shown) {
        const card = document.querySelector("#card").content.cloneNode(true);
        card.querySelector("h3").textContent = entry.title;
        card.querySelector(".finding").textContent = entry.finding;
        card.querySelector(".next").textContent = entry.next;
        const evidence = card.querySelector(".evidence");
        for (const [index, source] of entry.evidence.entries()) {
            if (index) evidence.append(document.createElement("br"));
            if (source.path) {
                const link = document.createElement("a");
                link.href = source.path;
                link.textContent = source.label;
                evidence.append(link);
            } else {
                evidence.append(source.label);
            }
        }
        const select = card.querySelector(".status");
        options(select, statuses);
        select.value = entry.status;
        select.setAttribute("aria-label", entry.title + " status");
        select.addEventListener("change", () => {
            save(entry.id, { status: select.value });
            if (filter.value === "All statuses") {
                renderSummary(current());
            } else {
                render();
                filter.focus();
            }
        });
        const note = card.querySelector("textarea");
        note.value = entry.note;
        note.setAttribute("aria-label", entry.title + " working note");
        note.addEventListener("input", () => save(entry.id, { note: note.value }));
        items.append(card);
    }
}

options(filter, ["All statuses", ...statuses]);
filter.addEventListener("change", render);
document.querySelector("#snapshot").textContent =
    "Evidence reviewed " + baseline.date + ". Edits are browser-local until exported.";
document.querySelector("#export").addEventListener("click", () => {
    const data = JSON.stringify({ ...baseline, entries: current() }, null, 4);
    const blob = new Blob(["window.chronosStatus = " + data + ";\n"], { type: "text/javascript" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "status.js";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
});
render();
