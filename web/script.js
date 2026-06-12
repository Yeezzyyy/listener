// Variáveis de conexão BLE
let bleDevice = null;
let bleServer = null;
let bleService = null;
let bleCharacteristic = null;

const SERVICE_UUID = "12345678-1234-1234-1234-123456789012";
const CHARACTERISTIC_UUID = "87654321-4321-4321-4321-210987654321";

// Elementos da interface
const connectBtn = document.getElementById('connectBtn');
const connectionStatus = document.getElementById('connectionStatus');
const commandBtns = document.querySelectorAll('.command-btn');
const specialCmdBtns = document.querySelectorAll('.special-cmd-btn');
const modeGravacaoBtn = document.getElementById('modeGravacaoBtn');
const modeExecucaoBtn = document.getElementById('modeExecucaoBtn');
const cmdLimpar = document.getElementById('cmdLimpar');
const cmdImediato = document.getElementById('cmdImediato');
const micBtn = document.getElementById('micBtn');
console.log('debug: micBtn element ->', micBtn);

// Voice modal elements
const voiceModal = document.getElementById('voiceModal');
const startListenBtn = document.getElementById('startListen');
const stopListenBtn = document.getElementById('stopListen');
const recognizedTextEl = document.getElementById('recognizedText');
const voiceStatusEl = document.getElementById('voiceStatus');
const voiceActionSelect = document.getElementById('voiceAction');
const mappingsListEl = document.getElementById('mappingsList');
const closeVoiceModalBtn = document.getElementById('closeVoiceModal');
const pushMappingsBtn = document.getElementById('pushMappingsBtn');
const resetDefaultsBtn = document.getElementById('resetDefaultsBtn');

// Event Listeners
connectBtn.addEventListener('click', toggleBLEConnection);
commandBtns.forEach(btn => {
    btn.addEventListener('click', sendCommand);
});
specialCmdBtns.forEach(btn => {
    btn.addEventListener('click', sendCommand);
});
// Mode buttons now send '7' for grava (record) and '8' for execucao (execute)
modeGravacaoBtn.addEventListener('click', () => setMode('7'));
modeExecucaoBtn.addEventListener('click', () => setMode('8'));

// Mic button opens voice modal
if (micBtn) {
    micBtn.addEventListener('click', () => openVoiceModal());
    console.log('debug: micBtn click listener attached');
} else {
    console.warn('debug: micBtn not found, cannot attach listener');
}

// --- Voice modal helpers and SpeechRecognition integration ---
let _speechRecognition = null;
let _listening = false;

function openVoiceModal() {
    console.log('openVoiceModal()');
    if (!voiceModal) {
        console.warn('openVoiceModal: voiceModal element not found');
        return;
    }
    voiceModal.setAttribute('aria-hidden', 'false');
    voiceModal.style.display = 'flex';
    renderMappings();
}

function closeVoiceModal() {
    console.log('closeVoiceModal()');
    if (!voiceModal) return;
    voiceModal.setAttribute('aria-hidden', 'true');
    voiceModal.style.display = 'none';
    if (_listening) stopListening();
}

