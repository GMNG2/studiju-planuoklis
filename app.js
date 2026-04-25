// app.js  — su tuščių sąrašų pranešimais

let plans = JSON.parse(localStorage.getItem('plans')) || [];
let tasks = JSON.parse(localStorage.getItem('tasks')) || [];
let invitations = JSON.parse(localStorage.getItem('invitations')) || [];
let currentUser = sessionStorage.getItem('currentUser') || null;
let editingId = null, editingTaskId = null, currentPlanId = null, tempSelectedAssignees = [], currentViewingTaskId = null;

function saveToStorage() { 
    localStorage.setItem('plans', JSON.stringify(plans)); 
    localStorage.setItem('tasks', JSON.stringify(tasks)); 
    localStorage.setItem('invitations', JSON.stringify(invitations));
    if (typeof updateInviteBadge === 'function') updateInviteBadge();
}

function populateTime(hId, mId) {
    const h = document.getElementById(hId), m = document.getElementById(mId);
    if(!h || !m) return;
    h.innerHTML = ''; m.innerHTML = '';
    for(let i=0; i<24; i++) h.add(new Option(i.toString().padStart(2, '0'), i.toString().padStart(2, '0')));
    for(let i=0; i<60; i++) m.add(new Option(i.toString().padStart(2, '0'), i.toString().padStart(2, '0')));
}

function showConfirm(title, msg, onConfirm, btnClass = 'btn-danger') {
    document.getElementById('confirmTitle').innerText = title;
    document.getElementById('confirmMessage').innerText = msg;
    const btn = document.getElementById('confirmBtn');
    btn.className = `btn ${btnClass}`;
    btn.onclick = () => { onConfirm(); bootstrap.Modal.getInstance(document.getElementById('confirmModal')).hide(); };
    new bootstrap.Modal(document.getElementById('confirmModal')).show();
}

function login() {
    const userInput = document.getElementById('usernameInput');
    if (!userInput) return;
    
    const user = userInput.value.trim();
    if (!user) {
        alert("Įveskite vardą!");
        return;
    }

    currentUser = user;
    sessionStorage.setItem('currentUser', user);

    const loginScreen = document.getElementById('loginScreen');
    const appScreen = document.getElementById('appScreen');
    const userDisplay = document.getElementById('currentUserDisplay');

    if (loginScreen) loginScreen.classList.add('d-none');
    if (appScreen) appScreen.classList.remove('d-none');
    if (userDisplay) userDisplay.innerText = currentUser;

    if (typeof updateInviteBadge === 'function') {
        updateInviteBadge();
    }

    const currentHash = window.location.hash.replace('#', '');
    
    if (currentHash && currentHash !== 'dashboard') {
        window.dispatchEvent(new HashChangeEvent('hashchange'));
    } else {
        window.location.hash = 'dashboard';
        if (typeof renderPlans === 'function') renderPlans();
    }
}

function logout() { 
    sessionStorage.clear();
    location.reload(); 
}

// Konfigūracinis masyvas lengvam keitimui
const helpSteps = [
    { img: "1.png", text: "Susikurkite naują studijų planą pagrindiniame lange." },
    { img: "2.png", text: "Pridėkite užduotis nurodydami terminus ir aprašymus." },
    { img: "3.png", text: "Kvieskite kitus studentus prisijungti prie jūsų plano." },
    { img: "4.png", text: "Prisekite reikiamus failus tiesiai prie užduoties." },
    { img: "5.png", text: "Keiskite užduočių statusus, kad stebėtumėte progresą." },
    { img: "6.png", text: "Bendraukite su komanda komentarų skiltyje." }
];

// Galerijos generavimas
function renderHelpGallery() {
    const container = document.getElementById('helpGallery');
    if (!container) return;
    container.innerHTML = '';

    helpSteps.forEach(step => {
        const col = document.createElement('div');
        col.className = 'col-4'; // 3 nuotraukos per eilutę (Bootstrap 12/4 = 3)
        col.innerHTML = `
            <div class="help-item" onclick="openImage('${step.img}')">
                <img src="${step.img}" alt="Instrukcija">
                <div class="help-caption">${step.text}</div>
            </div>
        `;
        container.appendChild(col);
    });
}

