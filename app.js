let cards = JSON.parse(localStorage.getItem('cards')) || [];
let currentEditingId = null;
let currentViewingId = null;

// Inizializzazione
document.addEventListener('DOMContentLoaded', () => {
    loadSettings();
    renderCards();
});

// Navigazione
function showSection(id) {
    document.querySelectorAll('section').forEach(sec => sec.classList.remove('active'));
    document.getElementById(id).classList.add('active');
    if (id === 'home') renderCards();
    if (id === 'add' && !currentEditingId) resetForm();
}

// Renderizza le carte ordinate per utilizzo e filtrate per ricerca
function renderCards() {
    const query = document.getElementById('searchInput').value.toLowerCase();
    const list = document.getElementById('cardsList');
    list.innerHTML = '';
    
    let filtered = cards.filter(c => c.name.toLowerCase().includes(query));
    // Ordina per quelle usate più spesso
    filtered.sort((a, b) => (b.useCount || 0) - (a.useCount || 0));

    filtered.forEach(card => {
        const div = document.createElement('div');
        div.className = 'card-item';
        div.onclick = () => openCard(card.id);
        div.innerHTML = `
            <img src="${card.image || ''}" alt="img">
            <h3>${card.name}</h3>
        `;
        list.appendChild(div);
    });
}

// Salvataggio Immagine con compressione per evitare di saturare la memoria
function resizeImage(file, callback) {
    const reader = new FileReader();
    reader.onload = function(e) {
        const img = new Image();
        img.onload = function() {
            const canvas = document.createElement('canvas');
            const MAX_WIDTH = 800; // dimensione ideale per codici a barre
            const scaleSize = MAX_WIDTH / img.width;
            canvas.width = MAX_WIDTH;
            canvas.height = img.height * scaleSize;
            const ctx = canvas.getContext('2d');
            ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
            callback(canvas.toDataURL('image/jpeg', 0.8));
        }
        img.src = e.target.result;
    }
    reader.readAsDataURL(file);
}

// Salva Carta
document.getElementById('cardForm').onsubmit = function(e) {
    e.preventDefault();
    const name = document.getElementById('cardName').value;
    const notes = document.getElementById('cardNotes').value;
    const file = document.getElementById('cardImage').files[0];

    const saveToDb = (imgData) => {
        if (currentEditingId) {
            const index = cards.findIndex(c => c.id === currentEditingId);
            cards[index].name = name;
            cards[index].notes = notes;
            if (imgData) cards[index].image = imgData;
        } else {
            cards.push({ id: Date.now().toString(), name, notes, image: imgData, useCount: 0 });
        }
        localStorage.setItem('cards', JSON.stringify(cards));
        resetForm();
        showSection('home');
    };

    if (file) {
        resizeImage(file, saveToDb);
    } else {
        saveToDb(null); // Se non cambia l'immagine in modifica
    }
}

// Apertura Carta (Pop-up centrale per scansione pulita)
function openCard(id) {
    const card = cards.find(c => c.id === id);
    if(!card) return;
    
    card.useCount = (card.useCount || 0) + 1; // Incrementa contatore
    localStorage.setItem('cards', JSON.stringify(cards));
    
    currentViewingId = id;
    document.getElementById('modalTitle').innerText = card.name;
    document.getElementById('modalImage').src = card.image;
    document.getElementById('modalNotes').innerText = card.notes;
    document.getElementById('cardModal').classList.remove('hidden');
}

function closeModal() {
    document.getElementById('cardModal').classList.add('hidden');
    renderCards(); // Aggiorna l'ordine di utilizzo
}

// Modifica
function editCurrentCard() {
    closeModal();
    const card = cards.find(c => c.id === currentViewingId);
    currentEditingId = card.id;
    document.getElementById('formTitle').innerText = "Modifica Carta";
    document.getElementById('cardName').value = card.name;
    document.getElementById('cardNotes').value = card.notes;
    document.getElementById('deleteBtn').classList.remove('hidden');
    showSection('add');
}

// Elimina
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

// BACKUP E RIPRISTINO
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

// TEMA SCURO E IMPOSTAZIONI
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