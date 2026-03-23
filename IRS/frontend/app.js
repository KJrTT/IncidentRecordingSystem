const API = "/api";


let users = [];
let statuses = [];
let issues = [];
let currentFilters = { status_id: null, assignee_id: null, priority: null };


async function loadUsers() {
    const res = await fetch(`${API}/users/`);
    users = await res.json();
    renderUsers();
    updateSelects();
}

async function loadStatuses() {
    const res = await fetch(`${API}/statuses/`);
    statuses = await res.json();
    renderStatuses();
    updateSelects();
}

async function loadIssues() {
    let url = `${API}/issues/`;
    const params = [];
    if (currentFilters.status_id) params.push(`status_id=${currentFilters.status_id}`);
    if (currentFilters.assignee_id) params.push(`assignee_id=${currentFilters.assignee_id}`);
    if (currentFilters.priority) params.push(`priority=${currentFilters.priority}`);
    if (params.length) url += "?" + params.join("&");
    
    const res = await fetch(url);
    issues = await res.json();
    renderIssues();
}


function renderIssues() {
    const container = document.getElementById("issue-list");
    if (!container) return;
    
    if (!issues.length) {
        container.innerHTML = "<p style='text-align:center; color:#999;'>Нет инцидентов</p>";
        return;
    }
    
    container.innerHTML = issues.map(issue => {
        const status = statuses.find(s => s.id === issue.status_id) || { name: "?", color: "gray" };
        const assignee = users.find(u => u.id === issue.assignee_id) || { name: "Не назначен" };
        const priorityNames = { low: "Низкий", medium: "Средний", high: "Высокий", critical: "Критический" };
        
        return `
            <div class="issue-card" style="border-left-color: ${status.color}">
                <div class="issue-header">
                    <strong>${escapeHtml(issue.title)}</strong>
                    <span class="priority priority-${issue.priority}">${priorityNames[issue.priority]}</span>
                </div>
                <div class="issue-desc">${escapeHtml(issue.description)}</div>
                <div class="issue-meta">
                    <span>📌 ${status.name}</span>
                    <span>👤 ${assignee.name}</span>
                    <span>📅 ${issue.created_at}</span>
                </div>
                <div class="issue-actions">
                    <button onclick="showChangeStatus(${issue.id})">📝 Статус</button>
                    <button onclick="editIssue(${issue.id})">✎</button>
                    <button onclick="deleteIssue(${issue.id})">✕</button>
                </div>
            </div>
        `;
    }).join("");
}

function renderUsers() {
    const container = document.getElementById("user-list");
    if (!container) return;
    
    if (!users.length) {
        container.innerHTML = "<p style='text-align:center; color:#999;'>Нет пользователей</p>";
        return;
    }
    
    const roleNames = { developer: "Разработчик", tester: "Тестировщик", manager: "Менеджер" };
    container.innerHTML = users.map(user => `
        <div class="user-card">
            <div>
                <strong>${escapeHtml(user.name)}</strong><br>
                <small>${user.email}</small><br>
                <small>${roleNames[user.role] || user.role}</small>
            </div>
            <button onclick="deleteUser(${user.id})">✕</button>
        </div>
    `).join("");
}

function renderStatuses() {
    const container = document.getElementById("status-list");
    if (!container) return;
    
    if (!statuses.length) {
        container.innerHTML = "<p style='text-align:center; color:#999;'>Нет статусов</p>";
        return;
    }
    
    container.innerHTML = statuses.map(status => `
        <div class="status-card">
            <div>
                <span style="display:inline-block; width:12px; height:12px; background:${status.color}; border-radius:50%; margin-right:8px;"></span>
                <strong>${escapeHtml(status.name)}</strong>
            </div>
            <button onclick="deleteStatus(${status.id})">✕</button>
        </div>
    `).join("");
}

function updateSelects() {
    const statusSelects = ["filter-status", "issue-status"];
    statusSelects.forEach(id => {
        const select = document.getElementById(id);
        if (select) {
            const val = select.value;
            select.innerHTML = '<option value="">Выберите статус</option>' + 
                statuses.map(s => `<option value="${s.id}">${s.name}</option>`).join("");
            if (val) select.value = val;
        }
    });

    const userSelects = ["filter-assignee", "issue-assignee"];
    userSelects.forEach(id => {
        const select = document.getElementById(id);
        if (select) {
            const val = select.value;
            select.innerHTML = '<option value="">Выберите исполнителя</option>' + 
                users.map(u => `<option value="${u.id}">${u.name}</option>`).join("");
            if (val) select.value = val;
        }
    });
}

async function addIssue() {
    const data = {
        title: document.getElementById("issue-title").value,
        description: document.getElementById("issue-desc").value,
        priority: document.getElementById("issue-priority").value,
        status_id: parseInt(document.getElementById("issue-status").value),
        assignee_id: parseInt(document.getElementById("issue-assignee").value),
        created_by: users[0]?.id || 1
    };
    
    const res = await fetch(`${API}/issues/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data)
    });
    
    if (res.ok) {
        closeModal("issue-modal");
        document.getElementById("issue-form").reset();
        loadIssues();
    } else {
        const err = await res.json();
        alert("Ошибка: " + err.detail);
    }
}

async function addUser() {
    const data = {
        name: document.getElementById("user-name").value,
        email: document.getElementById("user-email").value,
        role: document.getElementById("user-role").value
    };
    
    const res = await fetch(`${API}/users/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data)
    });
    
    if (res.ok) {
        closeModal("user-modal");
        document.getElementById("user-form").reset();
        loadUsers();
    } else {
        const err = await res.json();
        alert("Ошибка: " + err.detail);
    }
}