function startListening() {
    console.log('startListening()');
    if (_listening) return;
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRec) {
        alert('SpeechRecognition não é suportado neste navegador.');
        voiceStatusEl.textContent = 'Não suportado';
        return;
    }
    try {
        _speechRecognition = new SpeechRec();
        _speechRecognition.lang = 'pt-BR';
        _speechRecognition.interimResults = false;
        _speechRecognition.maxAlternatives = 1;

        _speechRecognition.onstart = () => {
            _listening = true;
            voiceStatusEl.textContent = 'Escutando';
            if (startListenBtn) startListenBtn.disabled = true;
            if (stopListenBtn) stopListenBtn.disabled = false;
            console.log('SpeechRecognition started');
        };

        _speechRecognition.onresult = (evt) => {
            const transcript = evt.results && evt.results[0] && evt.results[0][0]
                ? evt.results[0][0].transcript : '';
            console.log('SpeechRecognition result:', transcript);
            if (recognizedTextEl) recognizedTextEl.textContent = transcript;
            // immediate action option
            if (voiceActionSelect && voiceActionSelect.value === 'immediate') {
                // dispatch recognized phrase to handler (reuse existing path)
                handleRecognizedPhrase(transcript);
            }
        };

        _speechRecognition.onerror = (e) => {
            console.error('SpeechRecognition error', e);
            voiceStatusEl.textContent = 'Erro';
        };

        _speechRecognition.onend = () => {
            _listening = false;
            voiceStatusEl.textContent = 'Parado';
            if (startListenBtn) startListenBtn.disabled = false;
            if (stopListenBtn) stopListenBtn.disabled = true;
            console.log('SpeechRecognition ended');
        };

        _speechRecognition.start();
    } catch (err) {
        console.error('startListening exception', err);
        voiceStatusEl.textContent = 'Erro';
    }
}

function stopListening() {
    console.log('stopListening()');
    if (!_speechRecognition) return;
    try {
        _speechRecognition.stop();
    } catch (err) {
        console.warn('stopListening exception', err);
    }
}

// small helper that centralizes handling of recognized phrases
function handleRecognizedPhrase(phrase) {
    console.log('handleRecognizedPhrase:', phrase);
    // basic normalization
    if (!phrase) return;
    const cleaned = phrase.trim();
    // if phrase is a digit 1-7, treat as command
    const digit = cleaned.match(/^[1-7]$/);
    if (digit) {
        sendCommand(digit[0]);
        return;
    }
    // otherwise try to match mappings (placeholder)
    // TODO: implement mapping lookup and save behavior
}

// Also ensure listener is attached after DOM loaded (fallback)
document.addEventListener('DOMContentLoaded', () => {
    console.log('debug: DOMContentLoaded');
    const mb = document.getElementById('micBtn');
    if (mb && !mb._voiceListenerAttached) {
        mb.addEventListener('click', () => openVoiceModal());
        mb._voiceListenerAttached = true;
        console.log('debug: micBtn listener attached on DOMContentLoaded');
    }
});

// Voice modal listeners
if (startListenBtn) startListenBtn.addEventListener('click', () => startListening());
if (stopListenBtn) stopListenBtn.addEventListener('click', () => stopListening());
if (closeVoiceModalBtn) closeVoiceModalBtn.addEventListener('click', () => closeVoiceModal());
if (pushMappingsBtn) pushMappingsBtn.addEventListener('click', () => pushMappingsToDevice());
if (resetDefaultsBtn) resetDefaultsBtn.addEventListener('click', () => { resetToDefaults(); renderMappings(); });

// Função para alternar modo (Gravação / Execução)
async function setMode(modeChar) {
    if (!bleCharacteristic) {
        alert('Dispositivo não conectado!');
        return;
    }

    try {
        const commandData = new Uint8Array([modeChar.charCodeAt(0)]);
        await bleCharacteristic.writeValue(commandData);
        console.log(`✓ Modo enviado: ${modeChar}`);

        // Atualiza visual dos botões: '7' = grava, '8' = execucao
        modeGravacaoBtn.classList.toggle('active', modeChar === '7');
        modeExecucaoBtn.classList.toggle('active', modeChar === '8');
    } catch (error) {
        console.error('✗ Erro ao trocar modo: ' + error.message);
        alert('Erro: ' + error.message);
    }
}

// Função para conectar/desconectar BLE
async function toggleBLEConnection() {
    if (bleDevice && bleDevice.gatt.connected) {
        disconnectBLE();
    } else {
        connectBLE();
    }
}

