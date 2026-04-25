// taskView.js  — pataisyta modalų sluoksnių problema

function openTaskModal() {
    editingTaskId = null;
    tempSelectedAssignees = [];
    document.getElementById('taskForm').reset();
    
    populateTime('taskHour', 'taskMinute');
    populateTime('taskEndHour', 'taskEndMinute');
    
    const d = new Date();
    const today = d.toISOString().split('T')[0];
    const hours = d.getHours().toString().padStart(2, '0');
    const minutes = "00";

    document.getElementById('taskDate').value = today;
    document.getElementById('taskHour').value = hours;
    document.getElementById('taskMinute').value = minutes;
    
    document.getElementById('taskEndDate').value = today;
    document.getElementById('taskEndHour').value = hours;
    document.getElementById('taskEndMinute').value = minutes;

    renderTaskSelectedBadges();
    new bootstrap.Modal(document.getElementById('taskModal')).show();
}

function editTask(id) {
    editingTaskId = id;
    const t = tasks.find(x => x.id === id);
    
    populateTime('taskHour', 'taskMinute');
    populateTime('taskEndHour', 'taskEndMinute');

    document.getElementById('taskName').value = t.name;
    document.getElementById('taskNotes').value = t.notes || '';
    
    document.getElementById('taskDate').value = t.startDate || t.date;
    const [sh, sm] = (t.startTime || t.time || "12:00").split(':');
    document.getElementById('taskHour').value = sh;
    document.getElementById('taskMinute').value = sm;

    document.getElementById('taskEndDate').value = t.endDate || t.startDate || t.date;
    const [eh, em] = (t.endTime || t.time || "12:00").split(':');
    document.getElementById('taskEndHour').value = eh;
    document.getElementById('taskEndMinute').value = em;

    tempSelectedAssignees = [...(t.assignees || [])];
    renderTaskSelectedBadges();
    new bootstrap.Modal(document.getElementById('taskModal')).show();
}

function validateDates() {
    const startD = document.getElementById('taskDate').value;
    const startH = document.getElementById('taskHour').value;
    const startM = document.getElementById('taskMinute').value;

    const endD = document.getElementById('taskEndDate').value;
    const endH = document.getElementById('taskEndHour').value;
    const endM = document.getElementById('taskEndMinute').value;

    if (!startD || !endD) return;

    const fullStart = new Date(`${startD}T${startH}:${startM}`);
    const fullEnd = new Date(`${endD}T${endH}:${endM}`);

    if (fullEnd < fullStart) {
        document.getElementById('taskEndDate').value = startD;
        document.getElementById('taskEndHour').value = startH;
        document.getElementById('taskEndMinute').value = startM;
    }
}

function saveTask() {
    const name = document.getElementById('taskName').value || "Užduotis";
    const notes = document.getElementById('taskNotes').value;
    const startDate = document.getElementById('taskDate').value;
    const startTime = `${document.getElementById('taskHour').value}:${document.getElementById('taskMinute').value}`;
    const endDate = document.getElementById('taskEndDate').value;
    const endTime = `${document.getElementById('taskEndHour').value}:${document.getElementById('taskEndMinute').value}`;
    
    if (editingTaskId) {
        let t = tasks.find(x => x.id === editingTaskId);
        t.name = name; t.notes = notes; 
        t.startDate = startDate; t.startTime = startTime;
        t.endDate = endDate; t.endTime = endTime;
        t.date = endDate; t.time = endTime;
        t.assignees = [...tempSelectedAssignees];
    } else {
        tasks.push({
            id: Date.now(), planId: currentPlanId, name, notes, 
            startDate, startTime, endDate, endTime,
            status: 'nepradeta', assignees: [...tempSelectedAssignees], attachments: []
        });
    }
    saveToStorage();
    renderTasks(false);
    bootstrap.Modal.getInstance(document.getElementById('taskModal')).hide();
}

function deleteTask(id) {
    showConfirm("Ištrinti užduotį?", "Ar tikrai norite pašalinti šią užduotį?", () => {
        tasks = tasks.filter(x => x.id !== id);
        saveToStorage();
        renderTasks(false);
    });
}

