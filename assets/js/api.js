// Comunicação com o back-end. Substitui o antigo armazenamento.js (localStorage):
// agora os dados ficam no banco de dados, e aqui só guardamos a sessão (token de login).

const CHAVE_SESSAO = 'pd_sessao';

// ---------- sessão ----------

function salvarSessao(respostaLogin) {
    localStorage.setItem(CHAVE_SESSAO, JSON.stringify({
        token: respostaLogin.token,
        expiraEm: respostaLogin.expiraEm,
        id: respostaLogin.usuario.id,
        perfil: respostaLogin.usuario.perfil,
        nome: respostaLogin.usuario.nome,
        email: respostaLogin.usuario.email
    }));
}

function obterSessao() {
    try {
        const sessao = JSON.parse(localStorage.getItem(CHAVE_SESSAO));
        if (!sessao || !sessao.token) return null;
        if (sessao.expiraEm && new Date(sessao.expiraEm) <= new Date()) {
            encerrarSessao();
            return null;
        }
        return sessao;
    } catch {
        return null;
    }
}

function encerrarSessao() {
    localStorage.removeItem(CHAVE_SESSAO);
}

function caminhoLogin() {
    return window.location.pathname.includes('/pages/') ? '../../index.html' : 'index.html';
}

function irParaLogin() {
    encerrarSessao();
    window.location.replace(caminhoLogin());
}

async function sairDoSistema() {
    try {
        await requisicaoApi('POST', '/api/auth/logout');
    } catch {
        // mesmo se a API estiver fora do ar, sai localmente
    }
    irParaLogin();
}

// ---------- requisições ----------

class ErroApi extends Error {
    constructor(status, mensagem) {
        super(mensagem);
        this.status = status;
    }
}

async function requisicaoApi(metodo, rota, corpo) {
    const sessao = obterSessao();
    const cabecalhos = {};
    if (corpo !== undefined) cabecalhos['Content-Type'] = 'application/json';
    if (sessao) cabecalhos['Authorization'] = 'Bearer ' + sessao.token;

    let resposta;
    try {
        resposta = await fetch(URL_API + rota, {
            method: metodo,
            headers: cabecalhos,
            body: corpo !== undefined ? JSON.stringify(corpo) : undefined
        });
    } catch {
        throw new ErroApi(0, 'Não foi possível conectar ao servidor. Verifique se a API está no ar.');
    }

    const texto = await resposta.text();
    let dados = null;
    try { dados = texto ? JSON.parse(texto) : null; } catch { dados = null; }

    if (!resposta.ok) {
        // Sessão expirada/derrubada: volta para o login (menos na própria tela de login).
        if (resposta.status === 401 && sessao) {
            irParaLogin();
        }
        throw new ErroApi(resposta.status, (dados && dados.erro) || `Erro ${resposta.status} ao falar com o servidor.`);
    }
    return dados;
}

const api = {
    login: (perfil, email, senha) => requisicaoApi('POST', '/api/auth/login', { perfil, email, senha }),

    // gestor
    painelGestor: () => requisicaoApi('GET', '/api/painel'),
    listarProfessores: () => requisicaoApi('GET', '/api/professores'),
    criarProfessor: (dados) => requisicaoApi('POST', '/api/professores', dados),
    atualizarProfessor: (id, dados) => requisicaoApi('PUT', `/api/professores/${id}`, dados),
    excluirProfessor: (id) => requisicaoApi('DELETE', `/api/professores/${id}`),
    listarAlunos: () => requisicaoApi('GET', '/api/alunos'),
    criarAluno: (dados) => requisicaoApi('POST', '/api/alunos', dados),
    atualizarAluno: (id, dados) => requisicaoApi('PUT', `/api/alunos/${id}`, dados),
    excluirAluno: (id) => requisicaoApi('DELETE', `/api/alunos/${id}`),
    listarTurmas: () => requisicaoApi('GET', '/api/turmas'),
    criarTurma: (dados) => requisicaoApi('POST', '/api/turmas', dados),
    atualizarTurma: (id, dados) => requisicaoApi('PUT', `/api/turmas/${id}`, dados),
    excluirTurma: (id) => requisicaoApi('DELETE', `/api/turmas/${id}`),
    listarPresencas: () => requisicaoApi('GET', '/api/presencas'),

    // professor
    painelProfessor: () => requisicaoApi('GET', '/api/professor/painel'),
    registrarChamada: (dados) => requisicaoApi('POST', '/api/professor/chamadas', dados)
};

// ---------- utilidades de tela ----------

// Todo texto vindo do banco passa por aqui antes de ir para o innerHTML
// (senão um nome como "<img onerror=...>" executaria código na tela de outra pessoa).
function escaparHtml(valor) {
    return String(valor ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

// "2026-12-02" -> "02/12/2026"
function formatarData(dataIso) {
    if (!dataIso) return '';
    const [ano, mes, dia] = dataIso.split('-');
    return `${dia}/${mes}/${ano}`;
}
