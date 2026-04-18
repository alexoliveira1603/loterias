// Configuração inicial
let config = { nome: 'megasena', qtd: 6, max: 60 };

// Inicialização
document.addEventListener('DOMContentLoaded', () => {
    mudarLoteria('megasena', 6, 60);
});

// Alternar loteria
function mudarLoteria(nome, qtd, max) {
    config = { nome, qtd, max };

    document.getElementById('btn-mega').classList.toggle('active', nome === 'megasena');
    document.getElementById('btn-loto').classList.toggle('active', nome === 'lotofacil');

    document.getElementById('titulo-aposta').innerText =
        `Sua Aposta (${nome === 'megasena' ? 'Mega-Sena' : 'Lotofácil'})`;

    const container = document.getElementById('campos-aposta');
    container.innerHTML = '';

    for (let i = 0; i < qtd; i++) {
        container.innerHTML += `<input type="number" min="1" max="${max}" class="input-loteria" placeholder="00">`;
    }

    document.getElementById('resultado').innerHTML =
        '<p>Selecione os números e clique em conferir.</p>';

    carregarFavoritos();
}

// Gerar números aleatórios
function gerarAleatorio() {
    let nums = [];

    while (nums.length < config.qtd) {
        let n = Math.floor(Math.random() * config.max) + 1;
        if (!nums.includes(n)) nums.push(n);
    }

    const inputs = document.querySelectorAll('.input-loteria');
    nums.sort((a, b) => a - b).forEach((n, i) => {
        inputs[i].value = n;
    });
}

// 🔥 FUNÇÃO PRINCIPAL
async function conferirAposta() {
    const inputs = document.querySelectorAll('.input-loteria');
    const minhaAposta = Array.from(inputs)
        .map(i => parseInt(i.value))
        .filter(n => !isNaN(n));

    if (minhaAposta.length < config.qtd) {
        return alert(`Preencha os ${config.qtd} números!`);
    }

    const resDiv = document.getElementById('resultado');
    resDiv.innerHTML = "Buscando resultado oficial...";

    // 🔥 APIs confiáveis (com fallback)
    const urls = [
        `https://loteriascaixa-api.herokuapp.com/api/${config.nome}/latest`,
        `https://servicebus2.caixa.gov.br/portaldeloterias/api/${config.nome}`
    ];

    let data = null;

    for (let url of urls) {
        try {
            const resp = await fetch(url);
            if (resp.ok) {
                data = await resp.json();
                break;
            }
        } catch (e) {
            console.warn("Falha:", url);
        }
    }

    if (!data) {
        resDiv.innerHTML =
            "<b style='color:red'>Erro ao carregar dados. Tente novamente.</b>";
        return;
    }

    // 🔥 Compatibilidade entre APIs
    let oficiais = [];
    let nConcurso = '';
    let dataSorteio = '';

    if (data.dezenas) {
        oficiais = data.dezenas;
        nConcurso = data.concurso;
        dataSorteio = data.data;
    } else if (data.listaDezenas) {
        oficiais = data.listaDezenas;
        nConcurso = data.numero;
        dataSorteio = data.dataApuracao;
    }

    const acertos = minhaAposta.filter(n => {
        const fmt = n.toString().padStart(2, '0');
        return oficiais.includes(fmt);
    });

    let html = `<h4>Concurso ${nConcurso} (${dataSorteio})</h4>`;
    html += `<div style="margin:15px 0;">`;

    minhaAposta.sort((a, b) => a - b).forEach(n => {
        const fmt = n.toString().padStart(2, '0');
        const acerto = oficiais.includes(fmt) ? 'acerto' : '';
        html += `<span class="bola ${acerto}">${fmt}</span>`;
    });

    html += `</div>`;
    html += `<p><strong>${acertos.length} acerto(s)</strong></p>`;

    resDiv.innerHTML = html;
}

// Salvar favorito
function salvarFavorito() {
    const inputs = document.querySelectorAll('.input-loteria');
    const valores = Array.from(inputs)
        .map(i => i.value)
        .filter(v => v !== "");

    if (valores.length < config.qtd) {
        return alert("Preencha todos os campos!");
    }

    const jogoStr = valores
        .sort((a, b) => parseInt(a) - parseInt(b))
        .join('-');

    let favs = JSON.parse(localStorage.getItem('fav_' + config.nome)) || [];

    if (!favs.includes(jogoStr)) {
        favs.push(jogoStr);
        localStorage.setItem('fav_' + config.nome, JSON.stringify(favs));
        carregarFavoritos();
    } else {
        alert("Já está salvo!");
    }
}

// Carregar favoritos
function carregarFavoritos() {
    const lista = document.getElementById('lista-favoritos');
    const favs = JSON.parse(localStorage.getItem('fav_' + config.nome)) || [];

    if (favs.length === 0) {
        lista.innerHTML = "<p style='color:#999'>Nenhum favorito.</p>";
        return;
    }

    lista.innerHTML = favs.map((j, i) => `
        <div class="favorito-item">
            <span onclick="carregarJogoParaInputs('${j}')" style="cursor:pointer">
                ${j.replace(/-/g, ' ')}
            </span>
            <button onclick="removerFavorito(${i})">X</button>
        </div>
    `).join('');
}

// Usar favorito
function carregarJogoParaInputs(jogo) {
    const nums = jogo.split('-');
    const inputs = document.querySelectorAll('.input-loteria');

    nums.forEach((n, i) => {
        if (inputs[i]) inputs[i].value = n;
    });

    window.scrollTo({ top: 0, behavior: 'smooth' });
}

// Remover favorito
function removerFavorito(idx) {
    let favs = JSON.parse(localStorage.getItem('fav_' + config.nome));
    favs.splice(idx, 1);
    localStorage.setItem('fav_' + config.nome, JSON.stringify(favs));
    carregarFavoritos();
}

// Limpar favoritos
function limparFavoritos() {
    if (confirm("Apagar todos os favoritos?")) {
        localStorage.removeItem('fav_' + config.nome);
        carregarFavoritos();
    }
}
