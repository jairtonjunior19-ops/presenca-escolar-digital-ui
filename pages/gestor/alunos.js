let alunosCarregados = [];

document.addEventListener('DOMContentLoaded', () => {
    if (!protegerRotaGestor()) return;

    renderizarMenuGestor('alunos');
    renderizarTabelaAlunos();

    document.getElementById('formulario-aluno').addEventListener('submit', tratarEnvioFormularioAluno);
});

async function renderizarTabelaAlunos() {
    const corpoTabela = document.getElementById('linhas-alunos-gestor');
    const mensagemVazia = document.getElementById('mensagem-vazia-alunos-gestor');

    try {
        alunosCarregados = await api.listarAlunos();
    } catch (erro) {
        mostrarErroCarregamento(mensagemVazia, erro);
        return;
    }

    corpoTabela.innerHTML = '';

    if (alunosCarregados.length === 0) {
        mensagemVazia.hidden = false;
        mensagemVazia.textContent = 'Nenhum aluno cadastrado.';
        return;
    }

    mensagemVazia.hidden = true;

    alunosCarregados.forEach(aluno => {
        const etiquetaTurma = aluno.turmaId
            ? `<span class="etiqueta-turma">${escaparHtml(aluno.turmaNome)}</span>`
            : '<span class="etiqueta-vazia">Sem turma</span>';

        const linha = document.createElement('tr');
        linha.innerHTML = `
            <td style="font-weight: 600;">${escaparHtml(aluno.nome)}</td>
            <td>${escaparHtml(aluno.matricula)}</td>
            <td>${etiquetaTurma}</td>
            <td>
                <button class="botao-icone editar" onclick="abrirModalAluno('${aluno.id}')">Editar</button>
                <button class="botao-icone excluir" onclick="excluirAluno('${aluno.id}')">Excluir</button>
            </td>
        `;
        corpoTabela.appendChild(linha);
    });
}

function abrirModalAluno(idAluno) {
    const modal = document.getElementById('modal-aluno');
    const titulo = document.getElementById('titulo-modal-aluno');
    const erroFormulario = document.getElementById('erro-formulario-aluno');

    erroFormulario.hidden = true;
    document.getElementById('id-aluno-edicao').value = idAluno || '';

    const aluno = idAluno ? alunosCarregados.find(item => item.id === idAluno) : null;
    titulo.textContent = aluno ? 'Editar Aluno' : 'Novo Aluno';

    document.getElementById('nome-aluno').value = aluno ? aluno.nome : '';
    document.getElementById('matricula-aluno').value = aluno ? aluno.matricula : '';

    modal.hidden = false;
}

function fecharModalAluno() {
    document.getElementById('modal-aluno').hidden = true;
    document.getElementById('formulario-aluno').reset();
}

async function tratarEnvioFormularioAluno(evento) {
    evento.preventDefault();

    const idAluno = document.getElementById('id-aluno-edicao').value;
    const nome = document.getElementById('nome-aluno').value.trim();
    const matricula = document.getElementById('matricula-aluno').value.trim();
    const botaoSalvar = evento.submitter;

    const erroFormulario = document.getElementById('erro-formulario-aluno');
    erroFormulario.hidden = true;
    if (botaoSalvar) botaoSalvar.disabled = true;

    try {
        if (idAluno) {
            await api.atualizarAluno(idAluno, { nome, matricula });
        } else {
            await api.criarAluno({ nome, matricula });
        }
        fecharModalAluno();
        await renderizarTabelaAlunos();
    } catch (erro) {
        erroFormulario.textContent = erro.message;
        erroFormulario.hidden = false;
    } finally {
        if (botaoSalvar) botaoSalvar.disabled = false;
    }
}

async function excluirAluno(idAluno) {
    const aluno = alunosCarregados.find(item => item.id === idAluno);
    if (!aluno) return;

    const confirmou = confirm(`Deseja realmente excluir o aluno "${aluno.nome}"? As chamadas antigas continuam no histórico.`);
    if (!confirmou) return;

    try {
        await api.excluirAluno(idAluno);
        await renderizarTabelaAlunos();
    } catch (erro) {
        alert(erro.message);
    }
}
