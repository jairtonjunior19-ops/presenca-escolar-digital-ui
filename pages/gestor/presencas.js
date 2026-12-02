let presencasCarregadas = [];

document.addEventListener('DOMContentLoaded', async () => {
    if (!protegerRotaGestor()) return;

    renderizarMenuGestor('presencas');

    try {
        presencasCarregadas = await api.listarPresencas();
    } catch (erro) {
        mostrarErroCarregamento(document.getElementById('mensagem-vazia-presencas'), erro);
        return;
    }
    carregarFiltros();
    renderizarListaPresencas();
});

// Os filtros usam o nome gravado na chamada; registros de professor/turma
// já excluídos aparecem pelo nome (o id deles fica vazio).
function chaveProfessor(presenca) {
    return presenca.professorId || 'nome:' + presenca.professorNome;
}

function chaveTurma(presenca) {
    return presenca.turmaId || 'nome:' + presenca.turmaNome;
}

function carregarFiltros() {
    const professoresUnicos = new Map();
    const turmasUnicas = new Map();

    presencasCarregadas.forEach(presenca => {
        professoresUnicos.set(chaveProfessor(presenca), presenca.professorNome + (presenca.professorId ? '' : ' (excluído)'));
        turmasUnicas.set(chaveTurma(presenca), presenca.turmaNome + (presenca.turmaId ? '' : ' (excluída)'));
    });

    const filtroProfessor = document.getElementById('filtro-professor');
    filtroProfessor.innerHTML = '<option value="">Todos os professores</option>' +
        [...professoresUnicos].map(([chave, nome]) => `<option value="${escaparHtml(chave)}">${escaparHtml(nome)}</option>`).join('');

    const filtroTurma = document.getElementById('filtro-turma');
    filtroTurma.innerHTML = '<option value="">Todas as turmas</option>' +
        [...turmasUnicas].map(([chave, nome]) => `<option value="${escaparHtml(chave)}">${escaparHtml(nome)}</option>`).join('');
}

function renderizarListaPresencas() {
    const container = document.getElementById('lista-registros-presenca');
    const mensagemVazia = document.getElementById('mensagem-vazia-presencas');
    const professorSelecionado = document.getElementById('filtro-professor').value;
    const turmaSelecionada = document.getElementById('filtro-turma').value;

    let presencas = presencasCarregadas;

    if (professorSelecionado) {
        presencas = presencas.filter(presenca => chaveProfessor(presenca) === professorSelecionado);
    }
    if (turmaSelecionada) {
        presencas = presencas.filter(presenca => chaveTurma(presenca) === turmaSelecionada);
    }

    container.innerHTML = '';

    if (presencas.length === 0) {
        mensagemVazia.hidden = false;
        mensagemVazia.textContent = 'Nenhum registro de presença encontrado.';
        return;
    }

    mensagemVazia.hidden = true;

    presencas.forEach(presenca => {
        const linhasAlunos = presenca.registros.map(registro => `
            <div class="linha-aluno-registro">
                <span>${escaparHtml(registro.nome)}</span>
                <span class="${registro.status === 'presente' ? 'selo-presente' : 'selo-falta'}">
                    ${registro.status === 'presente' ? 'Presente' : 'Falta'}
                </span>
            </div>
        `).join('');

        const detalhes = document.createElement('details');
        detalhes.className = 'registro-presenca';
        detalhes.innerHTML = `
            <summary>
                <div class="info-registro">
                    <h4>${escaparHtml(presenca.materia)} • ${escaparHtml(presenca.turmaNome)}</h4>
                    <p>${escaparHtml(presenca.professorNome)} • ${escaparHtml(presenca.tipoAula)} • ${formatarData(presenca.data)}</p>
                </div>
                <div class="resumo-registro">
                    <span class="selo-presente">${presenca.totalPresentes} presentes</span>
                    <span class="selo-falta">${presenca.totalFaltas} faltas</span>
                </div>
            </summary>
            <div class="detalhe-registro">${linhasAlunos}</div>
        `;
        container.appendChild(detalhes);
    });
}
