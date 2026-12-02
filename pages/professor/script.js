let painelProfessor = null;
let alunosDaTurmaSelecionada = [];
const estadoPresenca = {};

document.addEventListener('DOMContentLoaded', () => {
    const sessao = obterSessao();
    if (!sessao || sessao.perfil !== 'professor') {
        irParaLogin();
        return;
    }

    document.getElementById('saudacao-professor').textContent = `Olá, ${sessao.nome}`;
    document.getElementById('data-atual').textContent = 'Data: ' + new Date().toLocaleDateString('pt-BR');

    carregarPainel();
});

function sairDoSistemaProfessor() {
    sairDoSistema();
}

// Uma requisição traz tudo: turmas do professor (com alunos), números e últimas chamadas.
async function carregarPainel() {
    try {
        painelProfessor = await api.painelProfessor();
    } catch (erro) {
        const mensagemVazia = document.getElementById('mensagem-vazia-alunos');
        mensagemVazia.hidden = false;
        mensagemVazia.textContent = erro.message;
        return;
    }

    document.getElementById('saudacao-professor').textContent = `Olá, ${painelProfessor.professor.nome}`;
    carregarEstatisticas();
    carregarSelectTurmas();
    carregarUltimasChamadas();
}

function carregarEstatisticas() {
    document.getElementById('valor-turmas').textContent = painelProfessor.totalTurmas;
    document.getElementById('valor-alunos').textContent = painelProfessor.totalAlunos;
    document.getElementById('valor-chamadas').textContent = painelProfessor.totalChamadas;
}

function carregarSelectTurmas() {
    const selectTurma = document.getElementById('select-turma');
    const turmaAnterior = selectTurma.value;
    const turmas = painelProfessor.turmas;

    if (turmas.length === 0) {
        selectTurma.innerHTML = '<option value="">Nenhuma turma atribuída a você</option>';
        carregarAlunosDaTurma();
        return;
    }

    selectTurma.innerHTML = '<option value="">Selecione a turma...</option>' +
        turmas.map(turma => `<option value="${turma.id}">${escaparHtml(turma.nome)}</option>`).join('');

    if (turmas.some(turma => turma.id === turmaAnterior)) {
        selectTurma.value = turmaAnterior;
    }
    carregarAlunosDaTurma();
}

function carregarAlunosDaTurma() {
    const turmaId = document.getElementById('select-turma').value;
    const turma = painelProfessor ? painelProfessor.turmas.find(item => item.id === turmaId) : null;
    alunosDaTurmaSelecionada = turma ? turma.alunos : [];

    Object.keys(estadoPresenca).forEach(chave => delete estadoPresenca[chave]);
    renderizarAlunos();
}

function renderizarAlunos() {
    const corpoTabela = document.getElementById('linhas-alunos');
    const mensagemVazia = document.getElementById('mensagem-vazia-alunos');
    corpoTabela.innerHTML = '';

    if (alunosDaTurmaSelecionada.length === 0) {
        mensagemVazia.hidden = false;
        const temTurmas = painelProfessor && painelProfessor.turmas.length > 0;
        const turmaSelecionada = document.getElementById('select-turma').value;
        mensagemVazia.textContent = !temTurmas
            ? 'Você ainda não possui turmas atribuídas. Fale com o gestor escolar.'
            : turmaSelecionada
                ? 'Esta turma ainda não tem alunos cadastrados.'
                : 'Selecione uma turma para carregar os alunos.';
        return;
    }

    mensagemVazia.hidden = true;

    alunosDaTurmaSelecionada.forEach(aluno => {
        if (!estadoPresenca[aluno.id]) {
            estadoPresenca[aluno.id] = 'presente';
        }

        const linha = document.createElement('tr');
        linha.innerHTML = `
            <td style="font-weight: 600;">${escaparHtml(aluno.nome)}</td>
            <td style="color: var(--texto-secundario);">${escaparHtml(aluno.matricula)}</td>
            <td>
                <div class="alternador-presenca">
                    <button type="button" class="botao-alternar botao-presente ${estadoPresenca[aluno.id] === 'presente' ? 'ativo' : ''}"
                            onclick="marcarPresenca('${aluno.id}', 'presente', this)">P</button>
                    <button type="button" class="botao-alternar botao-falta ${estadoPresenca[aluno.id] === 'falta' ? 'ativo' : ''}"
                            onclick="marcarPresenca('${aluno.id}', 'falta', this)">F</button>
                </div>
            </td>
        `;
        corpoTabela.appendChild(linha);
    });
}

function marcarPresenca(alunoId, status, botaoClicado) {
    estadoPresenca[alunoId] = status;

    const container = botaoClicado.parentElement;
    container.querySelector('.botao-presente').classList.remove('ativo');
    container.querySelector('.botao-falta').classList.remove('ativo');
    botaoClicado.classList.add('ativo');
}

async function salvarChamada() {
    const turmaId = document.getElementById('select-turma').value;
    const materia = document.getElementById('campo-materia').value.trim();
    const tipoAula = document.getElementById('select-tipo-aula').value;
    const botaoSalvar = document.getElementById('botao-salvar-chamada');

    if (!turmaId) {
        alert('Selecione uma turma antes de enviar a chamada.');
        return;
    }

    if (alunosDaTurmaSelecionada.length === 0) {
        alert('Não há alunos cadastrados nesta turma.');
        return;
    }

    if (!materia) {
        alert('Informe a matéria da aula antes de enviar a chamada.');
        return;
    }

    const registros = alunosDaTurmaSelecionada.map(aluno => ({
        alunoId: aluno.id,
        status: estadoPresenca[aluno.id] || 'presente'
    }));

    botaoSalvar.disabled = true;
    botaoSalvar.textContent = 'ENVIANDO...';

    try {
        await api.registrarChamada({ turmaId, materia, tipoAula, registros });
        alert('Chamada enviada com sucesso ao sistema!');
        document.getElementById('campo-materia').value = '';
        await carregarPainel();
    } catch (erro) {
        alert(erro.message);
        // 409 = a turma mudou desde que a tela abriu: recarrega a lista de alunos.
        if (erro.status === 409) {
            await carregarPainel();
        }
    } finally {
        botaoSalvar.disabled = false;
        botaoSalvar.textContent = 'SALVAR E ENVIAR AO SISTEMA';
    }
}

function carregarUltimasChamadas() {
    const lista = document.getElementById('lista-ultimas-chamadas');
    const mensagemVazia = document.getElementById('mensagem-vazia-historico');
    const chamadas = painelProfessor.ultimasChamadas;

    lista.innerHTML = '';

    if (chamadas.length === 0) {
        mensagemVazia.hidden = false;
        return;
    }

    mensagemVazia.hidden = true;

    chamadas.forEach(chamada => {
        const total = chamada.totalPresentes + chamada.totalFaltas;
        const percentual = total > 0 ? Math.round((chamada.totalPresentes / total) * 100) : 0;

        const item = document.createElement('li');
        item.className = 'item-historico';
        item.innerHTML = `
            <div class="info-historico">
                <h4>${escaparHtml(chamada.materia)} - ${escaparHtml(chamada.turmaNome)}</h4>
                <p>Frequência: ${percentual}% • ${formatarData(chamada.data)}</p>
            </div>
            <span class="selo-status">Concluída</span>
        `;
        lista.appendChild(item);
    });
}
