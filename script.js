document.addEventListener('DOMContentLoaded', () => {
    const sessaoAtiva = obterSessao();
    if (sessaoAtiva) {
        redirecionarParaPainel(sessaoAtiva.perfil);
        return;
    }

    const botaoAlternarSenha = document.getElementById('botao-alternar-senha');
    const formularioLogin = document.getElementById('formulario-login');
    const linkEsqueciSenha = document.getElementById('link-esqueci-senha');

    botaoAlternarSenha.addEventListener('click', alternarVisibilidadeSenha);
    formularioLogin.addEventListener('submit', tratarEnvioLogin);

    linkEsqueciSenha.addEventListener('click', (evento) => {
        evento.preventDefault();
        alert('Procure o gestor escolar: ele pode definir uma nova senha para você.');
    });
});

function alternarVisibilidadeSenha() {
    const campoSenha = document.getElementById('campo-senha');
    const botaoAlternarSenha = document.getElementById('botao-alternar-senha');

    if (campoSenha.type === 'password') {
        campoSenha.type = 'text';
        botaoAlternarSenha.textContent = 'Ocultar';
    } else {
        campoSenha.type = 'password';
        botaoAlternarSenha.textContent = 'Mostrar';
    }
}

function exibirAlerta(tipo, texto) {
    const caixaAlerta = document.getElementById('mensagem-alerta');
    caixaAlerta.className = `alerta alerta-${tipo}`;
    caixaAlerta.textContent = texto;
    caixaAlerta.style.display = 'block';
}

function redirecionarParaPainel(perfil) {
    if (perfil === 'gestor') {
        window.location.href = './pages/gestor/dashboard.html';
    } else {
        window.location.href = './pages/professor/index.html';
    }
}

async function tratarEnvioLogin(evento) {
    evento.preventDefault();

    const perfil = document.getElementById('select-perfil').value;
    const email = document.getElementById('campo-email').value.trim();
    const senha = document.getElementById('campo-senha').value;
    const caixaAlerta = document.getElementById('mensagem-alerta');
    const botaoEntrar = document.getElementById('botao-entrar');

    caixaAlerta.style.display = 'none';
    botaoEntrar.disabled = true;
    botaoEntrar.textContent = 'AUTENTICANDO...';

    try {
        const resposta = await api.login(perfil, email, senha);
        salvarSessao(resposta);
        exibirAlerta('sucesso', `Bem-vindo(a), ${resposta.usuario.nome}! Redirecionando...`);
        setTimeout(() => redirecionarParaPainel(resposta.usuario.perfil), 700);
    } catch (erro) {
        exibirAlerta('erro', erro.message);
        botaoEntrar.disabled = false;
        botaoEntrar.textContent = 'ENTRAR NO SISTEMA';
    }
}