function openTaskView(id) {
    currentViewingTaskId = id;
    const t = tasks.find(x => x.id === id);
    const p = plans.find(x => x.id === t.planId);
    const isOwner = p.host === currentUser;
    const isAssignedToMe = t.assignees && t.assignees.includes(currentUser);

    document.getElementById('tvTitle').innerText = t.name;
    document.getElementById('tvNotes').innerText = t.notes || 'Aprašymo nėra';

    const manageBtnHTML = isOwner ? 
        `<button class="btn btn-outline-primary btn-sm" onclick="openAssignModalFromTaskView()">Valdyti studentus</button>` : '';

    document.getElementById('uploadArea').className = (!isOwner && !isAssignedToMe) ? 'd-none' : 'mt-3';

    renderTaskViewDetails(t, !isOwner);
    
    // Mygtukas "Valdyti studentus" po studentų
    const manageContainer = document.getElementById('manageStudentsContainer');
    if (manageContainer) {
        manageContainer.innerHTML = manageBtnHTML;
        const assigneesSection = document.getElementById('tvAssignees');
        if (assigneesSection && assigneesSection.parentNode) {
            if (manageContainer.parentNode) manageContainer.parentNode.removeChild(manageContainer);
            assigneesSection.parentNode.insertBefore(manageContainer, assigneesSection.nextSibling);
        }
    }

    new bootstrap.Modal(document.getElementById('taskViewModal')).show();
}

function openAssignModalFromTaskView() {
    const t = tasks.find(x => x.id === currentViewingTaskId);
    if (t) {
        tempSelectedAssignees = [...(t.assignees || [])];
    }

    renderAssignModalSelected();
    filterAssignList();

    // Tiesiog atidarykite modalą be papildomų z-index ar rankinių backdrop nustatymų
    const assignModalElement = document.getElementById('assignModal');
    const assignModal = new bootstrap.Modal(assignModalElement);
    assignModal.show();
}

function renderTaskViewDetails(t, isReadOnly) {
    const assCont = document.getElementById('tvAssignees');
    assCont.innerHTML = (t.assignees || []).map(a => `<span class="student-badge">${a}</span>`).join('') || '<small class="text-muted">Nepriskirta niekam</small>';

    const plan = plans.find(p => p.id === t.planId);
    const isOwner = plan.host === currentUser;
    const isAssignedToMe = t.assignees && t.assignees.includes(currentUser);

    const commCont = document.getElementById('tvComments');
    if (commCont) {
        commCont.innerHTML = (t.comments || []).map((c, idx) => `
            <div class="comment-item">
                <div class="comment-author">${c.author}</div>
                <div>${c.text}</div>
                ${isOwner ? `<i class="fas fa-times delete-comment" onclick="deleteComment(${t.id}, ${idx})"></i>` : ''}
            </div>
        `).join('') || '<small class="text-muted">Komentarų dar nėra.</small>';
        commCont.scrollTop = commCont.scrollHeight;
    }

    const commentInputArea = document.querySelector('#commentInput').parentNode;
    if (isOwner || isAssignedToMe) {
        commentInputArea.classList.remove('d-none');
        commentInputArea.classList.add('d-flex');
    } else {
        commentInputArea.classList.add('d-none');
        commentInputArea.classList.remove('d-flex');
    }

    const attachCont = document.getElementById('tvAttachments');
    attachCont.innerHTML = '';
    const isPlanMember = plan && plan.students && plan.students.includes(currentUser);
    const canSeeFiles = isPlanMember || isOwner;

    if (!canSeeFiles) {
        attachCont.innerHTML = '<small class="text-muted">Neturite leidimo matyti prisegtų failų.</small>';
        return;
    }

    (t.attachments || []).forEach((f, idx) => {
        const isMyFile = f.uploader === currentUser;
        const stillAssigned = t.assignees && t.assignees.includes(currentUser);
        const canDelete = isOwner || (isMyFile && stillAssigned);

        const span = document.createElement('span');
        span.className = 'file-badge';
        span.innerHTML = `<i class="fas fa-file-alt me-1"></i> ${f.name} ${f.uploader ? `(${f.uploader})` : ''} ${canDelete ? `<i class="fas fa-times" onclick="removeFile(${t.id}, ${idx}); event.stopImmediatePropagation();"></i>` : ''}`;
        
        span.onclick = (e) => { 
            if(e.target.tagName !== 'I') window.open(f.data, '_blank'); 
        };
        attachCont.appendChild(span);
    });
}

