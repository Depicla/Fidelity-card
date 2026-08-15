let cards = JSON.parse(localStorage.getItem('cards')) || [];
let currentEditingId = null;
let currentViewingId = null;

document.addEventListener('DOMContentLoaded', () => {
    loadSettings();
    renderCards();
});

function showSection(id) {
    document.querySelectorAll('section').forEach(sec => sec.classList.remove('active'));
    document.getElementById(id).classList.add('active');
    if (id === 'home') renderCards();
    if (id === 'add' && !currentEditingId) resetForm();
}

function renderCards() {
    const query = document.getElementById('searchInput').value.toLowerCase();
    const list = document.getElementById('cardsList');
    list.innerHTML = '';
    
    let filtered = cards.filter(c => c.name.toLowerCase().includes(query));
    filtered.sort((a, b) => (b.useCount || 0) - (a.useCount || 0));

    filtered.forEach(card => {
        const div = document.createElement('div');
        div.className = 'card-item';
        div.onclick = () => openCard(card.id);
        
        // Se c'è il logo usa quello, altrimenti usa l'immagine della carta, altrimenti vuoto
        const thumbnail = card.logo ? card.logo : (card.image || '');
        
        div.innerHTML = `
            <img src="${thumbnail}" alt="img">
            <h3>${card.name}</h3>
        `;
        list.appendChild(div);
    });
}

// Reso moderno (Promise) per gestire il caricamento simultaneo di Logo e Carta
function resizeImage(file, maxWidth) {
    return new Promise((resolve) => {
        if (!file) return resolve(null);
        const reader = new FileReader();
        reader.onload = function(e) {
            const img = new Image();
            img.onload = function() {
                const canvas = document.createElement('canvas');
                const scaleSize = maxWidth / img.width;
                canvas.width = maxWidth;
                canvas.height = img.height * scaleSize;
                const ctx = canvas.getContext('2d');
                ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
                resolve(canvas.toDataURL('image/jpeg', 0.8));
            }
            img.src = e.target.result;
        }
        reader.readAsDataURL(file);
    });
}

document.getElementById('cardForm').onsubmit = async function(e) {
    e.preventDefault();
    const name = document.getElementById('cardName').value;
    const notes = document.getElementById('cardNotes').value;
    const fileLogo = document.getElementById('cardLogo').files[0];
    const fileImage = document.getElementById('cardImage').files[0];

    // Il logo lo facciamo piccolissimo (200px), la carta grande per leggibilità (800px)
    const logoData = await resizeImage(fileLogo, 200);
    const imgData = await resizeImage(fileImage, 800);

    if (currentEditingId) {
        const index = cards.findIndex(c => c.id === currentEditingId);
        cards[index].name = name;
        cards[index].notes = notes;
        if (imgData) cards[index].image = imgData;
        if (logoData) cards[index].logo = logoData; // Aggiorna logo se caricato
    } else {
        cards.push({ id: Date.now().toString(), name, notes, image: imgData, logo: logoData, useCount: 0 });
    }
    
    localStorage.setItem('cards', JSON.stringify(cards));
    resetForm();
    showSection('home');
}

function openCard(id) {
    const card = cards.find(c => c.id === id);
    if(!card) return;
    
    card.useCount = (card.useCount || 0) + 1; 
    localStorage.setItem('cards', JSON.stringify(cards));
    
    currentViewingId = id;
    document.getElementById('modalTitle').innerText = card.name;
    document.getElementById('modalImage').src = card.image || '';
    document.getElementById('modalNotes').innerText = card.notes;
    
    // Reset Zoom
    document.getElementById('zoomSlider').value = 100;
    updateZoom();

    document.getElementById('cardModal').classList.remove('hidden');
}

// Funzione legata alla barra dello Zoom
function updateZoom() {
    const zoomVal = document.getElementById('zoomSlider').value;
    document.getElementById('modalImage').style.width = zoomVal + "%";
}

function closeModal() {
    document.getElementById('cardModal').classList.add('hidden');
    renderCards(); 
}

function editCurrentCard() {
    closeModal();
    const card = cards.find(c => c.id === currentViewingId);
    currentEditingId = card.id;
    document.getElementById('formTitle').innerText = "Modifica Carta";
    document.getElementById('cardName').value = card.name;
    document.getElementById('cardNotes').value = card.notes;
    // Pulisce i campi file (sicurezza browser)
    document.getElementById('cardLogo').value = "";
    document.getElementById('cardImage').value = "";
    document.getElementById('deleteBtn').classList.remove('hidden');
    showSection('add');
}

function deleteCard() {
    if(confirm("Sicuro di voler eliminare questa carta?")) {
        cards = cards.filter(c => c.id !== currentEditingId);
        localStorage.setItem('cards', JSON.stringify(cards));
        resetForm();
        showSection('home');
    }
}

function resetForm() {
    currentEditingId = null;
    document.getElementById('formTitle').innerText = "Nuova Carta";
    document.getElementById('cardForm').reset();
    document.getElementById('deleteBtn').classList.add('hidden');
}

function exportBackup() {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(cards));
    const dlAnchorElem = document.createElement('a');
    dlAnchorElem.setAttribute("href", dataStr);
    dlAnchorElem.setAttribute("download", "backup_carte.json");
    dlAnchorElem.click();
    
    const now = new Date().toLocaleString('it-IT');
    localStorage.setItem('lastBackup', now);
    document.getElementById('lastBackupDate').innerText = now;
}

function importBackup(event) {
    const file = event.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = function(e) {
        try {
            cards = JSON.parse(e.target.result);
            localStorage.setItem('cards', JSON.stringify(cards));
            alert("Backup ripristinato con successo!");
            renderCards();
        } catch(err) {
            alert("File non valido");
        }
    };
    reader.readAsText(file);
}

function toggleDarkMode() {
    const isDark = document.getElementById('darkModeToggle').checked;
    document.documentElement.setAttribute('data-theme', isDark ? 'dark' : 'light');
    localStorage.setItem('darkMode', isDark);
}

function loadSettings() {
    const isDark = localStorage.getItem('darkMode') === 'true';
    document.getElementById('darkModeToggle').checked = isDark;
    if(isDark) document.documentElement.setAttribute('data-theme', 'dark');
    
    const lastBackup = localStorage.getItem('lastBackup');
    if(lastBackup) document.getElementById('lastBackupDate').innerText = lastBackup;
}