// Nuotraukos padidinimo funkcijos
function openImage(src) {
    const overlay = document.getElementById('imageOverlay');
    const fullImg = document.getElementById('fullImage');
    fullImg.src = src;
    overlay.style.display = 'flex';
}

function closeImage() {
    document.getElementById('imageOverlay').style.display = 'none';
}

// Navigacijos papildymas
// Suraskite savo showSection funkciją ir įsitikinkite, kad ji palaiko 'help'
// Arba tiesiog papildykite window.addEventListener('hashchange') logiką:

function showSection(id, planId = null, updateHash = true) {
    document.querySelectorAll('main section').forEach(s => s.classList.add('d-none'));
    document.querySelectorAll('.nav-link').forEach(l => l.classList.remove('active'));
    
    const sec = document.getElementById(id);
    if(sec) sec.classList.remove('d-none');
    
    if(planId) currentPlanId = planId;

    const activePlan = plans.find(p => p.id === currentPlanId);
    const navId = id === 'planTasksView' ? (activePlan?.host === currentUser ? 'nav-plans' : 'nav-assignedPlans') : 'nav-' + id;
    const navItem = document.getElementById(navId);
    if(navItem) navItem.classList.add('active');

    // URL atnaujinimas
    if (updateHash) {
        if (id === 'planTasksView' && planId) {
            window.location.hash = `${id}?id=${planId}`;
        } else {
            window.location.hash = id;
        }
    }

    sessionStorage.setItem('currentSection', id);
    if(currentPlanId) sessionStorage.setItem('activePlanId', currentPlanId);

    if(id === 'plans') renderPlans();
    if(id === 'assignedPlans') renderAssignedPlans();
    if(id === 'invitations' && typeof renderInvitations === 'function') renderInvitations();
	if(id === 'help') renderHelpGallery();
    if(id === 'planTasksView' && currentPlanId) openPlanDetails(currentPlanId, false);
}

function renderPlans() {
    const container = document.getElementById('plansList'); 
    container.innerHTML = '';

    const myPlans = plans.filter(p => p.host === currentUser);

    if (myPlans.length === 0) {
        container.innerHTML = `
            <div class="col-12 text-center text-muted py-5">
                <i class="fas fa-folder-open fa-3x mb-3"></i>
                <p>Jūs dar nesukūrėte jokių planų.</p>
            </div>`;
        return;
    }

    myPlans.forEach(plan => {
        const col = document.createElement('div'); 
        col.className = 'col-md-6 col-lg-4';
        col.innerHTML = `
            <div class="card plan-card h-100 border-0 shadow-sm" onclick="showSection('planTasksView', ${plan.id})">
                <div class="card-body">
                    <div class="d-flex justify-content-between">
                        <h5 class="fw-bold">${plan.name}</h5>
                        <div class="action-icons">
                            <i class="fas fa-pencil me-2" onclick="event.stopPropagation(); editPlan(${plan.id})"></i>
                            <i class="fas fa-trash" onclick="event.stopPropagation(); askDeletePlan(${plan.id})"></i>
                        </div>
                    </div>
                    <small class="text-muted"><i class="far fa-clock me-1"></i> ${plan.endDate || 'Nenurodyta'}</small>
                </div>
            </div>`;
        container.appendChild(col);
    });
}

function toggleDarkMode() {
    const isDark = document.body.classList.toggle('dark-mode');
    localStorage.setItem('darkMode', isDark);
    updateDarkModeIcon(isDark);
}

function updateDarkModeIcon(isDark) {
    const btn = document.getElementById('darkModeBtn');
    if (btn) {
        btn.innerHTML = isDark ? '<i class="fas fa-sun"></i>' : '<i class="fas fa-moon"></i>';
    }
}