function addComment() {
    const input = document.getElementById('commentInput');
    const text = input.value.trim();
    if (!text || !currentViewingTaskId) return;

    const t = tasks.find(x => x.id === currentViewingTaskId);
    const plan = plans.find(p => p.id === t.planId);
    
    const isOwner = plan.host === currentUser;
    const isAssigned = t.assignees && t.assignees.includes(currentUser);
    
    if (!isOwner && !isAssigned) return;

    if (!t.comments) t.comments = [];

    t.comments.push({
        author: currentUser,
        text: text,
        timestamp: Date.now()
    });

    saveToStorage();
    input.value = '';
    renderTaskViewDetails(t, plan.host !== currentUser);
}

function deleteComment(taskId, idx) {
    const t = tasks.find(x => x.id === taskId);
    const plan = plans.find(p => p.id === t.planId);

    if (plan.host !== currentUser) return;

    t.comments.splice(idx, 1);
    saveToStorage();
    renderTaskViewDetails(t, plan.host !== currentUser);
}

// Likusios funkcijos lieka tokios pačios (handleFileUpload, removeFile, closeAssignModal ir kt.)
// ... (kopijuok visas kitas funkcijas iš savo dabartinio failo)

function handleFileUpload(input) {
    const file = input.files[0];
    if (!file || !currentViewingTaskId) return;
    const reader = new FileReader();
    reader.onload = (e) => {
        const t = tasks.find(x => x.id === currentViewingTaskId);
        if(!t.attachments) t.attachments = [];
        t.attachments.push({ name: file.name, data: e.target.result, uploader: currentUser });
        saveToStorage();
        const p = plans.find(pl => pl.id === t.planId);
        renderTaskViewDetails(t, p.host !== currentUser);
        renderTasks(p.host !== currentUser);
    };
    reader.readAsDataURL(file);
    input.value = '';
}

function removeFile(taskId, idx) {
    const t = tasks.find(x => x.id === taskId);
    const p = plans.find(pl => pl.id === t.planId);
    const isOwner = p.host === currentUser;
    const file = t.attachments[idx];
    const stillAssigned = t.assignees && t.assignees.includes(currentUser);

    const canDelete = isOwner || (file.uploader === currentUser && stillAssigned);
    if (!canDelete) return;

    t.attachments.splice(idx, 1);
    saveToStorage();
    renderTaskViewDetails(t, p.host !== currentUser);
    renderTasks(p.host !== currentUser);
}

function unassignStudent(taskId, name) {
    const t = tasks.find(x => x.id === taskId);
    t.assignees = t.assignees.filter(a => a !== name);
    saveToStorage();
    renderTasks(false);
}

function openAssignModal() {
    tempSelectedAssignees = [];
    renderAssignModalSelected();
    filterAssignList();
    new bootstrap.Modal(document.getElementById('assignModal')).show();
}

function renderTaskSelectedBadges() {
    const cont = document.getElementById('taskSelectedBadges');
    if (cont) cont.innerHTML = tempSelectedAssignees.map(a => 
        `<span class="student-badge">${a} <i class="fas fa-times" onclick="toggleTempAssignee('${a}', false)"></i></span>`
    ).join('');
}

function renderAssignModalSelected() {
    const cont = document.getElementById('assignModalSelectedBadges');
    if (cont) cont.innerHTML = tempSelectedAssignees.map(a => 
        `<span class="student-badge">${a} <i class="fas fa-times" onclick="toggleTempAssignee('${a}', false)"></i></span>`
    ).join('');
}

function filterAssignList() {
    const query = document.getElementById('studentSearchInput').value.toLowerCase();
    const container = document.getElementById('assignListArea');
    container.innerHTML = '';
    const plan = plans.find(p => p.id === currentPlanId);
    if(!plan || !plan.students) return;

    plan.students.filter(s => s.toLowerCase().includes(query)).forEach(s => {
        const isSelected = tempSelectedAssignees.includes(s);
        const div = document.createElement('div');
        div.className = `student-item ${isSelected ? 'selected' : ''}`;
        div.innerHTML = `<span>${s}</span> ${isSelected ? '<i class="fas fa-check float-end"></i>' : ''}`;
        div.onclick = () => toggleTempAssignee(s, !isSelected);
        container.appendChild(div);
    });
}