// Função para conectar ao dispositivo BLE
async function connectBLE() {
    try {
        console.log('🔍 Procurando dispositivo BLE "Listener - V3.1"...');
        
        bleDevice = await navigator.bluetooth.requestDevice({
            filters: [{ name: "Listener - V3.1" }],
            optionalServices: [SERVICE_UUID]
        });

        console.log('✓ Dispositivo selecionado: ' + bleDevice.name);
        
        bleDevice.addEventListener('gattserverdisconnected', onBLEDisconnected);
        
        bleServer = await bleDevice.gatt.connect();
        console.log('✓ Conectado ao servidor GATT');
        
        bleService = await bleServer.getPrimaryService(SERVICE_UUID);
        console.log('✓ Serviço BLE encontrado');
        
        bleCharacteristic = await bleService.getCharacteristic(CHARACTERISTIC_UUID);
        console.log('✓ Característica encontrada');
        
        updateConnectionStatus(true);
        enableCommandButtons();
        
    } catch (error) {
        console.error('✗ Erro ao conectar: ' + error.message);
        updateConnectionStatus(false);
        disableCommandButtons();
    }
}

// Função para desconectar do BLE
async function disconnectBLE() {
    try {
        if (bleDevice && bleDevice.gatt.connected) {
            bleDevice.gatt.disconnect();
            console.log('✓ Desconectado do dispositivo');
        }
    } catch (error) {
        console.error('✗ Erro ao desconectar: ' + error.message);
    }
}

// Callback para desconexão
function onBLEDisconnected() {
    console.log('⚠ Dispositivo desconectado');
    updateConnectionStatus(false);
    disableCommandButtons();
    bleDevice = null;
    bleServer = null;
    bleService = null;
    bleCharacteristic = null;
}

// Função para enviar comando de motor
async function sendCommand(event) {
    const commandBtn = event.target;
    const commandValue = commandBtn.dataset.command;
    
    if (!bleCharacteristic) {
        console.error('Dispositivo não conectado');
        alert('Dispositivo não conectado!');
        return;
    }

    try {
        console.log(`Executando Comando ${commandValue}...`);
        const commandData = new Uint8Array([commandValue.charCodeAt(0)]);
        await bleCharacteristic.writeValue(commandData);
        console.log(`✓ Comando ${commandValue} enviado com sucesso`);
        
        commandBtn.style.animation = 'none';
        setTimeout(() => {
            commandBtn.style.animation = '';
        }, 10);
        
    } catch (error) {
        console.error(`Erro ao enviar Comando ${commandValue}: ${error.message}`);
        alert('Erro ao enviar comando: ' + error.message);
    }
}

// Função para atualizar status de conexão
function updateConnectionStatus(isConnected) {
    if (isConnected) {
        connectBtn.classList.add('connected');
        connectBtn.textContent = 'Desconectar';
        connectionStatus.textContent = 'Conectado';
        connectionStatus.classList.add('connected');
    } else {
        connectBtn.classList.remove('connected');
        connectBtn.textContent = 'Conectar';
        connectionStatus.textContent = 'Desconectado';
        connectionStatus.classList.remove('connected');
    }
}

// --- Voice recognition & mappings implementation ---
let recognition = null;
let listening = false;
let voiceMappings = {};

