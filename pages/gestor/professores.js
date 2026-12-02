let professoresCarregados = [];
let turmasCarregadas = [];

document.addEventListener('DOMContentLoaded', () => {
    if (!protegerRotaGestor()) return;

    renderizarMenuGestor('professores');
    renderizarTabelaProfessores();

    document.getElementById('formulario-professor').addEventListener('submit', tratarEnvioFormularioProfessor);
});

async function renderizarTabelaProfessores() {
    const corpoTabela = document.getElementById('linhas-professores');
    const mensagemVazia = document.getElementById('mensagem-vazia-professores');
    const avisoSemTurmas = document.getElementById('aviso-sem-turmas');

    try {
        [professoresCarregados, turmasCarregadas] = await Promise.all([api.listarProfessores(), api.listarTurmas()]);
    } catch (erro) {
        mostrarErroCarregamento(mensagemVazia, erro);
        return;
    }

    avisoSemTurmas.hidden = turmasCarregadas.length > 0;
    corpoTabela.innerHTML = '';

    if (professoresCarregados.length === 0) {
        mensagemVazia.hidden = false;
        mensagemVazia.textContent = 'Nenhum professor cadastrado.';
        return;
    }

    mensagemVazia.hidden = true;

    professoresCarregados.forEach(professor => {
        const etiquetasTurmas = professor.turmas.length > 0
            ? professor.turmas.map(turma => `<span class="etiqueta-turma">${escaparHtml(turma.nome)}</span>`).join('')
            : '<span class="etiqueta-vazia">Nenhuma turma atribuída</span>';

        const linha = document.createElement('tr');
        linha.innerHTML = `
            <td style="font-weight: 600;">${escaparHtml(professor.nome)}</td>
            <td>${escaparHtml(professor.email)}</td>
            <td>${etiquetasTurmas}</td>
            <td>
                <button class="botao-icone editar" onclick="abrirModalProfessor('${professor.id}')">Editar</button>
                <button class="botao-icone excluir" onclick="excluirProfessor('${professor.id}')">Excluir</button>
            </td>
        `;
        corpoTabela.appendChild(linha);
    });
}

function abrirModalProfessor(idProfessor) {
    const modal = document.getElementById('modal-professor');
    const titulo = document.getElementById('titulo-modal-professor');
    const erroFormulario = document.getElementById('erro-formulario-professor');
    const campoSenha = document.getElementById('senha-professor');
    const dicaSenha = document.getElementById('dica-senha-professor');

    erroFormulario.hidden = true;
    document.getElementById('id-professor-edicao').value = idProfessor || '';

    const professor = idProfessor ? professoresCarregados.find(item => item.id === idProfessor) : null;
    titulo.textContent = professor ? 'Editar Professor' : 'Novo Professor';

    document.getElementById('nome-professor').value = professor ? professor.nome : '';
    document.getElementById('email-professor').value = professor ? professor.email : '';

    // A senha fica só como hash no banco: não dá (nem deve dar) para mostrá-la.
    campoSenha.value = '';
    campoSenha.required = !professor;
    campoSenha.placeholder = professor ? 'Deixe em branco para manter a atual' : 'Mínimo de 6 caracteres';
    dicaSenha.hidden = !professor;

    const listaCheckbox = document.getElementById('lista-turmas-checkbox');
    if (turmasCarregadas.length === 0) {
        listaCheckbox.innerHTML = '<p class="etiqueta-vazia">Nenhuma turma cadastrada ainda.</p>';
    } else {
        const turmasIdsProfessor = professor ? professor.turmasIds : [];
        listaCheckbox.innerHTML = turmasCarregadas.map(turma => `
            <label class="item-checkbox">
                <input type="checkbox" value="${turma.id}" ${turmasIdsProfessor.includes(turma.id) ? 'checked' : ''}>
                ${escaparHtml(turma.nome)}
            </label>
        `).join('');
    }

    modal.hidden = false;
}

function fecharModalProfessor() {
    document.getElementById('modal-professor').hidden = true;
    document.getElementById('formulario-professor').reset();
}

async function tratarEnvioFormularioProfessor(evento) {
    evento.preventDefault();

    const idProfessor = document.getElementById('id-professor-edicao').value;
    const nome = document.getElementById('nome-professor').value.trim();
    const email = document.getElementById('email-professor').value.trim();
    const senha = document.getElementById('senha-professor').value;
    const turmasIds = Array.from(document.querySelectorAll('#lista-turmas-checkbox input[type="checkbox"]:checked'))
        .map(checkbox => checkbox.value);
    const botaoSalvar = evento.submitter;

    const erroFormulario = document.getElementById('erro-formulario-professor');
    erroFormulario.hidden = true;
    if (botaoSalvar) botaoSalvar.disabled = true;

    try {
        if (idProfessor) {
            await api.atualizarProfessor(idProfessor, { nome, email, senha, turmasIds });
        } else {
            await api.criarProfessor({ nome, email, senha, turmasIds });
        }
        fecharModalProfessor();
        await renderizarTabelaProfessores();
    } catch (erro) {
        erroFormulario.textContent = erro.message;
        erroFormulario.hidden = false;
    } finally {
        if (botaoSalvar) botaoSalvar.disabled = false;
    }
}

async function excluirProfessor(idProfessor) {
    const professor = professoresCarregados.find(item => item.id === idProfessor);
    if (!professor) return;

    const confirmou = confirm(`Deseja realmente excluir o professor "${professor.nome}"? As chamadas que ele enviou continuam no histórico.`);
    if (!confirmou) return;

    try {
        await api.excluirProfessor(idProfessor);
        await renderizarTabelaProfessores();
    } catch (erro) {
        alert(erro.message);
    }
}