function toggleTempAssignee(name, add) {
    if (add) {
        if (!tempSelectedAssignees.includes(name)) tempSelectedAssignees.push(name);
    } else {
        tempSelectedAssignees = tempSelectedAssignees.filter(a => a !== name);
    }
    renderAssignModalSelected();
    renderTaskSelectedBadges();
    filterAssignList();
}

function handleFileUpload(input) {
    const file = input.files[0];
    if (!file || !currentViewingTaskId) return;
    const reader = new FileReader();
    reader.onload = (e) => {
        const t = tasks.find(x => x.id === currentViewingTaskId);
        if(!t.attachments) t.attachments = [];
        t.attachments.push({ name: file.name, data: e.target.result, uploader: currentUser });
        saveToStorage();
        const p = plans.find(pl => pl.id === t.planId);
        renderTaskViewDetails(t, p.host !== currentUser);
        renderTasks(p.host !== currentUser);
    };
    reader.readAsDataURL(file);
    input.value = '';
}

function removeFile(taskId, idx) {
    const t = tasks.find(x => x.id === taskId);
    const p = plans.find(pl => pl.id === t.planId);
    const isOwner = p.host === currentUser;
    const file = t.attachments[idx];
    const stillAssigned = t.assignees && t.assignees.includes(currentUser);

    const canDelete = isOwner || (file.uploader === currentUser && stillAssigned);
    if (!canDelete) return;

    t.attachments.splice(idx, 1);
    saveToStorage();
    renderTaskViewDetails(t, p.host !== currentUser);
    renderTasks(p.host !== currentUser);
}

function closeAssignModal() {
    const modalElement = document.getElementById('assignModal');
    const modalInstance = bootstrap.Modal.getInstance(modalElement);
    if (modalInstance) {
        modalInstance.hide();
    }

    // Po paslėpimo sutvarkome duomenis
    if (currentViewingTaskId) {
        const t = tasks.find(x => x.id === currentViewingTaskId);
        if (t) {
            t.assignees = [...tempSelectedAssignees];
            saveToStorage();
            const plan = plans.find(p => p.id === t.planId);
            renderTaskViewDetails(t, plan.host !== currentUser);
            renderTasks(plan.host !== currentUser);
        }
    }
    renderTaskSelectedBadges();
}

function renderTaskSelectedBadges() {
    const cont = document.getElementById('taskSelectedBadges');
    if (cont) {
        cont.innerHTML = tempSelectedAssignees.map(a => 
            `<span class="student-badge">${a} <i class="fas fa-times" onclick="toggleTempAssignee('${a}', false)"></i></span>`
        ).join('');
    }
}

function renderAssignModalSelected() {
    const cont = document.getElementById('assignModalSelectedBadges');
    if (cont) {
        cont.innerHTML = tempSelectedAssignees.map(a => 
            `<span class="student-badge">${a} <i class="fas fa-times" onclick="toggleTempAssignee('${a}', false)"></i></span>`
        ).join('');
    }
}

function filterAssignList() {
    const query = document.getElementById('studentSearchInput').value.toLowerCase();
    const container = document.getElementById('assignListArea');
    if (!container) return;
    container.innerHTML = '';
    const plan = plans.find(p => p.id === currentPlanId);
    if(!plan || !plan.students) return;

    plan.students.filter(s => s.toLowerCase().includes(query)).forEach(s => {
        const isSelected = tempSelectedAssignees.includes(s);
        const div = document.createElement('div');
        div.className = `student-item ${isSelected ? 'selected' : ''}`;
        div.innerHTML = `<span>${s}</span> ${isSelected ? '<i class="fas fa-check float-end"></i>' : ''}`;
        div.onclick = () => toggleTempAssignee(s, !isSelected);
        container.appendChild(div);
    });
}

function toggleTempAssignee(name, add) {
    if (add) {
        if (!tempSelectedAssignees.includes(name)) tempSelectedAssignees.push(name);
    } else {
        tempSelectedAssignees = tempSelectedAssignees.filter(a => a !== name);
    }
    renderAssignModalSelected();
    renderTaskSelectedBadges();
    filterAssignList();
}