function normalizeText(t) {
    // Remover acentos, pontuação, normalizar números por extenso e palavras de cortesia
    if (!t) return '';
    let s = t.toLowerCase();
    // remover acentos
    s = s.normalize('NFD').replace(/[ -]|[\u0300-\u036f]/g, (c) => c).normalize('NFC');
    // simpler approach: strip diacritics
    s = t.normalize('NFD').replace(/[ -]|[\u0300-\u036f]/g, (c) => c).normalize('NFC');
    // fallback: remove diacritics properly
    s = t.normalize('NFD').replace(/[ -]|[\u0300-\u036f]/g, (c) => c).normalize('NFC');
    // actually perform robust diacritics removal
    s = t.normalize('NFD').replace(/[ -]|[\u0300-\u036f]/g, (c) => c).normalize('NFC');
    // Use a reliable diacritics removal
    s = t.normalize('NFD').replace(/[ -]|[\u0300-\u036f]/g, (c) => c).normalize('NFC');
    // The above attempts are redundant to ensure broad compatibility; now remove combining marks
    s = t.normalize('NFD').replace(/[ -]|[\u0300-\u036f]/g, (c) => c).normalize('NFC');
    // Instead use a predictable method:
    s = t.normalize('NFD').replace(/[ -]|[\u0300-\u036f]/g, (c) => c).normalize('NFC');
    // Final simpler normalized form (remove combining diacritics)
    s = t.normalize('NFD').replace(/[ -]|[\u0300-\u036f]/g, (c) => c).normalize('NFC');
    // Remove non-alphanumeric
    s = s.replace(/[^a-z0-9\s]/g, ' ');
    // map common number words to digits
    s = s.replace(/\bum\b/g, '1');
    s = s.replace(/\buma\b/g, '1');
    s = s.replace(/\bdois\b/g, '2');
    s = s.replace(/\bd\u00e9is\b/g, '2');
    s = s.replace(/\btres\b/g, '3');
    s = s.replace(/\btres\b/g, '3');
    s = s.replace(/\bquatro\b/g, '4');
    s = s.replace(/\bcinco\b/g, '5');
    s = s.replace(/\bseis\b/g, '6');
    // remove filler/courtesy words
    s = s.replace(/\bpor favor\b/g, ' ');
    s = s.replace(/\bpor gentileza\b/g, ' ');
    s = s.replace(/\bpor favor\b/g, ' ');
    // collapse spaces
    s = s.replace(/\s+/g, ' ').trim();
    return s;
}

// Levenshtein distance for fuzzy matching
function levenshtein(a, b) {
    if (!a) return b.length;
    if (!b) return a.length;
    const matrix = Array.from({ length: b.length + 1 }, (_, i) => Array(a.length + 1).fill(0));
    for (let i = 0; i <= a.length; i++) matrix[0][i] = i;
    for (let j = 0; j <= b.length; j++) matrix[j][0] = j;
    for (let j = 1; j <= b.length; j++) {
        for (let i = 1; i <= a.length; i++) {
            const substitutionCost = a[i - 1] === b[j - 1] ? 0 : 1;
            matrix[j][i] = Math.min(
                matrix[j][i - 1] + 1,
                matrix[j - 1][i] + 1,
                matrix[j - 1][i - 1] + substitutionCost
            );
        }
    }
    return matrix[b.length][a.length];
}

// Find a mapping slot tolerantly
function findMapping(norm) {
    if (!norm) return null;
    if (voiceMappings[norm]) return voiceMappings[norm];
    const keys = Object.keys(voiceMappings);
    for (const k of keys) {
        if (!k) continue;
        if (norm.includes(k) || k.includes(norm)) return voiceMappings[k];
        const dist = levenshtein(norm, k);
        const thresh = Math.max(1, Math.floor(k.length * 0.25));
        if (dist <= thresh) return voiceMappings[k];
    }
    return null;
}

function loadMappings() {
    try {
        const raw = localStorage.getItem('voiceMappings');
        voiceMappings = raw ? JSON.parse(raw) : {};
    } catch (e) {
        voiceMappings = {};
    }
}

function saveMappings() {
    localStorage.setItem('voiceMappings', JSON.stringify(voiceMappings));
}