// Patikriname nustatymą užkrovus puslapį
document.addEventListener('DOMContentLoaded', () => {
    const isDark = localStorage.getItem('darkMode') === 'true';
    if (isDark) {
        document.body.classList.add('dark-mode');
        updateDarkModeIcon(true);
    }
});

// Papildykite window.onload, kad užkrautų nustatymą
const originalOnload = window.onload;
window.onload = () => {
    if (originalOnload) originalOnload();
    
    const isDark = localStorage.getItem('darkMode') === 'true';
    if (isDark) {
        document.body.classList.add('dark-mode');
        updateDarkModeIcon(true);
    }
};

function renderAssignedPlans() {
    const container = document.getElementById('assignedPlansList'); 
    container.innerHTML = '';

    const assigned = plans.filter(p => p.students && p.students.includes(currentUser));

    if (assigned.length === 0) {
        container.innerHTML = `
            <div class="col-12 text-center text-muted py-5">
                <i class="fas fa-users fa-3x mb-3"></i>
                <p>Jums dar nepriskirti jokie planai.</p>
            </div>`;
        return;
    }

    assigned.forEach(plan => {
        const col = document.createElement('div'); 
        col.className = 'col-md-6 col-lg-4';
        col.innerHTML = `
            <div class="card plan-card h-100 border-0 shadow-sm" onclick="showSection('planTasksView', ${plan.id})">
                <div class="card-body">
                    <div class="d-flex justify-content-between">
                        <h5 class="fw-bold">${plan.name}</h5>
                        <i class="fas fa-sign-out-alt text-muted action-icons" title="Palikti planą" onclick="event.stopPropagation(); leavePlan(${plan.id})"></i>
                    </div>
                    <small class="host-info">Šeimininkas: ${plan.host}</small>
                </div>
            </div>`;
        container.appendChild(col);
    });
}

function openPlanDetails(id, updateState = true) {
    currentPlanId = id; 
    const p = plans.find(x => x.id === id);
    if(!p) { showSection('dashboard'); return; }
    const isReadOnly = (p.host !== currentUser);
    document.getElementById('viewPlanTitle').innerText = p.name;
    document.getElementById('planOwnerControls').className = isReadOnly ? 'd-none' : 'd-flex gap-2';
    document.getElementById('backBtn').onclick = () => showSection(isReadOnly ? 'assignedPlans' : 'plans');
    
    if(updateState) {
        document.querySelectorAll('main section').forEach(s => s.classList.add('d-none'));
        document.getElementById('planTasksView').classList.remove('d-none');
    }
    renderTasks(isReadOnly);
    renderStudents(isReadOnly);
}

