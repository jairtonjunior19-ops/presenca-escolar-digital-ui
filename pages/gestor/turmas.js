let turmasCarregadas = [];

document.addEventListener('DOMContentLoaded', () => {
    if (!protegerRotaGestor()) return;

    renderizarMenuGestor('turmas');
    renderizarTabelaTurmas();

    document.getElementById('formulario-turma').addEventListener('submit', tratarEnvioFormularioTurma);
});

async function renderizarTabelaTurmas() {
    const corpoTabela = document.getElementById('linhas-turmas');
    const mensagemVazia = document.getElementById('mensagem-vazia-turmas');

    try {
        turmasCarregadas = await api.listarTurmas();
    } catch (erro) {
        mostrarErroCarregamento(mensagemVazia, erro);
        return;
    }

    corpoTabela.innerHTML = '';

    if (turmasCarregadas.length === 0) {
        mensagemVazia.hidden = false;
        mensagemVazia.textContent = 'Nenhuma turma cadastrada.';
        return;
    }

    mensagemVazia.hidden = true;

    turmasCarregadas.forEach(turma => {
        const linha = document.createElement('tr');
        linha.innerHTML = `
            <td style="font-weight: 600;">${escaparHtml(turma.nome)}</td>
            <td>${turma.totalAlunos} aluno(s)</td>
            <td>
                <button class="botao-icone editar" onclick="abrirModalTurma('${turma.id}')">Editar</button>
                <button class="botao-icone excluir" onclick="excluirTurma('${turma.id}')">Excluir</button>
            </td>
        `;
        corpoTabela.appendChild(linha);
    });
}

async function abrirModalTurma(idTurma) {
    const modal = document.getElementById('modal-turma');
    const titulo = document.getElementById('titulo-modal-turma');
    const erroFormulario = document.getElementById('erro-formulario-turma');
    const listaCheckbox = document.getElementById('lista-alunos-checkbox');

    erroFormulario.hidden = true;
    document.getElementById('id-turma-edicao').value = idTurma || '';

    const turma = idTurma ? turmasCarregadas.find(item => item.id === idTurma) : null;
    titulo.textContent = turma ? 'Editar Turma' : 'Nova Turma';
    document.getElementById('nome-turma').value = turma ? turma.nome : '';

    listaCheckbox.innerHTML = '<p class="etiqueta-vazia">Carregando alunos...</p>';
    modal.hidden = false;

    let todosAlunos;
    try {
        todosAlunos = await api.listarAlunos();
    } catch (erro) {
        listaCheckbox.innerHTML = `<p class="etiqueta-vazia">${escaparHtml(erro.message)}</p>`;
        return;
    }

    if (todosAlunos.length === 0) {
        listaCheckbox.innerHTML = '<p class="etiqueta-vazia">Nenhum aluno cadastrado ainda.</p>';
        return;
    }

    const idTurmaAtual = turma ? turma.id : null;
    listaCheckbox.innerHTML = todosAlunos.map(aluno => `
        <label class="item-checkbox">
            <input type="checkbox" value="${aluno.id}" ${aluno.turmaId && aluno.turmaId === idTurmaAtual ? 'checked' : ''}>
            ${escaparHtml(aluno.nome)}${aluno.turmaId && aluno.turmaId !== idTurmaAtual ? ` <span class="etiqueta-vazia">(${escaparHtml(aluno.turmaNome)})</span>` : ''}
        </label>
    `).join('');
}

function fecharModalTurma() {
    document.getElementById('modal-turma').hidden = true;
    document.getElementById('formulario-turma').reset();
}

async function tratarEnvioFormularioTurma(evento) {
    evento.preventDefault();

    const idTurma = document.getElementById('id-turma-edicao').value;
    const nome = document.getElementById('nome-turma').value.trim();
    const alunosIds = Array.from(document.querySelectorAll('#lista-alunos-checkbox input[type="checkbox"]:checked'))
        .map(checkbox => checkbox.value);
    const botaoSalvar = evento.submitter;

    const erroFormulario = document.getElementById('erro-formulario-turma');
    erroFormulario.hidden = true;
    if (botaoSalvar) botaoSalvar.disabled = true;

    try {
        if (idTurma) {
            await api.atualizarTurma(idTurma, { nome, alunosIds });
        } else {
            await api.criarTurma({ nome, alunosIds });
        }
        fecharModalTurma();
        await renderizarTabelaTurmas();
    } catch (erro) {
        erroFormulario.textContent = erro.message;
        erroFormulario.hidden = false;
    } finally {
        if (botaoSalvar) botaoSalvar.disabled = false;
    }
}

async function excluirTurma(idTurma) {
    const turma = turmasCarregadas.find(item => item.id === idTurma);
    if (!turma) return;

    const confirmou = confirm(`Deseja realmente excluir a turma "${turma.nome}"? Os alunos vinculados ficarão sem turma.`);
    if (!confirmou) return;

    try {
        await api.excluirTurma(idTurma);
        await renderizarTabelaTurmas();
    } catch (erro) {
        alert(erro.message);
    }
}