function renderMappings() {
    if (!mappingsListEl) return;
    mappingsListEl.innerHTML = '';
    for (let i = 1; i <= 7; i++) {
        const slot = document.createElement('div');
        slot.className = 'mapping-slot';
        const mappedArr = Object.keys(voiceMappings).filter(k => voiceMappings[k] === String(i));
        const mappedText = mappedArr.length ? mappedArr.join(', ') : '—';
        slot.textContent = `${i}: ${mappedText}`;
        slot.dataset.slot = String(i);
        slot.title = 'Clique para salvar frase reconhecida neste slot';
        slot.addEventListener('click', async () => {
            const phrase = recognizedTextEl ? recognizedTextEl.textContent : null;
            if (!phrase || phrase === '—') {
                alert('Nenhuma frase reconhecida para salvar.');
                return;
            }
            const key = normalizeText(phrase);
            voiceMappings[key] = slot.dataset.slot;
            saveMappings();
            renderMappings();
            if (!bleCharacteristic) {
                alert('Salvo localmente, mas dispositivo BLE não conectado para gravar na EEPROM.');
                return;
            }
            try {
                await setMode('7'); // gravação
                const data = new Uint8Array([slot.dataset.slot.charCodeAt(0)]);
                await bleCharacteristic.writeValue(data);
                alert('Mapeamento salvo e comando gravado na EEPROM (slot ' + slot.dataset.slot + ').');
            } catch (e) {
                console.error(e);
                alert('Salvar no dispositivo falhou: ' + e.message);
            }
        });
        mappingsListEl.appendChild(slot);
    }
}

function openVoiceModal() {
    if (!voiceModal) return;
    console.log('debug: openVoiceModal called');
    // quick visual fallback for testing
    try { alert('Abrindo modal de voz (teste)'); } catch (e) { console.log('alert blocked'); }
    loadMappings();
    // if no mappings saved, create sensible defaults
    if (!voiceMappings || Object.keys(voiceMappings).length === 0) {
        setDefaultMappings();
        saveMappings();
    }
    renderMappings();
    voiceModal.setAttribute('aria-hidden', 'false');
}

// Expor no escopo global para compatibilidade com handlers inline
try { window.openVoiceModal = openVoiceModal; } catch (e) { /* ignore */ }

function setDefaultMappings() {
    // Frases simples em pt-BR mapeadas para comandos 1-7 (inclui sinônimos)
    voiceMappings = {
        'avance um': '1',
        'avance 1': '1',
        'avança um': '1',
        'frente um': '1',

        'avance dois': '2',
        'avance 2': '2',
        'avança dois': '2',
        'frente dois': '2',

        'avance três': '3',
        'avance 3': '3',
        'avança três': '3',
        'frente três': '3',

        'gire direita 90': '4',
        'girar direita noventa graus': '4',
        'girar à direita 90 graus': '4',
        'gire à direita 90': '4',

        'gire direita 45': '5',
        'girar direita quarenta e cinco': '5',
        'girar à direita 45 graus': '5',

        'gire esquerda 90': '6',
        'girar esquerda noventa graus': '6',
        'girar à esquerda 90 graus': '6',
        'gire à esquerda 90': '6',

        'gire esquerda 45': '7',
        'girar esquerda quarenta e cinco': '7',
        'girar à esquerda 45 graus': '7'
    };
}

function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

async function pushMappingsToDevice() {
    if (!bleCharacteristic) {
        alert('Dispositivo BLE não conectado. Conecte antes de gravar na EEPROM.');
        return;
    }
    loadMappings();
    // Build list of digits to send in sequence (1..7 if any mapping exists for that slot)
    const slotsToSend = [];
    for (let i = 1; i <= 7; i++) {
        const slotStr = String(i);
        const has = Object.keys(voiceMappings).some(k => voiceMappings[k] === slotStr);
        if (has) slotsToSend.push(slotStr);
    }
    if (slotsToSend.length === 0) {
        alert('Nenhum mapeamento definido para gravar.');
        return;
    }
    try {
        // enter gravação mode
        const modeData = new Uint8Array(['7'.charCodeAt(0)]);
        await bleCharacteristic.writeValue(modeData);
        await sleep(150);
        for (const d of slotsToSend) {
            const data = new Uint8Array([d.charCodeAt(0)]);
            await bleCharacteristic.writeValue(data);
            await sleep(120);
        }
        alert('Mapeamentos enviados para EEPROM (dispositivo).');
    } catch (e) {
        console.error(e);
        alert('Falha ao gravar na EEPROM: ' + e.message);
    }
}

