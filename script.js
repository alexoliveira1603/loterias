// Configuração inicial padrão
let config = { nome: 'megasena', qtd: 6, max: 60 };

// Inicializa a página carregando a Mega-Sena
document.addEventListener('DOMContentLoaded', () => {
    mudarLoteria('megasena', 6, 60);
});

// Alterna entre Mega-Sena e Lotofácil
function mudarLoteria(nome, qtd, max) {
    config = { nome, qtd, max };
    
    // Atualiza a aparência dos botões seletores
    document.getElementById('btn-mega').classList.toggle('active', nome === 'megasena');
    document.getElementById('btn-loto').classList.toggle('active', nome === 'lotofacil');
    
    // Atualiza o título da seção de aposta
    document.getElementById('titulo-aposta').innerText = `Sua Aposta (${nome === 'megasena' ? 'Mega-Sena' : 'Lotofácil'})`;
    
    // Gera os campos de input dinamicamente
    const container = document.getElementById('campos-aposta');
    container.innerHTML = '';
    for (let i = 0; i < qtd; i++) {
        container.innerHTML += `<input type="number" min="1" max="${max}" class="input-loteria" placeholder="00">`;
    }
    
    // Limpa o resultado anterior e carrega favoritos da loteria selecionada
    document.getElementById('resultado').innerHTML = '<p>Selecione os números e clique em conferir.</p>';
    carregarFavoritos();
}

// Gera números aleatórios para o jogo atual
function gerarAleatorio() {
    let nums = [];
    while(nums.length < config.qtd) {
        let n = Math.floor(Math.random() * config.max) + 1;
        if(!nums.includes(n)) nums.push(n);
    }
    const inputs = document.querySelectorAll('.input-loteria');
    nums.sort((a,b) => a-b).forEach((n, i) => {
        inputs[i].value = n;
    });
}

// Busca resultados e confere a aposta
async function conferirAposta() {
    const inputs = document.querySelectorAll('.input-loteria');
    const minhaAposta = Array.from(inputs).map(i => parseInt(i.value)).filter(n => !isNaN(n));
    
    if(minhaAposta.length < config.qtd) {
        return alert(`Por favor, preencha todos os ${config.qtd} números!`);
    }

    const resDiv = document.getElementById('resultado');
    resDiv.innerHTML = "Buscando resultados oficiais...";

    // URLs de APIs diferentes para redundância (se uma falhar, tenta a outra)
    const urls = [
        `https://herokuapp.com{config.nome}/latest`,
        `https://guidi.dev.br{config.nome}/ultimo`
    ];

    let data = null;
    for (let url of urls) {
        try {
            const resp = await fetch(url);
            if(resp.ok) {
                data = await resp.json();
                break; // Para o loop se conseguir os dados
            }
        } catch (e) {
            console.warn("Falha ao acessar: " + url);
        }
    }

    if(!data) {
        resDiv.innerHTML = "<b style='color:red'>Erro ao carregar dados. As APIs oficiais podem estar instáveis. Tente novamente em instantes.</b>";
        return;
    }

    // Normaliza os nomes das propriedades (APIs diferentes usam nomes diferentes)
    const oficiais = data.listaDezenas || data.dezenas || [];
    const nConcurso = data.numero || data.concurso;
    const dataSorteio = data.dataApuracao || data.data || "";

    // Filtra os acertos comparando strings (ex: "05" com "05")
    const acertos = minhaAposta.filter(n => {
        const fmt = n.toString().padStart(2, '0');
        return oficiais.includes(fmt);
    });
    
    // Monta o HTML do resultado
    let html = `<h4>Concurso ${nConcurso} (${dataSorteio})</h4><div style="margin: 15px 0;">`;
    minhaAposta.sort((a,b) => a-b).forEach(n => {
        const fmt = n.toString().padStart(2, '0');
        const isAcerto = oficiais.includes(fmt) ? 'acerto' : '';
        html += `<span class="bola ${isAcerto}">${fmt}</span>`;
    });
    html += `</div><p><strong>Resultado: ${acertos.length} acerto(s)!</strong></p>`;
    resDiv.innerHTML = html;
}

// Salva o jogo atual no LocalStorage do navegador
function salvarFavorito() {
    const inputs = document.querySelectorAll('.input-loteria');
    const valores = Array.from(inputs).map(i => i.value).filter(v => v !== "");
    
    if(valores.length < config.qtd) return alert("Preencha todos os campos antes de salvar!");
    
    const jogoStr = valores.sort((a,b) => parseInt(a)-parseInt(b)).join('-');
    let favs = JSON.parse(localStorage.getItem('fav_' + config.nome)) || [];
    
    if(!favs.includes(jogoStr)) {
        favs.push(jogoStr);
        localStorage.setItem('fav_' + config.nome, JSON.stringify(favs));
        carregarFavoritos();
    } else {
        alert("Este jogo já está nos seus favoritos!");
    }
}

// Carrega e exibe a lista de favoritos do LocalStorage
function carregarFavoritos() {
    const lista = document.getElementById('lista-favoritos');
    const favs = JSON.parse(localStorage.getItem('fav_' + config.nome)) || [];
    
    if(favs.length === 0) {
        lista.innerHTML = "<p style='font-size:0.9rem; color:#999'>Nenhum jogo salvo nesta categoria.</p>";
        return;
    }

    lista.innerHTML = favs.map((j, i) => `
        <div class="favorito-item">
            <span class="favorito-numeros" onclick="carregarJogoParaInputs('${j}')" title="Clique para usar este jogo">
                ${j.replace(/-/g, ' ')}
            </span>
            <button onclick="removerFavorito(${i})" style="color:#dc3545; border:none; background:none; cursor:pointer; font-weight:bold">Excluir</button>
        </div>
    `).join('');
}

// Preenche os inputs com um jogo vindo dos favoritos
function carregarJogoParaInputs(jogo) {
    const nums = jogo.split('-');
    const inputs = document.querySelectorAll('.input-loteria');
    nums.forEach((n, i) => {
        if(inputs[i]) inputs[i].value = n;
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

// Remove um favorito específico
function removerFavorito(idx) {
    let favs = JSON.parse(localStorage.getItem('fav_' + config.nome));
    favs.splice(idx, 1);
    localStorage.setItem('fav_' + config.nome, JSON.stringify(favs));
    carregarFavoritos();
}

// Limpa todos os favoritos da loteria atual
function limparFavoritos() {
    if(confirm("Deseja apagar todos os favoritos desta categoria?")) {
        localStorage.removeItem('fav_' + config.nome);
        carregarFavoritos();
    }
}