function renderTasks(isReadOnly) {
    const container = document.getElementById('taskListContent'); 
    container.innerHTML = '';
    
    const planTasks = tasks.filter(t => t.planId === currentPlanId);

    if (planTasks.length === 0) {
        container.innerHTML = `
            <div class="col-12 text-center text-muted py-5">
                <i class="fas fa-tasks fa-3x mb-3"></i>
                <p>Šiame plane užduočių dar nėra.</p>
            </div>`;
        return;
    }

    planTasks.forEach(t => {
        const isAssignedToMe = t.assignees && t.assignees.includes(currentUser);
        const div = document.createElement('div'); 
        div.className = 'task-bar';
        div.onclick = () => { if (typeof openTaskView === 'function') openTaskView(t.id); };
        
        const badges = (t.assignees || []).map(a => `<span class="student-badge ${a === currentUser ? 'bg-primary text-white' : ''}">${a}</span>`).join('');
        
        const startPart = `${t.startDate} ${t.startTime || t.time}`;
        const endPart = `${t.endDate} ${t.endTime || t.time}`;
        const timeDisplay = (startPart === endPart) ? startPart : `${startPart} - ${endPart}`;

        div.innerHTML = `
            <div class="task-info">
                <h6 class="mb-0 fw-bold">${t.name} ${(t.attachments || []).length > 0 ? `<small class="text-primary ms-2"><i class="fas fa-paperclip"></i> ${t.attachments.length}</small>` : ''}</h6>
                <div>${badges}</div>
                <small class="text-muted"><i class="far fa-calendar-alt me-1"></i> ${timeDisplay}</small>
            </div>
            <div class="d-flex align-items-center gap-3">
                <select class="form-select status-select" ${(!isReadOnly || isAssignedToMe) ? '' : 'disabled'} onclick="event.stopPropagation()" onchange="updateTaskStatus(${t.id}, this.value)">
                    <option value="nepradeta" ${t.status === 'nepradeta' ? 'selected' : ''}>Nepradėta</option>
                    <option value="vykdoma" ${t.status === 'vykdoma' ? 'selected' : ''}>Vykdoma</option>
                    <option value="ivykdyta" ${t.status === 'ivykdyta' ? 'selected' : ''}>Įvykdyta</option>
                </select>
                ${!isReadOnly ? `<div class="action-icons"><i class="fas fa-pencil me-2" onclick="event.stopPropagation(); editTask(${t.id})"></i><i class="fas fa-trash" onclick="event.stopPropagation(); deleteTask(${t.id})"></i></div>` : ''}
            </div>`;
        container.appendChild(div);
    });
}

function renderStudents(isReadOnly) {
    const container = document.getElementById('studentListContainer'); container.innerHTML = '';
    const plan = plans.find(p => p.id === currentPlanId); 
    if(!plan.students) plan.students = [];
    plan.students.forEach(s => {
        const span = document.createElement('span'); 
        span.className = 'student-badge';
        span.innerHTML = `${s} ${!isReadOnly ? `<i class="fas fa-times" onclick="askRemoveStudentFromPlan('${s}')"></i>` : ''}`;
        container.appendChild(span);
    });
}

function askDeletePlan(id) {
    showConfirm("Ištrinti planą?", "Visi duomenys ir užduotys bus ištrinti negrįžtamai.", () => {
        plans = plans.filter(x => x.id !== id); 
        tasks = tasks.filter(t => t.planId !== id); 
        invitations = invitations.filter(i => i.planId !== id);
        saveToStorage(); 
        renderPlans(); 
        if(currentPlanId === id) showSection('dashboard');
    });
}

function leavePlan(id) {
    showConfirm("Palikti planą?", "Ar tikrai norite pasitraukti iš šio projekto?", () => {
        const plan = plans.find(p => p.id === id); 
        plan.students = plan.students.filter(s => s !== currentUser);
        tasks.forEach(t => { 
            if(t.planId === id && t.assignees) t.assignees = t.assignees.filter(a => a !== currentUser); 
        });
        saveToStorage(); 
        renderAssignedPlans(); 
        if(currentPlanId === id) showSection('dashboard');
    });
}

function openCreateModal() { 
    editingId = null; 
    document.getElementById('planForm').reset(); 
    populateTime('planHour', 'planMinute'); 
    document.getElementById('modalTitle').innerText = "Sukurti planą"; 
    new bootstrap.Modal(document.getElementById('planModal')).show(); 
}

function editPlan(id) {
    editingId = id; 
    const p = plans.find(x => x.id === id);
    document.getElementById('planName').value = p.name; 
    document.getElementById('planEndDate').value = p.endDate;
    populateTime('planHour', 'planMinute'); 
    const [h, m] = p.endTime.split(':');
    document.getElementById('planHour').value = h; 
    document.getElementById('planMinute').value = m;
    document.getElementById('modalTitle').innerText = "Redaguoti planą"; 
    new bootstrap.Modal(document.getElementById('planModal')).show();
}

