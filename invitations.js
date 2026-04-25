// invitations.js

function updateInviteBadge() {
    const count = invitations.filter(i => i.to === currentUser && i.status === 'pending').length;
    const badge = document.getElementById('inviteCount');
    if (badge) {
        if (count > 0) {
            badge.innerText = count;
            badge.classList.remove('d-none');
        } else {
            badge.classList.add('d-none');
        }
    }
}

function openStudentModal() {
    document.getElementById('newStudentName').value = '';
    const modal = new bootstrap.Modal(document.getElementById('studentModal'));
    modal.show();
}

function sendInvitation() {
    const name = document.getElementById('newStudentName').value.trim();
    if (!name) return;
    if (name === currentUser) {
        return;
    }

    const plan = plans.find(p => p.id === currentPlanId);
    if (plan.students && plan.students.includes(name)) {
        return;
    }

    const existing = invitations.find(i => i.planId === currentPlanId && i.to === name && i.status === 'pending');
    if (existing) {
        return;
    }

    invitations.push({
        id: Date.now(),
        planId: currentPlanId,
        planName: plan.name,
        from: currentUser,
        to: name,
        status: 'pending'
    });

    saveToStorage();
    bootstrap.Modal.getInstance(document.getElementById('studentModal')).hide();
}

function renderInvitations() {
    const container = document.getElementById('invitationsList');
    if (!container) return;
    container.innerHTML = '';

    const myInvites = invitations.filter(i => i.to === currentUser && i.status === 'pending');

    if (myInvites.length === 0) {
        container.innerHTML = `
            <div class="col-12 text-center text-muted py-5">
                <i class="fas fa-envelope-open fa-3x mb-3"></i>
                <p>Kvietimų šiuo metu nėra.</p>
            </div>`;
        return;
    }

    myInvites.forEach(inv => {
        const div = document.createElement('div');
        div.className = 'card mb-3 shadow-sm border-0';
        div.innerHTML = `
            <div class="card-body d-flex justify-content-between align-items-center">
                <div>
                    <h6 class="mb-1 fw-bold">${inv.planName}</h6>
                    <small class="text-muted">Nuo: ${inv.from}</small>
                </div>
                <div>
                    <button class="btn btn-success btn-sm me-2" onclick="respondInvite(${inv.id}, true)">Priimti</button>
                    <button class="btn btn-outline-danger btn-sm" onclick="respondInvite(${inv.id}, false)">Atmesti</button>
                </div>
            </div>`;
        container.appendChild(div);
    });
}

function respondInvite(id, accept) {
    const inv = invitations.find(i => i.id === id);
    if (!inv) return;

    if (accept) {
        inv.status = 'accepted';
        const plan = plans.find(p => p.id === inv.planId);
        if (plan) {
            if (!plan.students) plan.students = [];
            if (!plan.students.includes(currentUser)) plan.students.push(currentUser);
        }
    } else {
        inv.status = 'declined';
    }
    saveToStorage();
    renderInvitations();
    updateInviteBadge();
}

function openSentInvitesModal() {
    const container = document.getElementById('sentInvitesList');
    if (!container) return;
    container.innerHTML = '';
    const sent = invitations.filter(i => i.planId === currentPlanId && i.status === 'pending');

    if (sent.length === 0) {
        container.innerHTML = '<div class="p-3 text-center text-muted">Išsiųstų kvietimų nėra</div>';
    } else {
        sent.forEach(inv => {
            const item = document.createElement('div');
            item.className = 'list-group-item d-flex justify-content-between align-items-center';
            
            item.innerHTML = `
                <div>
                    <strong>${inv.to}</strong>
                </div>
                <button class="btn btn-sm btn-link text-danger text-decoration-none" onclick="cancelInvite(${inv.id}); event.stopImmediatePropagation();">Atšaukti</button>
            `;
            container.appendChild(item);
        });
    }
    const modal = new bootstrap.Modal(document.getElementById('sentInvitesModal'));
    modal.show();
}

function cancelInvite(id) {
    invitations = invitations.filter(i => i.id !== id);
    saveToStorage();
    openSentInvitesModal();
}