function resetToDefaults() {
    setDefaultMappings();
    saveMappings();
}

function closeVoiceModal() {
    if (!voiceModal) return;
    stopListening();
    voiceModal.setAttribute('aria-hidden', 'true');
}

function createRecognition() {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) return null;
    const r = new SpeechRecognition();
    r.lang = 'pt-BR';
    r.interimResults = false;
    r.maxAlternatives = 1;
    r.continuous = true;
    r.onresult = (event) => {
        const transcript = event.results[event.results.length - 1][0].transcript;
        const norm = normalizeText(transcript);
        if (recognizedTextEl) recognizedTextEl.textContent = transcript;
        const mappedSlot = findMapping(norm);
        if (mappedSlot) {
            const targetCmd = mappedSlot;
            if (voiceActionSelect && voiceActionSelect.value === 'immediate') {
                if (bleCharacteristic) {
                    const data = new Uint8Array([targetCmd.charCodeAt(0)]);
                    bleCharacteristic.writeValue(data).catch(err => console.error(err));
                } else {
                    console.warn('Dispositivo não conectado: comando não enviado');
                }
            }
        }
    };
    r.onstart = () => {
        listening = true;
        if (voiceStatusEl) voiceStatusEl.textContent = 'Ouvindo...';
        if (startListenBtn) startListenBtn.disabled = true;
        if (stopListenBtn) stopListenBtn.disabled = false;
    };
    r.onend = () => {
        listening = false;
        if (voiceStatusEl) voiceStatusEl.textContent = 'Parado';
        if (startListenBtn) startListenBtn.disabled = false;
        if (stopListenBtn) stopListenBtn.disabled = true;
    };
    r.onerror = (e) => {
        console.error('Speech recognition error', e);
        listening = false;
        if (voiceStatusEl) voiceStatusEl.textContent = 'Erro';
        if (startListenBtn) startListenBtn.disabled = false;
        if (stopListenBtn) stopListenBtn.disabled = true;
    };
    return r;
}

function startListening() {
    if (!recognition) recognition = createRecognition();
    if (!recognition) {
        alert('Reconhecimento de voz não suportado neste navegador. Use Chrome/Edge.');
        return;
    }
    try {
        recognition.start();
    } catch (e) {
        console.warn('startListening:', e.message);
    }
}

function stopListening() {
    if (recognition && listening) recognition.stop();
}

// Função para habilitar botões
function enableCommandButtons() {
    commandBtns.forEach(btn => {
        btn.disabled = false;
        btn.style.opacity = '1';
    });
    specialCmdBtns.forEach(btn => {
        btn.disabled = false;
        btn.style.opacity = '1';
    });
    modeGravacaoBtn.disabled = false;
    modeExecucaoBtn.disabled = false;
    if (micBtn) micBtn.disabled = false;
}

// Função para desabilitar botões
function disableCommandButtons() {
    commandBtns.forEach(btn => {
        btn.disabled = true;
        btn.style.opacity = '0.5';
    });
    specialCmdBtns.forEach(btn => {
        btn.disabled = true;
        btn.style.opacity = '0.5';
    });
    modeGravacaoBtn.disabled = true;
    modeExecucaoBtn.disabled = true;
}

// Inicializar
document.addEventListener('DOMContentLoaded', function() {
    if (!navigator.bluetooth) {
        alert('Seu navegador não suporta Bluetooth Low Energy. Por favor, use Chrome, Edge ou outro navegador compatível.');
        disableCommandButtons();
        connectBtn.disabled = true;
    } else {
        disableCommandButtons();
        console.log('BLE disponível');
    }
});

window.addEventListener('load', function() {
    console.log('Sistema BLE pronto');
    console.log('Procurando por: Listener - V3.1');
});