function savePlan() {
    let n = document.getElementById('planName').value || "Planas", 
        d = document.getElementById('planEndDate').value, 
        t = `${document.getElementById('planHour').value}:${document.getElementById('planMinute').value}`;
    
    if(editingId) { 
        let p = plans.find(x => x.id === editingId); 
        p.name = n; 
        p.endDate = d; 
        p.endTime = t; 
    } else { 
        plans.unshift({id: Date.now(), host: currentUser, name: n, endDate: d, endTime: t, students: []}); 
    }
    saveToStorage(); 
    renderPlans(); 
    bootstrap.Modal.getInstance(document.getElementById('planModal')).hide();
}

function updateTaskStatus(id, s) { 
    const t = tasks.find(x => x.id === id); 
    t.status = s; 
    saveToStorage(); 
}

function askRemoveStudentFromPlan(name) {
    showConfirm("Pašalinti studentą?", `Ar tikrai pašalinti ${name} iš plano?`, () => {
        const plan = plans.find(p => p.id === currentPlanId); 
        plan.students = plan.students.filter(s => s !== name);
        tasks.forEach(t => { 
            if(t.planId === currentPlanId && t.assignees) t.assignees = t.assignees.filter(a => a !== name); 
        });
        saveToStorage(); 
        renderStudents(false); 
        renderTasks(false);
    });
}

// Reaguoja į URL # pasikeitimus
window.addEventListener('hashchange', () => {
    // 1. Pirmiausia uždarome bet kokį atidarytą modalą
    closeAllModals();

    const hash = window.location.hash.replace('#', '') || 'dashboard';
    
    if (hash.startsWith('planTasksView')) {
        const urlParams = new URLSearchParams(hash.split('?')[1]);
        const planId = urlParams.get('id');
        showSection('planTasksView', planId ? parseInt(planId) : null, false);
    } else {
        showSection(hash, null, false);
    }
});

function closeAllModals() {
    // Surandame visus elementus su 'modal' klase
    const modals = document.querySelectorAll('.modal.show');
    modals.forEach(modalElement => {
        const modalInstance = bootstrap.Modal.getInstance(modalElement);
        if (modalInstance) {
            modalInstance.hide();
        }
    });

    // Saugumo dėlei pašaliname užsilikusius fonus (backdrop), 
    // jei modalas buvo uždarytas nevisiškai korektiškai
    const backdrops = document.querySelectorAll('.modal-backdrop');
    backdrops.forEach(b => b.remove());
    document.body.classList.remove('modal-open');
    document.body.style.overflow = '';
    document.body.style.paddingRight = '';
}

// Pakeista window.onload funkcija
window.onload = () => {
    if(currentUser) {
        document.getElementById('currentUserDisplay').innerText = `${currentUser}`;
        document.getElementById('loginScreen').classList.add('d-none');
        document.getElementById('appScreen').classList.remove('d-none');
        if (typeof updateInviteBadge === 'function') updateInviteBadge();
        
        const currentHash = window.location.hash.replace('#', '');
        if (currentHash) {
            // Svarbu: priverstinai sužadiname hashchange, kad suveiktų jūsų maršrutizatorius
            window.dispatchEvent(new HashChangeEvent('hashchange'));
        } else {
            window.location.hash = 'dashboard';
        }
    }
};

function scrollToBottom() {
    window.scrollTo({
        top: document.body.scrollHeight,
        behavior: 'smooth'
    });
}

window.onscroll = function() {
    const btn = document.getElementById('scrollToBottomBtn');
    const currentSection = sessionStorage.getItem('currentSection');
    
    // Mygtuką rodome tik jei esame užduočių peržiūros skiltyje
    if (currentSection === 'planTasksView') {
        // Tikriname ar puslapis dar nebaigtas slinkti iki apačios
        // Pridedame 100px paklaidą, kad mygtukas dingtų prieš pat pasiekiant dugną
        if ((window.innerHeight + window.scrollY) < document.body.offsetHeight - 100) {
            btn.style.display = 'block';
        } else {
            btn.style.display = 'none';
        }
    } else {
        btn.style.display = 'none';
    }
};