async function addStatus() {
    const data = {
        name: document.getElementById("status-name").value,
        color: document.getElementById("status-color").value
    };
    
    const res = await fetch(`${API}/statuses/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data)
    });
    
    if (res.ok) {
        closeModal("status-modal");
        document.getElementById("status-form").reset();
        loadStatuses();
    } else {
        const err = await res.json();
        alert("Ошибка: " + err.detail);
    }
}

async function editIssue(id) {
    const issue = issues.find(i => i.id === id);
    if (!issue) return;
    
    const newTitle = prompt("Новый заголовок:", issue.title);
    if (newTitle === null) return;
    const newDesc = prompt("Новое описание:", issue.description);
    if (newDesc === null) return;
    
    const data = {
        title: newTitle,
        description: newDesc,
        priority: issue.priority,
        status_id: issue.status_id,
        assignee_id: issue.assignee_id,
        created_by: issue.created_by
    };
    
    const res = await fetch(`${API}/issues/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data)
    });
    
    if (res.ok) {
        loadIssues();
    } else {
        const err = await res.json();
        alert("Ошибка: " + err.detail);
    }
}

async function showChangeStatus(id) {
    if (!statuses.length) {
        alert("Сначала добавьте статусы");
        return;
    }
    const options = statuses.map(s => `${s.id} - ${s.name}`).join("\n");
    const newId = prompt(`Изменить статус:\n${options}\n\nВведите ID статуса:`);
    if (newId) {
        const res = await fetch(`${API}/issues/${id}/status?status_id=${newId}`, {
            method: "PATCH"
        });
        if (res.ok) {
            loadIssues();
        } else {
            alert("Ошибка изменения статуса");
        }
    }
}

async function deleteIssue(id) {
    if (!confirm("Удалить инцидент?")) return;
    await fetch(`${API}/issues/${id}`, { method: "DELETE" });
    loadIssues();
}

async function deleteUser(id) {
    if (!confirm("Удалить пользователя?")) return;
    await fetch(`${API}/users/${id}`, { method: "DELETE" });
    loadUsers();
}

async function deleteStatus(id) {
    if (!confirm("Удалить статус?")) return;
    await fetch(`${API}/statuses/${id}`, { method: "DELETE" });
    loadStatuses();
}

function applyFilters() {
    currentFilters = {
        status_id: document.getElementById("filter-status").value || null,
        assignee_id: document.getElementById("filter-assignee").value || null,
        priority: document.getElementById("filter-priority").value || null
    };
    loadIssues();
}

function resetFilters() {
    document.getElementById("filter-status").value = "";
    document.getElementById("filter-assignee").value = "";
    document.getElementById("filter-priority").value = "";
    currentFilters = { status_id: null, assignee_id: null, priority: null };
    loadIssues();
}


function showModal(id) {
    document.getElementById(id).style.display = "block";
}

function closeModal(id) {
    document.getElementById(id).style.display = "none";
}


function switchTab(tabName) {

    document.querySelectorAll(".tab-btn").forEach(btn => {
        btn.classList.remove("active");
    });
    document.querySelector(`[data-tab="${tabName}"]`).classList.add("active");

    document.querySelectorAll(".tab-content").forEach(content => {
        content.classList.remove("active");
    });
    document.getElementById(`${tabName}-tab`).classList.add("active");
}


function escapeHtml(str) {
    if (!str) return "";
    return str.replace(/[&<>]/g, function(m) {
        if (m === "&") return "&amp;";
        if (m === "<") return "&lt;";
        if (m === ">") return "&gt;";
        return m;
    });
}


document.addEventListener("DOMContentLoaded", () => {
    loadUsers();
    loadStatuses();
    loadIssues();
    
    const tabBtns = document.querySelectorAll(".tab-btn");
    tabBtns.forEach(btn => {
        btn.onclick = () => {
            const tabName = btn.getAttribute("data-tab");
            switchTab(tabName);
        };
    });
    

    const addIssueBtn = document.getElementById("show-add-issue-btn");
    const addUserBtn = document.getElementById("show-add-user-btn");
    const addStatusBtn = document.getElementById("show-add-status-btn");
    
    if (addIssueBtn) addIssueBtn.onclick = () => showModal("issue-modal");
    if (addUserBtn) addUserBtn.onclick = () => showModal("user-modal");
    if (addStatusBtn) addStatusBtn.onclick = () => showModal("status-modal");
    

    const applyBtn = document.getElementById("apply-filters");
    const resetBtn = document.getElementById("reset-filters");
    if (applyBtn) applyBtn.onclick = applyFilters;
    if (resetBtn) resetBtn.onclick = resetFilters;
    

    const issueForm = document.getElementById("issue-form");
    const userForm = document.getElementById("user-form");
    const statusForm = document.getElementById("status-form");
    
    if (issueForm) issueForm.onsubmit = (e) => { e.preventDefault(); addIssue(); };
    if (userForm) userForm.onsubmit = (e) => { e.preventDefault(); addUser(); };
    if (statusForm) statusForm.onsubmit = (e) => { e.preventDefault(); addStatus(); };
    
    document.querySelectorAll(".close").forEach(btn => {
        btn.onclick = () => {
            const modal = btn.closest(".modal");
            if (modal) closeModal(modal.id);
        };
    });
    
    window.onclick = (e) => {
        if (e.target.classList.contains("modal")) closeModal(e.target.id);
    };
});